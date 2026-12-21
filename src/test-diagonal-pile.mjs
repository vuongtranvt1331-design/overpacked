import {orient} from './footprint.mjs';
// Stress test, deterministic release positions in a clear yard.
// Shallow contact slop is allowed up to 1.1 mm.
import assert from 'node:assert/strict';
import {makeSim,overlaps} from './sim.mjs'
let r=9122125;const rand=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/2**32);
const ids=['box','tv','suitcase','plant','bag','stove','chair','washer','cabinet','bench'];
let shots=0,max=0,stuck=0;
// Cross two real footprints on the deck, then verify that the upper
// parcel can only be re-gripped locally. The ramp is not a remote pickup.
for(const sign of [-1,1]){
 const z=.39*sign;
 const s=makeSim({truck:{},spawn:[3,z],cargo:[['box',4,z],['bag',-6,4],['radio',-8,-3]]});
 const p=s.players[0],t=s.truck,[base,top]=s.pieces;
 const release=(o,seconds)=>{
  s.act('grip');assert(p.hold===o);
  s.act('turn');s.step(seconds);s.act('unturn');
  const yaw=o.rot;assert(Math.abs(yaw-seconds*Math.PI*.5)<1e-6);
  for(let i=0;i<210&&o.x<t.x-.64;i++)s.step(1/120,[[1,0]]);
  s.step(.52);
  const site=s.placement(0),{x,z}=o;
  assert(site&&Math.abs(site.x-x)+Math.abs(site.z-z)<.00001);
  s.act('ungrip');
  for(let k=0;k<100;k++){
   s.step(1/120);
   assert(Math.abs(o.x-x)+Math.abs(o.z-z)+Math.abs(o.rot-yaw)<.00001);
   if(o===top)assert(o.y>=base.y+base.height-.0001)
  }
  assert(o.loaded&&o.delivered&&Math.abs(site.y-o.y)<.0001)
 };
 release(base,.39);
 Object.assign(p,{x:3,z});Object.assign(top,{x:4,z});
 release(top,1.42);
 assert(overlaps(base,top)&&s.count===2&&s.retrievable()===top);
 s.step(.44,[[-1,0]]);s.step(.25);
 assert(p.x<t.x-t.hx&&s.ground(p.x,p.z)>0);
 assert(!s.retrievable()&&!s.near());
 s.act('grip');s.step(.2);s.act('ungrip');
 assert(!p.hold&&base.loaded&&top.loaded&&s.count===2)
}
for(let n=0;n<48;n++){
 let s=makeSim({truck:{},spawn:[-12,-9],cargo:Array.from({length:16},(_,i)=>[ids[Math.floor(rand()*ids.length)],-8+i%4*2,-8+Math.floor(i/4)*2.5])},{duo:true});
 s.act('jump');
 function audit(){
  const ps=s.pieces.filter(a=>a.inBay||a.x>2);
  for(const a of ps)for(const b of ps)if(a.i<b.i&&overlaps(a,b)){
    const d=Math.min(a.hx+b.hx-Math.abs(a.x-b.x),a.hz+b.hz-Math.abs(a.z-b.z),a.y+a.height-b.y,b.y+b.height-a.y);
    if(d>max)max=d;
    if(d>.0011){
     console.log('n',n,'at',s.elapsed,'depth',d);
     for(let o of [a,b])console.log(o.id,o.i,[o.x,o.y,o.z],[o.hx,o.height,o.hz],[o.vx,o.vy,o.vz],o.inBay);process.exit(1)
    }
  }
 }
 for(const o of s.pieces){
   orient(o,(n+o.i*2.43)*.471);const x=3.3+rand()*2.86,z=(rand()-.5)*2.87;
   if(s.bump(o,x,z))continue;
   o.plug=null;Object.assign(o,{x,z,y:.58,vx:5.1,vz:rand()*2-1,vy:8.1,shot:true,target:{launchers:[]},loose:true});
   shots++;for(let i=0;i<125;i++){s.step(1/100);audit()}
 }
 s.step(5);audit();stuck+=s.pieces.filter(o=>o.inBay&&!o.delivered).length
}
console.log({shots,maxPenetrationMetres:max,stuck});assert.equal(stuck,0);assert(shots>450)


