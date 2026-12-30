// Gravewright 3D Dice — AGPL-3.0-only; see LICENSE.md and THIRD_PARTY_NOTICES.md.
import {notation,preferences,FONTS} from './notation.js';
import {createPhysics} from './physics-client.js';
import {createStage} from './stage.js';
import {customization} from './customize.js';
import messages from './messages.js';

export default {
 async setup(api) {
  api.i18n.register(messages);
  // The file also declares the fonts of the dice, which the page loads when they are drawn.
  const style=api.styles.load('styles.css');
  await style.ready;
  await Promise.all(Object.keys(FONTS).map(id=>document.fonts.load(`600 64px "gw3d-${id}"`)));
  const saved=await api.storage.user.get('appearance');
  if(api.signal.aborted)return;
  const appearance={saved,value:preferences(saved?.value)};
  const physics=createPhysics(api),stage=createStage({api,style,physics,appearance});
  // Only new, already-authorized rolls arrive here: no history replay and no extra
  // socket. A private roll stays with its native audience.
  api.dice.onRoll(message=>{const dice=notation(message);if(dice.length)stage.throwDice(message,dice);});
  const customize=customization({api,style,physics,appearance});
  api.settings.addSection(root=>{
   const button=document.createElement('button');button.type='button';button.className='gw3d-open';button.onclick=customize;
   const label=()=>{button.textContent=api.t('customize.title');};label();
   root.setAttribute('translate','no');root.append(button);
   const language=api.i18n.onChange(label);
   return ()=>language?.();
  },{for:'everyone'}).style(style);
 }
};
