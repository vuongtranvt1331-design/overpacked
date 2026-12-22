import {setTip} from './sim.mjs';
import {orient} from './footprint.mjs';
// The room creator owns one physics simulation. Only controls travel back.
// Fixed field lists keep WebRTC frames small and exclude all engine references.
const fields=s=>s.split(' ');
const hero=fields('x z y walk walking phase look yaw aim turning hug reaching straining air gripSide stun slow throwFlash throwYaw throwX throwY throwZ');
const body=fields('x y z hx hz rot tip pitch roll spin vx vy vz age detached lifting shot inBay delivered wasThrown loaded rest strikes shattered shatterSeq respawn');
const frame=fields('seq count elapsed readyAt started finished timedOut finishAge toast ttl par');
const prop=fields('x z open pressed');
const critter=fields('x z yaw running resting time mode stage');
const pendulum=fields('first need active wave sign dx dz until');
const cable=fields('age state progress');
const encode=(o,f)=>f.map(k=>typeof o[k]==='number'?Math.round(o[k]*10000)/10000:o[k]??null);
const read=(o,f,x)=>{if(!Array.isArray(x)||f.length!==x.length)return;for(let j=0;j<x.length;j++){
 const v=x[j];if(typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||v==null||typeof v==='string'&&v.length<=180)o[f[j]]=v
}};
const ref=o=>o?.i??-1;
export function snapshot(s,sounds){
 return {k:'scene',s:encode(s,frame),e:sounds.splice(0,16),
  p:s.players.map(p=>[encode(p,hero),ref(p.hold),p.anim?[p.anim.id,p.anim.t,p.anim.dt]:null]),
  o:s.pieces.map(b=>[encode(b,body),ref(b.owner),ref(b.mate),b.plug?encode(b.plug,cable):null,!!b.target]),
  d:s.devices.map(d=>encode(d,prop)),f:s.fixtures.map(f=>+!!f.broken),pet:s.pet?encode(s.pet,critter):null,
  swing:s.swing?[ref(s.swing.piece),encode(s.swing,pendulum)]:null,stars:s.rating()}
}
export function mirror(s,m,sound){
 if(!Array.isArray(m.s)||m.p?.length!==2||m.o?.length!==s.pieces.length||m.f?.length!==s.fixtures.length||m.d?.length!==s.devices.length)return;
 read(s,frame,m.s);
 for(const p of s.players){
   const [v,held,a]=m.p[p.i];read(p,hero,v);
   p.hold=s.pieces[held]||null;
   p.anim=a?{id:a[0],t:a[1],dt:a[2]}:null
 }
 for(const o of s.pieces){
   const [v,owner,mate,wire,flying]=m.o[o.i];
   read(o,body,v);orient(o,o.rot||0);setTip(o,o.tip||0);o.owner=s.players[owner]||null;o.mate=s.players[mate]||null;
   if(o.plug&&wire)read(o.plug,cable,wire);
   o.target=flying?{launchers:[o.owner]}:null
 }
 s.fixtures.forEach((f,i)=>{f.broken=!!m.f[i];f.open=f.broken&&f.id!=='glass'});
 s.devices.forEach((d,i)=>read(d,prop,m.d[i]));
 if(s.pet&&m.pet)read(s.pet,critter,m.pet);
 s.swing=null;
 if(m.swing&&s.pieces[m.swing[0]]){s.swing={piece:s.pieces[m.swing[0]]};read(s.swing,pendulum,m.swing[1])}
 if(Array.isArray(m.stars)&&m.stars.length===5)s.rating=()=>m.stars.map(Boolean);
 if(Array.isArray(m.e))for(const e of m.e.slice(0,16))if(typeof e==='string'&&/^[a-z]{1,18}$/.test(e))sound(e)
}

