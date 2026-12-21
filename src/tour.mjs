// Two movers at 30 Hz. Each tick applies both actions before simulating the inputs.
// node tour.mjs prints only the [x1,z1,key1,x2,z2,key2] tape to stdout.
import {makeSim} from './sim.mjs';
let route;
globalThis.overpackedLevel=r=>{route=r};
await import('./levels/'+String(process.argv[2]||1).padStart(2,'0')+'.js');
delete globalThis.overpackedLevel;
if(route.id!==1)throw Error('This tour uses the first home');
const sim=makeSim(route,{duo:true}),[p,q]=sim.players,frames=[];
const cargo=id=>sim.pieces.find(o=>o.id===id);
const fmt=o=>[o.x,o.z].map(x=>x.toFixed(2)).join(',');
const log=(...a)=>console.error((frames.length*dt).toFixed(2),frames.length,...a);
const note=who=>fmt(who)+(who.hold?' carrying '+who.hold.id+' at '+fmt(who.hold):'');
const dt=1/30;
function frame([x=0,z=0,key='']=[],[u=0,v=0,other='']=[]){
  if(key)sim.act(key,0);
  if(other)sim.act(other,1);
  sim.step(dt,[[x,z],[u,v]]);frames.push([x,z,key,u,v,other]);
}
function* wait(n){for(let j=0;j<n;j++)yield []}
function* walk(player,...points){
  for(const [x,z] of points){
    let stuck=0, steps=0;
    for(;;){
      const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
      if(d<.061)break;
      const px=player.x,pz=player.z,len=Math.max(.163,d);
      yield [+(dx/len).toFixed(5),+(dz/len).toFixed(5)];
      if(Math.hypot(player.x-px,player.z-pz)<.003)stuck++;else stuck=0;
      if(stuck>16||++steps>170)throw Error('Blocked P'+(player.i+1)+' '+note(player)+' heading to '+[x,z]+' while partner '+note(sim.players[1-player.i]));
    }
  }
}
function* take(player,id){
  yield* wait(7);
  yield [0,0,'grip'];
  if(player.hold?.id!==id)throw Error('Missed '+id+' by P'+(player.i+1)+' '+note(player)+' instead of '+fmt(cargo(id)));
  log('Picked up',id,'P'+(player.i+1),fmt(player));
  yield* wait(id==='sofa'?17:11);
}
function duo(a,b){
  for(let k=0;k<1500;k++){
    const d=a.next(),e=b.next();if(d.done&&e.done)return;
    frame(d.value,e.value);
  }
  throw Error('Stalled movement');
}
function pause(n){for(let i=0;i<n;i++)frame()}
function inspect(){
  log(sim.count,'loaded',sim.pieces.map(o=>o.id+'('+fmt(o)+','+o.y.toFixed(2)+')'+(o.delivered?'✓':'')).join(' '));
}


// Scene one. Step round the first parcel, hug, and take turns pulling each
// other along the hall. Both hands are engaged before the first walk.
const hands=[0,0,'grip'],open=[0,0,'ungrip'];
const still=(n,a=[],b=[])=>{for(let i=0;i<n;i++)frame(a,b)};
const right=[1,0],left=[-1,0],up=[0,-1],down=[0,1];
const pair=()=>[note(p),note(q)].join(' / ');
pause(10);
duo(wait(1),walk(q,[-5.19,1.03],[-5.18,.17]));
pause(5);log('Hug',pair());
frame([],hands);pause(6);frame(hands);
if(!p.hug||!q.hug)throw Error('Missed hug '+pair());
pause(18);
log('P2 leads',pair());still(15,[],left);
still(11,[],up);pause(7);
log('P1 leads',pair());still(19,right);still(15,down);pause(7);
still(10,[],left);pause(6);log('Separate',pair());
frame(open);pause(4);frame([],open);pause(9);

