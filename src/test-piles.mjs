// Stress test, deterministic release positions in a clear yard.
// Shallow contact slop is allowed up to 1.1 mm.
import assert from 'node:assert/strict';
import {makeSim,overlaps} from './sim.mjs'
let r=9122125;const rand=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/2**32);
const ids=['box','tv','suitcase','plant','bag','stove','chair','washer','cabinet','bench'];
let shots=0,max=0,stuck=0;
// Bring three separate boxes up the ramp by hand. Staging only sets the
// starting lane for each approach. No box is assigned a loaded position.
{
 const s=makeSim({truck:{},spawn:[3,0],cargo:[['box',4,0],['box',-3,4],['box',-6,4],['bag',-8,-4]]});
 const p=s.players[0],t=s.truck;
 for(let i=0;i<3;i++){
  const o=s.pieces[i];
  Object.assign(p,{x:3,z:0});Object.assign(o,{x:4,z:0});
  s.act('grip');assert.equal(p.hold,o);
  assert(!s.canPlace());s.step(1.38,[[1,0]]);s.step(.6);
  const place=s.placement(),{x,z}=o;
  assert(place&&s.canPlace(),'Could not lift box '+i+' over the previous support');
  assert(Math.abs(place.x-x)<.00001&&Math.abs(place.z-z)<.00001);
  assert(Math.abs(place.y-t.deck-i*o.height)<.00001);
  s.act('ungrip');assert.equal(s.count,i);
  s.step(.82);assert.equal(s.count,i+1);
  assert(o.delivered&&o.loaded&&Math.abs(o.x-x)<.0001&&Math.abs(o.z-z)<.0001);
  assert(Math.abs(o.y-place.y)<.00001);
  assert.equal(s.retrievable(),o,'Only the uppermost parcel may be retrieved')
 }
 const top=s.pieces[2],{x,z}=top;
 s.act('grip');assert.equal(p.hold,top);assert.equal(s.count,2);
 assert(Math.abs(top.x-x)<.00001&&Math.abs(top.z-z)<.00001);
 s.act('ungrip');s.step(.76);assert.equal(s.count,3);assert.equal(s.stats.throws,0)
}
for(let n=0;n<36;n++){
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
   const x=3.3+rand()*2.86,z=(rand()-.5)*2.87;
   if(s.bump(o,x,z))continue;
   o.plug=null;Object.assign(o,{x,z,y:.58,vx:5.1,vz:rand()*2-1,vy:8.1,shot:true,target:{launchers:[]},loose:true});
   shots++;for(let i=0;i<125;i++){s.step(1/100);audit()}
 }
 s.step(5);audit();stuck+=s.pieces.filter(o=>o.inBay&&!o.delivered).length
}
console.log({shots,maxPenetrationMetres:max,stuck});assert.equal(stuck,0);assert(shots>500)
