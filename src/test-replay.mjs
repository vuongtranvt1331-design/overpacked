// Replay only the packaged controls. No changes to spawns, cargo, time or scores.
import assert from 'node:assert/strict';
import {makeSim} from './sim.mjs';
import {snapshot,mirror} from './mirror.mjs';
let route,tape;
globalThis.overpackedLevel=r=>route=r;
globalThis.overpackedTour=t=>tape=t;
await import('./levels/01.js');
await import('./tour.js');
delete globalThis.overpackedLevel;
delete globalThis.overpackedTour;
for(const assist of [false,true]){
 const s=makeSim(route,{duo:true,assist}),remote=makeSim(route,{duo:true,assist});
 const [p,q]=s.players,find=id=>s.pieces.find(o=>o.id===id);
 const chair=find('chair'),sofa=find('sofa'),bag=find('suitcase');
 const peak={alone:0,together:0};
 let pulling=0,carrying=0;
 let hugs=0,tugs=0,sliding=0,launch=-1,ramp=-1,deck=-1,from,to,finalX,finalZ;
 for(const [t,[x,z,a,u,v,b]] of tape.entries()){
   if(p.hug&&q.hug&&Math.hypot(x,z)+Math.hypot(u,v)>.1)hugs++;
   if(p.hold===chair&&q.hold===chair&&x*u+z*v<-.2)tugs++;
   if(a==='release'||b==='release'){
     assert.equal(launch,-1);assert.equal(a,'release');assert.equal(b,'');
     assert(p.hold===sofa&&q.hold===sofa&&s.swing.active&&s.swing.sign);
     assert(p.aim!=null&&q.aim!=null);launch=t
   }
   if(p.hold===bag&&a==='ungrip'){
     if(ramp===-1){
       assert(!s.canPlace(0)&&bag.x<s.truck.rear&&s.ground(bag.x,bag.z)>0);
       from=bag.x;ramp=t
     }else{
       assert(s.canPlace(0)&&bag.x-bag.hx>=s.truck.rear&&p.x>=s.truck.rear);
       finalX=bag.x;finalZ=bag.z;deck=t
     }
   }
   if(a)s.act(a,0);if(b)s.act(b,1);
   if(t===launch)assert(!p.hold&&!q.hold&&sofa.shot&&sofa.vx>0&&sofa.vy>0);
   if(t===ramp)assert(!bag.inBay&&!bag.delivered&&bag.x===from);
   if(t===deck)assert(bag.inBay&&!bag.delivered&&bag.x===finalX&&bag.z===finalZ);
   const sx=sofa.x,sz=sofa.z;
   s.step(1/30,[[x,z],[u,v]]);
   if(p.hold===sofa&&!q.hold&&launch<0&&!carrying){
     if(p.straining)pulling++;
     peak.alone=Math.max(peak.alone,Math.hypot(sofa.x-sofa.x0,sofa.z-sofa.z0))
   }
   if(sofa.mate&&!s.swing&&x*u+z*v>.9){
     carrying++;
     peak.together=Math.max(peak.together,30*Math.hypot(sofa.x-sx,sofa.z-sz))
   }
   if(t>=ramp&&ramp>=0&&deck<0){
     assert(!bag.delivered&&!bag.inBay&&s.count===1);
     if(bag.vx<-.08&&!bag.owner){sliding++;to=bag.x}
   }
   if(t%5===0||[launch,ramp,deck].includes(t)){
     mirror(remote,JSON.parse(JSON.stringify(snapshot(s,[]))),()=>{});
     assert.equal(s.count,remote.count);
     for(const h of s.players)assert.equal(remote.players[h.i].straining,h.straining);
     for(const o of [...s.players,...s.pieces]){
       const copy=(o.human?remote.players:remote.pieces)[o.i];
       for(const k of ['x','y','z'])assert(Math.abs(o[k]-copy[k])<.0001)
     }
   }
 }
 assert(hugs>40&&tugs>120&&sliding>15&&from-to>1);
 assert(pulling>30&&carrying>120);
 assert(Math.abs(peak.alone-.18)<1e-6&&Math.abs(peak.together-2.21)<1e-5);
 assert(launch<ramp&&ramp<deck&&s.count===2&&s.stats.throws===1);
 assert(sofa.wasThrown&&bag.delivered&&!bag.wasThrown&&bag.x===finalX&&bag.z===finalZ);
 console.log('House 01', {assist,hugs,tugs,pulling,carrying,peak,launch,ramp,sliding,metres:+(from-to).toFixed(2),deck,delivered:s.count})
}
