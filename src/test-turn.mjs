// Free-angle orientation and stance-based throws. Run with node test-turn.mjs.
import assert from 'node:assert/strict';
import {makeSim,overlaps} from './sim.mjs';
import {orient} from './footprint.mjs';
import {snapshot,mirror} from './mirror.mjs';
const rad=x=>x*Math.PI/180;
const near=(a,b,t=1e-5)=>assert(Math.abs(a-b)<t,a+' vs '+b);
const route={truck:{x:9.8,z:0},spawn:[-1.61,0],cargo:[['sofa',0,0],['box',-6,2]]};
const angleTo=(s,degrees)=>{
 const target=rad(degrees),o=s.pieces[0],a=o.rot;
 s.act('turn');near(o.rot,a);
 const count=Math.ceil(degrees*1.5);
 for(let i=0;i<count;i++){
  const start=o.rot;s.step(degrees/90/count);assert(Math.abs(o.rot-start)<=.012);
  assert(!overlaps(o,s.players[0]))
 }
 s.act('unturn');near(o.rot,a+target);s.step(.19);near(o.rot,a+target)
}
for(const deg of [1.2,14.5,39,71.35,119.7,166,235,315.5]){
 const s=makeSim({truck:route.truck,spawn:[-1.25,0],cargo:[['chair',0,0],['bag',-4,4]]});
 const p=s.players[0],o=s.pieces[0];
 s.act('grab');angleTo(s,deg);s.act('grab');s.step(.5);
 near(o.rot,rad(deg));assert(!o.owner&&!o.delivered&&s.near()===o);
 s.act('grab');s.step(.15);near(o.rot,rad(deg));
 s.act('throw');near(o.rot,rad(deg));
 s.step(.28);assert(Math.abs(o.rot-rad(deg))>.08);
 s.step(1.72);const resting=o.rot;assert(!o.shot&&!o.spin);s.step(.25);near(o.rot,resting);
}
// A rear-edge test that only checks the centre would accept each of these
// loads prematurely. The final footprint must also survive a network frame.
for(const deg of [17.8,47.33,118,301.2]){
 const cfg={truck:route.truck,spawn:[3.23,.51],cargo:[['chair',4.4,.51],['box',-6,2]]};
 const s=makeSim(cfg,{duo:true}),peer=makeSim(cfg,{duo:true});
 const [p,q]=s.players,o=s.pieces[0],rear=s.truck.x-s.truck.hx;
 Object.assign(q,{x:-5,z:4});s.act('grip');angleTo(s,deg);
 let straddled=false;
 for(let frame=0;frame<210&&o.x<rear+o.hx+.10;frame++){
  s.step(1/120,[[1,0]]);
  near(o.rot,rad(deg));assert(p.hold===o&&!o.inBay&&!o.delivered);
  if(o.x>rear+.03&&o.x-o.hx<rear-.03){
   straddled=true;assert(!s.canPlace()&&!s.placement(),'Overhanging corner accepted')
  }
 }
 s.step(.28);const loc=s.placement();
 assert(straddled&&loc&&s.canPlace());near(loc.x,o.x);near(loc.z,o.z);
 const {x,z,rot}=o;
 s.act('ungrip');assert(!p.hold&&!o.owner&&!o.shot&&!s.count);
 for(let i=0;i<120;i++){
  s.step(1/120);near(o.x,x);near(o.z,z);near(o.rot,rot);
  if(i===0||i===119){
   mirror(peer,JSON.parse(JSON.stringify(snapshot(s,[]))),()=>{});
   const b=peer.pieces[0];near(b.x,x,.0001);near(b.z,z,.0001);near(b.rot,rot,.0001);
   near(peer.players[0].y,p.y,.0001);assert(b.delivered===o.delivered&&!peer.players[0].hold)
  }
 }
 assert(o.delivered&&o.loaded&&s.count===1);near(o.y,s.truck.deck);
}
function setup(deg,skew=0){
 const s=makeSim(route,{duo:true}),[p,q]=s.players,o=s.pieces[0];
 Object.assign(q,{x:4,z:-4});s.act('grab');angleTo(s,deg);
 const c=Math.cos(o.rot),si=Math.sin(o.rot);
 Object.assign(q,{x:1.61*c+skew*si,z:-1.61*si+skew*c});
 s.act('grab',1);assert(q.hold===o&&q.gripSide===1&&p.gripSide===-1);
 return s
}
for(const deg of [9,23.8,45,59,78.1,98.1,133,195,251,313]){
 for(const sign of [-1,1])for(const release of [0,1]){
  const s=setup(deg),o=s.pieces[0];
  s.act('aim');s.act('aim',1);s.step(sign===1?.42:1.26);
  const a=s.trajectory(s.players[0]);
  assert(a);near(a.vx,Math.sin(rad(deg))*sign*4.2/.9);near(a.vz,Math.cos(rad(deg))*sign*4.2/.9);
  const copy=makeSim(route,{duo:true});mirror(copy,JSON.parse(JSON.stringify(snapshot(s,[]))),()=>{});
  near(copy.pieces[0].rot,o.rot,.0001);near(copy.swing.dx,s.swing.dx,.0001);
  s.act('release',release);
  assert(!s.swing&&s.stats.throws===1&&o.shot&&!o.owner&&!o.mate);
  near(o.vx,a.vx);near(o.vz,a.vz);near(o.vy,a.vy);
  mirror(copy,JSON.parse(JSON.stringify(snapshot(s,[]))),()=>{});
  assert(!copy.swing&&copy.pieces[0].shot&&copy.players.every(p=>!p.hold&&p.aim===null));
  near(copy.pieces[0].rot,rad(deg),.0001);near(copy.pieces[0].vx,a.vx,.0001);near(copy.pieces[0].vz,a.vz,.0001);
  s.step(.27);assert(Math.abs(o.rot-rad(deg))>.01);
  s.step(1.53);const resting=o.rot;assert(!o.shot&&!o.spin);s.step(.25);near(o.rot,resting);
 }
}
const cast=(skew,facing=0)=>{
 const s=setup(90,skew),o=s.pieces[0];s.players[1].yaw+=facing;
 s.act('aim',1);s.act('aim');s.step(.417);s.act('release',1);
 assert(o.shot&&o.vx>0);return o.vz
}
near(cast(0),0);assert(cast(.74)>.6&&cast(-.74)<-.6);
assert(Math.abs(cast(.7,.38)-cast(.7,0))>.05);near(cast(.74),cast(.74));
{
 const s=setup(12),[p,q]=s.players,o=s.pieces[0];
 s.step(.25,[[.6,.8],[-.6,-.8]]);
 assert(Math.abs(o.rot-rad(12))>.08);
 assert(!overlaps(p,o)&&!overlaps(q,o));
 s.step(.3);s.act('grab',1);s.step(.24,[[0,0],[1,0]]);const old=o.rot;
 s.step(.36,[[.707,.707]]);assert(Math.abs(o.rot-old)>.065);
 const final=o.rot;s.act('grab');s.step(.25);near(o.rot,final);
}
{
 const s=makeSim({...route,walls:[[0,-1.01,4,.2]]},{duo:true}),o=s.pieces[0];
 Object.assign(s.players[1],{x:4,z:4});s.act('grab');s.act('turn');
 for(let i=0;i<180;i++){s.step(1/120);assert(!overlaps(o,s.walls[0]));assert(!overlaps(o,s.players[0]))}
 s.act('unturn');assert(o.rot<Math.PI*.5);
}
{
 // Broad phase intersects this corner, but the oriented sofa clears it.
 const o=orient({x:0,z:0,rx:.824,rz:.393},rad(45)),post={x:.71,z:.71,hx:.09,hz:.09};
 assert(o.hx>post.x&&o.hz>post.z&&!overlaps(o,post)&&!overlaps(post,o));
 post.z=-.50;assert(overlaps(o,post)&&overlaps(post,o));
}
console.log('Free angles, rotation, contact, release and WebRTC snapshots passed');

