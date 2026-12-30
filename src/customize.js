// AGPL-3.0-only. The personal look of the dice: colors, font and a preview.
import {DiceRenderer} from './renderer.js';
import {preferences,FONTS} from './notation.js';
const FIELDS=[['diceColor','appearance.dice_color'],['textColor','appearance.text_color'],['font','appearance.font']];
const make=(tag,className)=>{const node=document.createElement(tag);if(className)node.className=className;return node;};
export function customization({api,style,physics,appearance}) {
 let view;
 return ()=>{
  if(view?.isOpen)return;
  let saving=false;
  view=api.screen.modal({title:api.t('customize.title'),width:610,canClose:()=>!saving,render(root,window) {
   const draft={...appearance.value},labels=[],form=make('form'),preview=make('div','gw3d-preview'),notice=make('p','gw3d-notice');
   let renderer,generation=0,timer,noticeKey='';
   const label=(node,key)=>{labels.push([node,key]);return node;};
   const showNotice=key=>{noticeKey=key;notice.textContent=key?api.t(key):'';};
   root.classList.add('gw3d-customize');root.setAttribute('translate','no');preview.setAttribute('role','img');notice.role='status';
   form.append(preview);
   async function render() {
    const current=++generation;
    try {
     renderer??=new DiceRenderer(preview,{height:5});renderer.size();
     const dice=[{sides:20,value:20},{sides:6,value:6}],result=await physics.simulate(dice,renderer.width*.8,renderer.height*.65);
     if(current!==generation)return;
     renderer.set(dice,result.landing,draft);
     const frame=[...result.frames.at(-1)];frame[0]=-1.4;frame[2]=0;frame[7]=1.4;frame[9]=0;renderer.frame(frame);
    } catch {if(current===generation)showNotice('status.preview_unavailable');}
   }
   for(const [key,text] of FIELDS) {
    const row=make('label'),input=make(key==='font'?'select':'input');input.name=key;
    if(key==='font')for(const [id,name] of Object.entries(FONTS))input.add(new Option(name,id));else input.type='color';
    input.value=draft[key];
    input.addEventListener('input',()=>{draft[key]=input.value;clearTimeout(timer);timer=setTimeout(render,120);});
    row.append(label(make('span'),text),input);form.append(row);
   }
   const actions=make('footer'),cancel=label(make('button'),'actions.cancel'),save=label(make('button'),'actions.save');
   cancel.type='button';cancel.onclick=()=>window.close();save.type='submit';actions.append(cancel,save);form.append(notice,actions);
   const credits=make('p','gw3d-credits');credits.append('Based on Dice So Nice · Simone & JDW · AGPLv3 · No warranty. ');
   for(const [url,text] of [['https://github.com/Gravewright/Gravewright-3D-Dice','links.source'],[api.assets.url('LICENSE.md'),'links.license']]) {
    const link=label(make('a'),text);link.href=url;link.target='_blank';link.rel='noopener noreferrer';credits.append(link,' ');
   }
   form.onsubmit=async event=>{
    event.preventDefault();if(saving)return;
    saving=save.disabled=true;let done=false;
    try {
     const value=preferences(draft);
     appearance.saved=await api.storage.user.set('appearance',value,{expectedRevision:appearance.saved?.revision??null});
     appearance.value=value;done=true;
    } catch(error) {
     if(api.signal.aborted)return;
     if(error.code!=='conflict')showNotice('status.save_failed');
     else try {appearance.saved=await api.storage.user.get('appearance');showNotice('status.conflict');} catch {showNotice('status.save_failed');}
    } finally {saving=save.disabled=false;}
    if(done)void window.close();
   };
   const texts=()=>{
    root.lang=api.i18n.locale;window.update({title:api.t('customize.title')});
    for(const [node,key] of labels)node.textContent=api.t(key);
    preview.setAttribute('aria-label',api.t('appearance.preview'));if(noticeKey)showNotice(noticeKey);
   };
   root.append(form,credits);texts();
   const language=api.i18n.onChange(texts);
   void render();
   return ()=>{generation++;clearTimeout(timer);language?.();renderer?.dispose();};
  }}).style(style);
 };
}