// Scene two. Lift the dining chair in the kitchen, bring it through the
// door and let the second mover grip the opposite side in the courtyard.
const chair=cargo('chair');
function* kitchen(){
 yield* walk(p,[-3.84,-.88],[-.65,-.87],[-.65,-3.98],[-1.71,-3.99]);
 yield* take(p,'chair');
 yield* walk(p,[-.80,-4.27]);yield* wait(11);
 yield* walk(p,[-.80,-4.04]);yield* wait(14);
 yield* walk(p,[-.8,-.35],[.86,-.35]);yield* wait(9)
}
function* courtyard(){
 yield* wait(7);yield* walk(q,[-4.07,.92],[-2.13,.94],[-.2,.32],[2.84,.32],[2.84,-.35],[2.61,-.35]);
}
duo(kitchen(),courtyard());
log('Chair handoff',pair(),fmt(chair));
frame([],hands);pause(12);
if(q.hold!==chair||!chair.mate)throw Error('Missed chair '+pair());
log('Tug',pair());

// Opposite sticks remain active as the stronger pull alternates. Neither
// lets go, so the seat visibly travels with both arms the entire time.
function tug(n,leftStrength,rightStrength){
 const len=Math.hypot(q.x-p.x,q.z-p.z);
 const dx=(q.x-p.x)/len,dz=(q.z-p.z)/len;
 const stick=f=>[+(dx*f).toFixed(5),+(dz*f).toFixed(5)];
 still(n,stick(-leftStrength),stick(rightStrength));
 if(p.hold!==chair||q.hold!==chair||!chair.mate)throw Error('Lost the shared chair');
 log('Pulled',pair())
}
tug(12,1,1);tug(34,.25,1);tug(11,1,1);tug(27,1,.28);tug(9,1,1);
tug(25,.29,1);tug(16,1,1);
pause(6);log('Stop tugging',pair());
still(14,up,up);pause(7);frame([],open);pause(4);frame(open);pause(12);
log('Set chair aside',pair(),fmt(chair));
function* nearEnd(){
 yield* wait(9);yield* walk(p,[1.02,-.93],[-.11,-.91],[-2.04,-.94],[-3.83,-.98],[-5.99,-.69]);
}
function* watchP1(){
 yield* walk(q,[3.92,-.87],[2.25,-.15],[-.64,.67],[-2.11,.94],[-4.1,.90],[-4.65,.68])
}
// Scene three. P1 tries to pull the near end alone. P2 sees the effort,
// goes around the front and takes the other end to help.
duo(nearEnd(),watchP1());log('Reach sofa',pair());
const sofa=cargo('sofa');
duo(take(p,'sofa'),wait(1));
const startX=sofa.x,startZ=sofa.z;
const reach=Math.hypot(p.x-sofa.x,p.z-sofa.z);
const pull=[+((p.x-sofa.x)/reach).toFixed(5),+((p.z-sofa.z)/reach).toFixed(5)];
log('Try alone',pair());
still(38,pull);
const moved=Math.hypot(sofa.x-startX,sofa.z-startZ);
if(moved<.175||moved>.181||q.hold||!p.hold)throw Error('The sofa must move just a little with one mover');
log('Solo pull stopped after',moved.toFixed(3),'m',pair());
function* lendAHand(){
 yield* walk(q,[-5.32,.54],[sofa.x-1.33,.52],[sofa.x-1.33,sofa.z]);
 yield* take(q,'sofa')
}
duo(wait(1),lendAHand());
log('Carry sofa through hallway',pair());
// Carry it through the door lengthwise. In the yard, one mover rotates it
// with Q while the other walks around to the free end.
if(!sofa.mate)throw Error('Sofa requires two hands');
function carry(x,z){
  for(let i=0;i<220;i++){
    const a=x-sofa.x,b=z-sofa.z,d=Math.hypot(a,b);
    if(d<.066)break;
    const len=Math.max(.21,d),vec=[+(a/len).toFixed(5),+(b/len).toFixed(5)];
    frame(vec,vec);
  }
  if(Math.hypot(x-sofa.x,z-sofa.z)>.09)throw Error('Sofa blocked at '+fmt(sofa)+' between '+fmt(p)+' and '+fmt(q));
}
carry(-4.69,-.96);carry(-.24,-.94);carry(2,-.43);carry(4.60,-.39);
pause(10);log('Set down one end',fmt(sofa),fmt(p),fmt(q));
frame([],open);pause(4);
if(p.hold!==sofa||q.hold)throw Error('Sofa handoff failed');
function* pivot(){
  // Hold Q for 40 ticks, allowing a little clearance for the suitcase.
  yield* wait(5);yield [0,0,'turn'];yield* wait(39);yield [0,0,'unturn'];
  log('Pivot',fmt(p),'at',sofa.rot*180/Math.PI,'degrees');
  yield* wait(6);
}
function* reposition(){
  yield* walk(q,[sofa.x-1.47,sofa.z+1.44],[sofa.x+.80,sofa.z+1.53]);
  yield* wait(19);
  yield* wait(7);yield hands;yield* wait(10)
}
duo(pivot(),reposition());
log('New grips',fmt(sofa),fmt(p),fmt(q));
if(!sofa.mate||p.z>=sofa.z||q.z<=sofa.z)throw Error('Need two opposing grips across the truck');
carry(4.52,1.46);pause(10);
frame([0,0,'aim']);pause(5);frame([],[0,0,'aim']);
// Show one complete rocking cycle, then have only P1 release during the
// second forward peak. The second aim action already consumed one tick.
if(!sim.swing?.active||sim.swing.piece!==sofa)throw Error('Cooperative swing failed to start');
pause(Math.round((1.68+.42)/dt)-1);
log('Swing vector',sim.swing.dx,sim.swing.dz,fmt(p),fmt(q));
if(sim.swing.sign!==1||Math.abs(sim.swing.wave)<.78||!sim.swing.dx)throw Error('Swing pointed away from the van');
log('Swing release',fmt(sofa),'after',(sim.elapsed-sim.swing.start).toFixed(2)+'s');
frame([0,0,'release']);
log('Launch',sofa.vx,sofa.vz);
if(p.hold||q.hold||!sofa.shot||sofa.vy<=0||sofa.vx<=0||sofa.vz>-.8)throw Error('Missed the positive swing');
pause(39);inspect();


