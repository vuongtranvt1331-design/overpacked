// Physical button and mirrored hand state. Run with node test-grip.mjs.
import assert from 'node:assert/strict';
import {makeSim,overlaps} from './sim.mjs';
import {snapshot,mirror} from './mirror.mjs';

const still=[0,0],east=[1,0],west=[-1,0],north=[0,-1],south=[0,1];
const far=[['box',-7,6]],truck={x:9.8,z:0,cols:3,rows:2};
const near=(a,b,t=.00011)=>assert.ok(Math.abs(a-b)<=t,a+' differs from '+b);
let passed=0;
function test(name,run){
  try{run();passed++}catch(cause){throw new Error(name+' / '+cause.message,{cause})}
}

// Only the starting positions are staged. Subsequent hands, contact,
// movement and flight must come from the normal player input path.
function room(left,right,{cargo=far,walls=[]}={}){
  const s=makeSim({spawn:[left,0],truck,cargo,walls},{duo:true});
  const [a,b]=s.players;
  a.yaw=a.look=Math.PI/2;
  Object.assign(b,{x:right,z:0,yaw:-Math.PI/2,look:-Math.PI/2});
  clear(s);return s
}
function clear(s){
  const [a,b]=s.players;
  assert(!overlaps(a,b),'movers overlap');
  for(const p of s.players){
    for(const w of s.walls)assert(!overlaps(p,w),'mover passed into wall');
    for(const o of s.pieces)if(!o.shot)assert(!overlaps(p,o),'mover inside '+o.id)
  }
}
function walk(s,frames,a=still,b=still){
  for(let j=0;j<frames;j++){s.step(1/60,[a,b]);clear(s)}
}
function peerCheck(s){
  // Reuse one peer through each transition so stale references cannot
  // hide behind the default state of a newly constructed scene.
  const peer=makeSim(s.route,{duo:true});
  return ()=>{
    mirror(peer,JSON.parse(JSON.stringify(snapshot(s,[]))),()=>{});
    s.players.forEach((p,i)=>{
      const q=peer.players[i];
      near(q.x,p.x);near(q.z,p.z);
      assert.equal(!!q.reaching,!!p.reaching,'reach state not synchronized');
      assert.equal(!!q.hug,!!p.hug,'teammate grip not synchronized');
      assert.equal(q.gripSide,p.gripSide);
      assert.equal(q.hold,p.hold?peer.pieces[p.hold.i]:null)
    });
    s.pieces.forEach((o,i)=>{
      const b=peer.pieces[i];
      assert.equal(b.owner,o.owner?peer.players[o.owner.i]:null);
      assert.equal(b.mate,o.mate?peer.players[o.mate.i]:null);
      near(b.x,o.x);near(b.z,o.z);near(b.rot,o.rot);
      assert.equal(b.shot,o.shot)
    });
    assert.equal(!!peer.swing,!!s.swing);
    if(s.swing){
      assert.equal(peer.swing.piece,peer.pieces[s.swing.piece.i]);
      assert.equal(peer.swing.active,s.swing.active);assert.equal(peer.swing.sign,s.swing.sign)
    }
  }
}
function shared(first=0){
  const s=room(-.891,.891,{cargo:[['box',0,0]]}),o=s.pieces[0];
  s.act('grip',first);s.act('grip',1-first);walk(s,3);
  assert(!o.large&&o.owner===s.players[first]&&o.mate===s.players[1-first],'light box not shared');
  assert(s.players.every(p=>p.hold===o&&!p.hug),'box must take priority over a teammate');
  return s
}

