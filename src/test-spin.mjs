// Node regression suite for flight, oriented cargo contacts and WebRTC snapshots.
// Run with node test-spin.mjs. Only the initial room layouts are staged.
import assert from 'node:assert/strict';
import {makeSim} from './sim.mjs';
import {orient,overlaps} from './footprint.mjs';
import {mirror,snapshot} from './mirror.mjs';

const {PI,abs,max,min,hypot,sin,cos,atan2}=Math;
const truck={x:9.8,z:0,cols:3,rows:2},dt=1/120;
const delta=(b,a)=>atan2(sin(b-a),cos(b-a));
const near=(a,b,e=.0001)=>assert.ok(abs(a-b)<=e,a+' != '+b+' (tol '+e+')');
const pose=o=>[o.rot,o.pitch,o.roll],xyz=o=>[o.x,o.y,o.z];
const axisNames=['yaw','pitch','roll'];
let checks=0;
function room(cargo){
 // The last, distant box prevents an early win from freezing the physics.
 return {truck,spawn:[3.25,0],cargo:[...cargo,['bag',-7,6]]}
}
function check(s,where){
 const active=s.pieces.filter(o=>o.inBay);
 assert.equal(s.count,s.pieces.filter(o=>o.delivered).length,where+' inconsistent delivery count');
 for(const [i,a] of active.entries()){
  assert.ok(xyz(a).every(Number.isFinite)&&a.y>=s.truck.deck-.001,where+' invalid height');
  near(a.hx,abs(cos(a.rot))*a.rx+abs(sin(a.rot))*a.rz);
  near(a.hz,abs(sin(a.rot))*a.rx+abs(cos(a.rot))*a.rz);
  for(let j=0;j<i;j++){
   const b=active[j],depth=min(a.y+a.height,b.y+b.height)-max(a.y,b.y);
   if(depth>.0011)assert.ok(!overlaps(a,b),where+' interpenetration of '+a.id+' and '+b.id+' at t='+s.elapsed.toFixed(4))
  }
 }
}
function roundTrip(s,peer){
 mirror(peer,JSON.parse(JSON.stringify(snapshot(s,[]))),()=>{});
 for(const o of s.pieces){
  const other=peer.pieces[o.i];
  for(const field of ['x','y','z','rot','vx','vy','vz'])near(other[field],o[field],.000051);
  for(const field of ['pitch','roll','spin'])near(other[field]??0,o[field]??0,.000051);
  for(const field of ['inBay','delivered','shot'])assert.equal(other[field],o[field]);
  for(const field of ['hx','hz','cx','sx'])near(other[field],o[field],.00012)
 }
 checks++
}
function instantThrow(){
 const layout=room([['box',4.25,-.12]]);
 const s=makeSim(layout,{duo:true}),peer=makeSim(layout,{duo:true});
 const p=s.players[0],o=s.pieces[0];
 s.act('grip',0);assert.equal(p.hold,o);assert.ok(p.aim==null);
 const origin=[o.x,o.z],yaw=p.yaw;
 // A single press, with no preparation, launches along the current facing.
 s.act('throw',0);
 assert.ok(o.shot&&!p.hold&&!s.swing&&s.stats.throws===1);
 near(delta(atan2(o.vx,o.vz),yaw),0);near(p.throwFlash,.42);
 near(p.throwX,origin[0]);near(p.throwY,o.y);near(p.throwZ,origin[1]);
 const anchor=[p.throwX,p.throwY,p.throwZ];
 const inspect=remaining=>{
  roundTrip(s,peer);
  for(const hero of [p,peer.players[0]]){
   near(hero.throwFlash,remaining);
   near(delta(hero.throwYaw,yaw),0);
   [hero.throwX,hero.throwY,hero.throwZ].forEach((v,k)=>near(v,anchor[k]))
  }
 };
 inspect(.42);
 // Turning and moving the character cannot steer a detached box or its cue.
 s.step(.21,[[0,-1]]);assert.ok(abs(delta(p.yaw,yaw))>.5);
 assert.ok(hypot(o.x-anchor[0],o.z-anchor[2])>.8);inspect(.21);
 s.step(.20,[[0,-1]]);inspect(.01);
 s.step(.02);inspect(0);
 assert.equal(s.stats.throws,1);
}
function launch(id,angle,target=null){
 const heavy=id==='sofa',x=heavy?4.84:4.25,z=0;
 const layout=room([[id,x,z],...(target?[target]:[])]);
 const s=makeSim(layout,{duo:true}),peer=makeSim(layout,{duo:true});
 const [p,q]=s.players,o=s.pieces[0];
 if(heavy){
  orient(o,PI/2+angle);
  for(const [k,h] of [[1,p],[-1,q]])Object.assign(h,{x:x+1.50*k*cos(o.rot),z:z-1.50*k*sin(o.rot)})
 }else Object.assign(q,{x:-3,z:-3});
 if(target){
  const b=s.pieces[1];Object.assign(b,{inBay:true,y:s.truck.deck,soft:true});
  s.started=true;s.step(.4);assert.ok(b.delivered);
 }
 s.act('grip',0);assert.equal(p.hold,o);
 if(heavy){s.act('grip',1);assert.equal(o.mate,q)}
 s.act('aim',0);
 if(heavy){s.act('aim',1);s.step(.42);assert.equal(s.swing?.sign,1)}
 else p.aim=PI/2+angle;
 const before=pose(o);
 s.act('release',0);
 assert.ok(o.shot&&o.vy>0&&o.vx>0&&s.stats.throws===1);
 const name=id+' angle='+angle.toFixed(2),start=pose(o),sweep=[0,0,0],maxStep=[0,0,0];
 near(delta(o.rot,before[0]),0);
 let old=start,prev=xyz(o),mid,transfer=0;
 for(let j=1;j<=480;j++){
  s.step(dt);check(s,name);
  const now=pose(o),here=xyz(o);
  assert.ok(now.every(Number.isFinite),name+' invalid angles');
  for(let k=0;k<3;k++){
   const diff=abs(delta(now[k],old[k]));
   maxStep[k]=max(maxStep[k],diff);
   assert.ok(diff<.39,name+' '+axisNames[k]+' snapped by '+diff.toFixed(3)+' rad at t='+(j*dt).toFixed(3));
   if(j<=80)sweep[k]+=diff
  }
  assert.ok(hypot(...here.map((v,k)=>v-prev[k]))<.16,name+' teleported at step '+j);
  if(j===38)mid=now.map((v,k)=>delta(v,start[k]));
  if(j%12===0)roundTrip(s,peer);
  if(target)transfer=max(transfer,hypot(s.pieces[1].vx,s.pieces[1].vz));
  if(j>=390)for(let k=0;k<3;k++){near(delta(now[k],old[k]),0,.0001);near(here[k],prev[k],.0001)}
  old=now;prev=here
 }
 near(o.pitch,0,.001);near(o.roll,0,.001);
 if(!target){
  assert.ok(o.delivered&&o.inBay,name+' missed the truck');
  assert.ok(max(...sweep)>.18,name+' no perceptible spin');
  if(angle)assert.ok(abs(sin(2*o.rot))>.005,name+' resting yaw snapped to a cardinal axis')
 }
 return {name,sweep,mid,maxStep,transfer,rest:o.rot}
}
function collision(striker,victim){
 // Equal approach speed and surface gap. Keep the long edge perpendicular
 // to the impact so there is plenty of braking distance before the cab.
 const s=makeSim(room([[striker,8.2,0],[victim,9.5,0]]),{duo:true}),[a,b]=s.pieces;
 for(const o of [a,b]){
  orient(o,o.large?PI/2:0);Object.assign(o,{inBay:true,y:s.truck.deck,soft:true})
 }
 b.x=a.x+a.hx+b.hx+.035;
 s.step(.6,[[0,-.15]]);assert.ok(a.delivered&&b.delivered);
 const initial=b.x;a.vx=3.8;
 let peak=0,travel=0;
 for(let j=0;j<360;j++){
  s.step(dt);check(s,striker+' into '+victim);
  peak=max(peak,b.vx);travel=max(travel,b.x-initial)
 }
 assert.ok(peak>0&&travel>.01);
 return {peak,travel}
}
function stack(){
 const s=makeSim(room([['crate',9.3,0],['box',9.3,0]]),{duo:true}),[a,b]=s.pieces;
 for(const [o,h,yaw] of [[a,s.truck.deck,.29],[b,s.truck.deck+a.height,-.16]]){
  orient(o,yaw);Object.assign(o,{inBay:true,y:h,soft:true})
 }
 s.step(.8,[[0,-.25]]);assert.ok(a.delivered&&b.delivered);
 const settled=[...xyz(a),...pose(a),...xyz(b),...pose(b)];
 for(let i=0;i<480;i++){
  s.step(dt);check(s,'stack');
  assert.ok(a.delivered&&b.delivered&&s.count===2);
  [...xyz(a),...pose(a),...xyz(b),...pose(b)].forEach((x,k)=>near(x,settled[k],.00002))
 }
}
instantThrow();
const cargo=['box','chair','sofa'],angles=[0,-.135,.135];
const traces=cargo.flatMap(id=>angles.map(a=>launch(id,a)));
for(let i=0;i<3;i++)assert.ok(traces.some(t=>t.sweep[i]>.1),'Missing visible '+axisNames[i]);
assert.ok([0,1,2].some(i=>traces.some(t=>t.mid[i]>.05)&&traces.some(t=>t.mid[i]<-.05)),'No spin sign variation');
assert.ok(traces.some((t,i)=>i%3&&t.mid.some((v,k)=>abs(v-traces[i-i%3].mid[k])>.025)),'Aligned and oblique launches spin identically');
assert.ok(traces[6].mid.some((v,k)=>abs(v-traces[0].mid[k])>.025),'A sofa and a box spin identically');
const bigSmall=collision('sofa','box'),bigBig=collision('sofa','sofa'),smallBig=collision('box','sofa');
for(const alt of [bigBig,smallBig])for(const key of ['peak','travel'])assert.ok(bigSmall[key]>alt[key]*1.05,'Insufficient difference in '+key);
stack();
const hit=launch('sofa',0,['box',10.6,0]);
assert.ok(hit.transfer>.15,'A real sofa toss did not push the loose box');
// Test both glancing directions, different heights and reverse mass ratios
// with the same actual grab, aim and release sequence as in the clear lane.
let contacts=0;
for(const id of cargo)for(const target of cargo)for(const angle of angles)for(const z of [-.38,0,.38]){
 try{launch(id,angle,[target,10.42,z]);contacts++}
 catch(e){throw Error(id+' into '+target+' at angle '+angle+', z='+z+' / '+e.message,{cause:e})}
}
console.log('Spin regression passed:',traces.length+2+contacts,'throws,',checks,'mirrored states, stable stack, transferred speeds',
 [bigSmall,bigBig,smallBig].map(t=>t.peak.toFixed(2)).join(', '));
