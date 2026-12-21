import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {contract,tiers,win,nextTier,bestAt} from './rounds.mjs';
import {makeSim} from './sim.mjs';
import {checkpoint,restore,validCheckpoint} from './history.mjs';
import {snapshot,mirror} from './mirror.mjs';
const index=JSON.parse(readFileSync(new URL('./index-levels.json',import.meta.url)));
const levels=[];
globalThis.overpackedLevel=r=>levels.push(r);
for(let i=1;i<=10;i++)await import('./levels/'+String(i).padStart(2,'0')+'.js');
delete globalThis.overpackedLevel;
let runs=0;
for(const base of levels)for(const duo of [false,true]){
 const original=JSON.stringify(base);
 let n=0,time=0;
 for(const tier of tiers){
  const r=contract(base,tier,duo),preview=contract(index[base.id-1],tier,duo);
  const s=makeSim(r,{duo});
  const tag='House '+r.id+' tier '+tier+' '+(duo?'2P':'1P');
  assert.deepEqual(s.required.map(o=>o.id),preview.items,tag);
  assert.equal(s.par,Math.ceil(preview.par),tag);
  assert.equal(makeSim(r,{duo,assist:true}).par,Math.ceil(preview.par*1.65),tag);
  assert(s.required.length>n&&s.par>time,tag);
  assert.deepEqual(r.truck,contract(base,1,duo).truck,tag+' truck size must not grow');
  if(tier===3)assert(s.required.reduce((sum,b)=>sum+4*b.rx*b.rz,0)>(s.truck.front-s.truck.rear)*(2*s.truck.hz-.13),tag+' must require vertical packing');
  assert.equal(s.optional.length,3);assert(s.optional.every(o=>o.id==='fragile'));
  if(!duo)assert(!s.pieces.some(o=>o.large),tag);
  if(tier===1)assert.equal(s.par,makeSim(base,{duo}).par);
  if(base.id===1){
   assert.equal(s.required.length,[null,duo?7:6,15,30][tier]);
   assert.equal(s.par,[null,duo?111:100,240,480][tier]);
   assert.equal(s.fixtures.some(o=>o.id==='bbq'),tier===1);
   assert.equal(s.required.some(o=>o.id==='bbq'),tier>1)
  }
  if(base.id>1&&tier>1)assert.equal(s.required.length,n+8);
  n=s.required.length;time=s.par;
  s.act('jump');s.step(.15);
  assert(!s.count&&!s.sent&&!s.extras);
  if(duo){
   const data=checkpoint(s);assert(validCheckpoint(data,r),tag);
   assert(!validCheckpoint({...data,tier:tier===3?2:tier+1},r));
   assert(!validCheckpoint({...data,readyAt:1},r));
   const resumed=makeSim(r,{duo});assert(restore(resumed,data),tag);
   assert.equal(resumed.route.tier,tier);
   const guest=makeSim(r,{duo});mirror(guest,snapshot(s,[]),()=>{});
   assert.deepEqual(guest.rating(),s.rating())
  }
  assert.equal(JSON.stringify(base),original);runs++
 }
}
// Check optional credit and explicit dispatch without staging a navigation bot.
// Use actual bay contacts. Each test starts with one required carton and three vases.
function delivery(vases=0,thrown=0){
 const s=makeSim({id:1,tier:1,spawn:[0,0],par:30,truck:{},side:3,bonus:'throwTwo',
   cargo:[['box',-3,0],['fragile',-5,-3],['fragile',-5,0],['fragile',-5,3]]});
 s.started=true;
 for(const [i,o] of s.pieces.slice(0,vases+1).entries()){
   Object.assign(o,{x:9,z:(i-1.5)*.76,y:s.truck.deck,inBay:true,soft:true})
 }
 s.step(1);
 if(thrown){s.stats.thrown=2;s.required[0].wasThrown=true;s.step(.1)}
 assert.equal(s.sent,1);assert.equal(s.extras,vases);assert(s.readyAt);
 return s
}
for(const [n,t,stars] of [[0,0,3],[2,0,3],[3,0,4],[0,1,4],[3,1,5]]){
 const s=delivery(n,t);assert.equal(s.finished,stars===5);
 const time=s.jobTime;s.step(1);assert.equal(s.jobTime,time);
 s.closeJob();assert(s.finished);assert.equal(s.rating().filter(Boolean).length,stars)
}
// Real grabs and throws. One settled item is the support. No aiming snap,
// no scripted landing and no fixed parking slots.
for(const base of levels){
 const truck=contract(base,1,false).truck,z=truck.z,front=truck.x+truck.cols*.82-.07,x=front-4.6;
 const pair=()=>makeSim({spawn:[x-1,z],stackThrow:true,truck,cargo:[['bag',front-.48,z],['box',x,z]]});
 const s=pair(),[bag,box]=s.pieces;
 Object.assign(bag,{inBay:true,y:s.truck.deck,soft:true});s.started=true;s.step(1);
 s.act('grip');assert.equal(s.players[0].hold,box);s.act('throw');s.step(.14);
 assert(!s.finished&&!s.stacked);s.step(3);
 assert(s.finished&&s.stacked&&box.wasThrown&&box.y>bag.y);
 for(const raised of [false,true]){
  const flat=pair();
  const [a,b]=flat.pieces;
  Object.assign(a,{inBay:true,y:flat.truck.deck,soft:true});
  Object.assign(b,{inBay:true,x:raised?a.x:a.x-1,y:flat.truck.deck+(raised?a.height:0),soft:true});
  flat.started=true;flat.step(1);flat.closeJob();
  assert.equal(flat.sent,2);assert(!flat.finished&&!flat.stacked,'Flat or hand-placed cargo bypassed the throw')
 }
}
const noMain=makeSim(contract(levels[0]));noMain.closeJob();assert(!noMain.finished);
const old={stars:4,time:70};assert.equal(nextTier(),1);assert.equal(nextTier(old),2);
let record=win(old,2,3,92);assert.equal(nextTier(record),3);
record=win(record,3,5,201);record=win(record,2,2,88);
assert.deepEqual(bestAt(record,1),old);assert.deepEqual(bestAt(record,2),{stars:3,time:88});
assert.deepEqual(bestAt(record,3),{stars:5,time:201});assert.equal(record.stars,5);assert.equal(nextTier(record),3);
console.log(runs+' contracts, co-op restores, optional deliveries, 3/4/5 stars and legacy progression passed.');

