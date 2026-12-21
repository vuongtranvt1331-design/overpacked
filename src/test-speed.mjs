// Measured ground travel, including two-player inputs. Run with node test-speed.mjs.
import assert from 'node:assert/strict';
import {makeSim,overlaps,carryRate,RUN_SPEED,SOLO_NUDGE,shapes} from './sim.mjs';

const small=['box','fragile','suitcase','bag','radio','books','plant','chair','fan','monitor','nightstand'];
const bulky=['tv','washer','stove','bbq','crate','cabinet','toilet','battery','coffeeTable','parasol'];
const large=['table','sofa','workstation','bench','bookcase','sideboard','bed'];
const idle=[0,0],east=[1,0],west=[-1,0],south=[0,1],diagonal=[1,1];
const expected=id=>!id?1:small.includes(id)?.8:bulky.includes(id)?.65:id==='bed'?.4:.5;
const close=(a,b,label='',tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,label+' measured '+a+' expected '+b);
const position=o=>[o.x,o.z];
let measures=0,limits=0;
close(RUN_SPEED,4.42);close(SOLO_NUDGE,.18);
assert.deepEqual([...small,...bulky,...large].sort(),Object.keys(shapes).sort(),'Unclassified cargo');

// Position only the starting actors. In particular a plug must release
// through walking, and single-end limits must survive actual grip actions.
function setup(id,duo=false){
 const x=-4.5,dx=id?shapes[id][0]+.47:0;
 const s=makeSim({truck:{},spawn:[x-dx,0],cargo:[id?[id,x,0]:['box',-10,-7]]},{duo});
 if(duo)Object.assign(s.players[1],{x:x+dx,z:0});
 if(id){
  const o=s.pieces[0];
  assert(o&&o.id===id);close(carryRate(o),expected(id),id+' rate');
  assert.equal(o.large,large.includes(id));
 }
 return s
}
function measure(id,duo,input,label,frequency=60){
 const s=setup(id,duo),[p,q]=s.players,o=s.pieces[0];
 if(id){
  s.act('grip');assert(p.hold===o);
  if(duo){s.act('grip',1);assert(o.mate===q&&q.hold===o)}
 }
 const main=id?o:p;
 function run(dt){
  const count=Math.round(dt*frequency);
  for(let n=0;n<count;n++){
   s.step(1/frequency,input);
   if(id)assert(s.players.every(a=>a.hold===o&&!overlaps(a,o)),label+' lost grip or overlapped');
   if(duo)assert(!overlaps(p,q),label+' movers overlapped')
  }
 }
 // Allow acceleration, steering and disconnection before sampling the plateau.
 run(1.5);
 if(o.plug)assert.equal(o.plug.state,'released',label+' cord still attached');
 const normalized=input.map(([x,z])=>{
  const len=Math.max(1,Math.hypot(x,z));return [x/len,z/len]
 });
 const v=[0,1].map(j=>4.42*expected(id)*normalized.reduce((n,d)=>n+d[j],0)/input.length);
 // Two independent intervals catch both speed stacking and creeping acceleration.
 for(let i=0;i<2;i++){
  const [x,z]=position(main);
  run(.5);
  close((main.x-x)*2,v[0],label+' X');
  close((main.z-z)*2,v[1],label+' Z');
  if((id&&!duo)||(duo&&input[0]===input[1])){
   for(const a of s.players){
    close(a.vx,v[0],label+' mover X');close(a.vz,v[1],label+' mover Z')
   }
  }
 }
 measures++
}
for(const hz of [30,60,120]){
 for(const dir of [east,diagonal]){
  measure(null,false,[dir],'empty '+hz,hz);
  for(const id of ['box','washer','sofa','bed']){
   const both=large.includes(id);
   measure(id,both,both?[dir,dir]:[dir],id+' '+hz,hz)
  }
 }
}
for(const id of [...small,...bulky,...large]){
 // The monitor has a solid table directly behind it, so carry it sideways.
 const dir=id==='monitor'?south:east;
 if(!large.includes(id))measure(id,false,[dir],id+' single');
 measure(id,true,[dir,dir],id+' shared')
}
for(const id of ['box','crate','table','bed']){
 for(const [a,b] of [[east,idle],[idle,east],[east,west],[west,east],[[.35,0],[.35,0]]]){
  measure(id,true,[a,b],id+' pair '+[a,b])
 }
}
// An empty-handed sprint may not briefly boost a newly gripped item.
for(const id of ['box','crate']){
 const s=makeSim({truck:{},spawn:[-6,0],cargo:[[id,-2,0]]}),p=s.players[0];
 s.act('grip');assert(p.reaching);
 for(let j=0;j<120&&!p.hold;j++)s.step(1/120,[east]);
 assert(p.hold===s.pieces[0]&&!p.reaching);
 for(let j=0;j<60;j++){
  const x=p.x;s.step(1/120,[east]);
  assert((p.x-x)*120<=4.42*expected(id)+1e-5,'Approach speed leaked into '+id)
 }
}

for(const id of large){
 // Heavy furniture is still a fixed obstacle in a one-player house.
 const s=makeSim({truck:{},spawn:[-2,0],cargo:[[id,0,0],['box',-9,-7]]});
 const [o]=s.inert;
 assert.equal(o.id,id);s.act('grip');s.step(1.4,[east]);
 assert(!s.players[0].hold&&!overlaps(o,s.players[0])&&s.players[0].x<0);
 close(o.x,0);close(o.z,0)
}
for(const id of large)for(const first of [0,1]){
 const s=setup(id,true),p=s.players[first],q=s.players[1-first],o=s.pieces[0];
 Object.assign(q,{x:3,z:5});
 const [cx,cz]=position(o);
 const axial=first?west:east;
 function bounded(){
  assert(Math.hypot(o.x-cx,o.z-cz)<=.180001,id+' lone carrier moved the resting centre too far');
  assert(!o.shot&&!o.mate&&!s.stats.throws&&!o.delivered&&!overlaps(p,o));
  assert(!s.trajectory(p)&&!s.canPlace(first))
 }
 for(let n=0;n<5;n++){
  s.act('grip',first);assert(p.hold===o);
  for(let frame=0;frame<75;frame++){
   s.step(1/60,first?[idle,axial]:[axial,idle]);bounded()
  }
  close(o.z,cz,id+' nudge drift');
  close((o.x-cx)*axial[0],.18,id+' single-end limit');
  if(n===2){s.act('aim',first);s.step(.42);s.act('release',first)}
  else s.act('ungrip',first);
  s.step(.34);bounded();assert(!p.hold&&!o.owner)
 }
 s.act('grip',first);assert(p.hold===o);
 const back=first?east:west;
 for(let n=0;n<90;n++){
  s.step(1/60,first?[idle,back]:[back,idle]);bounded()
 }
 close((o.x-cx)*back[0],.18,id+' reverse single-end limit');
 const before=o.rot;
 for(let n=0;n<22;n++){
  s.step(1/60,first?[idle,south]:[south,idle]);bounded()
 }
 assert(Math.abs(o.rot-before)>.15,id+' lateral input did not pivot the grip');
 limits++
}
console.log('Travel plateau cases:',measures,'single-end limits:',limits,'cargo types:',Object.keys(shapes).length);
