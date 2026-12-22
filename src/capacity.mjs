// Truck-only integration test, run with node capacity.mjs. No room navigation.
// Each approach starts with one disconnected item on the pavement.
// From the pickup onwards use only real inputs, including walking up the
// ramp. No writes to the bay, delivered flags, scores or release poses.
import assert from 'node:assert/strict';
import {makeSim,overlaps} from './sim.mjs';
import {cargoBay} from './bay.mjs';

const levels=[];
globalThis.overpackedLevel=l=>levels.push(l);
try{
  for(let n=1;n<=10;n++)await import('./levels/'+String(n).padStart(2,'0')+'.js');
}finally{delete globalThis.overpackedLevel}
assert.equal(levels.length,10);

// Throw only lightweight pieces toward the cab. Heavier cargo is
// grouped at the rear in short towers within the player's vertical reach.
// The plan only selects approach points and actions, never final poses.
const margin=.027;
const depth=line=>2*Math.max(...line.map(o=>o.hz))+margin;
// A thrown parcel needs room for every yaw. A carried one must allow the mover through.
const lane=(o,toss)=>o===toss?2*Math.hypot(o.rx,o.rz)+margin:2*Math.max(.444,o.hz)+margin;
function order(line){
  // Once both hands have to touch, a wider lower item can block the
  // second mover. Approach the narrow heavy pieces first.
  const sorted=[...line].sort((a,b)=>Number(b.large)-Number(a.large)||(b.large&&a.large?a.hz-b.hz:0)||Number(a.id==='fragile')-Number(b.id==='fragile')||a.height-b.height);
  if(sorted.slice(0,-1).reduce((n,o)=>n+o.height,0)>1.61)return;
  // With rear faces almost aligned, the next centre must still be
  // supported by the top piece. Do not rely on an automatic stack snap.
  for(let i=1;i<sorted.length;i++)if(sorted[i].hx>2*sorted[i-1].hx-.018)return;
  return sorted
}
function edgeFor(lines,t){
  const centered=t.z-lines.reduce((n,g)=>n+depth(g),0)/2;
  return lines.length>1?Math.max(t.z-t.hz+.08,centered-.07):centered
}
function rearPlan(rest){
  const rows=rest.slice().sort((a,b)=>b.hz-a.hz||a.height-b.height);
  const best=[{space:0,lines:[]}];
  for(let j=1;j<=rows.length;j++){
    let opt={space:Infinity};
    for(let k=Math.max(0,j-3);k<j;k++){
      const group=order(rows.slice(k,j));if(!group)continue;
      const space=best[k].space+depth(group);
      if(space<opt.space)opt={space,lines:[...best[k].lines,group]}
    }
    best.push(opt)
  }
  return best.at(-1)
}
function plan(s){
  const available=s.truck.hz*2-.16;
  let seed=s.route.id+17,best=Infinity;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2**32}
  for(let attempt=0;attempt<4000;attempt++){
    const pool=s.pieces.map(o=>({o,rank:attempt?rand():o.hx+o.hz})).sort((a,b)=>b.rank-a.rank);
    const toss=pool.find(({o})=>!o.large&&o.id!=='fragile'&&Math.hypot(o.rx,o.rz)<.46)?.o;
    assert(toss,'Expected at least one compact parcel');
    const front=[[toss]],rest=[];let used=lane(toss,toss);
    for(const {o} of pool){
      if(o===toss)continue;
      if(!o.large&&o.id!=='fragile'&&used+lane(o,toss)<=available){
        used+=lane(o,toss);front.push([o])
      }else rest.push(o)
    }
    // Leave space for bulky furniture at the ramp, across the full width.
    const room=s.truck.front-s.truck.rear-2*Math.max(...s.pieces.map(o=>o.hx))-.32;
    for(const g of front.slice(1)){
      const next=rest.findIndex(o=>!o.large&&o.id!=='fragile'&&
        o.hz<=Math.max(.444,g[0].hz)&&2*(g[0].hx+o.hx)+.06<room);
      if(next>=0)g.push(...rest.splice(next,1));
    }
    const rear=rearPlan(rest);
    if(rear.space<=available){
      const heavy=g=>g.some(o=>o.large);
      rear.lines.sort((a,b)=>Number(heavy(b))-Number(heavy(a)));
      const side=edgeFor(rear.lines,s.truck)+rear.lines.filter(heavy).reduce((n,g)=>n+depth(g),0);
      // Keep the second carrier clear of the side rail. Load the throwing
      // lane last so that its rotating cargo cannot obstruct a deep carry.
      if(side+.45+.442<=s.truck.z+s.truck.hz-.065){
        front.sort(([a],[b])=>Number(a===toss)-Number(b===toss)||a.hx-b.hx);
        return {front,rear:rear.lines,toss}
      }
    }
    best=Math.min(best,rear.space)
  }
  throw Error('No rear plan. Needed '+best+' m, available '+available+' m')
}
function audit(s){
  const {truck:t,pieces}=s;
  const eps=1e-4;
  for(const [i,o] of pieces.entries()){
    assert(o.inBay&&o.delivered&&o.loaded&&o.rest>=.22,o.id+' unsettled');
    assert([o.vx,o.vy,o.vz,o.spin,o.pitch,o.roll].every(v=>v===0)&&!o.tumble,o.id+' moving');
    const c=Math.abs(Math.cos(o.rot)),sn=Math.abs(Math.sin(o.rot));
    assert(Math.abs(o.hx-o.rx*c-o.rz*sn)<eps&&Math.abs(o.hz-o.rx*sn-o.rz*c)<eps,o.id+' stale footprint');
    assert(o.x-o.hx>=t.x-t.hx-eps&&o.x+o.hx<=t.x+t.hx-.07+eps,o.id+' outside deck length');
    assert(Math.abs(o.z-t.z)+o.hz<=t.hz-.065+eps,o.id+' outside deck width');
    assert(o.y>=t.deck-eps);
    const touching=pieces.filter(b=>b!==o&&overlaps(o,b)&&Math.abs(o.y-b.y-b.height)<eps);
    assert(Math.abs(o.y-t.deck)<eps||touching.some(b=>
      Math.abs(o.x-b.x)<=b.hx+.01&&Math.abs(o.z-b.z)<=b.hz+.01),o.id+' unsupported');
    for(const b of pieces.slice(i+1))if(overlaps(o,b)){
      assert(o.y+o.height<=b.y+eps||b.y+b.height<=o.y+eps,o.id+' penetrates '+b.id)
    }
  }
}
function verifyRest(s){
  // Finishing stops sim.step, so run unmodified contact physics on a copy
  // of the actual final coordinates for two additional simulated seconds.
  const fail=()=>assert.fail('Cargo moved after completion');
  const copy={truck:s.truck,pieces:s.pieces.map(o=>({...o})),players:[],elapsed:s.elapsed};
  const bay=cargoBay(copy,{say:fail,sound:fail,unscore:fail,score:fail,exit:fail});
  for(let i=0;i<240;i++){
    copy.elapsed+=1/120;
    for(const o of copy.pieces)bay.advance(o,1/120)
  }
  audit(copy);
  for(const [i,o] of copy.pieces.entries()){
    const orig=s.pieces[i];
    assert(Math.hypot(o.x-orig.x,o.y-orig.y,o.z-orig.z)<1e-5&&o.rot===orig.rot,'Cargo drifted')
  }
}
function stage(s,o,gap,z,fling,group,deep){
  const [p,q]=s.players,t=s.truck;
  const x=t.x-t.hx-gap;
  o.x=x;o.z=z;
  if(o.plug)o.plug.state='released';
  p.x=x-o.hx-(o.large?.715:.465);p.z=z;
  if(q){
    q.x=o.large?x+.41*o.hx:0;
    q.z=o.large?z+o.hz+.465:8;
  }
  for(const b of [o,...s.players])assert(!s.bump(b,b.x,b.z),'Blocked staging '+o.id);
  s.act('grip');assert(p.hold===o,'First grip missed '+o.id);
  if(o.large){
    assert(q);s.act('grip',1);assert(q.hold===o,'Second grip missed '+o.id);
    assert.equal(q.gripSide,-p.gripSide)
  }
  const before=s.count,yaw=o.rot;
  if(fling){
    assert(!o.large&&o.id!=='fragile');assert(s.inRange(0),o.id+' out of range');
    const arc=s.trajectory(p);
    assert(Math.abs(arc.vx*arc.t-arc.dx)<1e-6);
    s.act('throw');assert(o.shot&&o.spin&&o.tumble,'Throw did not impart spin')
  }else{
    assert(!s.canPlace(0),'Truck reached from pavement');
    const later=group.slice(group.indexOf(o));
    let offset=.005+.024*(later.length-1);
    for(let i=1;i<later.length;i++)offset+=Math.max(0,later[i].hx-2*later[i-1].hx+.04);
    if(!o.large&&later.some(b=>b.large))offset+=.12;
    const target=deep?t.front-o.hx-.03-(group[0]===o?0:2*group[0].hx+.04):t.x-t.hx+o.hx+offset;
    const input=o.large?[[1,0],[1,0]]:[[1,0]];
    const creep=input.map(()=>[.1,0]);
    // Approach slowly near the edge to keep the last few centimetres precise.
    // The heaviest two-person bed now crosses the ramp at 1.768 m/s.
    for(let j=0;j<540&&o.x<target;j++){
      const last=o.x;
      s.step(1/60,o.x<target-.20?input:creep);
      if(j>80&&Math.abs(o.x-last)<1e-7)break
    }
    if(deep)assert(o.x>=target-.03,'Front short '+o.id+' '+[o.x,target,z]);
    const site=s.placement(0);
    assert(site&&s.canPlace(0),'Cannot place '+o.id+' at '+[o.x,z]+' target '+target+' blockers '+s.players.map(b=>s.bump(b,b.x+.06,b.z,s.group(b))?.id||'-'));
    const pose=[o.x,o.z,o.rot];
    assert(Math.abs(site.x-o.x)+Math.abs(site.z-o.z)<1e-6);
    s.act('ungrip');
    assert.deepEqual([o.x,o.z,o.rot],pose,'Release moved '+o.id)
  }
  assert(!p.hold&&!q?.hold);
  for(let i=0;i<120&&(!o.delivered||o.rest<.30)&&!s.finished;i++)s.step(1/30);
  assert(o.delivered&&o.inBay,o.id+' not loaded at '+[o.x,o.y,o.z]+' (yaw '+o.rot+')');
  assert.equal(s.count,before+1,'A previous item was ejected');
  assert.equal(o.wasThrown,fling);
  if(fling)assert(Math.abs(o.rot-yaw)>.001,'Throw settled without changing yaw');
  s.step(.48)
}
function run(l,duo){
  const original=makeSim(l,{duo});
  // Park the untouched pieces far away, leaving no fixtures, moving hazards
  // or pets in the test lane. Retain the actual simulated shapes and truck.
  const cargo=l.cargo.map(([id],i)=>[id,-12+i%5*2.7,-9+Math.floor(i/5)*3.4]);
  const s=makeSim({id:l.id,truck:l.truck,cargo,par:l.par,spawn:[3,0]},{duo});
  const specs=b=>[b.id,b.hx,b.hz,b.height];
  assert.deepEqual(s.pieces.map(specs),original.pieces.map(specs));
  assert.deepEqual(s.truck,original.truck);
  const {front,rear,toss}=plan(s);
  for(const lines of [front,rear]){
    const width=lines===front?g=>lane(g[0],toss):depth;
    let edge=lines===rear?edgeFor(lines,s.truck):s.truck.z-lines.reduce((n,g)=>n+width(g),0)/2;
    for(const group of lines){
      const z=edge+width(group)/2;edge+=width(group);
      for(const o of group){
        const gap=o===toss?o.hx+2.03:3.45;
        stage(s,o,gap,z,o===toss,group,lines===front)
      }
    }
  }
  assert(s.finished);assert.equal(s.count,s.pieces.length);
  assert.equal(s.stats.thrown+s.stats.placed,s.count);
  assert.equal(s.stats.faults,0);assert.equal(s.stats.thrown,1);
  audit(s);verifyRest(s);
  return {house:l.id,players:s.players.length,loaded:s.count,thrown:s.stats.thrown,placed:s.stats.placed}
}
// Exercise the actual two-person swing separately from the capacity plan.
// Q turns the long side toward Z so the active throw is perpendicular to it.
function verifySwing(l,id){
  const x=l.truck.x-l.truck.cols*.82-2.69,z=l.truck.z;
  const s=makeSim({id:l.id,truck:l.truck,cargo:[[id,x,z]],par:l.par,spawn:[0,0]},{duo:true});
  const [p,q]=s.players,o=s.pieces[0];
  p.x=x-o.hx-.465;p.z=z;
  q.x=x;q.z=z-Math.hypot(o.hx,o.hz)-.47;
  s.act('grip');assert.equal(p.hold,o);
  assert.equal(s.trajectory(p),null);
  s.act('turn');s.step(1);s.act('unturn');
  assert(o.hz>o.hx&&Math.abs(o.rot-Math.PI/2)<1e-5,id+' should turn to face the rear');
  // Positive Y rotation takes the first grip from -X to +Z.
  s.act('grip',1);assert.equal(q.hold,o);
  s.act('aim');s.step(.15);
  assert(!s.swing.active);assert.equal(s.trajectory(p),null);
  s.act('aim',1);assert(s.swing.active);
  s.step(.42);
  const forward=s.trajectory(p);
  assert(forward.atTruck&&forward.vx>0&&forward.vz===0);
  s.step(.42);assert.equal(s.trajectory(p),null);
  s.step(.42);
  const reverse=s.trajectory(q);
  assert(!reverse.atTruck&&reverse.vx===-forward.vx&&reverse.vz===0);
  s.step(.84);assert.equal(s.swing.sign,1);
  const launchYaw=o.rot;
  s.act('release',1);
  assert(!p.hold&&!q.hold&&o.shot&&o.tumble&&o.spin,'One release must launch both ends');
  const spinSign=Math.sign(o.spin);
  s.step(.1);
  assert(!p.hold&&!q.hold&&o.shot);
  for(let i=0;i<120&&!s.finished;i++)s.step(1/30);
  assert(s.finished&&o.inBay&&o.delivered&&o.wasThrown,'Swing did not load '+id);
  assert((o.rot-launchYaw)*spinSign>.001&&!o.spin,id+' did not spin and settle');
  audit(s);verifyRest(s);
}
const results=[];
for(const l of levels)for(const duo of [false,true]){
  try{results.push(run(l,duo))}
  catch(e){console.error('House '+l.id+' '+(duo?'2P':'1P')+' / '+e.message.slice(0,180));process.exitCode=1}
}
console.table(results);
console.log('Truck-only staged rear loading, no navigation. Stable loads '+results.length+'/20.');
const checked=new Set();
for(const l of levels)for(const o of makeSim(l,{duo:true}).pieces){
  if(!o.large||checked.has(o.id))continue;
  verifySwing(l,o.id);checked.add(o.id)
}
console.log('Stable two-carrier throws:',[...checked].join(', '));


