// AGPL-3.0-only. The dice over the table: one roll at a time, in the order of the chat.
import {DiceRenderer} from './renderer.js';
export function createStage({api,style,physics,appearance}) {
 const layer=document.createElement('div'),stage=document.createElement('div'),caption=document.createElement('p'),queue=[];
 layer.className='gw3d-layer';layer.hidden=true;layer.setAttribute('translate','no');
 stage.className='gw3d-stage';caption.className='gw3d-caption';caption.role='status';
 layer.append(stage,caption);document.body.append(layer);style.applyTo(layer);
 let view,running=false,audio,lastSound=0,raf,timer,release;
 const stopped=()=>api.signal.aborted;
 document.addEventListener('pointerdown',()=>{
  if(!audio){try{audio=new AudioContext();}catch{return;}}
  if(audio.state==='suspended')void audio.resume();
 },{signal:api.signal});
 api.onStop(()=>{cancelAnimationFrame(raf);clearTimeout(timer);release?.();view?.dispose();void audio?.close();layer.remove();});

 async function drain() {
  if(running)return;running=true;
  try {
   while(queue.length&&!stopped()) {
    const {message,dice}=queue.shift();layer.hidden=false;
    view??=new DiceRenderer(stage);view.size();
    caption.textContent=[message.author?.name,message.roll.label||message.roll.expression].filter(Boolean).join(' · ');
    const result=await physics.simulate(dice,view.width*.88,view.height*.82);
    if(stopped())return;
    view.set(dice,result.landing,appearance.value);layer.dataset.state='rolling';
    await replay(result);
    if(stopped())return;
    layer.dataset.state='settled';layer.dataset.values=JSON.stringify(dice.map(die=>die.value));
    await new Promise(resolve=>{release=resolve;timer=setTimeout(resolve,1800);});
   }
  } catch(error) {if(!stopped())console.error('Gravewright 3D Dice:',error);}
  finally {running=false;if(!stopped()){layer.hidden=true;layer.dataset.state='idle';view?.clear();}}
 }
 function replay({frames,impacts}) {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){view.frame(frames.at(-1));return Promise.resolve();}
  return new Promise(resolve=>{
   release=resolve;let start,impact=0;
   const tick=time=>{
    if(stopped())return;
    start??=time;const frame=Math.min(Math.floor((time-start)/1000*60),frames.length-1);
    view.frame(frames[frame]);
    while(impact<impacts.length&&impacts[impact][0]<=frame){const hit=impacts[impact++];if(frame-hit[0]<4)sound(hit[1]);}
    if(frame===frames.length-1)resolve();else raf=requestAnimationFrame(tick);
   };
   raf=requestAnimationFrame(tick);
  });
 }
 function sound(speed) {
  if(audio?.state!=='running'||audio.currentTime-lastSound<.045)return;
  const time=audio.currentTime,oscillator=audio.createOscillator(),gain=audio.createGain();lastSound=time;
  oscillator.type='triangle';oscillator.frequency.setValueAtTime(130+Math.random()*200,time);
  gain.gain.setValueAtTime(Math.min(speed/800,.045),time);gain.gain.exponentialRampToValueAtTime(.0001,time+.055);
  oscillator.connect(gain).connect(audio.destination);oscillator.start(time);oscillator.stop(time+.06);
  oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
 }
 return {throwDice(message,dice){queue.push({message,dice});void drain();}};
}
