import {orient,overlaps,radius} from './footprint.mjs';
export {overlaps};
import {cargoBay,mass,kickSpin,overhang} from './bay.mjs';
import {newPet,petStep,inTerritory} from './wildlife.mjs';
import {fragileScenery} from './homes.mjs';
// Fixed substeps, oriented cargo, axis-aligned walls. Coordinate system X/Z, 1 unit per metre.
export function medals(limit){
 return {gold:Math.round(limit*.75),silver:Math.round(limit*.9),bronze:limit}
}
export function medalAt(seconds,limit){
 const {gold,silver}=medals(limit);
 return seconds>limit?'Hết giờ':seconds<=gold?'Vàng':seconds<=silver?'Bạc':'Đồng'
}
export const bonusText={throwThree:'Ném thành công 3 món lên xe',throwTwo:'Ném thành công 2 món lên xe',plantFirst:'Giao chậu cây đầu tiên',noThrow:'Hoàn thành mà không ném',noSlap:'Không dùng động tác vả',noJump:'Không bấm nhảy',noHit:'Tránh thanh chắn di động',fragileFirst:'Giao bình gốm trước tiên',boxLast:'Giao thùng giấy cuối cùng',allThrow:'Ném mọi món lên xe',noDrop:'Không để hàng rơi ngoài đích',jumpOnce:'Bật nhảy ít nhất một lần',useDevice:'Sử dụng ít nhất một thiết bị'};
export const shapes={box:[.325,.285],fragile:[.25,.255],suitcase:[.318,.225],bag:[.39,.283],radio:[.397,.17],books:[.30,.225],battery:[.37,.248],crate:[.399,.39],plant:[.374,.374],chair:[.368,.386],table:[.824,.393],sofa:[.824,.393]};
shapes.tv=[.406,.177];shapes.fan=[.376,.24];shapes.washer=[.399,.364];shapes.bed=[1.19,.735];
Object.assign(shapes,{monitor:[.30,.225],toilet:[.40,.55],bbq:[.66,.42],parasol:[.64,.64],bench:[.86,.33],workstation:[.84,.42]});
Object.assign(shapes,{stove:[.52,.47],cabinet:[.65,.36],bookcase:[.78,.30],coffeeTable:[.60,.33],sideboard:[.74,.32],nightstand:[.40,.34]});
const heights={monitor:.472,toilet:.91,bbq:1.06,parasol:1.65,bench:.85,workstation:1.54,box:.54,fragile:.641,suitcase:1,bag:.544,radio:.603,books:.408,battery:.6695,crate:.5835,plant:1.395,chair:1.2471,table:.654,sofa:.8243,tv:.56,fan:1.045,washer:.891,bed:1.12};
Object.assign(heights,{stove:1.02,cabinet:1.47,bookcase:1.63,coffeeTable:.46,sideboard:.91,nightstand:.66});
// Actual depth of each rendered mesh in metres, including feet and stands.
// Upright footprints include a little handling clearance, which must not
// leave a gap under a box resting on a fallen screen.
const depths={monitor:.20426,tv:.185,radio:.29602,chair:.72966,suitcase:.412,plant:.748,fan:.44687,battery:.4935};
export const canTip=id=>Object.hasOwn(depths,id);
export function setTip(o,tip=0){
 if(!canTip(o.id))return o;
 o.tip=tip===1||tip===-1?tip:0;
 o.rz=o.tip?heights[o.id]*.5:shapes[o.id][1];
 o.height=o.tip?depths[o.id]:heights[o.id];
 return orient(o,o.rot)
}
// Base walking speed on level ground. This ratio is applied to movement,
// never to toss velocity, the joint timing window or external impulses.
export const RUN_SPEED=4.42,SOLO_NUDGE=.18;
const bulky=new Set(['tv','washer','stove','bbq','crate','cabinet','toilet','battery','coffeeTable','parasol']);
export const carryRate=o=>!o?1:o.id==='bed'?.40:o.large?.50:bulky.has(o.id)?.65:.80;
const {abs,min,max,hypot,sin,cos,atan2,PI}=Math;
const clamp=(x,a,b)=>max(a,min(b,x));
const angle=(x,z)=>atan2(x,z);
const contains=(a,b)=>abs(a.x-b.x)<b.hx&&abs(a.z-b.z)<b.hz;
function solid(x,z,w,d){return {x,z,hx:w/2,hz:d/2}}
function base(x,z,w,d){return {...solid(x,z,w,d),vx:0,vz:0,y:0,vy:0,cool:0,slide:0}}
function person(x,z,i){return {...base(x,z,.884,.884),i,human:true,straining:false,reaching:false,hug:false,gripId:0,stepX:0,stepZ:0,yaw:1.36,look:1.36,hold:null,anim:null,phase:0,walking:false,foot:0,stun:0}}
function makeTruck({x=9.8,z=0,cols=3,rows=2}){
 const cab=solid(x+cols*.82+1.13,z,2.22,rows*1.78);
 return {...solid(x,z,cols*1.64,rows*1.78),cols,rows,cab,deck:.63,rear:x-cols*.82,front:x+cols*.82-.07,ramp:1.35,rampHalfWidth:rows*.89-.119}
}
export function makeSim(route,{duo=false,assist=false,sound=()=>{}}={}){
 const truck=route.truck?makeTruck(route.truck):null;
 const walls=(route.walls||[]).map(r=>solid(...r)),devices=(route.devices||[]).map(([type,x,z,w,d,dx=0,dz=0])=>({...solid(x,z,w,d),ox:x,oz:z,w,d,type,dx,dz,open:false,pressed:false}));
 const fixtures=(route.fixtures||[]).map(([id,x,z,w,d,turn=0])=>({...solid(x,z,w,d),id,turn,breakable:fragileScenery.includes(id),broken:false,fixture:true}));
 walls.push(...fixtures);
 const fixed=[...walls,...devices.filter(d=>d.type==='gate'||d.type==='auto'||d.type==='bumper')];
 if(truck)fixed.push(truck,truck.cab);
 const goals=truck?[truck]:(route.goals||[]).map(([x,z])=>solid(x,z,2.35,1.94));
 const freight=route.cargo.map(([id,x,z,g=0],i)=>{
  const [hx,hz]=shapes[id];return {...base(x,z,hx*2,hz*2),id,i,optional:i>=route.cargo.length-(route.side||0),g:truck?0:g,x0:x,z0:z,owner:null,mate:null,delivered:false,large:hx>.7,rot:0,cx:1,sx:0,rx:hx,rz:hz,spin:0,pitch:0,roll:0,tumble:null,shot:false,loose:false,age:0,height:heights[id],target:null,loaded:false,inBay:false,rest:0}
 });
 const inert=truck&&!duo?freight.filter(o=>o.large):[];
 for(const o of inert){o.inert=true;o.fixture=true;fixed.push(o)}
 const pieces=freight.filter(o=>!o.inert);
 for(const [i,o] of pieces.entries()){o.i=i;o.tip=0}
 for(const o of pieces)if(o.id==='fragile')Object.assign(o,{
  strikes:0,shattered:false,respawn:0,shatterSeq:0,contactUntil:0
 });
 for(const o of pieces)if(o.id==='monitor'){
  const base={...solid(o.x,o.z,.6,.45),id:'readingTable',fixture:true};
  o.stand=base;fixed.push(base)
 }
 const players=[person(...route.spawn,0)],bodies=[...players,...pieces];
 const stats={hits:0,jumps:0,slaps:0,throws:0,drops:0,devices:0,faults:0,order:[],thrown:0,placed:0};
 const required=pieces.filter(o=>!o.optional),optional=pieces.filter(o=>o.optional);
 const s={required,optional,readyAt:0,timedOut:false,get extras(){return optional.reduce((n,o)=>n+Number(o.delivered),0)},get sent(){return s.count-s.extras},get jobTime(){return s.readyAt||s.elapsed},
  get stacked(){
   // A box perched on a rail, held, or still bouncing doesn't count.
   return !!truck&&required.some(o=>o.wasThrown&&o.delivered&&o.rest>=.22&&o.y>truck.deck+.01&&
    pieces.some(b=>b!==o&&b.delivered&&b.inBay&&b.rest>=.22&&abs(b.y+b.height-o.y)<.005&&overlaps(o,b)))
  },route,stats,walls,inert,fixtures,devices,goals,pieces,players,truck,swing:null,count:0,elapsed:0,started:false,finished:false,finishAge:0,toast:'',ttl:0,par:Math.ceil((route.par||120)*(truck&&!duo&&!route.tier?.3+.7*pieces.length/max(1,freight.length):1)*(assist?1.65:1)),seq:0};
 s.limits=medals(s.par);
 s.pet=newPet(route);if(s.pet)bodies.push(s.pet);
 const say=(msg,t=1.35)=>{s.toast=msg;s.ttl=t};
 // The rendered tailgate is a sloping plate, not a trigger volume.
 function ground(x,z){
   if(!truck||x<truck.rear-truck.ramp||x>truck.front)return 0;
   if(x>=truck.rear)return abs(z-truck.z)<=truck.hz-.065?truck.deck:0;
   if(abs(z-truck.z)>truck.rampHalfWidth)return 0;
   return truck.deck*(1-(truck.rear-x)/truck.ramp)
 }
 function corridor(x,z,hx=0,hz=0){
   return x+hx<=truck.front+.00001&&abs(z-truck.z)+hz<=truck.hz-.065+.00001
 }
 function stackTop(o,x,z){
   let y=truck.deck;
   for(const b of pieces)if(b!==o&&b.inBay&&overlaps(o,b,x,z)){
     if(!b.delivered||b.id==='fragile')return Infinity;
     y=max(y,b.y+b.height)
   }
   return y
 }
 function carryHeight(o){
   const floor=ground(o.x,o.z);
   if(o.large&&!o.mate){
     // A single grip cannot lift a heavy item. Keep it on the stack,
     // including when the other mover releases first.
     let base=floor;
     for(const b of pieces)if(b!==o&&!b.shattered&&!b.owner&&overlaps(o,b))
       base=max(base,b.y+b.height);
     return base
   }
   const lift=.578+(o.owner.air?.88*sin(PI*o.owner.air/.66):0);
   let y=lift+floor;
   if(truck&&o.x+o.hx>truck.rear){
     const top=stackTop(o,o.x,o.z);
     if(top!==Infinity&&top>truck.deck)y=max(y,top+.09)
   }else if(truck){
     // A carried parcel that cleared a stack must not sink into it when
     // the mover lands. Horizontal contacts still block a low approach.
     for(const b of pieces)if(b!==o&&!b.inBay&&!b.shattered&&!b.owner&&overlaps(o,b))
       y=max(y,b.y+b.height+.025)
   }
   return y
 }
 const bump=(o,x,z,ignore=null,extra=null)=>{
  if(o.pet&&!inTerritory(o,x,z))return true;
  if(abs(x)+o.hx>(truck?13.945:5.945)||abs(z)+o.hz>(truck?11.445:4.945))return true;
  for(const f of fixed)if(!f.open&&f!==extra&&o.crossing!==f&&!(o.stand===f&&(!o.detached||o.lifting))&&overlaps(o,f,x,z)){
   // The side rails and cab remain solid. Airborne goods still pass through
   // bay.begin so their spin, impact velocity and bounce are preserved.
   if(f===truck&&(o.human||o.pet||o.owner||!o.shot&&o.x+o.hx>truck.rear-.001)&&corridor(x,z,o.hx,o.hz))continue;
   return f
  }
  // Reserve the swept rectangle briefly so two simultaneous jumps or a
  // moving parcel cannot occupy a landing half way through a vault.
  for(const h of players)if(h!==o&&h.vault&&overlaps(o,h.vault.lane,x,z))return h;
  for(const b of bodies)if(b!==o&&!b.shattered&&!ignore?.includes(b)&&overlaps(o,b,x,z)){
   if(b.inBay){
    if(o.inBay)continue;
    if(o.owner&&(!o.large||o.mate)&&b.delivered&&b.id!=='fragile'&&b.y+b.height<=truck.deck+1.62001)continue;
    // An overhang blocks the opening until the parcel enters the deck solver.
   }else if(b.delivered)continue;
   else if(truck&&o.height&&b.height&&!o.human&&!b.human){
    // Goods can pass above one another, but a person or pole is still
    // solid. Never let a mover lift through the bottom of another box.
    if(!b.owner&&o.y>=b.y+b.height-.0001)continue;
    // A lower support can slide out, but not drive up the ramp through
    // its load or enter underneath a descending piece.
    if(!o.inBay&&!o.owner&&!b.owner&&max(o.y,ground(x,z))+o.height<=b.y+.0001&&overlaps(o,b))continue
   }
   if(o.target?.launchers.includes(b)||b.target?.launchers.includes(o))continue;
   // Moving cargo always has a solid footprint, including simultaneous throws.
   return b
  }
  return false
 };
 for(const o of pieces)if(['tv','radio','fan','washer','stove'].includes(o.id)){
  // Find the closest accessible wall face. Leads have slack relative to their initial distance.
  const faces=[];
  for(const w of walls.slice(0,route.walls?.length||0)){
   const vert=w.hz>w.hx;
   const nx=vert?Math.sign(o.x-w.x)||1:0,nz=vert?0:Math.sign(o.z-w.z)||1;
   const x=vert?w.x+nx*(w.hx+.005):w.x+clamp(o.x-w.x,-max(0,w.hx-.32),max(0,w.hx-.32));
   const z=vert?w.z+clamp(o.z-w.z,-max(0,w.hz-.32),max(0,w.hz-.32)):w.z+nz*(w.hz+.005);
   const occupied=fixtures.some(f=>abs(f.x-x-nx*.23)<f.hx+.21&&abs(f.z-z-nz*.23)<f.hz+.21);
   faces.push({x,z,nx,nz,cost:hypot(x-o.x,z-o.z)+(occupied?3:0)})
  }
  const {x,z,nx,nz}=faces.sort((a,b)=>a.cost-b.cost)[0]||{x:o.x,z:o.z+.91,nx:0,nz:-1};
  o.plug={x,z,nx,nz,length:hypot(o.x-x,o.z-z)+.28,state:'connected',progress:0,age:0}
 }
 function unplug(o,dt){
   const wire=o.plug;if(!wire||wire.state==='released')return;
   wire.state='taut';wire.progress=min(1,wire.progress+dt/.295);
   if(wire.progress>=1){
    wire.state='released';wire.age=0;sound('switch');say('Dây đã bật ra · Đi tiếp!',.90);
    if(o.owner)anim(o.owner,'pull',.18)
   }
 }
 function nearby(p,other,limit){
  const x=other.x-p.x,z=other.z-p.z;
  return hypot(max(0,abs(x)-other.hx),max(0,abs(z)-other.hz))<=limit
 }
 function pathClear(a,b){
  const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(hypot(dx,dz)*13);
  for(let i=1;i<n;i++){
   const x=a.x+dx*i/n,z=a.z+dz*i/n;
   for(const wall of fixed)if(wall!==b&&wall!==b.stand&&!wall.open&&!(wall===truck&&corridor(x,z))&&abs(x-wall.x)<wall.hx+.042&&abs(z-wall.z)<wall.hz+.042)return false;
   for(const other of bodies)if(other!==a&&other!==b&&!other.delivered&&!other.shattered&&abs(x-other.x)<other.hx&&abs(z-other.z)<other.hz){
    if(truck&&b.height&&other.height&&b.y>=other.y+other.height-.001&&overlaps(b,other))continue;
    return false
   }
  }
  return true
 }
 const twoHands=o=>players.length===2&&o?.large;
 function endAt(p,o,x=o.x,z=o.z){
  const along=(p.x-x)*o.cx-(p.z-z)*o.sx;
  return abs(along)>=o.rx*.38?Math.sign(along):0
 }
 // A positive gap is the distance a mover must walk before touching the
 // oriented cargo, not the distance to a corner of its bounding rectangle.
 // Only an explicit press may take a small final step. A waiting hand
 // never magnetizes a distant object. Probe the whole path before linking.
 function contactGrip(p,o,waiting=false,apply=false){
   if(!o||o.y>p.y+1.63||p.y>o.y+o.height+1.08)return false;
   const dx=o.x-p.x,dz=o.z-p.z,d=hypot(dx,dz);
   if(d<.0001)return false;
   const ux=dx/d,uz=dz/d,gap=d-radius(o,p,ux,uz);
   if(gap>(waiting?.095:.54))return false;
   if(gap<=.055)return true;
   if(players[1-p.i]?.hug||p.air)return false;
   const advance=gap-.035,n=Math.ceil(advance/.035);
   if(twoHands(o)&&!endAt({x:p.x+ux*advance,z:p.z+uz*advance},o))return false;
   for(let k=1;k<=n;k++){
    const t=advance*k/n,x=p.x+t*ux,z=p.z+t*uz;
    if(bump(p,x,z))return false
   }
   if(apply){
    p.x+=ux*advance;p.z+=uz*advance;p.y=ground(p.x,p.z)
   }
   return true
 }
 function near(i=0,reach=1.12,sharing=true,waiting=false){
  const p=players[i];if(!p||p.hold||p.hug)return null;let best=null,d=100;
  for(const o of pieces){
   if(o.shattered||o.inBay||o.delivered||o.crossing||o.target||(o.owner&&(o.mate||o.owner===p||!o.large&&(!sharing||!canShare(p,o))))||o.y>1.5&&(o.loose||!truck)||!nearby(p,o,reach)||!contactGrip(p,o,waiting)||!pathClear(p,o))continue;
   if(truck&&!o.owner&&pieces.some(b=>b!==o&&!b.shattered&&!b.owner&&b.y>=o.y+o.height-.001&&overlaps(o,b)))continue;
   if(players[1-i]?.hug&&o.large)continue;
   if(twoHands(o)&&(!endAt(p,o)||endAt(p,o)===o.owner?.gripSide))continue;
   const v=hypot(p.x-o.x,p.z-o.z)-(o.large?.14:0);
   if(v<d){best=o;d=v}
  }
  return best
 }
 function space(o,x,z,ignore=null){
  if(!bump(o,x,z,ignore))return [x,z];
  for(let j=1;j<=24;j++)for(let k=0;k<20;k++){
   const a=PI*.1*k,xx=x+.255*j*cos(a),zz=z+.255*j*sin(a);
   if(!bump(o,xx,zz,ignore))return [xx,zz]
  }
 }
 if(duo){
  const p=person(players[0].x,players[0].z,1);[p.x,p.z]=space(p,p.x,p.z+1.37)||space(p,0,0);players.push(p);bodies.push(p)
 }
 function anim(p,id,duration){p.anim={id,t:0,dt:duration}}
 // The player's active grip is a piece, a teammate, or two open hands.
 // A reach stays armed until contact or an explicit release.
 function canShare(p,o){
  const q=o.owner;
  if(!q||o.large)return true;
  if(o.pending||q.aim!=null||q.air||q.hug||q.stun>0)return false;
  const ax=p.x-o.x,az=p.z-o.z,bx=q.x-o.x,bz=q.z-o.z;
  return ax*bx+az*bz<=.5*hypot(ax,az)*hypot(bx,bz)+1e-6
 }
 function friendInReach(i,automatic=false){
   const p=players[i],q=players[1-i];
   if(!q||p.hold||p.hug||q.stun>0||q.air||q.hold?.large||q.hold?.mate)return null;
   if(hypot(q.x-p.x,q.z-p.z)>(automatic?1.24:1.43)||!pathClear(p,q))return null;
   return q
 }
 function handTarget(i,automatic=false){
   const p=players[i];
   if(!p||p.hold||p.hug||p.stun>0)return null;
   const q=friendInReach(p.i,automatic);
   const o=near(p.i,undefined,true,automatic);
   // A visible object between the movers is caught first. A teammate can
   // instead be hugged from behind, even when carrying a light piece.
   if(q&&(!o||q.hug||hypot(q.x-p.x,q.z-p.z)+.16<hypot(o.x-p.x,o.z-p.z)-(o.large?.36:0)))return q;
   return o
 }
 function reachFor(p,automatic=false){
   if(p.vault||p.hold||p.hug||p.stun>0)return false;
   const o=handTarget(p.i,automatic);
   if(o?.human){
     const q=o;
     p.hug=true;p.reaching=false;p.yaw=p.look=angle(q.x-p.x,q.z-p.z);
     anim(p,'pickup',.21);sound('pickup');say('Đang ôm P'+(q.i+1)+' · Di chuyển để kéo bạn',1);
     return true
   }
   if(o)pickup(p,o);
   else {
     const loaded=retrievable(p.i,automatic);
     if(loaded)retrieve(p,loaded)
   }
   if(p.hold){p.reaching=false;return true}
   return false
 }
 function grip(p,releaseOnly){
   if(p.hold){
     if(!p.hold.pending)act('grab',p.i);
     return
   }
   if(p.hug||p.reaching){
     p.hug=p.reaching=false;anim(p,'drop',.19);return
   }
   if(releaseOnly||p.stun>0)return;
   startMove();p.gripId++;
   if(!reachFor(p)){
    p.reaching=true;anim(p,'pickup',.28)
   }
 }
 function hugging(){return players.length===2&&(players[0].hug||players[1].hug)}
 function linked(){
  const o=players[0].hold;
  return hugging()||!!o?.mate
 }
 // Merge both inputs before a collision test, so equal opposition cannot
 // creep along a wall. Sideways differences feed the existing pivot solver.
 function pullPair(dt){
   const [a,b]=players;
   if(!b||!linked()||s.swing)return;
   const cargo=a.hold||b.hold;
   const taut=cargo?.plug?.state==='taut';
   const dx=taut?0:(a.stepX+b.stepX)*.5,dz=taut?0:(a.stepZ+b.stepZ)*.5;
   // A load has one velocity, even with both sticks held at full travel.
   // Adding a second grip unlocks the lift without doubling its speed.
   const [mx,mz]=move(group(a),dx,dz);
   for(const h of players){
     h.walking=hypot(mx,mz)>dt*.24||hypot(h.stepX,h.stepZ)>dt*.55;
     if(h.hug){
       const q=players[1-h.i],x=q.x-h.x,z=q.z-h.z;
       h.yaw=angle(x,z);
       const d=hypot(x,z),r=min(max(0,d-1.01),dt*2.6)/max(.01,d);
       if(r&&!bump(h,h.x+r*x,h.z+r*z)){h.x+=r*x;h.z+=r*z}
     }
   }
 }

 function group(o){
  if(hugging()&&(o.human||o.owner)){
   const held=players[0].hold||players[1].hold;
   return held?[players[0],players[1],held]:players.slice()
  }
  const cargo=o.human?o.hold:o;
  if(!cargo?.owner)return [o];return cargo.mate?[cargo.owner,cargo,cargo.mate]:[cargo.owner,cargo]
 }
 function translate(set,dx,dz,obstacle,walking=false){
  for(const o of set){
   const obstacleHit=bump(o,o.x+dx,o.z+dz,set,obstacle);
   if(!obstacleHit)continue;
   const impact=!set[0].human||set[0].flight>0||abs(dx?set[0].vx:set[0].vz)>.5;
   if(truck&&walking&&impact&&obstacleHit!==truck){
    if(o.id==='fragile')strike(o);
    if(obstacleHit.id==='fragile'&&!obstacleHit.fixture)strike(obstacleHit)
   }
   return false
  }
  for(const o of set){o.x+=dx;o.z+=dz}return true;
 }
 function move(set,dx,dz){
  if(dx&&!translate(set,dx,0,null,true))dx=0;
  if(dz&&(set.some(o=>o.shattered)||!translate(set,0,dz,null,true)))dz=0;
  return [dx,dz]
 }
 // Gradual steering of a light piece around the torso. Walking turns it
 // by the same angle through which the grip moves. Q changes only the
 // orientation relative to the grip. Release preserves both pose and yaw.
 function steer(p,dt){
  const o=p.hold;if(!o||o.mate)return;
  const cur=angle(o.x-p.x,o.z-p.z),diff=atan2(sin(p.look-cur),cos(p.look-cur));
  const turn=clamp(diff,-dt*4.7,dt*4.7),base=o.rot,a=cur+turn;
  const sx=sin(a),sz=cos(a);
  orient(o,base+turn+(p.turning?dt*PI/2:0));
  const reach=radius(o,p,sx,sz)+.016;
  const len=reach;
  const x=p.x+sx*len,z=p.z+sz*len;
  if(!bump(o,x,z,[p])&&!overlaps(o,p,x,z)){
   o.x=x;o.z=z;p.yaw=a
  }else{
   orient(o,base);p.yaw=cur
  }
 }
 // Rotate a rigid load and its holders as a single transaction. No corner
 // can move through a wall or another mover, even on a slow display.
 function pivot(o,delta){
  if(abs(delta)<1e-8)return false;
  const yaw=o.rot,c=cos(delta),sn=sin(delta),grips=o.mate?[o.owner,o.mate]:[o.owner];
  const group=[o,...grips],targets=[];
  orient(o,yaw+delta);
  if(bump(o,o.x,o.z,group)){orient(o,yaw);return false}
  for(const h of grips){
    const dx=h.x-o.x,dz=h.z-o.z,d=hypot(dx,dz);
    const ax=(dx*c+dz*sn)/d,az=(dz*c-dx*sn)/d;
    const clearance=radius(o,h,ax,az);
    const len=clamp(h.pivotLength||d,clearance+.014,clearance+.055);
    const x=o.x+ax*len,z=o.z+az*len;
    if(bump(h,x,z,group)||overlaps(h,o,x,z)||targets.some(b=>overlaps(h,b,x,z))){
      orient(o,yaw);return false
    }
    targets.push({h,x,z,hx:h.hx,hz:h.hz})
  }
  for(const {h,x,z} of targets){
    h.x=x;h.z=z;h.yaw=angle(o.x-x,o.z-z);h.walking=true;
    h.phase=(h.phase+abs(delta)*.82)%1
  }
  return true
 }
 function steerPair(o,dt){
   if(!o?.mate||s.swing?.piece===o)return;
   const a=o.owner,b=o.mate;
   // Equal movement translates. The tangential difference twists the load.
   const x=a.x-b.x,z=a.z-b.z;
   const omega=a.turning||b.turning?PI/2:
    clamp(((a.vx-b.vx)*z-(a.vz-b.vz)*x)/max(.01,x*x+z*z),-2.15,2.15);
   if(abs(omega)>.001)pivot(o,omega*dt);
   for(const h of [a,b]){
     const dx=o.x-h.x,dz=o.z-h.z;
     const towards=angle(dx,dz),delta=atan2(sin(h.look-towards),cos(h.look-towards));
     const lean=min(1,hypot(h.vx,h.vz)/2.25)*.38*sin(delta);
     h.yaw=towards+lean
   }
 }
 function gripNormal(o){
   // Start with the actual line of the two grips. Facing disagreement and
   // skew change the cast reproducibly, independently of the truck position.
   const a=o.owner.gripSide>0?o.owner:o.mate,b=a===o.owner?o.mate:o.owner;
   const dx=a.x-b.x,dz=a.z-b.z,d=max(.01,hypot(dx,dz));
   const ux=dx/d,uz=dz/d;
   const fx=sin(b.yaw)-sin(a.yaw),fz=cos(b.yaw)-cos(a.yaw);
   const x=ux*.70+fx*.15,z=uz*.70+fz*.15;
   const len=max(.01,hypot(x,z));
   return {dx:-z/len,dz:x/len}
 }

 function startMove(){if(!s.finished)s.started=true}
 function sceneryNear(p){
  return fixtures.filter(f=>!f.open&&nearby(p,f,1.19)&&pathClear(p,f)).sort((a,b)=>Number(b.breakable)-Number(a.breakable)||hypot(p.x-a.x,p.z-a.z)-hypot(p.x-b.x,p.z-b.z))[0]
 }
 function destroy(f){
  if(f.broken)return;
  f.broken=true;stats.devices++;sound('glass');
  if(f.id==='glass'){say('Kính vỡ rồi! Nhảy qua hoặc ném hàng qua cửa.');return}
  f.open=true;walls.splice(walls.indexOf(f),1);say('Đã phá vật cản · Lối đi đã mở')
 }
 function cancelTarget(o){o.target=null}
 function shatter(o){
  if(o.shattered||o.delivered)return;
  cancelTarget(o);resetSpin(o);detach(o);o.shatterSeq++;
  Object.assign(o,{shattered:true,respawn:.90,strikes:3,loose:false,shot:false,selected:-1,flight:0,
   vx:0,vy:0,vz:0,crossing:null});
  stats.faults++;sound('glass');say('Bình vỡ · Tìm bình ở vị trí ban đầu',1.5)
 }
 function strike(o,drop=false){
  if(o.shattered||o.delivered)return;
  // A sustained push counts once. A deliberate drop is a separate impact.
  const touching=o.contactUntil>s.elapsed;
  o.contactUntil=s.elapsed+.32;
  if(touching&&!drop)return;
  if(++o.strikes>=3){shatter(o);return}
  sound('hit');say('Bình va đập '+o.strikes+'/3 · Bê lên sàn gỗ rồi đặt',1.25)
 }
 const bay=truck?cargoBay(s,{say,sound,score:deliver,unscore,exit(o,side){
   o.vy=min(0,o.vy);
   if(side)o.vz=side*max(.38,abs(o.vz));else o.vx=min(-.38,o.vx)
 }}):null;
 function inRange(i=0){
   const p=players[i],o=p?.hold;
   if(!truck||!o||twoHands(o)&&!o.mate)return false;
   if(o.id==='fragile')return canPlace(i);
   return !!bay.launch(p)?.atTruck
 }
 function placement(i=0){return bay?.placement(i)||null}
 function canPlace(i=0){return !!placement(i)}
 function retrievable(i=0,waiting=false){
  const p=players[i];if(!p||!truck||p.hold||!nearby(p,truck,1.62))return null;
  const available=pieces.filter(o=>o.delivered&&o.inBay&&nearby(p,o,1.12)&&contactGrip(p,o,waiting)&&pathClear(p,o)&&(!twoHands(o)||endAt(p,o))&&
    !pieces.some(b=>b!==o&&b.inBay&&b.y>=o.y+o.height-.01&&overlaps(o,b)));
  return available.sort((a,b)=>hypot(p.x-a.x,p.z-a.z)-hypot(p.x-b.x,p.z-b.z))[0]||null
 }
 function unscore(o){
   if(!o.delivered)return;
   stats.order.splice(o.order,1);for(const b of pieces)if(b.delivered&&b.order>o.order)b.order--;
   if(!o.optional)s.readyAt=0;
   s.count--;if(o.wasThrown)stats.thrown--;else stats.placed--;
   o.delivered=o.loaded=false;o.rest=0
 }
 function retrieve(p,o){
  // Re-grip only the reachable top piece. Never move it to a free slot.
  if(!contactGrip(p,o,false,true))return;
  unscore(o);
  Object.assign(o,{age:0,inBay:false,soft:false,rest:0});
  pickup(p,o);say('Đã nắm lại · Bê ra bằng đường dốc')
 }
 function pickup(p,o){
  if(!o&&pieces.some(b=>twoHands(b)&&!b.delivered&&!b.mate&&nearby(p,b,1.45)&&pathClear(p,b))){
   say('Đứng ở đầu tím còn trống rồi bấm Nắm');return
  }
  if(!o){const f=sceneryNear(p);say(!f?'Đến gần món có ký hiệu rồi bấm Nắm':f.id==='glass'?'Nhảy qua cửa hoặc ném hàng qua':f.breakable?'Dùng Vả để phá vật cản':'Đồ gắn cố định, không thể bê');return}
  if(!contactGrip(p,o,false,true))return;
  cancelTarget(o);resetSpin(o);
  if(o.tip){
   // Restore the narrow upright footprint before taking the first step.
   // Retain the previous visual angle for a short lift animation.
   o.pitch=o.tip*PI/2;setTip(o,0)
  }
  if(!o.detached&&o.id==='toilet'){
    o.detached=true;sound('switch');sound('splash');say('Ống nước bung rồi!',1.4)
  }
  if(!o.detached&&o.id==='monitor'){o.detached=true;o.lifting=true}
  const catching=o.y>.27;
  if(o.large&&o.owner)o.dragOrigin=null;
  if(o.owner){o.mate=p;say('Hai người đang cùng khiêng');o.owner.yaw=angle(o.x-o.owner.x,o.z-o.owner.z)}
  else o.owner=p;
  p.gripSide=twoHands(o)?endAt(p,o):0;
  p.reaching=false;p.turning=false;p.pivotLength=hypot(p.x-o.x,p.z-o.z);
  if(o.mate){if(!o.large){o.owner.gripSide=1;p.gripSide=-1}o.owner.aim=null;o.owner.turning=false;o.owner.pivotLength=hypot(o.owner.x-o.x,o.owner.z-o.z)}
  if(twoHands(o)&&!o.mate)say('Cần đồng đội nắm đầu tím đối diện')
  p.hold=o;
  // A running approach must not inject extra velocity into the carry.
  const limit=RUN_SPEED*carryRate(o);
  for(const h of [o.owner,o.mate])if(h){
   h.straining=false;
   const speed=hypot(h.vx,h.vz);
   if(speed>limit){h.vx*=limit/speed;h.vz*=limit/speed}
  }
  p.yaw=p.look=angle(o.x-p.x,o.z-p.z);o.vx=o.vz=o.vy=0;o.shot=o.loose=false;o.delay=0;
  anim(p,catching?'catch':'pickup',.33);sound(catching?'catch':'pickup')
 }
 function detach(o){
  clearSwing(o);
  for(const h of [o.owner,o.mate])if(h){h.gripSide=0;h.aim=null;h.turning=false;h.straining=false}
  if(o.owner)o.owner.hold=null;if(o.mate)o.mate.hold=null;o.owner=o.mate=null;
 }
 function deliver(o){
  if(o.delivered)return;
  if(truck){
   if(!o.inBay)return;
   Object.assign(o,{loaded:true,serial:s.seq+1,order:stats.order.length,loose:false,crossing:null,wasThrown:o.shot,target:null})
  }
  detach(o);resetSpin(o);o.delivered=true;o.age=0;o.vx=o.vy=o.vz=0;s.count++;s.seq++;
  stats.order.push(o.id);if(o.shot)stats.thrown++;else stats.placed++;o.shot=false;
  if(route.timed&&o.wasThrown&&s.stacked){say('Ném chồng thành công!',1.8);sound('success')}
  else if(o.optional){say('★ Bình hoa trên xe · '+s.extras+'/'+optional.length);sound('success')}
  else if(s.sent<required.length){say((truck?'Đã lên xe':'Đúng ô '+('ABC'[o.g]))+' · Còn '+(required.length-s.sent)+' món');sound('success')}
 }
 function checkFinish(){
  if(s.finished)return;
  // Only required cargo can keep the level open. A delivery that settles
  // on the last simulation tick takes priority over the timeout.
  if(required.length&&s.sent===required.length&&(!truck||required.every(o=>o.rest>=.22))){
   s.readyAt=s.elapsed;s.finished=true;sound('success');
   for(const p of players){p.yaw=.42;anim(p,'win',1.4)}
  }else if(route.timed&&s.elapsed>=s.par-1e-8){
   s.elapsed=s.par;s.readyAt=0;s.finished=s.timedOut=true;sound('drop')
  }
 }
 const inGoal=(o,g)=>abs(o.x-g.x)<=g.hx+.08&&abs(o.z-g.z)<=g.hz+.08;
 function trajectory(p){
  const o=p.hold;if(!o)return;
  if(truck)return bay.launch(p);
  const g=goals[o.g],ex=g.x-o.x,ez=g.z-o.z,d=hypot(ex,ez);
  const range=o.large&&!o.mate?2.69:4.45,dx=sin(p.yaw),dz=cos(p.yaw);
  const magnet=d<range+.53&&(d<1.18||ex*dx+ez*dz>d*(assist?.001:.28));
  const t=o.large?.52:.59;
  return {x:o.x,z:o.z,y:max(.54,o.y),dx:magnet?ex:range*dx,dz:magnet?ez:range*dz,t}
 }
 function resetSpin(o){o.tumble=null;o.spin=o.pitch=o.roll=o.slapTip=0}
 function blockedPose(o){
  return bump(o,o.x,o.z,null,o.inBay?truck:null)||o.inBay&&(
   o.x+o.hx>truck.front+.00001||
   o.z+o.hz>truck.z+truck.hz-.065&&o.y<.979||
   o.z-o.hz<truck.z-truck.hz+.065&&o.y<1.504||
   pieces.some(b=>b!==o&&b.inBay&&o.y<b.y+b.height-.0005&&b.y<o.y+o.height-.0005&&overlaps(o,b)))
 }
 function tipOver(o,direction){
  if(!canTip(o.id)||o.tip||o.owner||o.crossing||o.lifting||o.delivered)return;
  // A load supporting another object cannot flip through its base.
  if(pieces.some(b=>b!==o&&!b.shattered&&b.y>=o.y+o.height-.002&&overlaps(o,b)))return;
  const sign=direction<0?-1:1;
  // The top corner sweeps farther than the final resting footprint.
  // Test the entire arc so a tight gap cannot clip the model into a wall.
  const rz=o.rz,height=o.height;
  o.height=Math.hypot(height,depths[o.id]);o.rz=o.height*.5;orient(o,o.rot);
  if(blockedPose(o)){o.height=height;o.rz=rz;orient(o,o.rot);return}
  setTip(o,sign);
  o.tumble=null;o.rest=0;
  // pitch is the transient offset relative to the final stable face.
  o.pitch-=sign*PI/2;
  o.pitch=angle(sin(o.pitch),cos(o.pitch))
 }
 s.tipImpact=o=>{
  if(o.id==='tv'||o.id==='monitor'||o.id==='radio')
   tipOver(o,o.vx*o.sx+o.vz*o.cx)
 };
 function launchSpin(o,p,paired){
  const yaw=angle(o.vx,o.vz),dir=yaw-o.rot;
  // Angle of the grip, lateral motion and handedness determine the torque.
  // No RNG or steering towards the truck, including during replay.
  const side=cos(yaw)*p.vx-sin(yaw)*p.vz;
  const bias=sin(yaw+.61)*.58+sin(dir*2)*.9+side*.27+(p.i?-.37:.37);
  const m=mass(o),hand=bias<0?-1:1;
  o.spin=hand*min(3.25,.72+abs(bias)*1.55)/(m*m);
  o.tumble={t:0,full:!paired&&m===1&&o.height<.9,
    x:cos(dir),z:-sin(dir),hand,twist:sin(yaw*3+.4)};
  if(!paired&&!o.large)Object.assign(p,{throwFlash:.42,throwYaw:yaw,throwX:o.x,throwY:o.y,throwZ:o.z})
 }
 function spinStep(o,dt){
  const h=o.tumble;
  if(h){
   const t=min(1,(h.t+=dt)/.79),arc=sin(PI*t),tilt=arc*(.87+.23*h.twist)/Math.sqrt(mass(o));
   let rx=h.x*tilt-h.z*arc*h.hand*.31,rz=h.z*tilt+h.x*arc*h.hand*.31;
   if(h.full){
    const flip=2*PI*t*t*(3-2*t);
    if(abs(h.x)>abs(h.z))rx=Math.sign(h.x)*flip;else rz=Math.sign(h.z)*flip
   }
   o.pitch=angle(sin(rx),cos(rx));o.roll=angle(sin(rz),cos(rz));
   if(t===1){o.tumble=null;o.pitch=o.roll=0}
  }else if(o.pitch||o.roll){
   const rate=o.tip||o.owner?9:19;
   for(const k of ['pitch','roll'])o[k]-=clamp(o[k],-dt*rate,dt*rate)
  }
  if(!o.spin||o.crossing)return;
  // The rotated footprint participates in contacts. Reject a turn if a
  // corner would cut into a person, wall, side rail or another parcel.
  const old=o.rot;
  orient(o,old+o.spin*dt);
  if(blockedPose(o)){orient(o,old);o.spin=0}
 }
 function release(p,fling=false,forced=false){
  const o=p.hold;if(!o)return;
  clearSwing(o);
  const point=truck&&!fling&&!forced&&placement(p.i);
  if(point){
    const other=o.owner===p?o.mate:o.owner;
    if(other)anim(other,'drop',.35);
    detach(o);anim(p,'drop',.35);sound('drop');bay.place(o,point);return
  }
  if(truck&&o.id==='fragile'){
   if(fling){stats.throws++;anim(p,'throw',.25);shatter(o);return}
   strike(o,true);
   if(o.shattered){stats.drops++;return}
  }
  if(twoHands(o)&&!o.mate&&!forced){
   if(fling){say('Cần hai người ở hai đầu để ném');return}
   detach(o);o.y=max(o.y,ground(o.x,o.z));o.loose=true;o.vx=o.vy=o.vz=0;anim(p,'drop',.25);return
  }
  if(o.mate&&!fling&&!forced){
   p.aim=null;p.turning=false;
   if(o.owner===p)o.owner=o.mate;
   o.mate=null;p.hold=null;p.gripSide=0;o.y=truck?carryHeight(o):o.large?0:.578;
   if(!o.large){o.owner.gripSide=0;o.owner.look=o.owner.yaw=angle(o.x-o.owner.x,o.z-o.owner.z)}
   anim(p,'drop',.25);say('Đồng đội vẫn đang giữ đồ');return
  }
  if(o.plug&&o.plug.state!=='released'){
   if(fling&&!forced){
    o.pending=true;o.storedAim??=trajectory(p);unplug(o,.002);return
   }
   o.pending=false;o.storedAim=null;
   if(forced)unplug(o,.4);else{o.plug.progress=0;o.plug.state='connected'}
  }
  const buddy=o.mate,g=goals[o.g],goalDist=hypot(g.x-o.x,g.z-o.z);
  const inside=!truck&&(inGoal(o,g)||(!forced&&inGoal(p,g)&&goalDist<2.18&&pathClear(o,g)));
  if(!forced){anim(p,fling?'throw':'drop',fling?.48:.29);sound(fling?'throw':'drop')}
  if(buddy)anim(buddy===p?o.owner:buddy,fling?'toss':'drop',.48);
  const aim=fling?o.storedAim||trajectory(p):null;o.storedAim=null;detach(o);o.shot=fling;o.loose=true;o.cool=.22;o.selected=-1;o.flight=0;
  if(fling)stats.throws++;
  if(!forced&&inside&&(!fling||inGoal(o,g))){deliver(o);return}
  if(fling){
   const duration=aim.t;
   if(truck){
    o.target={launchers:buddy?[...players]:[p]};
    o.vx=aim.vx;o.vz=aim.vz;o.y=aim.y;o.vy=aim.vy;launchSpin(o,p,!!buddy);return
   }
   o.vx=aim.dx/duration;o.vz=aim.dz/duration;
   o.y=aim.y;o.vy=8.7*duration+(aim.dy??-o.y)/duration
  }else{o.vx=o.vz=0;o.vy=forced?1.6:0;o.y=max(o.y,.2)}
 }
 // The rocking motion and final toss share a single world-space vector.
 function clearSwing(o){
   if(s.swing?.piece!==o)return;
   for(const mover of players)if(mover.hold===o)mover.aim=null;
   s.swing=null
 }
 function dropHere(o,msg){
   if(o.mate)for(const h of [o.owner,o.mate])h.noSlapUntil=s.elapsed+.42;
   for(const mover of players)if(mover.hold===o){mover.aim=null;anim(mover,'drop',.28)}
   detach(o);
   Object.assign(o,{shot:false,target:null,storedAim:null,pending:false,loose:true,flight:0,vx:0,vy:0,vz:0,cool:.28});
   say(msg,1.12)
 }
 function prepare(p){
   const o=p.hold;
   if(!o||p.aim!=null)return;
   p.aim=p.yaw;
   if(!o.large&&!o.mate)return;
   if(!o.mate){say('Thiếu một người ở đầu tím đối diện');return}
   const prev=s.swing;
   if(prev){
    if(prev.piece!==o||prev.first===p.i||prev.active)return;
    const normal=gripNormal(o);
    Object.assign(prev,{...normal,active:true,start:s.elapsed,until:0,x:o.x,z:o.z});
    s.ttl=0;sound('switch');return
   }
   s.swing={piece:o,first:p.i,need:1-p.i,active:false,...gripNormal(o),
     wave:0,sign:0,until:s.elapsed+1.8}
 }
 function beat(){
  const w=s.swing;if(!w)return;
  const o=w.piece;
  if(!o.mate||!o.owner){clearSwing(o);return}
  if(!w.active){
    if(s.elapsed>w.until+1e-6)dropHere(o,'Cả hai cần lấy đà');
    return
  }
  const wave=sin((s.elapsed-w.start)*2*PI/1.68);
  const x=w.x+.35*wave*w.dx,z=w.z+.35*wave*w.dz;
  const holders=[o.owner,o.mate];
  // A diagonal stance may require one foot to shift slightly as the load
  // swings. Only move through available space, never through a partner.
  if(!bump(o,x,z,holders)){
   const dx=x-o.x,dz=z-o.z;
   const push=holders.filter(h=>overlaps(o,h,x,z));
   if(push.every(h=>!bump(h,h.x+dx,h.z+dz,[o]))){
     for(const h of push){h.x+=dx;h.z+=dz}
     o.x=x;o.z=z
   }
  }
  w.wave=clamp(((o.x-w.x)*w.dx+(o.z-w.z)*w.dz)/.35,-1,1);
  w.sign=abs(w.wave)>=.78?Math.sign(w.wave):0;
  for(const h of [o.owner,o.mate])h.yaw=angle(o.x-h.x,o.z-h.z)
 }
 function letSwing(p){
   const o=p.hold,w=s.swing;
   if(!o.mate){dropHere(o,'Một người không thể ném đồ nặng');return}
   if(!w?.active||!w.sign){dropHere(o,w?.active?'Thả giữa nhịp · Đợi mũi tên sáng':'Cần hai người cùng lấy đà');return}
   // A single release commits the pose of both carriers on this very beat.
   // Suppress a simultaneous second tap that would otherwise become a slap.
   o.owner.noSlapUntil=o.mate.noSlapUntil=s.elapsed+.42;
   o.storedAim=trajectory(p);
   release(p,true)
 }

 // A window keeps its sill after the pane breaks. Only a confirmed
 // airborne path ignores this particular sill, never the adjacent walls.
 const panes=fixtures.filter(f=>f.id==='glass');
 function windowFace(p,f){
  const cross=f.hz>f.hx,axis=cross?'x':'z',side=cross?'z':'x';
  const dist=f[axis]-p[axis],dir=Math.sign(dist);
  const edge=f['h'+axis]+p['h'+axis],room=f['h'+side]-abs(p[side]-f[side]);
  return {axis,dir,edge,gap:abs(dist)-edge,room}
 }
 function punchPane(p){
  for(const f of panes){
   if(f.broken)continue;
   const {axis,dir,gap,room}=windowFace(p,f);
   if(gap<-.001||gap>.56||room<.08||!pathClear(p,f))continue;
   p.look=p.yaw=axis==='x'?dir*PI/2:dir>0?0:PI;
   destroy(f);return true
  }
  return false
 }
 function tryVault(p,x,z){
  if(p.hold||p.flight>0||hugging()||p.stun>0||p.anim?.id!=='jump'||p.air<.35)return;
  const norm=hypot(x,z);
  for(const f of panes){
   const {axis,dir,edge,gap,room}=windowFace(p,f);
   if(room<p.hx+.09||gap<-.001||gap>1.02)continue;
   const forward=axis==='x'?(norm>.05?x/norm:sin(p.look)):(norm>.05?z/norm:cos(p.look));
   if(dir*forward<.56)continue;
   // Check the entire lane, including the frame and landing on the far side.
   // Prefer a running finish, shorten it if the garden is narrow.
   const from=p[axis];
   let to=from;
   for(const runout of [.45,.21,.045]){
    const end=f[axis]+dir*(edge+runout),n=Math.ceil(abs(end-from)/.055);
    let free=true;
    for(let i=1;i<=n;i++){
     const a=from+(end-from)*i/n;
     if(bump(p,axis==='x'?a:p.x,axis==='z'?a:p.z,null,f)){free=false;break}
    }
    if(free){to=end;break}
   }
   if(to===from){if(s.ttl<=0)say('Vướng chỗ đáp · Thử nhảy lệch sang bên',.8);return}
   const lane={x:p.x,z:p.z,hx:p.hx,hz:p.hz};
   lane[axis]=(from+to)/2;lane['h'+axis]+=abs(to-from)/2;
   p.vault={f,axis,dir,edge,from,to,lane};
   p.air=.60;p.vx=p.vz=0;p.reaching=p.walking=false;
   p.look=p.yaw=axis==='x'?dir*PI/2:dir>0?0:PI;
   anim(p,'vault',.60);return
  }
 }
 function vaultStep(p){
  const {axis,f,from,to,edge}=p.vault;
  const u=clamp((1-p.air/.60-.13)/.72,0,1),at=from+(to-from)*u*u*(3-2*u);
  if(!p.crossing&&u>0&&abs(at-f[axis])<=edge+.055){destroy(f);p.crossing=f}
  p[axis]=at;
  if(!p.air){p[axis]=to;p.crossing=p.vault=null}
 }
 function act(key,i=0){
  const p=players[i];if(!p||s.finished||p.vault)return;
  if(key==='grip'||key==='ungrip'){grip(p,key==='ungrip');return}
  if(key==='unturn'){p.turning=false;return}
  if(key==='cancel'){p.turning=false;if(p.hold)clearSwing(p.hold);p.aim=null;return}
  if(p.stun>0&&!(key==='grab'&&p.hold))return;
  if(key==='aim'){if(p.hold&&!p.hold.pending){startMove();prepare(p)}return}
  if(key==='release'){
   if(p.aim!=null&&p.hold)act('throw',i);
   p.aim=null;return
  }
  startMove();if(key==='context')key=p.hold?'throw':'slap';
  if(key==='grab'){
   if(p.hold){if(s.swing?.piece===p.hold)dropHere(p.hold,'Đã dừng lấy đà');else release(p);return}
   const o=near(i,undefined,false),loaded=!o&&retrievable(i);
   if(loaded)retrieve(p,loaded);else pickup(p,o);return
  }
  if(key==='throw'){
   const o=p.hold;
   if(!o){say('Hãy nhặt hàng trước khi ném');return}
   if(truck&&(o.large||o.mate))letSwing(p);
   else release(p,true);
   return
  }
  if(s.swing&&p.hold===s.swing.piece)return;
  if(key==='turn'){
    if(!p.hold){say('Nắm đồ trước khi xoay');return}
    p.turning=true;return
  }
  if(key==='jump'&&!p.air){p.air=.66;anim(p,'jump',.66);stats.jumps++;sound('jump');return}
  if(key==='slap'&&!p.hold&&!p.reaching&&!p.hug&&p.slap<=0&&!(p.noSlapUntil>s.elapsed)){
    stats.slaps++;anim(p,'slap',.38);p.slap=.38;sound('slap');
    if(punchPane(p))return;
    const f=sceneryNear(p),o=near(i,.95);
    if(f?.breakable&&f.id!=='glass'){p.yaw=p.look=angle(f.x-p.x,f.z-p.z);destroy(f);return}
    if(o&&!o.detached&&(o.id==='toilet'||o.id==='monitor')){say('Dùng Nắm để nhấc lên');return}
    if(o?.plug&&o.plug.state!=='released'){say('Nắm rồi kéo để rút dây');return}
    if(o?.large){say('Hai người cùng nắm hai đầu tím');return}
    if(o&&!o.owner){
     if(truck&&o.id==='fragile'){strike(o);return}
     cancelTarget(o);resetSpin(o);
     p.look=p.yaw=angle(o.x-p.x,o.z-p.z);
     const push=5.2/mass(o);
     o.vx=sin(p.yaw)*push;o.vz=cos(p.yaw)*push;
     o.vy=.57/mass(o);o.loose=true;o.shot=false;
     o.spin=sin(p.yaw-o.rot)*1.8/mass(o);
     // Let the impulsive shove open enough room for a tall item to fall.
     if(canTip(o.id)&&!o.tip)o.slapTip=.056
    }else{
      const q=players[1-i];
      if(q&&!q.vault&&nearby(p,q,.96)&&pathClear(p,q)){
       const a=angle(q.x-p.x,q.z-p.z);p.yaw=a;q.stun=.27;q.vx=sin(a)*4.2;q.vz=cos(a)*4.2;anim(q,'stun',.28);
      }
    }
  }
 }
 // A pressure plate only reacts to grounded players. A blocked doorway stays
 // open just until the trailing edge of the last person or item clears it.
 const gates=devices.filter(d=>d.type==='gate'||d.type==='auto');
 function updateGates(){
  for(const d of gates){
   const pressed=d.type==='auto'?players.some(p=>[p,p.hold].some(b=>b&&abs(b.x-d.x)<d.hx+1.94&&abs(b.z-d.z)<d.hz+1.94)):players.some(p=>!p.air&&abs(p.x-d.dx)<.84&&abs(p.z-d.dz)<.84);
   const open=pressed||players.some(p=>p.vault&&overlaps(d,p.vault.lane))||bodies.some(b=>!b.delivered&&!b.shattered&&overlaps(b,d));
   if(pressed&&!d.pressed){stats.devices++;sound('switch');say(d.type==='auto'?'Cửa tự động mở':'Giữ nút để mở cửa',.85)}
   if(!open&&d.open)sound('switch');
   d.open=open;d.pressed=pressed
  }
 }
 function devicesAt(o,dt){
  let factor=1,ice=false,dx=0,dz=0;
  for(const d of devices){
   if(d.type==='gate'||d.type==='auto')continue;
   if(!contains(o,d)||d.type==='bumper'||o.air>.1||o.y>.17)continue;
   if(d.type==='mud')factor=.49;
   if(d.type==='ice')ice=true;
   if(d.type==='belt'){dx+=d.dx;dz+=d.dz;stats.devices++}
   if(d.type==='spring'&&o.cool<=0){
     o.cool=1.15;o.flight=.64;o.fx=d.dx/.64;o.fz=d.dz/.64;
     if(o.human){o.air=.64;anim(o,'jump',.64)}else{o.vy=5.57;o.loose=true}
     stats.devices++;sound('jump')
   }
   if(d.type==='portal'&&o.cool<=0){
    const set=group(o),ok=translate(set,d.dx-o.x,d.dz-o.z);
    if(ok){for(const b of set)b.cool=1;stats.devices++;sound('switch')}
    else if(o.human)say('Đầu ra bị chắn',.55)
   }
  }
  return {factor,ice,dx,dz}
 }
 function bumper(d,dt){
  const t=sin(s.elapsed*PI*.4),dx=clamp(d.ox+d.dx*t-d.x,-dt*4,dt*4),dz=clamp(d.oz+d.dz*t-d.z,-dt*4,dt*4);
  if(players.some(p=>p.vault&&overlaps(d,p.vault.lane,d.x+dx,d.z+dz)))return;
  const seen=new Set();
  for(const b of bodies)if(!b.delivered&&!b.shattered&&!seen.has(b)&&overlaps(d,b,d.x+dx,d.z+dz)){
   const set=group(b);
   for(const o of set)seen.add(o);
   const victim=b.human?b:b.owner;
   if(victim&&victim.stun<=0&&victim.inv<=0){
    victim.stun=.34;victim.inv=1.16;stats.hits++;sound('hit');anim(victim,'stun',.42);
    if(hugging())for(const h of players)h.hug=false;victim.reaching=false;
    if(victim.hold)release(victim,false,true);say('Va vào thanh chắn!',.85)
   }
   if(truck&&b.id==='fragile'&&!victim)strike(b);
   if(!translate(set.filter(o=>!o.shattered),dx,dz,d))return;
  }
  if(!bodies.some(b=>!b.delivered&&!b.shattered&&overlaps(d,b,d.x+dx,d.z+dz))){d.x+=dx;d.z+=dz}
 }
 // Solo handling never lifts a team item. Walking along the grip line
 // can shift its centre within a tiny disc. Re-gripping from either end
 // retains the same origin until a real joint lift or outside displacement.
 function nudge(p,o,x,z,dt){
   const dx=p.x-o.x,dz=p.z-o.z,len=max(.001,hypot(dx,dz));
   const ux=dx/len,uz=dz/len;
   const pull=x*ux+z*uz;
   if(p.turning||p.aim!=null||abs(pull)<.06||p.air)return;
   if(!o.dragOrigin||hypot(o.x-o.dragOrigin.x,o.z-o.dragOrigin.z)>SOLO_NUDGE+1e-6)
     o.dragOrigin={x:o.x,z:o.z};
   const relX=o.x-o.dragOrigin.x,relZ=o.z-o.dragOrigin.z;
   const along=relX*ux+relZ*uz,across=relX*uz-relZ*ux;
   const bound=Math.sqrt(max(0,SOLO_NUDGE*SOLO_NUDGE-across*across));
   const shift=clamp(along+pull*dt*.32,-bound,bound)-along;
   p.straining=true;
   if(abs(shift)<1e-7)return;
   if(translate([p,o],shift*ux,shift*uz,null,true)){
    p.walking=true;p.phase=(p.phase+abs(shift)*1.85)%1
   }
 }
 function stepPerson(p,dt,input){
  if(p.throwFlash>0)p.throwFlash=max(0,p.throwFlash-dt);
  p.stepX=p.stepZ=0;p.straining=false;
  let [x,z]=input;const norm=hypot(x,z);if(norm>.04)startMove();
  p.slow=max(0,p.slow-dt);p.slap=max(0,p.slap-dt);p.cool-=dt;p.inv-=dt;p.stun=max(0,p.stun-dt);
  if(p.anim){p.anim.t+=dt/p.anim.dt;if(p.anim.t>=1)p.anim=null}
  if(p.air>0){p.air=max(0,p.air-dt);if(!p.air)sound('land')}
  if(!p.vault&&p.air&&panes.length)tryVault(p,x,z);
  if(p.vault){vaultStep(p);return}
  if(p.stun>0){x=0;z=0}
  else if(norm>.04){p.look=angle(x,z);x/=max(norm,1);z/=max(norm,1)}
  const o=p.hold;
  if(o&&s.swing?.piece===o){p.vx=p.vz=p.flight=0;p.walking=false;o.y=.578;return}
  if(twoHands(o)&&!o.mate){
   p.vx=p.vz=p.flight=0;p.walking=false;p.yaw=angle(o.x-p.x,o.z-p.z);o.y=truck?carryHeight(o):0;
   nudge(p,o,x,z,dt);
   const dx=p.x-o.x,dz=p.z-o.z;
   const omega=p.turning?PI/2:2.06*(x*dz-z*dx)/max(.01,hypot(dx,dz));
   if(abs(omega)>.01&&!pivot(o,omega*dt)&&s.ttl<=0)say('Vướng đồ · Lùi ra chỗ rộng hơn',.75);
   return
  }
  if(p.aim!=null&&o){p.look=p.aim;x=z=0;p.yaw=p.look}
  const wire=o?.plug;
  if(wire&&wire.state!=='released'&&(o.pending||wire.state==='taut'||hypot(o.x-wire.x,o.z-wire.z)>=wire.length||hypot(o.x-o.x0,o.z-o.z0)>.68)){
   if((norm>.04||o.pending)&&wire.lastPull!==s.elapsed){wire.lastPull=s.elapsed;unplug(o,dt)}
   p.vx=p.vz=0;p.walking=false;
   if(o.pending&&wire.state==='released'){o.pending=false;release(p,true)}
   return
  }
  if(!o)p.yaw+=atan2(sin(p.look-p.yaw),cos(p.look-p.yaw))*min(1,dt*21);
  else if(!o.mate)steer(p,dt);
  else p.yaw=angle(o.x-p.x,o.z-p.z);
  const env=devicesAt(p,dt),rate=carryRate(o);
  const speed=RUN_SPEED*rate*env.factor*(p.slow>0?p.slowFactor:1);
  const f=min(1,dt*(env.ice?3.65:26));
  p.vx+=(x*speed-p.vx)*f;p.vz+=(z*speed-p.vz)*f;
  const flying=p.flight>0;if(flying)p.flight-=dt;
  p.stepX=dt*(flying?p.fx:p.vx+env.dx);p.stepZ=dt*(flying?p.fz:p.vz+env.dz);
  const [mx,mz]=linked()?[p.stepX,p.stepZ]:move(group(p),p.stepX,p.stepZ);
  p.walking=hypot(mx,mz)>dt*.24;
  const cadence=o?.large?(.58+.78*rate):o?1.15:1.57;
  p.phase=(p.phase+dt*(p.walking?cadence:.39))%1;
  p.foot-=dt;
  if(p.walking&&!p.air&&p.foot<=0){sound('step');p.foot=o?.large?.5/cadence:o?.36:.285}
  if(o&&!o.shattered)o.y=.578+(p.air?.88*sin(PI*p.air/.66):0)
 }
 function freePiece(o,dt){
  if(o.shattered){
   o.respawn=max(0,o.respawn-dt);if(o.respawn)return;
   orient(o,0);
   const at=space(o,o.x0,o.z0);
   if(!at){o.respawn=.2;return}
   [o.x,o.z]=at;
   Object.assign(o,{shattered:false,strikes:0,contactUntil:0,y:0,cool:.45});
   return
  }
  if(o.plug?.state==='released')o.plug.age+=dt;
  if(o.spin||o.tumble||o.pitch||o.roll)spinStep(o,dt);
  if(o.slapTip>0&&(o.slapTip-=dt)<=0){
   o.slapTip=0;tipOver(o,o.vx*o.sx+o.vz*o.cx)
  }
  if(o.inBay){bay.advance(o,dt);return}
  if(o.target)o.target.launchers=o.target.launchers.filter(h=>overlaps(o,h));
  if(o.delivered){o.age+=dt;return}
  if(o.owner)return;
  // Dropping or losing the grip over the deck starts a fall at the
  // *current* x,z. A parcel on the ramp stays in the street solver.
  if(truck&&o.x-o.hx>=truck.rear-.00001&&corridor(o.x,o.z,o.hx,o.hz)&&o.y>=truck.deck-.001){
    if(o.shot){o.inBay=true;o.soft=false;o.rest=0}
    else bay.place(o);
    bay.advance(o,dt);return
  }
  if(o.plug&&o.plug.state!=='released'&&!o.loose){o.vx=o.vz=0;return}
  o.cool-=dt;
  const lastFloor=ground(o.x,o.z);
  const onPlate=!!(truck&&lastFloor>0&&o.x<truck.rear+o.hx&&o.y<=lastFloor+.001&&o.vy<=0);
  const env=devicesAt(o,dt),fly=o.flight>0;
  if(fly)o.flight-=dt;
  const dx=dt*(fly?o.fx:o.vx+env.dx),dz=dt*(fly?o.fz:o.vz+env.dz);
  for(const [axis,v,delta] of [['x','vx',dx],['z','vz',dz]]){
   if(!delta)continue;
   const nx=o.x+(axis==='x'?delta:0),nz=o.z+(axis==='z'?delta:0);
   let blocked=bump(o,nx,nz);
   if(truck&&blocked===truck&&axis==='x'&&delta>0&&o.x<=truck.x-truck.hx&&bay.begin(o)){
    bay.advance(o,dt);return
   }
   if(blocked?.breakable&&o.shot&&abs(o[v])>1.4){
    if(blocked.id!=='glass'){destroy(blocked);blocked=bump(o,nx,nz)}
    else if(o.id!=='bed'&&!o.crossing&&((blocked.turn%2===1)===(axis==='x'))&&o.y>.395){
      const pass=axis==='x'?abs(nz-blocked.z)+o.hz<blocked.hz-.04:abs(nx-blocked.x)+o.hx<blocked.hx-.04;
      if(pass){
       const end=axis==='x'?blocked.x+Math.sign(delta)*(blocked.hx+o.hx+.018):blocked.z+Math.sign(delta)*(blocked.hz+o.hz+.018);
       if(!bump(o,axis==='x'?end:nx,axis==='z'?end:nz,null,blocked)){
        destroy(blocked);o.crossing=blocked;o.crossAxis=axis;blocked=bump(o,nx,nz);
       }
      }
    }
   }
   if(blocked){
    cancelTarget(o);
    if(truck&&abs(o[v])>.9){
     if(o.id==='fragile'){strike(o);if(o.shattered)return}
     if(blocked.id==='fragile'&&!blocked.fixture){strike(blocked);if(blocked.shattered){o[v]*=-.22;continue}}
    }
    if(blocked.id&&!blocked.owner&&!blocked.fixture&&!blocked.inBay&&(!blocked.plug||blocked.plug.state==='released')){
     const m1=mass(o),m2=mass(blocked);
     const transfer=(o[v]-blocked[v])*1.29/(m1+m2);
     if(transfer*delta>0){
      blocked[v]+=m1*transfer;o[v]-=m2*transfer;
      kickSpin(blocked,o,axis,m1*transfer);kickSpin(o,blocked,axis,-m2*transfer)
     }
     if(abs(transfer)>1.25)sound('hit')
    }else o[v]*=-.22
   }else o[axis]+=delta
  }
  let floor=ground(o.x,o.z),ceiling=Infinity,support=null;
  // Re-evaluate vertical contacts on every step. Losing the base of a
  // stack allows successive layers to fall, even if all were asleep.
  if(truck)for(const b of pieces)if(b!==o&&!b.shattered&&!b.inBay&&!b.owner&&overlaps(o,b)){
    const top=b.y+b.height;
    if(top>floor&&top<=o.y+.0001){floor=top;support=b}
    if(b.y>=o.y+o.height-.0001)ceiling=min(ceiling,b.y-o.height)
  }
  o.y=onPlate?floor:max(floor,o.y+o.vy*dt-8.7*dt*dt);o.vy-=17.4*dt;
  if(o.y>ceiling){o.y=max(floor,ceiling);o.vy=min(0,-o.vy*.12)}
  if(o.crossing){
   if(!overlaps(o,o.crossing))o.crossing=null;
   else{
    const v=o.crossAxis==='x'?'vx':'vz';
    if(abs(o[v])<2.6)o[v]=Math.sign(o[v]||1)*2.6;
    o.y=max(.46,o.y)
   }
  }
  if(o.y<floor+.0001){
   if(o.shot&&o.vy< -1.2)s.tipImpact?.(o);
   o.vy=0;
   o.tumble=null;o.spin*=Math.exp(-dt*11);
   if(abs(o.spin)<.035)o.spin=0;
   if(truck&&!support&&floor>0&&o.x-o.hx<truck.rear-.00001){
     if(o.loose){
      cancelTarget(o);o.loose=false;o.shot=false;stats.drops++;sound('drop');
      say('Hàng trượt xuống dốc · Bê qua vạch lên sàn gỗ',1.24)
     }
     // Project gravity onto the sloping tailgate; friction acts along the
     // plate. A player, another parcel or a fence can physically stop it.
     const grade=truck.deck/truck.ramp;
     const acceleration=17.4*(grade-.1)/(1+grade*grade);
     o.vx=max(-3.22,(o.vx-acceleration*dt)*Math.exp(-.92*dt));
     o.vz*=Math.exp(-4*dt);
     return
   }
   if(!truck&&inGoal(o,goals[o.g])){deliver(o);return}
   if(o.loose){
     cancelTarget(o);o.loose=false;stats.drops++;
     const wrong=goals.some((g,i)=>i!==o.g&&inGoal(o,g));
     if(wrong){stats.faults++;say('Nhầm ô · Món này cần đến '+('ABC'[o.g]))}
     if(o.id==='fragile'&&o.shot){
      stats.faults++;sound('glass');say('Bình vỡ · Đã đặt lại bình',1.8);
      const reset=space(o,o.x0,o.z0);if(reset)[o.x,o.z]=reset;
      o.vx=o.vz=0
     }else sound('drop');
     o.shot=false
   }
   const damp=Math.exp(-dt*(env.ice?1.36:13.4));o.vx*=damp;o.vz*=damp;
   if(abs(o.vx)<.012)o.vx=0;if(abs(o.vz)<.012)o.vz=0
   if(support){
    const tilt=overhang(o,pieces);
    if(tilt){o.vx+=tilt[0]*7.8*dt;o.vz+=tilt[1]*7.8*dt}
   }
  }
 }
 function step(dt,inputs=[]){
  if(!s.started&&inputs.some(v=>v&&hypot(...v)>.04))startMove();
  const n=max(1,Math.ceil(dt*96));dt/=n;
  for(let j=0;j<n;j++){
   if(s.finished){s.finishAge+=dt;for(const o of pieces)if(o.delivered)o.age+=dt;continue}
   if(!s.started)continue;
   if(route.timed)dt=min(dt,max(0,s.par-s.elapsed));
   s.elapsed+=dt;s.ttl-=dt;
   beat();
   for(const d of devices)if(d.type==='bumper')bumper(d,dt);
   for(const p of players)if(p.reaching)reachFor(p,true);
   for(const p of players)stepPerson(p,dt,inputs[p.i]||[0,0]);
   if(players.length===2)pullPair(dt);
   if(players.length===2)steerPair(players[0].hold,dt);
   if(truck)for(const p of players){
    p.y=ground(p.x,p.z);
    if(p.hold&&p.hold.owner===p)p.hold.y=carryHeight(p.hold)
   }
   if(gates.length)updateGates();
   if(s.pet)petStep(s,dt,move,bump,say,sound);
   for(const o of pieces){
    freePiece(o,dt);
    if(o.lifting&&!overlaps(o,o.stand))o.lifting=false
   }
   if(gates.length)updateGates();checkFinish()
  }
 }
 function rating(){
  if(s.timedOut)return [false,false,false,false,false];
  const b={throwThree:stats.thrown>=3,throwTwo:stats.thrown>=2,plantFirst:stats.order[0]==='plant',noThrow:!stats.throws,noSlap:!stats.slaps,noJump:!stats.jumps,noHit:!stats.hits,fragileFirst:stats.order[0]==='fragile',boxLast:stats.order.at(-1)==='box',allThrow:stats.thrown===pieces.length,noDrop:!stats.drops,jumpOnce:stats.jumps>0,useDevice:stats.devices>0};
  return [s.finished,s.jobTime<=(route.timed?s.limits.silver:s.par*1.65),s.jobTime<=(route.timed?s.limits.gold:s.par),optional.length?optional.every(o=>o.delivered&&o.rest>=.22):stats.faults===0,!!b[route.bonus]]
 }
 for(const p of players){p.inv=0;p.slow=0;p.slowFactor=1;p.slap=0;p.air=0;p.flight=0;p.gripSide=0}
 if(gates.length)updateGates();
 return Object.assign(s,{ground,near,handTarget,friendInReach,retrievable,placement,inRange,canPlace,step,act,rating,group,bump,pathClear,sceneryNear,trajectory})
}

