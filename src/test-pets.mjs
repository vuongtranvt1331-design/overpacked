import assert from 'node:assert/strict';
import {makeSim} from './sim.mjs';
import {inTerritory} from './wildlife.mjs';

function tick(s){
 const a=s.pet,x=a.x,z=a.z;
 const nearby=s.devices.filter(d=>d.type==='bumper'&&Math.abs(d.x-x)<d.hx+.65&&Math.abs(d.z-z)<d.hz+.65)
  .map(d=>[d,d.x,d.z]);
 s.step(1/30);
 const push=nearby.reduce((sum,[d,u,v])=>sum+Math.hypot(d.x-u,d.z-v),0);
 assert.ok(Math.hypot(a.x-x,a.z-z)<=3.73/30+push,'Pet skipped a step');
 assert.ok(inTerritory(a,a.x,a.z)&&!s.bump(a,a.x,a.z),'Pet crossed the house or a solid obstacle');
 assert.ok(Math.abs(a.y-s.ground(a.x,a.z))<.001,'Pet missed ramp elevation')
}
let route,checked=0;
globalThis.overpackedLevel=r=>route=r;
for(const id of [2,5,8]){
 await import('./levels/'+String(id).padStart(2,'0')+'.js');
 const targets=[[12,6],[12,-6],[-4,8.53],[id===8?-2.4:-4,-8.51],[10.4,route.truck.z]];
 for(const [x,z] of targets){
  const s=makeSim(route),a=s.pet,p=s.players[0];
  assert.ok(!s.bump(p,x,z));
  [p.x,p.z]=[x,z];s.act('slap');
  tick(s);assert.equal(a.mode,'warn');
  for(let i=0;i<420&&!s.stats.petBumps;i++){tick(s);assert.equal(a.prey,0)}
  assert.equal(s.stats.petBumps,1,id+' missed '+[x,z]);assert.ok(p.slow>0);
  if(x===10.4)assert.ok(a.y>.62);
  for(let i=0;i<61;i++)tick(s);
  assert.equal(p.slow,0);assert.equal(s.stats.petBumps,1);
  [p.x,p.z]=route.spawn;
  for(let i=0;i<420&&a.mode!=='idle';i++)tick(s);
  assert.equal(a.mode,'idle');assert.ok(Math.hypot(a.x-a.homeX,a.z-a.homeZ)<.05);
  checked++
 }
}
delete globalThis.overpackedLevel;
// A long run around a fenced corner must not expire after the old 5.4 s.
const route2={spawn:[-10,0],house:[-5,0,8,9],truck:{x:9.8,z:0,cols:3,rows:2},
 pet:{kind:'dog',x:10,z:8},cargo:[['box',-4,0]],walls:[[1,4,1,13]]};
const s=makeSim(route2,{duo:true}),[p,q]=s.players;
[q.x,q.z]=[-5,1];s.act('slap');
for(let i=0;i<183;i++)tick(s);
assert.equal(s.pet.mode,'chase');assert.equal(s.pet.prey,0);
[p.x,p.z]=[-6,0];[q.x,q.z]=[11,7];
tick(s);assert.equal(s.pet.prey,1);
for(let i=0;i<500&&!s.stats.petBumps;i++)tick(s);
assert.equal(s.stats.petBumps,1);assert.ok(q.slow>0&&!p.slow);
for(let i=0;i<250&&s.stats.petBumps===1;i++)tick(s);
assert.equal(s.stats.petBumps,2,'Did not resume the chase after cooldown');
console.log('Passed',checked,'outdoor return trips, persistent chase, handoff, cooldown and re-engagement');
