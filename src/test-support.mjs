// No renderer required. All positions below are initial conditions only.
import assert from 'node:assert/strict';
import {makeSim} from './sim.mjs';
import {orient,overlaps} from './footprint.mjs';
import {overhang} from './bay.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} != ${b}`);
const xyz=o=>[o.x,o.y,o.z];
let checks=0;
function simulate(s,seconds){
 for(let j=0;j<Math.round(120*seconds);j++){
  s.step(1/120);
  for(const a of s.pieces){
   assert.ok(xyz(a).every(Number.isFinite)&&a.y>=0);
   for(const b of s.pieces)if(a.i<b.i&&overlaps(a,b)){
    assert.ok(Math.min(a.y+a.height-b.y,b.y+b.height-a.y)<=.001,'solid cargo intersected')
   }
  }
  checks++
 }
}
function stage(deck,parts){
 const x=deck?9.3:-2;
 const s=makeSim({truck:{},spawn:[-9,4],cargo:[...parts.map(([id,u,v])=>[id,x+u,v]),['bag',-8,-6]]},{duo:true});
 for(const [i,[,,,y,angle=0]] of parts.entries()){
  const o=s.pieces[i];
  Object.assign(o,{y:y+(deck?s.truck.deck:0),inBay:deck,soft:true});
  orient(o,angle)
 }
 s.act('jump');return s
}
for(const deck of [false,true]){
 // A bridge with its centre between the supports is stable even though
 // the centre itself does not touch either lower box.
 const s=stage(deck,[['box',-.55,0,0],['box',.55,0,0],['table',0,0,.54]]);
 const bridge=s.pieces[2];
 assert.equal(overhang(bridge,s.pieces),null);
 const origin=xyz(bridge);
 simulate(s,3);assert.deepEqual(xyz(bridge),origin);
 if(deck)assert.equal(s.count,3);
 // Knock a support out from under a three-layer tower. Both upper layers
 // should drop exactly one layer, then remain at rest without creeping.
 const m=stage(deck,[['box',0,0,0],['box',0,0,.54,.08],['box',0,0,1.08,-.17]]);
 const [base,mid,top]=m.pieces;
 simulate(m,1);
 const old=[mid.y,top.y];base.vx=deck?7:16;
 simulate(m,3);
 near(mid.y,old[0]-base.height);near(top.y,old[1]-base.height);
 const settled=[xyz(mid),xyz(top)];simulate(m,2);assert.deepEqual([xyz(mid),xyz(top)],settled);
 // A low table strikes only the bottom box. The two upper layers lose
 // their original support and fall onto the ground or onto the table.
 const strike=stage(deck,[['box',0,0,0],['box',0,0,.54],['box',0,0,1.08],['coffeeTable',-.95,0,0]]);
 simulate(strike,1);
 const [bottom,middle,upper,table]=strike.pieces;
 const initial=bottom.x,level=bottom.y;
 table.vx=10;simulate(strike,3);
 assert.ok(bottom.x-initial>bottom.rx*2);
 assert.ok(middle.y<level+.53&&upper.y<level+1.07);
 near(upper.y,middle.y+middle.height);
 // A diagonal beam's bounding box is much wider than its contact patch.
 const r=stage(deck,[['bench',0,0,0,Math.PI/4],['box',.37,.37,.85]]);
 const [beam,box]=r.pieces;
 assert.ok(Math.abs(beam.x-box.x)<beam.hx&&Math.abs(beam.z-box.z)<beam.hz);
 assert.ok(overhang(box,r.pieces));simulate(r,3);near(box.y,beam.y);
 // Connected but diagonally offset patches must not hold a corner.
 const d=stage(deck,[['box',-.61,.22,0],['box',.10,.58,0],['coffeeTable',0,0,.54]]);
 assert.ok(overhang(d.pieces[2],d.pieces));
}
// Walk a light box across another one, release it gently, then reach the
// top box rather than pulling the lower object up through its occupant.
{
 const s=makeSim({truck:{},spawn:[-4,0],cargo:[['box',-3,0],['box',-1,0]]});
 const [top,base]=s.pieces;
 s.act('grip');assert.equal(s.players[0].hold,top);
 for(let i=0;i<120&&top.x<base.x-.1;i++)s.step(1/120,[[1,0]]);
 assert.ok(overlaps(top,base));s.act('ungrip');simulate(s,1);
 near(top.y,base.height);assert.equal(s.near(),top);s.act('grip');
 assert.equal(s.players[0].hold,top);simulate(s,.4);
 assert.equal(base.y,0)
}
// A solo grip on one end of a heavy load never tears it down through the base.
{
 const s=stage(false,[['box',0,0,0],['table',0,0,.54]]),[base,top]=s.pieces;
 Object.assign(s.players[0],{x:top.x-1.32,z:0});
 Object.assign(s.players[1],{x:top.x+1.32,z:0});
 simulate(s,.5);s.act('grip',0);assert.equal(s.players[0].hold,top);
 simulate(s,.25);near(top.y,base.height);
 s.act('grip',1);assert.equal(s.players[1].hold,top);
 simulate(s,.25);s.act('ungrip',1);near(top.y,base.height);
 simulate(s,.25);s.act('ungrip',0);simulate(s,.4);near(top.y,base.height)
}
console.log('Stable supports, bridges, overhangs, cascading falls and stack pickup passed',checks,'steps');
