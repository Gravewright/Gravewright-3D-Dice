// AGPL-3.0-only. Asks the physics worker for one simulation at a time per request.
export function createPhysics(api) {
 const pending=new Map(),worker=new Worker(api.assets.url('physics-worker.js'));
 const settle=(id,finish)=>{const request=pending.get(id);if(!request)return;pending.delete(id);clearTimeout(request.timer);finish(request);};
 worker.onmessage=({data})=>settle(data.id,({resolve,reject})=>data.error?reject(new Error(data.error)):resolve(data.result));
 worker.onerror=()=>{for(const id of [...pending.keys()])settle(id,({reject})=>reject(new Error('Dice physics worker failed')));};
 api.onStop(()=>{worker.terminate();for(const id of [...pending.keys()])settle(id,({reject})=>reject(new Error('Module deactivated')));});
 return {simulate:(dice,width,height)=>new Promise((resolve,reject)=>{
  const id=crypto.getRandomValues(new Uint32Array(2)).join('-');
  const timer=setTimeout(()=>settle(id,()=>reject(new Error('Dice simulation timed out'))),20000);
  pending.set(id,{resolve,reject,timer});
  worker.postMessage({id,dice,width:Math.min(width,40),height,seed:crypto.getRandomValues(new Uint32Array(1))[0]});
 })};
}
