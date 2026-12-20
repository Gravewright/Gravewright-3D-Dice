"""Real host/worker acceptance. GRAVEWRIGHT_ROOT points to a local host checkout."""
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(os.environ['GRAVEWRIGHT_ROOT']).resolve()
MODULE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tests/e2e'))
import map_builder as harness


def check_browser(base, seed, output, executable, db_snapshot):
    from playwright.sync_api import sync_playwright, expect
    version = json.loads((MODULE / 'manifest.json').read_text())['version']
    archive = MODULE / 'dist' / f'gravewright-3d-dice-{version}.zip'
    subprocess.run([sys.executable, '-c', '''
import django; django.setup()
from pathlib import Path
import sys
from gravewright.modules.packages import host
host().install_local(Path(sys.argv[1]).read_bytes(), expected_type='module')
''', str(archive)], cwd=ROOT, env=os.environ.copy(), check=True, capture_output=True)
    errors, cases = [], []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(**({'executable_path':str(executable)} if executable else {}))
        try:
            pages = {}
            for role in ('gm', 'player'):
                context = browser.new_context(viewport={'width':1440, 'height':1000}, reduced_motion='reduce')
                context.add_cookies([{**seed['sessions'][role], 'url':base}])
                context.add_init_script('''
window.diceSimulations=[];
const OriginalWorker=window.Worker;
window.Worker=class extends OriginalWorker {
 constructor(url,...args){super(url,...args);this.diceWorker=String(url).includes('physics-worker.js');}
 postMessage(value,...args){if(this.diceWorker&&value?.dice)window.diceSimulations.push(structuredClone(value.dice));return super.postMessage(value,...args);}
};
''')
                page = context.new_page()
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.on('console', lambda entry: errors.append(entry.text) if entry.type=='error' else None)
                page.goto(f"{base}/game/{seed['campaign']}")
                page.wait_for_function('!!window.gravewrightRealtime && !!window.gravewrightMaps?.board')
                page.evaluate("window.receivedRolls=[];window.addEventListener('gravewright:api-event', ({detail})=>{if(detail.type==='chat.message' && detail.payload.roll)receivedRolls.push(detail.payload)})")
                page.locator('.game-menubar__logo').click()
                menu=page.locator('.house-menu')
                menu.locator('[data-house-section=interface]').click()
                menu.locator('[data-interface-mode-choice]').select_option('classic')
                menu.locator('[data-frame-action=close]').click()
                page.locator('[data-classic-panel=chat]').click()
                pages[role] = page
            gm = pages['gm']
            gm.evaluate('id=>gravewright.maps.navigate({mapId:id})',seed['broadcastScene'])
            gm.wait_for_function('id=>gravewrightMaps.current?.id===id',arg=seed['broadcastScene'])
            gm.evaluate('''async ({id,version})=>{
 const state=await gravewright.modules.state(id);
 const modules=Object.fromEntries(state.modules.map(p=>[p.id,p.version]));
 modules['gravewright-3d-dice']=version;
 await gravewright.modules.configure(id,{modules,replacements:state.replacements??{},expectedRevision:state.moduleSetRevision});
}''', {'id':seed['campaign'], 'version':version})
            for page in pages.values():
                expect(page.locator('.gw3d-layer')).to_have_count(1)
            for index, (expression, repeat, count, facts) in enumerate([
                ('99d6', 1, 10, 99), ('99d6!o>=1', 1, 15, 198), ('9d6', 11, 10, 99),
            ]):
                gm.evaluate("({expression,repeat})=>gravewrightRealtime.roll({expression,repeat,visibility:'public'})", {'expression':expression, 'repeat':repeat})
                for role, page in pages.items():
                    page.wait_for_function('n=>receivedRolls.length===n', arg=index+1)
                    page.wait_for_function('n=>diceSimulations.length===n', arg=index+1)
                    expect(page.locator('.gw3d-layer')).to_have_attribute('data-state','settled',timeout=30000)
                    assert page.evaluate('diceSimulations.at(-1).length') == count
                    result = page.evaluate('''() => {
 const message=receivedRolls.at(-1), results=message.roll.batch?.map(r=>r.result)??[message.roll.result];
 return {id:message.id, counts:results.map(r=>r.rolls.reduce((sum,p)=>sum+p.facts.length,0)),
  sums:results.map(r=>r.rolls.flatMap(p=>p.facts).reduce((sum,f)=>sum+f.face,0)), totals:results.map(r=>r.value.value)};
}''')
                    assert sum(result['counts']) == facts, result
                    assert result['sums'] == result['totals'], result
                    card=page.locator(f"#chat-log article[data-message-id='{result['id']}']")
                    expect(card.locator('.dice-result__die')).to_have_count(facts)
                    if role=='gm': page.screenshot(path=str(output/f'roll-{index}.png'))
                for page in pages.values():
                    expect(page.locator('.gw3d-layer')).to_have_attribute('data-state','idle',timeout=10000)
                # Wait beyond the former batch transition: no hidden follow-up simulations.
                gm.wait_for_timeout(2100)
                for page in pages.values():
                    assert page.evaluate('diceSimulations.length') == index+1
                cases.append(f'{expression} × {repeat}: one animation of {count}; all {facts} facts and complete totals in both chats')
            player_count=pages['player'].evaluate('diceSimulations.length')
            gm.evaluate("gravewrightRealtime.roll({expression:'99d6',visibility:'gm'})")
            gm.wait_for_function('diceSimulations.length===4')
            expect(gm.locator('.gw3d-layer')).to_have_attribute('data-state','idle',timeout=30000)
            assert pages['player'].evaluate('diceSimulations.length')==player_count
            assert pages['player'].evaluate('receivedRolls.length')==3
            cases.append('Private rolls remain restricted to their original audience')
            gm.reload()
            gm.wait_for_function('!!window.gravewrightRealtime && !!window.gravewrightMaps?.board')
            expect(gm.locator('.gw3d-layer')).to_have_count(1)
            gm.wait_for_timeout(2100)
            assert gm.evaluate('diceSimulations.length')==0
            cases.append('Reloading history never replays dice')
            assert not errors, errors
        except Exception:
            for role, page in pages.items():
                print(role, page.evaluate("({rolls:receivedRolls.length,simulations:diceSimulations.map(d=>d.length),state:document.querySelector('.gw3d-layer')?.dataset.state,chat:document.querySelector('#chat-log')?.textContent?.slice(-500)})"), errors, flush=True)
            raise
        finally:
            browser.close()
    return {'passed':True,'cases':cases,'pageErrors':errors}


if __name__=='__main__':
    harness.check_browser=check_browser
    harness.main()
