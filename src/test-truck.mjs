// Run from any working directory with node test-truck.mjs. No DOM, Three or renderer needed.
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {makeSim,overlaps} from './sim.mjs';
const east=[1,0],west=[-1,0],south=[0,1],still=[0,0],truck={x:9.8,z:0,cols:3,rows:2};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
const sample=(extra={},duo=false)=>makeSim({
 truck,spawn:[3.1,0],cargo:[['box',4.15,0],['chair',0,5]],...extra
},{duo});
let cases=0;
function run(name,fn){
 try{fn();cases++}catch(e){throw Error(name+' / '+e.message,{cause:e})}
}
function check(s){
 assert.equal(s.count,s.pieces.filter(b=>b.delivered).length);
 assert.equal(s.finished,s.count===s.pieces.length);
 for(const b of [...s.players,...s.pieces]){
  assert.ok(Number.isFinite(b.x+b.z+b.y+b.vx+b.vy+b.vz)&&b.y>=0);
  assert.ok(Math.abs(b.x)+b.hx<=13.94501&&Math.abs(b.z)+b.hz<=11.44501);
  if(b.delivered){
   assert.ok(!b.owner&&!b.mate&&overlaps(b,s.truck),'Scored cargo must actually be in the truck');
   assert.ok(b.y>=.61,'Scored cargo below deck')
  }
  if(b.human||b.owner){
   assert.ok(!overlaps(b,s.truck.cab));
   if(overlaps(b,s.truck)){
    assert.ok(Math.abs(b.z-s.truck.z)+b.hz<=s.truck.hz+.001,'Crossed a side rail');
    assert.ok(b.y>=s.ground(b.x,b.z)-.001,'Clipped through the deck')
   }
  }
  for(const gate of s.devices)if((gate.type==='gate'||gate.type==='auto')&&!gate.open)assert.ok(!overlaps(b,gate))
 }
 if(s.pet){
  assert.ok(Number.isFinite(s.pet.x+s.pet.z+s.pet.time));
  assert.ok(!s.bump(s.pet,s.pet.x,s.pet.z),'Pet intersects a solid body')
 }
}
run('The mover climbs the ramp, stops at the cab, then walks back down',()=>{
 const s=sample({spawn:[5,0],cargo:[['box',-9,2]]}),p=s.players[0],t=s.truck;
 const rear=t.x-t.hx;
 close(s.ground(rear-1.36,t.z),0);close(s.ground(rear-.675,t.z),t.deck/2);
 close(s.ground(rear+.1,t.z),t.deck);close(s.ground(rear-.67,t.z+t.hz+.2),0);
 for(const dir of [east,west]){
  let slope=0;
  for(let frame=0;frame<120;frame++){
   s.step(1/60,[dir]);check(s);
   close(p.y,s.ground(p.x,p.z));
   if(p.y>0&&p.y<t.deck)slope++
  }
  assert.ok(slope>=15,'Skipped over the ramp');
  if(dir===east){assert.ok(p.x>11.62);close(p.y,t.deck)}
  else {assert.ok(p.x<5);close(p.y,0)}
 }
});
run('Both side rails and the cab stop entry. The outside circuit remains open',()=>{
 for(const sign of [-1,1]){
  const s=sample({spawn:[9,sign*4],cargo:[['box',-9,2]]}),p=s.players[0];
  s.step(1,[[0,-sign]]);assert.ok(sign*p.z>s.truck.hz+.40&&sign*p.z<s.truck.hz+.55);
  close(p.y,0);check(s)
 }
 const s=sample({spawn:[5,0],cargo:[['box',-9,2]]}),p=s.players[0];
 s.step(3,[south]);assert.ok(p.z>10.9);s.step(2,[east]);assert.ok(p.x>13.4);
 s.step(3,[[0,-1]]);assert.ok(p.z>2.2&&p.z<2.32);check(s)
});
const aimEast=Math.PI/2;
function pitch(s,i=0,radians=aimEast){
 const p=s.players[i];p.aim=radians;
 const a=s.trajectory(p);
 assert.ok(Number.isFinite(a.x+a.y+a.z+a.dx+a.dy+a.dz+a.t)&&a.t>0);
 s.act('throw',i);p.aim=null;
 return a
}
function settle(s,seconds=4){
 for(let i=0;i<seconds*30&&!s.finished;i++)s.step(1/30);
 check(s)
}
function lane(x=4.34,z=0){
 const s=sample({spawn:[x-1,z],cargo:[['box',x,z],['bag',-3,4]]});
 s.act('grab');return s
}
function walkTo(s,o,target){
 const inputs=s.players.map(()=>east);
 for(let j=0;j<300&&o.x<target;j++)s.step(1/60,inputs);
 assert.ok(o.x>=target,o.id+' stopped at '+o.x+' before '+target);
 s.step(.34);check(s)
}
function lower(s,o,i=0){
 const loc=s.placement(i),{x,z,rot}=o;
 assert.ok(s.canPlace(i)&&loc,'No supported deck position under '+o.id);
 assert.ok(x-o.hx>=s.truck.x-s.truck.hx-.001);
 close(loc.x,x);close(loc.z,z);
 s.act('grab',i);
 assert.ok(!o.owner&&!o.mate&&!o.shot&&!o.delivered,'Release must let gravity settle the cargo before scoring');
 close(o.x,x);close(o.z,z);close(o.rot,rot);
 settle(s);
 assert.ok(o.loaded&&o.delivered);close(o.x,x);close(o.z,z);close(o.y,loc.y);close(o.rot,rot)
}
for(const x of [5.9,6.55,7.15])run('A rear drop at x='+x+' never teleports into the truck',()=>{
 const s=lane(x,.2),o=s.pieces[0],z=o.z;
 assert.ok(!s.canPlace(0)&&!s.placement(0));s.act('grab');
 close(o.x,x);close(o.z,z);assert.ok(!o.owner&&!o.shot&&!o.inBay);
 let sliding=false;
 for(let i=0;i<180;i++){
  s.step(1/60,[west]);check(s);
  assert.ok(!o.delivered&&!o.inBay&&!s.count&&o.x<=x+.001);
  if(o.vx<-.05&&o.y>0)sliding=true
 }
 if(x>6)assert.ok(sliding&&o.x<6,'Cargo did not slide off the ramp');
 else close(o.x,x);
 close(o.y,0);close(o.z,z);assert.equal(s.stats.placed,0)
});
run('A tap from three metres outside the truck only scores after landing',()=>{
 const s=lane(),b=s.pieces[0];assert.ok(s.inRange(0));
 const a=pitch(s);assert.ok(a.atTruck&&a.dx>0&&Math.abs(a.dz)<.1);
 let airborne=false,inside=false;
 for(let i=0;i<300&&!b.delivered;i++){
  s.step(1/60);
  if(b.y>1&&b.vy>0){airborne=true;assert.equal(s.count,0)}
  if(b.x>s.truck.x-s.truck.hx&&!b.delivered)inside=true
 }
 assert.ok(airborne&&inside&&b.delivered);assert.equal(s.count,1);check(s)
});
run('Small changes in aim produce distinct continuous landing positions',()=>{
 const positions=[];
 for(const angle of [-.065,0,.065]){
  const s=lane(),a=pitch(s,0,aimEast+angle);assert.ok(a.atTruck);
  settle(s);assert.equal(s.count,1);positions.push(s.pieces[0].z)
 }
 assert.ok(positions[0]>positions[1]&&positions[1]>positions[2])
});
run('Holding aim changes neither speed nor range',()=>{
 const s=lane(),p=s.players[0];s.act('aim');p.aim=aimEast;
 const tap=s.trajectory(p);s.step(2.2);const held=s.trajectory(p);
 close(tap.vx,held.vx);close(tap.vz,held.vz);close(tap.vy,held.vy);close(tap.t,held.t);
 s.act('release');close(s.pieces[0].vx,4.92/.93)
});
run('A straight shot at the rear rebounds off the cab',()=>{
 const s=lane(6.97),b=s.pieces[0],t=s.truck;
 pitch(s);let far=false,rebound=false;
 for(let i=0;i<300;i++){
  s.step(1/60);
  if(b.x>t.x)far=true;
  if(far&&b.vx<-.15)rebound=true;
  assert.ok(b.x+b.hx<=t.x+t.hx+.001,'Cargo passed through the cab');
 }
 assert.ok(far&&rebound);check(s)
});
run('A high off-axis throw clears either side rail and falls back onto the street',()=>{
 for(const sign of [-1,1]){
  const s=lane(6.65),b=s.pieces[0],t=s.truck;
  pitch(s,0,aimEast+sign*.58);
  let entered=false;
  for(let i=0;i<240;i++){
   s.step(1/60);
   if(b.inBay)entered=true;
   if(Math.abs(b.z-t.z)<t.hz&&b.inBay)assert.ok(b.y>=t.deck-.001)
  }
  assert.ok(entered&&!b.inBay&&!b.delivered);
  assert.ok(Math.abs(b.z-t.z)>t.hz+b.hz&&b.z*sign<0&&b.y===0);check(s)
 }
});
run('Physical deck release, retrieval and reloading a regular package',()=>{
 const s=lane(6.25),p=s.players[0],b=p.hold;
 assert.ok(!s.canPlace(0)&&!s.placement(0));
 walkTo(s,b,7.88);lower(s,b);
 s.act('grab');assert.equal(p.hold,b);assert.equal(s.count,0);
 walkTo(s,b,9.22);lower(s,b);
 assert.equal(s.count,1);assert.equal(s.stats.throws,0)
});
run('A wall between the player and truck stops a throw',()=>{
 const s=sample({walls:[[5.8,0,.32,8]]});
 s.act('grab');pitch(s);settle(s);assert.equal(s.count,0);
 assert.ok(s.pieces[0].x<5.8);check(s)
});
run('Out-of-range drops and throws facing away cannot score',()=>{
 const s=sample({spawn:[-.4,0],cargo:[['box',.6,0]]});
 s.act('grab');assert.ok(!s.canPlace(0)&&!s.placement(0));
 s.act('grab');s.step(.7);assert.equal(s.stats.drops,1);assert.equal(s.count,0);
 const other=lane();assert.ok(!pitch(other,0,-aimEast).atTruck);settle(other);assert.equal(other.count,0)
});
run('A rotated suitcase keeps its orientation when gently loaded',()=>{
 const s=sample({spawn:[3.36,0],cargo:[['suitcase',4.45,0]]});
 s.act('grab');s.act('turn');s.step(.72);s.act('unturn');const b=s.pieces[0];close(b.rot,.36*Math.PI);
 walkTo(s,b,8.4);lower(s,b);
 assert.ok(s.finished&&b.hz>b.hx);close(b.rot,.36*Math.PI)
});
run('The same large items are fixed in solo and movable in duo',()=>{
 const route={spawn:[2,0],cargo:[['bed',3.8,0],['table',1,4],['box',-2,-4]]};
 const s=sample(route);assert.equal(s.inert.length,2);
 assert.deepEqual(s.pieces.map(o=>o.id),['box']);s.act('grab');
 assert.ok(!s.players[0].hold);s.step(1.2,[east]);assert.ok(s.players[0].x<2.3);
 const duo=sample(route,true);assert.equal(duo.pieces.length,3);
 duo.act('grab');assert.equal(duo.players[0].hold?.id,'bed')
});
for(const initiator of [0,1])run('P'+(initiator+1)+' releases the joint throw for both carriers',()=>{
 const s=sample({spawn:[2.7,0],cargo:[['table',4.15,0]]},true);
 Object.assign(s.players[1],{x:5.56,z:0});
 s.act('grab',0);s.act('grab',1);assert.ok(s.pieces[0].mate);
 s.act('aim',0);s.step(.7);assert.equal(s.stats.throws,0);assert.equal(s.swing.need,1);
 s.act('aim',1);s.step(.42);s.act('release',initiator);
 assert.equal(s.swing,null);assert.equal(s.stats.throws,1);
 const o=s.pieces[0];
 assert.ok(o.shot&&!o.owner&&!o.mate&&o.vz>0);
 for(const p of s.players)assert.ok(!p.hold&&!p.gripSide&&p.aim===null&&!p.turning);
 close(o.vx,0);
 const velocity=[o.vx,o.vy,o.vz];
 s.act('release',1-initiator);
 // A simultaneous tap can arrive as the contextual action after detachment.
 s.act('context',1-initiator);
 assert.deepEqual([o.vx,o.vy,o.vz],velocity);
 assert.ok(o.shot&&s.stats.throws===1&&!s.stats.slaps);settle(s)
});
run('A single grip permits a bounded nudge. Real carrying needs opposite ends',()=>{
 const s=sample({spawn:[2.7,0],cargo:[['bench',4.15,0]]},true);
 const [p,q]=s.players,o=s.pieces[0];
 Object.assign(q,{x:3.32,z:1.14});
 s.act('grab');assert.equal(p.gripSide,-1);
 s.act('grab',1);assert.ok(!q.hold&&!o.mate);
 s.step(.8,[east]);const nudged=o.x;
 assert.ok(nudged>4.15&&nudged<=4.330001);close(o.z,0);
 s.act('throw');close(o.x,nudged);
 assert.ok(!s.swing&&!s.stats.throws&&!s.canPlace(0)&&!p.hold);s.act("grab");
 Object.assign(q,{x:o.x,z:1.14});s.act('grab',1);assert.ok(!q.hold);
 Object.assign(q,{x:o.x+.93,z:1.14});s.act('grab',1);assert.equal(q.gripSide,1);
 assert.equal(o.mate,q);s.step(.38,[east,east]);assert.ok(o.x>nudged+.7);
 s.act('grab',1);assert.ok(!s.swing&&!o.mate);assert.equal(q.gripSide,0);
 const at=o.x;s.step(.8,[east]);assert.ok(o.x>=at&&o.x<=at+.180001);
 const max=o.x;s.step(.75,[east]);close(o.x,max);s.act('grab');
 assert.ok(!o.owner&&!p.gripSide&&!q.gripSide);check(s)
});
run('A quarter turn changes the required opposing ends from X to Z',()=>{
 const s=sample({truck:{...truck,rows:3},spawn:[2.7,0],cargo:[['workstation',4.15,0]]},true);
 const [p,q]=s.players,o=s.pieces[0];
 Object.assign(q,{x:6,z:0});s.act('grab');s.act('turn');s.step(1);s.act('unturn');
 assert.ok(o.hx<o.hz&&p.z>o.z&&p.gripSide===-1);close(o.x,4.15);
 s.act('grab',1);assert.ok(!q.hold);
 Object.assign(q,{x:4.15,z:-1.45});s.act('grab',1);
 assert.equal(q.gripSide,1);s.step(.4,[east,east]);assert.ok(!s.canPlace(0));
 walkTo(s,o,8.45);lower(s,o,1);
 assert.ok(s.finished&&!p.gripSide&&!q.gripSide);check(s)
});
run('A front carrier can stand between a bed and the loading door',()=>{
 const s=sample({spawn:[1.7,0],cargo:[['bed',3.5,0]]},true);
 const [p,q]=s.players;
 Object.assign(q,{x:5.3,z:0});s.act('grab');s.act('grab',1);
 const o=s.pieces[0];walkTo(s,o,6.65);
 assert.ok(q.x>7.9&&overlaps(q,s.truck)&&!s.canPlace(0));check(s);
 walkTo(s,o,8.9);lower(s,o);
 assert.ok(s.finished&&!p.hold&&!q.hold);check(s)
});
run('A wire releases before flight. A window lets the cargo through but blocks the player',()=>{
 const s=sample({fixtures:[['glass',5.32,0,.28,3.5,1]],cargo:[['tv',4.15,0],['books',-2,6]]});
 s.act('grab');s.act('throw');s.step(.27);assert.equal(s.stats.throws,0);
 s.step(.05);assert.equal(s.pieces[0].plug.state,'released');
 s.step(1.4,[east]);settle(s);assert.ok(s.fixtures[0].broken&&s.players[0].x<5);assert.equal(s.count,1);check(s)
});
run('Parallel throws have independent landing paths',()=>{
 const s=sample({spawn:[3.34,-.78],cargo:[['box',4.34,-.78],['bag',4.34,.78]]},true);
 Object.assign(s.players[1],{x:3.34,z:.78});
 s.act('grab');s.act('grab',1);pitch(s);pitch(s,1);settle(s);
 assert.ok(s.finished&&s.count===2);assert.ok(s.pieces[0].z<s.pieces[1].z)
});
run('The monitor leaves its stand, which remains solid after loading',()=>{
 const s=sample({spawn:[3.1,0],cargo:[['monitor',4.15,0],['box',-5,0]]}),o=s.pieces[0];
 s.act('slap');s.step(.46);assert.ok(!o.detached);close(o.x,4.15);
 s.act('grab');assert.ok(o.detached&&o.lifting);s.act('throw');settle(s);
 assert.ok(o.delivered&&!o.lifting);
 s.step(.8,[east]);assert.ok(s.players[0].x<3.46&&!overlaps(s.players[0],o.stand));check(s)
});
run('Removing a toilet detaches the pipe only once',()=>{
 const sounds=[];
 const s=makeSim({truck,spawn:[3.1,0],cargo:[['toilet',4.15,0]]},{sound:name=>sounds.push(name)});
 s.act('slap');s.step(.46);assert.ok(!s.pieces[0].detached);
 s.act('grab');s.act('grab');s.step(.42);s.act('grab');
 assert.ok(s.pieces[0].detached);assert.equal(sounds.filter(name=>name==='splash').length,1);
 s.act('throw');settle(s);assert.ok(s.finished)
});
run('A stove must disconnect from its wall before launch',()=>{
 const s=sample({spawn:[3,0],cargo:[['stove',4.2,0]],walls:[[4,-1,.95,.18]]}),o=s.pieces[0];
 assert.equal(o.plug.state,'connected');close(o.plug.z,-.905);
 s.act('grab');s.act('throw');s.step(.24);assert.equal(o.plug.state,'taut');assert.ok(o.owner);
 s.step(.08);assert.equal(o.plug.state,'released');assert.ok(o.shot&&!o.owner);
 settle(s);assert.ok(s.finished)
});
run('Gentle placement of a vase requires the deck, protects it and can be undone',()=>{
 const s=sample({spawn:[5.23,0],cargo:[['fragile',6.11,0],['box',1,5]]}),o=s.pieces[0];
 assert.ok(!s.canPlace());s.act('grab');assert.ok(!s.canPlace());
 walkTo(s,o,7.9);lower(s,o);
 assert.ok(o.delivered&&!s.stats.throws&&!o.strikes);
 check(s);assert.equal(s.retrievable(),o);
 s.act('grab');assert.ok(o.owner&&!o.delivered);check(s)
});
run('A forbidden throw immediately breaks a vase even when the truck is in reach',()=>{
 const s=sample({spawn:[5.35,0],cargo:[['fragile',6.3,0]]}),o=s.pieces[0];
 s.act('grab');walkTo(s,o,8.3);assert.ok(s.canPlace());
 const [x,y,z]=[o.x,o.y,o.z];s.act('throw');
 assert.ok(o.shattered&&!o.owner&&!s.near()&&!s.count&&!o.shot&&!o.delivered);
 assert.equal(o.shatterSeq,1);assert.equal(o.strikes,3);assert.equal(s.stats.faults,1);
 s.step(.4,[east]);assert.ok(o.shattered&&o.respawn>0&&o.respawn<.52);
 close(o.x,x);close(o.y,y);close(o.z,z);
 s.step(.53);assert.ok(!o.shattered&&!o.strikes&&!o.respawn);
 assert.ok(!s.bump(o,o.x,o.z)&&Math.hypot(o.x-o.x0,o.z-o.z0)<1.5);check(s)
});
run('Three deliberate drops outside the loading zone shatter the vase',()=>{
 const s=sample({spawn:[3,0],cargo:[['fragile',4,0]]}),o=s.pieces[0];
 for(let n=1;n<=3;n++){
  s.act('grab');assert.ok(!s.canPlace());s.act('grab');s.step(.35);
  assert.equal(o.strikes,n);assert.equal(o.shattered,n===3)
 }
 assert.equal(s.stats.drops,3);assert.equal(s.stats.faults,1);
 s.step(.65);assert.ok(!o.shattered&&!o.strikes);close(o.x,4);check(s)
});
run('Sustained pressure counts once. Separate impacts break the vase',()=>{
 const s=sample({spawn:[1,0],cargo:[['fragile',2,0]],walls:[[3,0,.2,6]]}),o=s.pieces[0];
 s.act('grab');s.step(1.3,[east]);assert.equal(o.strikes,1);
 s.step(.45);s.step(.25,[east]);assert.equal(o.strikes,2);
 s.step(.46);s.step(.15,[east]);assert.ok(o.shattered&&!s.players[0].hold);
 assert.equal(s.stats.faults,1);check(s)
});
run('The side of the truck is not a loading door',()=>{
 const s=sample({spawn:[8,-3.4],cargo:[['fragile',8,-2.5]]});
 s.act('grab');assert.ok(s.players[0].hold&&!s.canPlace());s.act('grab');
 assert.equal(s.count,0);assert.equal(s.pieces[0].strikes,1)
});
const plate={spawn:[-1,0],devices:[['gate',1.5,0,.29,3.4,-1,0]],cargo:[['box',.03,0]]};
run('Solo can throw through a held gate. The gate closes on leaving the plate',()=>{
 const s=sample(plate),g=s.devices[0];assert.ok(g.open&&g.pressed);
 s.act('grab');s.act('throw');s.step(.82);assert.ok(s.pieces[0].x>4);
 s.step(.31,[east]);assert.ok(!g.open&&!g.pressed);s.step(.65,[east]);assert.ok(s.players[0].x<1);check(s)
});
run('An occupied gate closes immediately after the last player clears it',()=>{
 const s=sample({...plate,cargo:[['box',-4,3]]},true),g=s.devices[0],p=s.players[1];
 Object.assign(p,{x:.45,z:0});s.step(.26,[still,east]);assert.ok(overlaps(p,g));
 s.step(.29,[west,still]);assert.ok(!g.pressed&&g.open);
 s.step(.32,[still,east]);assert.ok(p.x>2.2&&!g.open);check(s)
});
run('An obstructing package prevents crushing and cannot activate a plate alone',()=>{
 const s=sample({...plate,cargo:[['box',1.5,0],['bag',-1,1.6]]}),g=s.devices[0];
 s.step(.4,[west]);assert.ok(g.open&&!g.pressed);
 Object.assign(s.pieces[0],{x:-1});s.step(.01);assert.ok(!g.open&&!g.pressed);check(s)
});
run('The automatic door opens on approach and closes behind the mover',()=>{
 const s=sample({spawn:[-2.9,0],devices:[['auto',0,0,.28,3.2]],cargo:[['bag',-5,-4]]});
 const gate=s.devices[0];assert.ok(!gate.open);
 s.step(.3,[east]);assert.ok(gate.pressed&&gate.open);
 s.step(.4,[east]);assert.ok(overlaps(s.players[0],gate)&&gate.open);
 s.step(.6,[east]);assert.ok(!gate.pressed&&!gate.open&&s.players[0].x>2.1);check(s)
});
run('Held cargo triggers the automatic door before the mover reaches it',()=>{
 const s=sample({spawn:[-3,0],devices:[['auto',0,0,.28,3.2]],cargo:[['box',-1.9,0]]});
 const gate=s.devices[0];assert.ok(!gate.open);
 s.act('grab');s.step(.01);assert.ok(gate.open);
 s.act('grab');s.step(.1);assert.ok(!gate.open);check(s)
});
for(const kind of ['cat','dog']){
 run(kind+' chases around a wall, slows a grounded player and retreats',()=>{
  const s=sample({spawn:[-2,0],pet:{kind,x:2,z:0},walls:[[0,0,.3,2.1]]});
  s.act('slap');let detour=0;
  for(let k=0;k<210&&!s.stats.petBumps;k++){
   s.step(1/30);detour=Math.max(detour,Math.abs(s.pet.z));check(s)
  }
  assert.ok(detour>1.4&&s.players[0].slow>0&&s.pet.rest>0);
  s.step(2.9);assert.equal(s.stats.petBumps,1);assert.equal(s.players[0].slow,0);
  assert.ok(s.pet.resting);check(s)
 });
 run(kind+' can be avoided by jumping',()=>{
  const s=sample({spawn:[-1,0],pet:{kind,x:0,z:0}});
  s.act('jump');s.step(.64);
  assert.ok(s.pet.rest>0&&!s.stats.petBumps&&s.players[0].stun===0);check(s)
 })
}