test('Empty grip toggles reaching and explicit release never acquires',()=>{
  const s=room(-3,3),p=s.players[0],sync=peerCheck(s);
  s.act('ungrip');assert(!p.hold&&!p.reaching&&!p.hug);
  for(const key of ['grip','ungrip']){
    s.act('grip');walk(s,9);assert(p.reaching&&!p.hold&&!p.hug);sync();
    s.act(key);walk(s,2);assert(!p.reaching&&!p.hold&&!p.hug);sync()
  }
});
test('Approaching an item while reaching attaches, then releases at most once',()=>{
  const s=room(-3.45,4,{cargo:[['box',0,0]]}),p=s.players[0],o=s.pieces[0],sync=peerCheck(s);
  s.act('grip');assert(p.reaching&&!p.hold);sync();
  for(let i=0;i<72&&!p.hold;i++)walk(s,1,east);
  assert(p.hold===o&&o.owner===p&&!p.hug);sync();
  s.act('ungrip');s.act('ungrip');walk(s,24);
  assert(!p.hold&&!p.reaching&&!o.owner&&!o.shot);sync();
  s.act('ungrip');assert(!p.hold&&s.near()===o,'key-up must not pick up a reachable item')
});
test('A wall blocks reaching for cargo',()=>{
  const s=room(-.54,4,{cargo:[['box',.46,0]],walls:[[0,0,.12,4]]});
  s.act('grip');walk(s,40,east);
  assert(!s.players[0].hold&&!s.pieces[0].owner&&s.players[0].x<0)
});
test('A wall blocks a teammate grip',()=>{
  const s=room(-.53,.53,{walls:[[0,0,.12,4]]});
  s.act('grip');s.act('grip',1);walk(s,32,east,west);
  assert(s.players.every(p=>!p.hug&&!p.hold))
});
for(const first of [0,1]){
  test('P'+(first+1)+' catches a teammate and the teammate can pull away',()=>{
    const s=room(-1.7,1.7),p=s.players[first],q=s.players[1-first],sync=peerCheck(s);
    const towards=first?west:east;
    s.act('grip',first);assert(p.reaching&&!p.hug);sync();
    for(let j=0;j<72&&!p.hug;j++)walk(s,1,first?still:towards,first?towards:still);
    assert(p.hug&&!p.hold&&!q.hold,'no contact with teammate');sync();
    walk(s,12);
    const z=q.z,pz=p.z;
    walk(s,27,first?south:still,first?still:south);
    assert(q.z>z+.2&&p.z>pz+.2&&p.hug,'the second mover cannot pull the first');
    walk(s,12);sync();
    const center=(q.x+p.x)*.5;
    walk(s,28,west,east);
    assert(p.hug);near((q.x+p.x)*.5,center,.09);
    const start=(q.x+p.x)*.5;
    walk(s,26,east,east);
    assert(p.hug&&(q.x+p.x)*.5>start+.5);sync();
    s.act(first?'grip':'ungrip',first);walk(s,10);
    assert(!p.hug&&!p.reaching&&!q.hug);sync();
    const fixed=p.x;
    walk(s,18,first?west:still,first?still:east);
    near(p.x,fixed,.02);assert(Math.abs(q.x-p.x)>1.5)
  });
  test('Shared light cargo keeps its remaining carrier after either lets go, P'+(first+1)+' starts',()=>{
    for(const departing of [0,1]){
      const s=shared(first),o=s.pieces[0],sync=peerCheck(s);
      sync();s.act(departing?'ungrip':'grip',departing);
      assert(!s.players[departing].hold&&!s.players[departing].reaching);
      assert(o.owner===s.players[1-departing]&&!o.mate&&o.owner.hold===o);sync();
      s.act('ungrip',1-departing);walk(s,18);
      assert(!o.owner&&!o.mate&&!o.shot&&s.players.every(p=>!p.hold));sync()
    }
  });
  test('One light-cargo release launches for both, P'+(first+1)+' releases',()=>{
    const s=shared(),o=s.pieces[0],sync=peerCheck(s);
    s.act('aim',1);s.step(.15);assert(s.swing&&!s.swing.active);sync();
    s.act('aim');s.step(.42);
    assert(s.swing.active&&s.swing.sign===1);sync();
    const arc=s.trajectory(s.players[first]);assert(arc);
    s.act('release',first);assert(o.shot&&!o.owner&&!o.mate&&!s.swing);
    assert(s.players.every(p=>!p.hold&&!p.hug&&p.aim==null));
    near(o.vx,arc.vx);near(o.vz,arc.vz);sync();
    s.act('release',1-first);assert(s.stats.throws===1&&!s.stats.slaps)
  });
}
test('Linked movers stop at a wall together',()=>{
  const s=room(-.46,.46,{walls:[[1.85,0,.16,4]]});
  s.act('grip');walk(s,4);assert(s.players[0].hug);
  walk(s,52,east,east);assert(s.players.every(p=>p.x<1.85));
  assert(s.players[1].x>1.05,'pair never approached the wall')
});
test('Light cargo translates, resists equal opposite pulls and twists under tangential input',()=>{
  const s=shared(),o=s.pieces[0],sync=peerCheck(s);
  walk(s,24,east,east);assert(o.x>.6&&Math.abs(o.z)<.02);sync();
  walk(s,16);const x=o.x,z=o.z,yaw=o.rot;
  walk(s,24,west,east);near(o.x,x,.045);near(o.z,z,.045);near(o.rot,yaw,.02);
  walk(s,16);walk(s,17,south,north);
  assert(Math.abs(o.rot-yaw)>.13&&o.owner&&o.mate);sync()
});
test('A paired TV preserves the first release direction while its cord pulls loose',()=>{
  const s=room(-.91,.91,{cargo:[['tv',0,0]],walls:[[0,-2,5,.15]]}),o=s.pieces[0];
  s.act('grip',0);s.act('grip',1);assert(o.mate);
  s.act('aim',0);s.act('aim',1);s.step(.42);
  const arc=s.trajectory(s.players[1]);assert(arc);
  s.act('release',1);assert(o.pending&&o.storedAim&&o.mate);
  s.step(.24);assert(o.pending&&!o.shot);
  s.step(.086);assert(o.shot&&!o.mate&&!o.owner&&o.plug.state==='released');
  near(o.vx,arc.vx,.02);near(o.vz,arc.vz,.02)
});
test('Only take a short unobstructed step, never attach a distant prop',()=>{
  const make=(x,walls=[])=>makeSim({spawn:[0,0],truck,walls,cargo:[['suitcase',x,0]]});
  const far=make(1.45);far.act('grab');assert(!far.players[0].hold);
  near(far.players[0].x,0);near(far.pieces[0].x,1.45);
  const s=make(1.25),p=s.players[0],o=s.pieces[0];s.act('grab');assert.equal(p.hold,o);
  assert(o.x-p.x-p.hx-o.hx<=.055&&!overlaps(p,o));near(o.x,1.25);
  const waiting=make(1.45);waiting.act('grip');waiting.step(.2);
  assert(!waiting.players[0].hold&&waiting.players[0].reaching);
  waiting.step(.22,[east]);assert.equal(waiting.players[0].hold,waiting.pieces[0]);
  const wall=make(1.23,[[.68,0,.05,1]]);wall.act('grab');assert(!wall.players[0].hold);
  const high=make(.97);high.pieces[0].y=2.04;high.act('grab');assert(!high.players[0].hold)
});
const windowRoute=(vertical=true)=>({spawn:vertical?[-.65,0]:[0,-.65],cargo:far,truck,
 fixtures:[vertical?['glass',0,0,.28,2.5,1]:['glass',0,0,2.5,.28,0]]});
