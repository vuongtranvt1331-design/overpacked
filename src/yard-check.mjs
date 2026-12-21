// Movement and escape tests, plus both directions of a pane in a narrow opening.
import assert from 'node:assert/strict';
import {makeSim} from './sim.mjs';
import {inTerritory} from './wildlife.mjs';
let r,checks=0;
globalThis.overpackedLevel=level=>r=level;
const area=[[1,-2,5,2]];
for(const kind of ['dog','cat']){
 const start=(x=1.65,duo=false)=>makeSim({
  spawn:[x,0],truck:{},pet:{kind,x:3.3,z:0,zone:area},cargo:[['box',-5,-4]]},{duo});
 const outside=start(.99);outside.act('slap');outside.step(3);
 assert.equal(outside.pet.mode,'idle');assert.equal(outside.stats.petBumps,undefined);
 const run=start(),[p]=run.players;
 run.act('slap');run.step(.24);
 assert.equal(run.pet.mode,'warn');assert.equal(run.pet.x,3.3);
 run.step(.40);assert.equal(run.pet.mode,'chase');
 run.step(.28,[[-1,0]]);assert.ok(p.x<1&&run.pet.prey===-1);
 for(let i=0;i<75;i++){run.step(1/30);assert.ok(inTerritory(run.pet,run.pet.x,run.pet.z))}
 assert.equal(run.pet.mode,'idle');assert.ok(!run.stats.petBumps);
 const duo=start(1.65,true);duo.players[1].x=.02;duo.act('slap');duo.step(.22);
 assert.equal(duo.pet.prey,0);duo.players[0].x=.9;duo.players[1].x=2.2;duo.players[1].z=.08;duo.step(1/60);
 assert.equal(duo.pet.prey,1);assert.equal(duo.pet.mode,'warn');
 duo.step(.74);assert.equal(duo.stats.petBumps,1);assert.ok(duo.players[1].slow>0&&!duo.players[0].slow);
 const q=duo.players[1],z=q.z;duo.step(.18,[[0,0],[0,1]]);
 assert.ok(q.z-z>.17&&q.z-z<.52,'slow should permit running at reduced speed');
 duo.step(1.8);assert.equal(q.slow,0);
 const jump=start(2.37);jump.act('slap');jump.step(.39);jump.act('jump');jump.step(.39);
 assert(!jump.stats.petBumps&&jump.pet.rest>0);
 checks+=5
}
for(const id of [2,5,8]){
 await import('./levels/'+String(id).padStart(2,'0')+'.js');
 const s=makeSim(r),a=s.pet;
 assert(a.house&&inTerritory(a,a.x,a.z)&&!s.bump(a,a.x,a.z));
 assert.ok(!inTerritory(a,s.players[0].x,s.players[0].z));
 assert.ok(inTerritory(a,s.truck.x-s.truck.hx-.7,s.truck.z));
 const player=s.players[0];
 s.act('slap');s.step(2);assert.equal(a.mode,'idle');
 const pos=id===2?[2.4,1.4]:id===5?[3.4,-3.35]:[1.94,-3.78];
 assert.ok(!s.bump(player,...pos));[player.x,player.z]=pos;
 s.step(.11);assert.equal(a.mode,'warn');s.step(1.45);assert.ok(player.slow>0);
 [player.x,player.z]=r.spawn;
 for(let i=0;i<120;i++){s.step(1/30);assert.ok(inTerritory(a,a.x,a.z))}
 assert.equal(a.mode,'idle');assert.equal(player.slow,0);checks+=3
}
delete globalThis.overpackedLevel;
for(const dir of [-1,1]){
 const s=makeSim({truck:{},spawn:[-2.13*dir,0],fixtures:[['glass',0,0,.28,1.62,1]],cargo:[['box',-1.1*dir,0],['bag',-1.1*dir,3]]});
 const p=s.players[0];s.act('grab');s.act('throw');s.step(1.45);
 assert(s.fixtures[0].broken&&s.pieces[0].x*dir>2);
 s.step(.65,[[dir,0]]);assert(p.x*dir<-.49);
 p.x=-2.13*dir;s.pieces[1].z=0;s.act('grab');s.act('throw');s.step(1.36);
 assert(s.pieces[1].x*dir>1);assert.equal(s.stats.devices,1);checks+=3
}
console.log('Passed',checks,'yard, jump, handoff, window and speed checks');



