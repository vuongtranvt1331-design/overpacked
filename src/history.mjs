// One co-op save per browser. Either machine may receive the authoritative
// checkpoint and later host a new room. Never persist input, connections,
// model instances, passcodes or references between live physics bodies.
import {makeSim,shapes,setTip,canTip} from './sim.mjs';
import {orient,overlaps} from './footprint.mjs';
import {fragileScenery} from './homes.mjs';
import {inTerritory} from './wildlife.mjs';

const key='overpacked.coop.history.1',version=1;
const avatars=['ppa','tbv','fox','bunny','bear','bot'];
const counters=['hits','jumps','slaps','throws','drops','devices','faults','petBumps'];
const fields='v id level savedAt skins assist elapsed count total stats players pieces broken devices pet'.split(' ');
const contractFields=fields.concat('tier','readyAt');
const between=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const whole=(x,lo,hi)=>Number.isInteger(x)&&between(x,lo,hi);
const list=(v,n)=>Array.isArray(v)&&v.length===n;
const card=x=>whole(x,1,10);
const point=(x,z)=>between(x,-14,14)&&between(z,-11.5,11.5);
const angle=x=>between(x,-1e7,1e7);
const saveTime=x=>whole(x,1,8640000000000000);
const layoutCache=new WeakMap();
function layout(r){
 if(layoutCache.has(r))return layoutCache.get(r);
 // Version of this exact level geometry, not just its display name.
 const text=JSON.stringify([r.id,r.spawn,r.truck,r.house,r.pet,r.cargo,r.walls,r.fixtures,r.devices,r.par,r.bonus]);
 let n=0;for(let i=0;i<text.length;i++)n=(Math.imul(n,31)+text.charCodeAt(i))>>>0;
 const id=text.length+'.'+n;layoutCache.set(r,id);return id
}
const floorFlag=1,bayFlag=2,thrownFlag=4,detachedFlag=8,carryFlag=16,flightFlag=32,liftFlag=64;
export function checkpoint(s,skins=['ppa','tbv'],assist=false){
 if(!s?.truck||s.players.length!==2||!s.started||s.finished||!s.elapsed)return null;
 const a=s.pet;
 const data={...(s.route.tier?{tier:s.route.tier,readyAt:s.readyAt}:{}),v:version,id:s.route.id,level:layout(s.route),savedAt:Date.now(),
  skins:skins.slice(),assist:!!assist,elapsed:s.elapsed,count:s.count,total:s.pieces.length,
  stats:counters.map(k=>s.stats[k]||0),
  players:s.players.map(p=>[p.vault?.axis==='x'?p.vault.from:p.x,p.vault?.axis==='z'?p.vault.from:p.z,p.yaw,p.look,p.slow,p.slowFactor,Math.max(0,p.cool)]),
  pieces:s.pieces.map(o=>[o.id,o.x,o.z,o.rot,o.y,
   (o.delivered?floorFlag:0)|(o.inBay?bayFlag:0)|(o.delivered&&o.wasThrown?thrownFlag:0)|
   (o.detached?detachedFlag:0)|(o.owner?carryFlag:0)|(o.shot||o.flight>0?flightFlag:0)|(o.lifting?liftFlag:0)|(o.tip===1?128:o.tip===-1?256:0),
   o.delivered?o.order:-1,o.plug?.state==='released'?1:0,o.strikes||0,
   o.shattered?Math.max(.001,o.respawn):0,o.shatterSeq||0,Math.max(0,o.cool)]),
  broken:s.fixtures.flatMap((f,i)=>f.broken?[i]:[]),
  devices:s.devices.map(d=>[d.x,d.z,!!d.open,!!d.pressed]),
  pet:a?[a.x,a.z,a.yaw,a.time,a.rest]:null
 };
 return validCheckpoint(data,s.route)?data:null
}

