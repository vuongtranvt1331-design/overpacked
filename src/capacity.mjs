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
function order(line,deep){
  const sorted=[...line].sort((a,b)=>Number(a.id==='fragile')-Number(b.id==='fragile')||a.height-b.height);
  if(sorted.slice(0,-1).reduce((n,o)=>n+o.height,0)>1.61)return;
  // With rear faces almost aligned, the next centre must still be
  // supported by the top piece. Do not rely on an automatic stack snap.
  if(!deep)for(let i=1;i<sorted.length;i++)if(sorted[i].hx>2*sorted[i-1].hx-.018)return;
  return sorted
}
function edgeFor(lines,t){
  const centered=t.z-lines.reduce((n,g)=>n+depth(g),0)/2;
  return lines.length>1?Math.max(t.z-t.hz+.08,centered-.07):centered
}
function rearPlan(rest,deep){
  const rows=rest.slice().sort((a,b)=>b.hz-a.hz||a.height-b.height);
  const best=[{space:0,lines:[]}];
  for(let j=1;j<=rows.length;j++){
    let opt={space:Infinity};
    for(let k=Math.max(0,j-3);k<j;k++){
      const group=order(rows.slice(k,j),deep);if(!group)continue;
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
    const front=[],rest=[];let used=0;
    for(const {o} of pool){
      if(!o.large&&o.id!=='fragile'&&used+depth([o])<=available){
        used+=depth([o]);front.push([o])
      }else rest.push(o)
    }
    for(const deep of [false,true]){
      const rear=rearPlan(rest,deep);
      if(rear.space<=available){
        // Leave the side carrier a clear route ahead of the loaded columns.
        const heavy=g=>g.some(o=>o.large);
        rear.lines.sort((a,b)=>Number(heavy(b))-Number(heavy(a)));
        const side=edgeFor(rear.lines,s.truck)+rear.lines.filter(heavy).reduce((n,g)=>n+depth(g),0);
        if(side+.45+.442<=s.truck.z+s.truck.hz-.065)return {front,rear:rear.lines}
      }
      best=Math.min(best,rear.space)
    }
  }
  throw Error('No rear plan. Needed '+best+' m, available '+available+' m')
}
function audit(s){
  const {truck:t,pieces}=s;
  const eps=1e-4;
  for(const [i,o] of pieces.entries()){
    assert(o.inBay&&o.delivered&&o.loaded&&o.rest>=.22,o.id+' unsettled');
    assert(!o.vx&&!o.vy&&!o.vz,o.id+' moving');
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
    assert(Math.hypot(o.x-orig.x,o.y-orig.y,o.z-orig.z)<1e-5,'Cargo drifted')
  }
}
function stage(s,o,gap,z,fling,group){
  const [p,q]=s.players,t=s.truck;
  const x=t.x-t.hx-gap;
  o.x=x;o.z=z;
  if(o.plug)o.plug.state='released';
  p.x=x-o.hx-(o.large?.715:.465);p.z=z;
  if(q){
    q.x=o.large?x+.41*o.hx:0;
    q.z=o.large?z+depth(group)/2+.45:8;
  }
  for(const b of [o,...s.players])assert(!s.bump(b,b.x,b.z),'Blocked staging '+o.id);
  s.act('grip');assert(p.hold===o,'First grip missed '+o.id);
  if(o.large){
    assert(q);s.act('grip',1);assert(q.hold===o,'Second grip missed '+o.id);
    assert.equal(q.gripSide,-p.gripSide)
  }
  const before=s.count;
  if(fling){
    assert(!o.large&&o.id!=='fragile');assert(s.inRange(0),o.id+' out of range');
    const arc=s.trajectory(p);
    assert(Math.abs(arc.vx*arc.t-arc.dx)<1e-6);
    s.act('throw')
  }else{
    assert(!s.canPlace(0),'Truck reached from pavement');
    const later=group.slice(group.indexOf(o));
    let offset=.005+.024*(later.length-1);
    for(let i=1;i<later.length;i++)offset+=Math.max(0,later[i].hx-2*later[i-1].hx+.04);
    if(!o.large&&later.some(b=>b.large))offset+=.12;
    const target=t.x-t.hx+o.hx+offset;
    const input=o.large?[[1,0],[1,0]]:[[1,0]];
    // Approach slowly near the edge to keep the last few centimetres precise.
    // The heaviest two-person bed now crosses the ramp at 1.768 m/s.
    for(let j=0;j<540&&o.x<target;j++){
      const last=o.x;
      s.step(o.x<target-.19?1/120:1/600,input);
      if(j>80&&Math.abs(o.x-last)<1e-7)break
    }
    const site=s.placement(0);
    assert(site&&s.canPlace(0),'Cannot place '+o.id+' at '+[o.x,z]+' target '+target+' blockers '+s.players.map(b=>s.bump(b,b.x+.06,b.z,s.group(b))?.id||'-'));
    const pose=[o.x,o.z,o.rot];
    assert(Math.abs(site.x-o.x)+Math.abs(site.z-o.z)<1e-6);
    s.act('ungrip');
    assert.deepEqual([o.x,o.z,o.rot],pose,'Release moved '+o.id)
  }
  assert(!p.hold&&!q?.hold);
  for(let i=0;i<120&&(!o.delivered||o.rest<.30)&&!s.finished;i++)s.step(1/30);
  assert(o.delivered&&o.inBay,o.id+' not loaded');
  assert.equal(s.count,before+1,'A previous item was ejected');
  assert.equal(o.wasThrown,fling);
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
  const {front,rear}=plan(s);
  for(const lines of [front,rear]){
    let edge=lines===rear?edgeFor(lines,s.truck):s.truck.z-lines.reduce((n,g)=>n+depth(g),0)/2;
    for(const group of lines){
      const z=edge+depth(group)/2;edge+=depth(group);
      for(const o of group){
        const gap=lines===front?o.hx+2.03:3.45;
        stage(s,o,gap,z,lines===front,group)
      }
    }
  }
  assert(s.finished);assert.equal(s.count,s.pieces.length);
  assert.equal(s.stats.thrown+s.stats.placed,s.count);
  assert.equal(s.stats.faults,0);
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
  s.act('grab');assert.equal(p.hold,o);
  assert.equal(s.trajectory(p),null);
  s.act('turn');s.step(1);s.act('unturn');
  assert(o.hz>o.hx&&Math.abs(o.rot-Math.PI/2)<1e-5,id+' should turn to face the rear');
  // Positive Y rotation takes the first grip from -X to +Z.
  q.x=x;q.z=z-o.hz-.465;
  s.act('grab',1);assert.equal(q.hold,o);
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
  s.act('release',1);s.step(.1);s.act('release');
  assert(!p.hold&&!q.hold&&o.shot);
  for(let i=0;i<120&&!s.finished;i++)s.step(1/30);
  assert(s.finished&&o.inBay&&o.delivered&&o.wasThrown,'Swing did not load '+id);
  assert(Math.abs(o.rot-Math.PI/2)<1e-5,id+' lost its loading orientation');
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