test('Punch, sill, airborne crossings, intact pane and mirror in both directions',()=>{
 for(const vertical of [true,false])for(const punch of [false,true]){
  const route=windowRoute(vertical),axis=vertical?'x':'z',motion=vertical?east:south,back=vertical?west:north;
  const sounds=[],s=makeSim(route,{duo:true,sound:k=>sounds.push(k)}),p=s.players[0];
  Object.assign(s.players[1],{x:-5,z:-4});
  if(punch){s.act('context');assert(s.fixtures[0].broken);s.step(.4,[motion]);assert(p[axis]<-.57)}
  else {s.step(.3,[motion]);assert(!s.fixtures[0].broken)}
  s.act('jump');s.step(.30,[motion]);assert(p.vault&&p.air&&s.fixtures[0].broken);
  const guest=makeSim(route,{duo:true});mirror(guest,snapshot(s,[]),()=>{});
  assert(guest.fixtures[0].broken&&guest.players[0].anim.id==='vault');
  s.step(.45);assert(p[axis]>.59&&!p.vault&&!p.crossing&&!p.air);
  s.step(.35,[back]);assert(p[axis]>.57);s.act('jump');s.step(.76,[back]);assert(p[axis]<-.59);
  assert.equal(sounds.filter(i=>i==='glass').length,1)
 }
});
test('A landing must be clear and cannot be shared or cross a frame',()=>{
 const s=makeSim(windowRoute(),{duo:true}),[p,q]=s.players;
 Object.assign(q,{x:1.15,z:0});s.act('jump');s.step(.8,[east]);assert(p.x<-.57&&!s.fixtures[0].broken);
 q.x=2.1;s.act('jump');s.step(.12,[east,west]);s.act('jump',1);
 for(let j=0;j<90;j++){s.step(.01,[east,west]);assert(!overlaps(p,q))}
 assert(p.x>.58&&p.x<q.x);
 const edge=makeSim({...windowRoute(),spawn:[-.65,1.02]});edge.act('jump');edge.step(.8,[east]);
 assert(!edge.fixtures[0].broken&&edge.players[0].x<-.57);
 const loaded=makeSim({...windowRoute(),spawn:[-1.6,0],cargo:[['box',-.7,0]]});
 loaded.act('grab');assert(loaded.players[0].hold);loaded.act('jump');loaded.step(.8,[east]);
 assert(!loaded.fixtures[0].broken&&loaded.players[0].x<-.57)
});
console.log('Physical grip, teammate contact, shared light cargo and mirror checks passed:',passed);
