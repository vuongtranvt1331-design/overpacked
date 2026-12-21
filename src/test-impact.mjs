// Node-only tests. Use the real slap, pickup and throw actions, then compare
// stable collision bounds with the dimensions of the corresponding 3D mesh.
import assert from 'node:assert/strict';
import {makeSim,setTip,shapes,canTip} from './sim.mjs';
import {overlaps,orient} from './footprint.mjs';
import {prop} from './scene.mjs';
import {snapshot,mirror} from './mirror.mjs';
import {checkpoint,restore} from './history.mjs';

const close=(a,b,tolerance=.0005)=>assert(Math.abs(a-b)<=tolerance,a+' != '+b);
const room=(id,x=-3)=>({id:1,truck:{},spawn:[x-1,0],cargo:[[id,x,0],['bag',-10,5]]});
const game=r=>makeSim(r,{duo:true});
const thrown=['monitor','tv','radio'];
const topple=Object.keys(shapes).filter(canTip);
for(const id of topple){
 const [o]=game(room(id)).pieces;
 const box=prop(id).geometry.boundingBox;
 const size=box.max.clone().sub(box.min);
 size.multiplyScalar(Math.min(1,2*o.rx/size.x,2*o.rz/size.z));
 orient(o,.53);
 for(const face of [1,-1,0]){
  setTip(o,face);
  assert.equal(o.tip,face);
  close(o.height,face?size.z:size.y);
  close(o.rz,face?size.y/2:shapes[id][1]);
  close(o.hx,o.cx*o.rx+o.sx*o.rz);close(o.hz,o.sx*o.rx+o.cx*o.rz)
 }
}
for(const id of [...topple.filter(id=>id!=='monitor'),'box']){
 const s=game(room(id)),[o]=s.pieces;
 if(o.plug)o.plug.state='released';
 s.act('context');s.step(.65);
 assert(o.x>o.x0+.3,id+' should slide forward');
 assert.equal(s.stats.throws,0);assert.equal(s.stats.slaps,1);
 assert.equal(Math.abs(o.tip),id==='box'?0:1);
 close(o.y,0);close(o.pitch,0);close(o.roll,0);
 s.players[0].x=o.x-1;s.act('grab');s.step(.25);
 assert.equal(o.owner,s.players[0]);assert.equal(o.tip,0);
 close(o.rz,shapes[id][1]);close(o.pitch,0)
}
for(const id of ['tv','monitor','washer','sofa']){
 const s=game(room(id)),[o]=s.pieces;
 s.act('slap');s.step(.5);
 close(o.x,o.x0);assert.equal(o.tip,0)
}
{
 const r=room('chair');r.walls=[[-2,.49,5,.12]];
 const s=game(r),[o]=s.pieces;
 s.act('slap');s.step(.65);
 assert.equal(o.tip,0,'Falling against a wall must be blocked');
 assert(!overlaps(o,s.walls[0]))
}
{
 // There is room for both stable poses but the TV's top corner cannot
 // swing past the wall. The denial must leave its upright bounds intact.
 const r=room('tv');r.walls=[[-3,.337,4,.1]];
 const s=game(r),[o]=s.pieces;
 o.plug.state='released';s.tipImpact(o);
 assert.equal(o.tip,0);close(o.rz,shapes.tv[1]);close(o.height,.56);
 o.z=-.3;o.vz=-2;s.tipImpact(o);s.started=true;s.step(.4);
 assert.equal(o.tip,-1);close(o.pitch,0);assert(!overlaps(o,s.walls[0]))
}
for(const id of thrown)for(const onTruck of [false,true]){
 const r=room(id,onTruck?4.25:-3),s=game(r),[o]=s.pieces;
 s.act('grab');s.act('throw');s.step(3);
 assert.equal(s.stats.throws,1);
 assert.equal(o.inBay,onTruck);assert.equal(o.delivered,onTruck);
 assert.equal(o.tip,1,id+' should land face down');close(o.pitch,0);
 close(o.y,onTruck?s.truck.deck:0);
 const peer=game(r),saved=game(r);
 mirror(peer,JSON.parse(JSON.stringify(snapshot(s,[]))),()=>{});
 assert(restore(saved,JSON.parse(JSON.stringify(checkpoint(s)))));
 for(const b of [peer.pieces[0],saved.pieces[0]]){
  assert.equal(o.tip,b.tip);close(o.height,b.height);close(o.rz,b.rz);
  close(o.hx,b.hx);close(o.hz,b.hz)
 }
 Object.assign(s.players[0],{x:o.x-1,z:o.z});
 s.act('grab');s.step(.3);
 assert.equal(o.owner,s.players[0]);assert.equal(o.tip,0);
 assert(!o.delivered);close(o.pitch,0);
 s.act('grab');s.step(1);
 assert.equal(o.tip,0,'Gentle placement stays upright')
}
console.log('Impact tests passed. Meshes',topple.length,'street and truck throws',thrown.length*2);
