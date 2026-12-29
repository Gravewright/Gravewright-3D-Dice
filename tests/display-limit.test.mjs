import test from 'node:test';
import assert from 'node:assert/strict';
import {notation} from '../src/notation.js';

function pool(count, sides=6, generated=0, cause='explode') {
  const facts=Array.from({length:count+generated},(_,i)=>({
    id:`roll-${i}`,dieId:'notation-1',dieIndex:i%count,face:i%sides+1,
    cause:{kind:i<count?'initial':cause},
  }));
  return {plan:{initial:{sides,count}},facts,selection:{}};
}
const message=(...pools)=>({roll:{result:{rolls:pools}}});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};

test('99 authoritative dice animate only the first 10, preserving the full result',()=>{
 const original=freeze(message(pool(99))),before=JSON.stringify(original);
 const dice=notation(original);
 assert.equal(dice.length,10);
 assert.deepEqual(dice.map(d=>d.value),original.roll.result.rolls[0].facts.slice(0,10).map(f=>f.face));
 assert.equal(original.roll.result.rolls[0].facts.length,99);
 assert.equal(JSON.stringify(original),before);
});
test('ordinary rolls never use the explosion allowance, even when a modifier is present',()=>{
 const value=message(pool(99));value.roll.result.rolls[0].plan.operations=[{kind:'explode'}];
 assert.equal(notation(value).length,10);
});
test('actual explosions extend the total to 15 and reserve ordinary slots',()=>{
 const value=message(pool(99,6,99));
 const dice=notation(value);
 assert.equal(dice.length,15);
 assert.deepEqual(dice.slice(10).map(d=>d.value),value.roll.result.rolls[0].facts.slice(99,104).map(f=>f.face));
 assert.equal(notation(message(pool(1,6,30))).length,15);
 assert.equal(notation(message(pool(10,6,2))).length,12);
});
test('rerolls do not unlock extra physical dice',()=>{
 assert.equal(notation(message(pool(99,6,99,'reroll'))).length,10);
});
test('mixed pools and repeated results share one message budget',()=>{
 assert.equal(notation(message(pool(8),pool(8,20))).length,10);
 const value={roll:{batch:Array.from({length:99},()=>({result:{rolls:[pool(3)]}}))}};
 assert.equal(notation(value).length,10);
 value.roll.batch[98].result.rolls.push(pool(2,8,10));
 assert.equal(notation(value).length,15);
});
test('percentile pairs stay together and count as physical dice',()=>{
 assert.equal(notation(message(pool(99,100))).length,10);
 const dice=notation(message(pool(99,100,99)));
 assert.equal(dice.length,14);
 for(let i=0;i<dice.length;i+=2){assert.equal(dice[i].percentile,true);assert.equal(dice[i+1].sides,10);}
 assert.equal(notation(message(pool(9),pool(1,100))).length,9);
});
test('small, empty and unsupported pools retain existing behavior',()=>{
 assert.equal(notation(message(pool(2))).length,2);
 assert.deepEqual(notation({}),[]);
 assert.deepEqual(notation(message(pool(99,7))),[]);
});

test('physics produces finite transforms for the capped ordinary and exploding sets',async()=>{
 const {simulate}=await import('../src/physics.js');
 for(const [source,count] of [[pool(99),10],[pool(99,6,99),15]]) {
  const dice=notation(message(source)),result=simulate(dice,24,15,42);
  assert.equal(result.landing.length,count);
  assert.ok(result.frames.length>0);
  for(const frame of result.frames){assert.equal(frame.length,count*7);assert.ok(frame.every(Number.isFinite));}
 }
});
test('the six ability scores of a new character throw no dice; other repeated rolls do',()=>{
 const roll=(expression,times)=>({roll:{expression,result:{rolls:[pool(4)]},batch:Array.from({length:times},()=>({result:{rolls:[pool(4)]}}))}});
 assert.deepEqual(notation(roll('4d6kh3',6)),[]);
 assert.equal(notation(roll('4d6kh3',5)).length,10);assert.equal(notation(roll('4d6',6)).length,10);
 assert.equal(notation({roll:{expression:'4d6kh3',result:{rolls:[pool(4)]}}}).length,4);
});
