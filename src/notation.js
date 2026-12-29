// AGPL-3.0-only. Adapt Gravewright's authoritative dice facts, not expressions/RNG.
import {SUPPORTED} from './geometry.js';
export const DISPLAY_LIMIT = 10;
export const EXPLOSION_DISPLAY_LIMIT = 15;
// Six results of 4d6 keep the highest three are the ability scores of a new
// character: the chat lists them and no dice are thrown.
const abilityScores=roll=>roll.batch?.length===6&&roll.expression==='4d6kh3';
export function notation(message) {
 const roll=message?.roll;if(!roll||abilityScores(roll))return [];
 const results=roll.batch?.map(b=>b.result) ?? [roll.result],ordinary=[],explosions=[];
 const append=(dice,exploded)=>{
  const target=exploded?explosions:ordinary,limit=exploded?EXPLOSION_DISPLAY_LIMIT:DISPLAY_LIMIT;
  // A percentile result is an inseparable pair of physical d10s.
  if(target.length+dice.length<=limit)target.push(...dice);
 };
 for(const result of results) for(const pool of result?.rolls ?? []) {
  const initial=pool.plan?.initial;
  for(const fact of pool.facts ?? []) {
   const definition=initial?.definition?.dice?.find(d=>d.id===fact.dieId);
   const labels=definition?.faces?.map(f=>f.value);
   const sides=initial?.sides ?? labels?.length;
   const discarded=pool.selection?.[fact.id]==='discarded';
   const exploded=fact.cause?.kind==='explode';
   if(sides===100) {
    append([{sides:10,value:Math.floor((Number(fact.face)%100)/10)*10,labels:[10,20,30,40,50,60,70,80,90,0],percentile:true,discarded},
     {sides:10,value:Number(fact.face)%10,labels:[1,2,3,4,5,6,7,8,9,0],discarded}],exploded);
   } else if(SUPPORTED.includes(sides))append([{sides,value:fact.face,labels,discarded}],exploded);
  }
 }
 // Reserve the ordinary budget first, across every pool and repeated result.
 // Extra slots are exclusively for actual explosion facts, never later batches.
 const out=[...ordinary];
 for(let i=0;i<explosions.length;i++) {
  const size=explosions[i].percentile?2:1;
  if(out.length+size<=EXPLOSION_DISPLAY_LIMIT)out.push(...explosions.slice(i,i+size));
  i+=size-1;
 }
 return out;
}
export const DEFAULTS=Object.freeze({diceColor:'#b99754',textColor:'#171b20',font:'atkinsonhyperlegible'});
export const FONTS=Object.freeze({atkinsonhyperlegible:'Atkinson Hyperlegible',notosans:'Noto Sans',notoserif:'Noto Serif',ibmplexmono:'IBM Plex Mono',montserrat:'Montserrat'});
export function preferences(value) {
 const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 return {diceColor:color(value?.diceColor)?value.diceColor:DEFAULTS.diceColor,textColor:color(value?.textColor)?value.textColor:DEFAULTS.textColor,font:Object.hasOwn(FONTS,value?.font)?value.font:DEFAULTS.font};
}