// Scene four. Bring the suitcase to the sloping ramp and step clear as
// soon as the hands open. Gravity and impacts are left to the simulator.
const suitcase=cargo('suitcase');
function* collectCase(){
 yield* walk(p,[3.94,-.97],[3.92,-2.02]);
 yield* take(p,'suitcase');
 yield* walk(p,[5.01,-1.78],[5.10,-.06],[6.36,-.06]);
}
function* watch(){
 yield* wait(4);yield* walk(q,[4.21,2.35],[3.84,1.36]);
 yield* wait(10);yield* walk(q,[4.10,1.19])
}
duo(collectCase(),watch());pause(14);
log('Release on ramp',pair(),suitcase.hx,suitcase.hz);
if(suitcase.x>=sim.truck.rear||suitcase.x<sim.truck.rear-.55||sim.canPlace(0))throw Error('Need to let go over the slope');
frame([0,-1,'ungrip']);still(10,up);pause(5);still(3,[-.6,.65]);pause(3);
log('Sliding',pair(),fmt(suitcase),suitcase.y);
pause(50);
inspect();
if(!sofa.delivered||!sofa.wasThrown||suitcase.inBay||suitcase.x>=sim.truck.rear-sim.truck.ramp)throw Error('Cargo did not slide off the ramp');
// Scene five. Pick up that same suitcase at the foot of the ramp and
// walk over the threshold, leaving open space between it and the sofa.
function* recover(){
 yield* wait(5);yield* walk(p,[5.04,-1.37],[4.97,-.12]);
 yield* take(p,'suitcase');
 yield* walk(p,[5.85,.79],[7.68,.82]);
}
function* stepBack(){
 yield* walk(q,[3.68,1.23],[3.87,1.18])
}
duo(recover(),stepBack());pause(13);
log('Place on deck',pair(),sim.placement(0));
if(!sim.canPlace(0)||sim.placement(0).y!==sim.truck.deck||p.x<sim.truck.rear)throw Error('Suitcase not fully aboard');
frame(open);pause(22);
still(8,left);pause(5);still(2,[.8,0]);pause(32);inspect();
if(sim.count!==2||!suitcase.delivered||suitcase.wasThrown||!sofa.delivered||sim.stats.throws!==1)throw Error('Expected two deliveries');
log('End',frames.length,'frames');
console.log(JSON.stringify(frames));




