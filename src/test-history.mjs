// Exercise the same JSON transfer used for either device's resume card.
import assert from 'node:assert/strict';
import {makeSim} from './sim.mjs';
import {checkpoint,restore,validCheckpoint,loadHistory,saveCheckpoint,clearCheckpoint,recordWin} from './history.mjs';
const game=r=>makeSim(r,{duo:true});
const copy=d=>JSON.parse(JSON.stringify(d));
const skins=['ppa','tbv'];
let r,tape,restores=0,peak=0;
globalThis.overpackedLevel=x=>r=x;
globalThis.overpackedTour=x=>tape=x;
await import('./tour.js');
const levels=[];
for(let i=1;i<=10;i++){
 await import('./levels/'+String(i).padStart(2,'0')+'.js');levels.push(r)
}
delete globalThis.overpackedLevel;
delete globalThis.overpackedTour;
function compare(original){
 const d=copy(checkpoint(original,skins));
 assert.ok(validCheckpoint(d)&&validCheckpoint(d,original.route));
 assert.equal(d.id,original.route.id);assert.ok(d.savedAt>0);
 const restored=game(original.route);
 assert.ok(restore(restored,d),'Unable to reload t='+d.elapsed);
 assert.equal(restored.count,original.count);assert.equal(restored.elapsed,original.elapsed);
 assert.deepEqual(restored.stats.order,original.stats.order);
 assert.ok(!restored.swing);
 for(const p of restored.players){
  const src=original.players[p.i];
  assert.deepEqual([p.x,p.z,p.yaw],[src.x,src.z,src.yaw]);
  assert.ok(!p.hold&&!p.turning&&!p.hug&&!p.reaching&&!p.air&&p.aim==null);
 }
 for(const o of restored.pieces){
  const src=original.pieces[o.i];
  assert.equal(src.rot,o.rot);
  assert.equal(src.delivered,o.delivered);
  assert.ok(!o.owner&&!o.mate&&!o.target&&!o.pending&&!o.shot);
  if(src.owner&&!o.inBay)assert.equal(o.y,restored.ground(o.x,o.z));
  if(src.plug)assert.equal(o.plug.state==='released',src.plug.state==='released')
 }
 assert.ok(!restore(restored,d),'Cannot overwrite a live scene');
 restored.step(.1);
 assert.ok(restored.players.every(p=>!p.hold));
 peak=Math.max(peak,JSON.stringify(d).length);restores++;return d
}
for(const route of levels){
 const s=game(route);assert.equal(checkpoint(s),null);
 s.step(.18,[[1,0]]);const d=compare(s);
 assert.ok(!validCheckpoint(d,levels[route.id%10]));
 if(s.pet){
  const p=s.players[0];p.x=11;p.z=-6;s.step(.92);
  assert.ok(s.pet.running);const d=compare(s),loaded=game(route);restore(loaded,d);
  assert.equal(loaded.pet.x,s.pet.x);assert.equal(loaded.pet.z,s.pet.z)
 }
}
const demo=game(levels[0]);
let caughtSwing=false,caughtFlight=false,caughtHug=false;
for(const [i,[x,z,a,u,v,b]] of tape.entries()){
 if(a)demo.act(a,0);if(b)demo.act(b,1);
 demo.step(1/30,[[x,z],[u,v]]);
 if(!demo.started||!(a||b||i%4===0))continue;
 compare(demo);caughtSwing||=!!demo.swing?.active;
 caughtFlight||=demo.pieces.some(o=>o.shot);caughtHug||=demo.players.some(p=>p.hug)
}
assert.ok(caughtFlight&&caughtSwing&&caughtHug);
assert.equal(demo.count,2);
const saved=compare(demo);
const room={id:4,spawn:[1,0],truck:{},cargo:[['tv',2,0],['fragile',-2,0]],fixtures:[['glass',4,0,.22,2,1],['planter',-2,2,1,1,0]]};
const damage=game(room);
damage.act('grab');damage.act('throw');damage.step(1.5);
assert.equal(damage.pieces[0].plug.state,'released');assert.ok(damage.fixtures[0].broken);
damage.pieces[1].strikes=2;
damage.fixtures[1].broken=damage.fixtures[1].open=true;
const changed=compare(damage),again=game(room);
assert.ok(restore(again,changed));
assert.equal(again.pieces[1].strikes,2);
assert.ok(again.fixtures[0].broken&&!again.fixtures[0].open&&again.fixtures[1].open);
assert.ok(!again.walls.includes(again.fixtures[1]));

for(const mutate of [
 d=>d.id=2,d=>d.skins[0]='other',d=>d.elapsed=Infinity,d=>d.count++,
 d=>d.players[1][0]=NaN,d=>d.players[0].push(1),d=>d.pieces[0][0]='bag',
 d=>d.pieces[1][1]=1e12,d=>d.pieces.pop(),d=>d.broken=[399],d=>d.action='grab',
 d=>{d.players[1]=d.players[0].slice()},d=>d.players[0][0]=13.8
]){
 const d=copy(saved);mutate(d);
 const target=game(levels[0]);assert.equal(restore(target,d),false);
 assert.equal(target.elapsed,0);assert.ok(!target.started&&!target.count);
 assert.ok(target.pieces.every(o=>!o.delivered))
}
assert.equal(validCheckpoint(null),false);
assert.equal(validCheckpoint(saved,{...levels[0],walls:[]}),false);

// Independent stores, identical checkpoint, different past bests.
const devices=[new Map(),new Map()];let local;
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v)
}});
for(const store of devices){
 local=store;
 assert.equal(loadHistory().resume,null);assert.equal(loadHistory().unlocked,1);
 assert.ok(saveCheckpoint(copy(saved)));assert.equal(saveCheckpoint(null),false);
 assert.deepEqual(loadHistory().resume,saved);assert.ok(restore(game(levels[0]),loadHistory().resume));
 recordWin(3,4,75);recordWin(3,2,60);
 const h=loadHistory();assert.equal(h.unlocked,4);assert.deepEqual(h.best[3],{stars:4,time:60});
 assert.equal(h.resume.id,1);assert.equal(recordWin(1,3,52).resume,null);
 assert.ok(saveCheckpoint(changed)&&clearCheckpoint());assert.equal(loadHistory().resume,null)
}
local.set([...local.keys()][0],'{invalid');
assert.deepEqual(loadHistory(),{resume:null,best:{},unlocked:1});
assert.ok(peak<16000);
console.log('Co-op checkpoint tests passed',{restores,largestBytes:peak,levels:levels.length,stores:devices.length});