const dir=new URL('./levels/',import.meta.url),levels=[];
globalThis.overpackedLevel=r=>levels.push(r);
try{
 for(const file of readdirSync(dir).filter(f=>/^\d+\.js$/.test(f)).sort())await import(new URL(file,dir))
}finally{delete globalThis.overpackedLevel}
for(const route of levels)run('Campaign '+route.id,()=>{
 for(const duo of [false,true]){
  const s=makeSim(route,{duo});check(s);
  for(const b of s.pieces)if(b.plug){
   const {x,z,nx,nz}=b.plug;
   assert.equal(Math.abs(nx)+Math.abs(nz),1);
   assert.ok(route.walls.some(([wx,wz,w,d])=>nx?
    Math.abs(x-wx-nx*(w/2+.005))<1e-5&&Math.abs(z-wz)<=d/2:
    Math.abs(z-wz-nz*(d/2+.005))<1e-5&&Math.abs(x-wx)<=w/2),'Socket detached from wall')
  }
  // Some spawns require a short walk to a piece.
  if(!s.near()){
   const p=s.players[0],dist=o=>Math.hypot(o.x-p.x,o.z-p.z);
   const b=s.pieces.filter(o=>s.pathClear(p,o)).sort((a,b)=>dist(a)-dist(b))[0];
   assert.ok(b,'No reachable cargo');
   for(let i=0;i<45&&!s.near();i++)s.step(1/30,[[(b.x-p.x)/dist(b),(b.z-p.z)/dist(b)]])
  }
  assert.ok(s.near(),'No cargo after approach');
  s.act('grab');s.step(1,[east]);s.act('throw');s.step(1.7);check(s)
 }
});
console.log(JSON.stringify({cases,levels:levels.length,modes:2}));