export function validCheckpoint(data,route){
 const current=data&&Object.hasOwn(data,'tier'),schema=current?contractFields:fields;
 if(current&&(!whole(data.tier,1,3)||!between(data.readyAt,0,data.elapsed)||data.total<4))return false;
 if(!data||Object.getPrototypeOf(data)!==Object.prototype||Object.keys(data).length!==schema.length||
  !schema.every(k=>Object.hasOwn(data,k))||data.v!==version||!card(data.id)||!saveTime(data.savedAt)||
  typeof data.level!=='string'||!/^\d{1,7}\.\d{1,10}$/.test(data.level)||
  typeof data.assist!=='boolean'||!list(data.skins,2)||!data.skins.every(x=>avatars.includes(x))||
  !between(data.elapsed,.000001,1e8)||!whole(data.total,1,96)||!whole(data.count,0,data.total-(current?0:1))||
  !list(data.players,2)||!list(data.pieces,data.total)||!list(data.stats,counters.length)||
  !data.stats.every(n=>whole(n,0,1e10))||!Array.isArray(data.broken)||data.broken.length>256||
  !Array.isArray(data.devices)||data.devices.length>96)return false;
 if(route?.timed&&data.elapsed>=Math.ceil(route.par*(data.assist?1.65:1)))return false;
 if(route&&(route.id!==data.id||route.tier!==data.tier||!Array.isArray(route.cargo)||route.cargo.length!==data.total||
   data.level!==layout(route)||data.devices.length!==(route.devices?.length||0)||!!route.pet!==!!data.pet))return false;
 for(const p of data.players){
  if(!list(p,7)||!point(p[0],p[1])||!angle(p[2])||!angle(p[3])||
     !between(p[4],0,5)||!between(p[5],.1,1)||!between(p[6],0,5))return false
 }
 const orders=new Set();
 for(const [i,row] of data.pieces.entries()){
  if(!list(row,12))return false;
  const [id,x,z,rot,y,f,order,unplugged,hits,respawn,seq,cool]=row;
  if(typeof id!=='string'||!Object.hasOwn(shapes,id)||route&&route.cargo[i]?.[0]!==id||
    !point(x,z)||!angle(rot)||!between(y,0,60)||!whole(f,0,383)||(f&384)&&!canTip(id)||!whole(unplugged,0,1)||
    !whole(hits,0,3)||!between(respawn,0,1)||!whole(seq,0,1e8)||!between(cool,0,5)||
    id!=='fragile'&&(hits||respawn||seq)||!!respawn!==(hits===3))return false;
  if(unplugged&&!['tv','radio','fan','washer','stove'].includes(id)||
    f&liftFlag&&id!=='monitor'||f&detachedFlag&&id!=='monitor'&&id!=='toilet')return false;
  const done=!!(f&floorFlag);
  if(done){
   if(!(f&bayFlag)||(f&(carryFlag|flightFlag))||respawn||!whole(order,0,data.count-1)||orders.has(order))return false;
   orders.add(order)
  }else if(order!==-1||f&thrownFlag)return false;
 }
 if(data.readyAt&&data.pieces.slice(0,-3).some(o=>!(o[5]&floorFlag)))return false;
 if(orders.size!==data.count||new Set(data.broken).size!==data.broken.length)return false;
 for(const n of data.broken)if(!whole(n,0,511)||route&&!fragileScenery.includes(route.fixtures?.[n]?.[0]))return false;
 for(const [i,d] of data.devices.entries()){
  if(!list(d,4)||!point(d[0],d[1])||typeof d[2]!=='boolean'||typeof d[3]!=='boolean')return false;
  if(route){
   const [type,x,z,,,dx,dz]=route.devices[i];
   if(Math.abs(d[0]-x)>(type==='bumper'?Math.abs(dx):0)+.0001||Math.abs(d[1]-z)>(type==='bumper'?Math.abs(dz):0)+.0001)return false
  }
 }
 const a=data.pet;
 return a===null||list(a,5)&&point(a[0],a[1])&&angle(a[2])&&between(a[3],0,1e8)&&between(a[4],0,6)
}

