// Deterministic regression cases for co-op timing, direction, and crowded loads.
import assert from 'node:assert/strict';
import {makeSim,overlaps} from './sim.mjs';
import {snapshot,mirror} from './mirror.mjs';
const truck={x:9.8,z:0,cols:3,rows:2};
let passed=0;
const check=(v,label)=>{assert.ok(v,label);passed++};
const close=(a,b)=>check(Math.abs(a-b)<1e-6,a+' differs from '+b);
const pose=(vertical=false,soloGrip=false,bed=truck)=>{
 const s=makeSim({spawn:[2.55,0],truck:bed,cargo:[['sofa',4.1,0],['bag',-3,5]]},{duo:true});
 const [p,q]=s.players,o=s.pieces[0];
 Object.assign(q,{x:6.37,z:2.1});s.act('grab');
 if(vertical){s.act('turn');s.step(1);s.act('unturn')}
 Object.assign(q,{x:vertical?4.1:5.5,z:vertical?-1.33:0});
 if(!soloGrip)s.act('grab',1);
 check(o.owner===p&&!!o.mate===!soloGrip,'grips');return s
};
function arm(s,n=0){s.act('aim',n);s.step(.17);check(!s.swing.active&&s.swing.need===1-n);s.act('aim',1-n);check(s.swing.active)}
function detached(s){
 const o=s.pieces[0];
 check(!s.swing&&!o.owner&&!o.mate,'dangling cargo grip');
 for(const p of s.players)check(!p.hold&&p.aim==null&&p.gripSide===0&&!p.turning,'carrier '+p.i+' still armed');
}
function down(s){
 detached(s);
 const o=s.pieces[0];s.step(.75);check(!o.owner&&!o.mate&&!o.shot&&!o.target&&!s.swing&&!s.stats.throws,'failed release still attached');
 close(o.vx,0);close(o.vz,0);close(o.y,0);check(!o.loaded)
}
// The person starting the swing and the person letting go are independent.
for(const vertical of [false,true])for(const sign of [-1,1])for(const first of [0,1])for(const release of [0,1]){
 const s=pose(vertical),o=s.pieces[0];arm(s,first);s.step(sign===1?.42:1.26);
 check(s.swing.sign===sign);const a=s.trajectory(s.players[first]);
 if(vertical){close(a.vz,0);close(a.vx,sign*4.2/.90)}else{close(a.vx,0);close(a.vz,sign*4.2/.90)}
 const shadow=pose(vertical);
 const copy=()=>mirror(shadow,JSON.parse(JSON.stringify(snapshot(s,[]))),()=>{});
 copy();check(shadow.swing.active&&shadow.swing.first===first&&shadow.swing.sign===sign&&shadow.swing.piece===shadow.pieces[0]);
 check(shadow.players.every(p=>p.aim!=null&&p.hold===shadow.pieces[0]),'both grips mirrored');
 s.act('release',release);
 detached(s);check(o.shot&&s.stats.throws===1,'first release did not launch immediately');
 close(o.vx,a.vx);close(o.vz,a.vz);close(o.vy,a.vy);
 copy();detached(shadow);
 const remote=shadow.pieces[0];
 check(remote.shot&&Math.hypot(remote.vx-o.vx,remote.vy-o.vy,remote.vz-o.vz)<.0001,'launch did not reach peer');
 if(first!==release){
   // A delayed key-up from the partner cannot arrest or repeat the launch.
   s.step(.48);check(o.shot);
   const before=snapshot(s,[]);s.act('release',1-release);
   assert.deepEqual(snapshot(s,[]),before);check(s.stats.throws===1&&!s.stats.slaps);
 }
 s.step(2.8);check(!!o.loaded===(vertical&&sign===1),'cargo went toward truck when it should not')
}
for(const v of [false,true]){
 const s=pose(v,true);s.act('aim');s.step(.7);s.act('release');down(s);
 for(const first of [0,1]){
   const early=pose(v);early.act('aim',first);early.step(.42);early.act('release',first);down(early);
   const waiting=pose(v);waiting.act('aim',first);waiting.step(1.81);down(waiting);
   const late=pose(v);late.act('aim',first);late.step(1.79);late.act('aim',1-first);
   check(late.swing.active);late.step(.42);late.act('release',first);
   detached(late);check(late.pieces[0].shot&&late.stats.throws===1);
 }
 const cancel=pose(v);arm(cancel);cancel.step(.42);cancel.act('cancel',0);check(!cancel.swing&&cancel.pieces[0].mate&&!cancel.pieces[0].shot);
 for(const t of [.1,.83,1.69])for(const release of [0,1]){
   const miss=pose(v);arm(miss);miss.step(t);
   const o=miss.pieces[0],x=o.x,z=o.z;
   check(!miss.swing.sign&&!miss.trajectory(miss.players[0]));
   miss.act('release',release);down(miss);close(o.x,x);close(o.z,z)
 }
}
{
 const s=pose(true);s.players[1].x+=1;arm(s);s.step(.42);
 const a=s.trajectory(s.players[0]);check(a&&a.vx>0&&a.vz>.25,'offset grips should yield a diagonal cast');
 s.act('release',1);detached(s);close(s.pieces[0].vz,a.vz);close(s.pieces[0].vx,a.vx)
}
// Two grips release independently on the ramp. Neither player may
// magnetically load the sofa by dropping their end from a distance.
for(const first of [0,1]){
 const s=pose(true,false,{...truck,rows:3}),o=s.pieces[0],[p,q]=s.players,t=s.truck;
 const east=[1,0],west=[-1,0],rear=t.x-t.hx;
 for(let j=0;j<180&&o.x<rear-.97;j++)s.step(1/120,[east,east]);
 s.step(.28);
 check(o.x>rear-1.35&&o.x<rear-.4&&s.ground(o.x,o.z)>0,'sofa did not reach ramp');
 const {x,z,rot}=o;
 check(!s.canPlace(first)&&!s.placement(1-first),'outside deck placement');
 s.act('grip',first);
 check(!s.players[first].hold&&o.owner===s.players[1-first]&&!o.mate);
 close(o.x,x);close(o.z,z);
 s.act('ungrip',1-first);detached(s);close(o.x,x);close(o.z,z);
 let sliding=false;
 for(let frame=0;frame<180;frame++){
  s.step(1/60,[west,west]);
  assert(!o.inBay&&!o.delivered&&!s.count&&!s.stats.throws&&o.x<=x+.001);
  assert(!overlaps(o,p)&&!overlaps(o,q));
  if(o.vx<-.05&&o.y>0)sliding=true
 }
 check(sliding&&o.x<rear-1.35,'heavy load remained stranded on ramp');
 close(o.y,0);close(o.z,z);close(o.rot,rot)
}
{
 // Both parcels arrive at exactly the same altitude. Their projected paths
 // cross, but the boxes must exchange momentum instead of passing through.
 const s=makeSim({truck,spawn:[-4,0],cargo:[['box',-3,0],['box',3,0]]},{duo:true});
 Object.assign(s.players[1],{x:4,z:0});s.act('grab');s.act('grab',1);
 s.act('throw');s.act('throw',1);const [a,b]=s.pieces;
 for(let j=0;j<240;j++){s.step(1/120);assert.ok(!overlaps(a,b)&&a.x<b.x)}
 check(a.x<-.32&&b.x>.32)
}
{
 const s=makeSim({truck,spawn:[0,0],cargo:[['box',-4,0],['bag',-6,0],['crate',-8,0],['suitcase',-10,0],['box',-3,4]]});
 const [a,b,c,d]=s.pieces;
 for(const [o,h] of [[a,0],[b,a.height],[c,a.height+b.height],[d,3.5]]){
   Object.assign(o,{inBay:true,rest:0,x:9.15,y:.63+h,z:1.13,loose:true});
 }
 d.z=.65;d.vz=1.45;d.vy=-1;s.act('jump');
 for(let k=0;k<480;k++){
  s.step(1/120);
  for(const i of s.pieces)for(const j of s.pieces)if(i.i<j.i&&overlaps(i,j))
    assert(i.y+i.height<=j.y+.001||j.y+j.height<=i.y+.001,'cargo penetration in pile')
 }
 check(!d.delivered&&d.z>truck.rows*1.78/2&&d.y===0,'overhang should fall out');
 check(a.delivered&&b.delivered&&c.delivered&&s.count===3,'stable base supported')
}
console.log('Swing, mirrored contacts and pile tests passed:',passed);