function populate(s,d){
 s.elapsed=d.elapsed;s.readyAt=d.readyAt||0;s.started=true;s.count=d.count;
 counters.forEach((key,i)=>s.stats[key]=d.stats[i]);
 for(const n of d.broken){
  const f=s.fixtures[n];f.broken=true;f.open=f.id!=='glass';
  if(f.open){const j=s.walls.indexOf(f);if(j>=0)s.walls.splice(j,1)}
 }
 for(const [i,[x,z,open,pressed]] of d.devices.entries())Object.assign(s.devices[i],{x,z,open,pressed});
 for(const [i,[x,z,yaw,look,slow,slowFactor,cool]] of d.players.entries()){
  Object.assign(s.players[i],{x,z,yaw,look,slow,slowFactor,cool,y:s.ground(x,z)})
 }
 if(d.pet){
  const [x,z,yaw,time,rest]=d.pet;
  if(!inTerritory(s.pet,x,z))return false;
  Object.assign(s.pet,{x,z,yaw,time,rest,y:s.ground(x,z)})
 }
 // Set down held items. A restored session never needs the old teammate's
 // key-up signal, and interrupting a joint swing cannot accidentally throw.
 const t=s.truck;
 for(const [i,row] of d.pieces.entries()){
  const [id,x,z,rot,y,f,order,unplugged,strikes,respawn,shatterSeq,cool]=row;
  const o=s.pieces[i],delivered=!!(f&floorFlag),inBay=!!(f&bayFlag),wasThrown=!!(f&thrownFlag);
  orient(o,rot);setTip(o,f&128?1:f&256?-1:0);
  if(Math.abs(x)+o.hx>13.9451||Math.abs(z)+o.hz>11.4451)return false;
  if(delivered&&(y<t.deck-.001||x<t.rear||x+o.hx>t.front+.002||Math.abs(z-t.z)>t.hz+.001))return false;
  if(inBay&&(x+o.hx<t.rear-.01||x>t.front||Math.abs(z-t.z)>t.hz+o.hz+.16))return false;
  Object.assign(o,{x,z,y:inBay?Math.max(t.deck,y):s.ground(x,z),delivered,loaded:delivered,inBay,
   age:delivered?2:0,order,wasThrown,rest:delivered?1:0,soft:inBay&&!delivered,detached:!!(f&detachedFlag),
   lifting:!!(f&liftFlag),cool});
  if(delivered){s.stats.order[order]=id;s.stats[wasThrown?'thrown':'placed']++}
  if(o.plug&&unplugged)Object.assign(o.plug,{state:'released',age:2,progress:1});
  if(id==='fragile')Object.assign(o,{strikes,shatterSeq,respawn,shattered:respawn>0})
 }
 // Restore stable outside stacks from the bottom up. A previous flight
 // height is never mistaken for a supported resting position.
 for(const o of [...s.pieces].sort((a,b)=>d.pieces[a.i][4]-d.pieces[b.i][4])){
   const y=d.pieces[o.i][4],flags=d.pieces[o.i][5];
   if(o.inBay||o.shattered||flags&(flightFlag|carryFlag)||y<=o.y+.001)continue;
   if(s.pieces.some(b=>b!==o&&!b.inBay&&!b.shattered&&Math.abs(b.y+b.height-y)<.005&&overlaps(o,b)))o.y=y
 }
 for(const o of s.pieces){
  if(o.shattered)continue;
  const flags=d.pieces[o.i][5];
  if(!o.inBay&&(flags&(carryFlag|flightFlag))&&o.x-o.hx>=t.rear&&o.x+o.hx<=t.front&&Math.abs(o.z-t.z)+o.hz<t.hz-.064){
   o.inBay=true;o.soft=true;o.y=t.deck;
   for(const b of s.pieces)if(b!==o&&b.inBay&&overlaps(o,b))o.y=Math.max(o.y,b.y+b.height)
  }
  if(o.inBay){
   if(s.pieces.some(b=>b!==o&&b.inBay&&overlaps(o,b)&&o.y<b.y+b.height-.001&&b.y<o.y+o.height-.001))return false;
   continue
  }
  if(!s.bump(o,o.x,o.z))continue;
  // A checkpoint may be captured as an airborne parcel crosses a sill.
  // Use a nearby unoccupied landing, never put the mover through a wall.
  if(!(flags&(carryFlag|flightFlag)))return false;
  let found=false;
  for(let r=.12;r<1.85&&!found;r+=.12)for(let k=0;k<24;k++){
   const x=o.x+r*Math.sin(k*Math.PI/12),z=o.z+r*Math.cos(k*Math.PI/12);
   if(x+o.hx>t.rear&&Math.abs(z-t.z)<t.hz||s.bump(o,x,z))continue;
   o.x=x;o.z=z;o.y=s.ground(x,z);found=true;break
  }
  if(!found)return false
 }
 return [...s.players,...(s.pet?[s.pet]:[])].every(p=>!s.bump(p,p.x,p.z))
}

export function restore(s,data){
 if(!s?.truck||s.started||s.players.length!==2||!validCheckpoint(data,s.route))return false;
 // Reject invalid remote scenes before touching a single live object.
 const trial=makeSim(s.route,{duo:true,assist:data.assist});
 return populate(trial,data)&&populate(s,data)
}
function blank(){return {resume:null,best:{},unlocked:1}}
let memory=null,memoryOnly=false;
export function loadHistory(){
 const h=blank();
 let raw=memory;
 try{if(!memoryOnly&&globalThis.localStorage)raw=globalThis.localStorage.getItem(key)}catch{}
 try{
  const value=JSON.parse(raw||'null');
  if(validCheckpoint(value?.resume))h.resume=value.resume;
  for(let id=1;id<=10;id++){
   const b=value?.best?.[id];if(!b||!whole(b.stars,1,5)||!between(b.time,0,1e8))continue;
   h.best[id]={stars:b.stars,time:b.time};h.unlocked=Math.min(10,id+1)
  }
 }catch{}
 return h
}
function write(h){
 memory=JSON.stringify(h);
 try{if(globalThis.localStorage){globalThis.localStorage.setItem(key,memory);memoryOnly=false;return true}}catch{}
 memoryOnly=true;
 return false
}
export function saveCheckpoint(data){
 if(!validCheckpoint(data))return false;
 const h=loadHistory();h.resume=data;return write(h)
}
export function clearCheckpoint(){
 const h=loadHistory();h.resume=null;return write(h)
}
export function recordWin(id,stars,time){
 const h=loadHistory();
 if(!card(id)||!whole(stars,1,5)||!between(time,0,1e8))return h;
 const old=h.best[id];
 h.best[id]={stars:Math.max(old?.stars||0,stars),time:Math.min(old?.time??Infinity,time)};
 h.unlocked=Math.min(10,Math.max(h.unlocked,id+1));
 if(h.resume?.id===id)h.resume=null;
 write(h);return h
}
