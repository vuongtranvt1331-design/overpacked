import {overlaps as footprint,contact} from './footprint.mjs';
// Continuous cargo contacts. Coordinates are in metres, y measures the underside.
// Floor-level goods strike the side rails. A high toss or a sliding top box
// can clear either rail. The cab is a hard stop, the rear edge stays open.
const {max,min,abs,sign,hypot,sin,cos,sqrt}=Math;
const clip=(x,a,b)=>max(a,min(b,x));
export const mass=b=>b.id==='bed'?3.9:b.large?3.05:['washer','stove','crate','toilet','cabinet','bbq'].includes(b.id)?1.7:1;
// A hit away from the centre turns the receiving piece. 'kick' is the
// change of its linear velocity, so a small box spins faster than a sofa.
export function kickSpin(b,a,k,kick){
 if(abs(kick)<.24)return;
 const offset=k==='x'?a.z-b.z:b.x-a.x;
 const r=k==='x'?b.hz:b.hx;
 const lever=clip(offset,-r,r);
 const torque=kick*lever*.36/(b.rx*b.rx+b.rz*b.rz);
 b.spin=clip((b.spin||0)+torque,-5.5,5.5);
 b.rest=b.quiet=0
}
const gravity=17.4;
// Horizontal cross-section of contact between two oriented rectangular boxes.
// Clip the base of the upper piece in the local frame of each support.
function contactPatch(o,b,x,z){
 const X=o.cx*o.rx,Z=-o.sx*o.rx,U=o.sx*o.rz,V=o.cx*o.rz;
 let poly=[[x-X-U,z-Z-V],[x+X-U,z+Z-V],[x+X+U,z+Z+V],[x-X+U,z-Z+V]];
 for(const [nx,nz,d] of [[b.cx,-b.sx,b.rx],[-b.cx,b.sx,b.rx],[b.sx,b.cx,b.rz],[-b.sx,-b.cx,b.rz]]){
  if(!poly.length)break;
  const e=p=>(p[0]-b.x)*nx+(p[1]-b.z)*nz-d;
  let a=poly.at(-1),u=e(a);const next=[];
  for(const p of poly){
   const v=e(p);
   if((u>0)!==(v>0))next.push([a[0]+(p[0]-a[0])*u/(u-v),a[1]+(p[1]-a[1])*u/(u-v)]);
   if(v<=0)next.push(p);
   a=p;u=v
  }
  poly=next
 }
 return poly
}
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function chain(points){
 const out=[];
 for(const p of points){
  while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();
  out.push(p)
 }
 out.pop();return out
}
// Return the outward normal of the unsupported edge. A load bridging a gap
// rests when its centre of mass projects into the hull of actual contacts.
// A pair of diagonal corners cannot support the whole bounding rectangle.
export function overhang(o,pieces,x=o.x,y=o.y,z=o.z){
 let first,points;
 for(const b of pieces){
  if(b===o||b.shattered||b.inBay!==o.inBay||abs(b.y+b.height-y)>.001||!footprint(o,b,x,z))continue;
  const dx=x-b.x,dz=z-b.z;
  if(abs(dx*b.cx-dz*b.sx)<=b.rx+.003&&abs(dx*b.sx+dz*b.cx)<=b.rz+.003)return null;
  if(!first){first=b;continue}
  points??=contactPatch(o,first,x,z);points.push(...contactPatch(o,b,x,z))
 }
 if(!first)return null;
 if(!points){
  const dx=x-first.x,dz=z-first.z,c=first.cx,s=first.sx;
  const u=dx*c-dz*s,v=dx*s+dz*c;
  const a=u-clip(u,-first.rx,first.rx),b=v-clip(v,-first.rz,first.rz);
  const length=hypot(a,b);
  return [(a*c+b*s)/length,(b*c-a*s)/length]
 }
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const hull=chain(points).concat(chain(points.reverse()));
 let edge=null,most=.003;
 for(let i=0;i<hull.length;i++){
  const a=hull[i],b=hull[(i+1)%hull.length],dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz);
  const d=-cross(a,b,[x,z])/len;
  if(d>most){most=d;edge=[dz/len,-dx/len]}
 }
 return edge
}
export function cargoBay(s,{say,sound,score,unscore,exit}){
 const {truck:t,pieces,players}=s;
 const rear=t.x-t.hx,front=t.x+t.hx-.07,lo=t.z-t.hz+.065,hi=t.z+t.hz-.065;
 const railTop=side=>side<0?1.504:.979;
 const inside=(o,z)=>z>=lo+o.hz-.001&&z<=hi-o.hz+.001;
 function launch(p){
  const o=p.hold;
  if(!o)return null;
  let theta=p.aim??p.yaw;
  if(o.large||o.mate){
    const w=s.swing;
    if(!o.mate||w?.piece!==o||!w.active||!w.sign)return null;
    theta=Math.atan2(w.dx*w.sign,w.dz*w.sign)
  }
  const y=max(.578,o.y),duration=o.large?.90:.93;
  const distance=o.id==='bed'?3.76:o.large?4.2:4.92;
  const vx=abs(sin(theta))<1e-9?0:sin(theta)*distance/duration,vz=abs(cos(theta))<1e-9?0:cos(theta)*distance/duration;
  const vy=gravity*.5*duration+(t.deck-y)/duration;
  const landing=h=>(vy+sqrt(max(0,vy*vy+2*gravity*(y-h))))/gravity;
  const enter=vx>0?(rear-o.hx-o.x)/vx:Infinity;
  const atTruck=vx>0&&enter<duration&&inside(o,o.z+vz*max(0,enter))&&o.x+distance*sin(theta)>rear-.02;
  let dt=landing(0);
  if(atTruck){
   dt=min(duration,(front-o.hx-o.x)/vx);
   if(abs(vz)>.0001){
    const contact=((vz>0?hi-o.hz:lo+o.hz)-o.z)/vz;
    if(y+vy*contact-.5*gravity*contact*contact<=railTop(vz))dt=min(dt,contact);
    else if(abs(o.z+vz*duration-t.z)>t.hz+o.hz&&dt===duration)dt=landing(0)
   }
   // First intersection with a box in the stack while moving along the arc.
   for(const b of pieces)if(b.inBay){
    const h=b.y+b.height,ty=landing(h);
    if(ty<dt&&ty>enter&&y+vy*ty-.5*gravity*ty*ty>=h-.001&&footprint(o,b,o.x+vx*ty,o.z+vz*ty))dt=ty;
    const tx=(b.x-b.hx-o.hx-o.x)/vx,base=y+vy*tx-.5*gravity*tx*tx;
    if(tx>0&&tx<dt&&base<h&&base+o.height>b.y&&abs(o.z+vz*tx-b.z)<o.hz+b.hz)dt=tx
   }
  }
  dt=max(.02,dt);
  return {x:o.x,y,z:o.z,dx:vx*dt,dz:vz*dt,dy:vy*dt-.5*gravity*dt*dt,t:dt,vx,vy,vz,atTruck}
 }
 function placement(i){
  const p=players[i],o=p?.hold;
  if(!o||s.swing?.piece===o||o.shattered||o.large&&!o.mate||o.plug&&o.plug.state!=='released')return null;
  const {x,z}=o;
  if(x-o.hx<rear-.00001||x+o.hx>front+.00001||!inside(o,z))return null;
  let y=t.deck;
  for(const b of pieces)if(b!==o&&b.inBay&&footprint(o,b)){
   if(!b.delivered||b.id==='fragile')return null;
   y=max(y,b.y+b.height)
  }
  if(y>t.deck+1.62001||!balanced(o,x,y,z))return null;
  return {x,y,z}
 }
 function balanced(o,x,y,z){
  if(y<t.deck+.001)return x>=rear+.01;
  // A parcel still in the mover's hands has not switched solvers yet.
  return !overhang({...o,inBay:true},pieces,x,y,z)
 }
 function place(o){
  // Release exactly where the hands let go. Gravity finds the support.
  Object.assign(o,{inBay:true,rest:0,quiet:0,loose:true,shot:false,soft:true,target:null,
    vx:0,vz:0,vy:0,flight:0,crossing:null})
 }
 function begin(o){
  if(o.inBay||!o.shot||o.vx<=0||!inside(o,o.z)||o.y<t.deck-.085)return false;
  // Reject a blocked mouth before switching solvers. The first contact is
  // then handled by the outside movement step, never inside another piece.
  if(pieces.some(b=>b.inBay&&footprint(o,b)&&o.y<b.y+b.height-.0001&&o.y+o.height>b.y+.0001))return false;
  Object.assign(o,{inBay:true,rest:0,soft:false,y:max(o.y,t.deck),crossing:null,flight:0});
  return true
 }
 function impact(o,v){
  if(v<1.68||s.elapsed<(o.nextHit||0))return;
  o.nextHit=s.elapsed+.18;sound(v>4.8?'hit':'land')
 }
 function slide(o,k,dt){
  const v=k==='x'?'vx':'vz',dir=sign(o[v]);
  if(!dir)return;
  let pos=o[k]+o[v]*dt;
  const end=k==='x'?front-o.hx:hi-o.hz;
  if(k==='x'&&pos>end||k==='z'&&((pos>end&&o.y<railTop(1)-.0001)||(pos<lo+o.hz&&o.y<railTop(-1)-.0001))){
    pos=clip(pos,k==='x'?-Infinity:lo+o.hz,end);
    const speed=abs(o[v]);
    impact(o,speed);
    const bounce=k==='x'?.34:.45;
    o[v]*=-bounce;

  }
  const outside=(k==='x'?pos:o.x)<rear+o.hx||!inside(o,k==='z'?pos:o.z);
  const obstacle=(outside||players.some(p=>p.x+p.hx>rear||p.hold&&p.hold.x+p.hold.hx>rear))&&s.bump?.(o,k==='x'?pos:o.x,k==='z'?pos:o.z,null,t);
  if(obstacle){
    // An object partway over the lip may encounter a player or a fallen
    // package on the pavement. Deflect along the face instead of warping out.
    if(k==='x'&&o.x<=rear+.01)o.vz=1.14*(sign(o.z-obstacle.z)||1);
    if(k==='z'&&abs(o.z-t.z)>t.hz)o.vx=o.x+o.hx>=front-.05?-1.14:1.14*(sign(o.x-obstacle.x)||-1);
    o[v]*=-.31;pos=o[k];
  }
  for(const b of pieces){
   if(!b.inBay||b===o||b.y>=o.y+o.height-.0005||o.y>=b.y+b.height-.0005)continue;
   if(!footprint(o,b,k==='x'?pos:o.x,k==='z'?pos:o.z))continue;
   const d=sign(b[k]-o[k])||dir;
   pos=contact(o,b,k,pos);
   const speed=(o[v]-b[v])*d;
   if(speed<.001)continue;
   const impulse=(1+(speed>4?.46:.11))*speed/(1/mass(b)+1/mass(o));
   const push=impulse/mass(b);
   b[v]+=d*push;
   kickSpin(b,o,k,d*push);
   kickSpin(o,b,k,-d*impulse/mass(o));
   if(push>.15){b.rest=0;b.quiet=0}
   o[v]-=d*impulse/mass(o);
   impact(o,speed);
  }
  o[k]=pos
 }
 function advance(o,dt){
  if(o.delivered)o.age+=dt;
  if(o.target)o.target.launchers=o.target.launchers.filter(h=>h&&footprint(o,h));
  // Detect a jam between stable supports and the retaining lip. Only a body
  // still inside with a vertical contact may sleep. New impacts wake it.
  if(o.qx==null||abs(o.x-o.qx)+abs(o.z-o.qz)+abs(o.y-o.qy)>.025||abs(o.vx)+abs(o.vz)>1.5){
   o.qx=o.x;o.qz=o.z;o.qy=o.y;o.quiet=0
  }else o.quiet+=dt;
  slide(o,'x',dt);slide(o,'z',dt);
  const side=sign(o.z-t.z);
  if(o.x<rear-o.hx-.004||abs(o.z-t.z)>t.hz+o.hz+.14){
   if(o.delivered)unscore(o);
   o.inBay=false;o.loose=true;o.rest=0;o.target=null;o.shot=false;
   const fromSide=o.x>=rear-o.hx-.004;
   exit(o,fromSide?side:0);sound('drop');
   say(fromSide?'Hàng trượt qua thành xe · Nhặt lại nhé!':'Hàng rơi khỏi đuôi xe · Nhặt lại nhé!',1.25);return
  }
  const rail=!inside(o,o.z);
  let floor=rail?railTop(side):t.deck,ceiling=Infinity,support=null;
  // The projecting half of a parcel entering the truck may still be
  // above a stack on the ramp. Keep those vertical contacts until clear.
  for(const b of pieces)if(b!==o&&!b.shattered&&!b.owner&&footprint(o,b)){
   const top=b.y+b.height;
   if(top<=o.y+.001&&top>floor){floor=top;support=b}
   if(b.y>=o.y+o.height-.001)ceiling=min(ceiling,b.y-o.height)
  }
  o.y+=o.vy*dt-gravity*.5*dt*dt;o.vy-=gravity*dt;
  if(o.y>ceiling){o.y=ceiling;o.vy=min(0,-o.vy*.12)}
  let stable=false;
  if(o.y<=floor+.0001){
   o.y=floor;
   if(o.shot&&o.vy< -1.2)s.tipImpact?.(o);
   const v=-o.vy;
   impact(o,v);
   // A fast landing on another piece transfers tangential momentum to it.
   // Gentle placement and resting stacks never get a synthetic shove.
   if(support&&!o.soft&&v>2.1){
    const scale=min(.38,v*.047)/(1/mass(o)+1/mass(support));
    for(const k of ['x','z']){
     const axis='v'+k,impulse=(o[axis]-support[axis])*scale;
     if(abs(impulse)<.025)continue;
     support[axis]+=impulse/mass(support);o[axis]-=impulse/mass(o);
     kickSpin(support,o,k,impulse/mass(support));
     support.rest=support.quiet=0
    }
   }
   o.tumble=null;
   o.spin*=Math.exp(-dt*9);
   if(abs(o.spin)<.035)o.spin=0;
   const bounce=o.soft?0:mass(o)>1?.156:.219;
   o.vy=v>1.74?v*bounce:0;
   if(!o.vy){
    const friction=Math.exp(-dt*(support?6.9:5.9));
    o.vx*=friction;o.vz*=friction;
    if(abs(o.vx)<.024)o.vx=0;
    if(abs(o.vz)<.024)o.vz=0;
    const tilt=support&&overhang(o,pieces);
    if(rail&&(!support||!support.inBay)){
      // An unsupported centre beyond the side tips out. A glancing contact
      // on the inside face slips back down onto the cargo floor instead.
      const out=abs(o.z-t.z)>t.hz||o.vz*side>1.15;
      o.vz=side*(out?max(1.34,abs(o.vz)):-.83)
    }else if(o.x<rear+.01){
      o.vx=min(o.vx,-1.38)
    }else if(tilt){
      const [dx,dz]=tilt;
      const axis=abs(dx)>abs(dz)?'x':'z';
      const direction=sign(axis==='x'?dx:dz);
      const sideStop=axis==='x'?direction>0&&o.x+o.hx>=front-.002:o.y<railTop(direction)&&((direction<0&&o.z-o.hz<=lo+.002)||(direction>0&&o.z+o.hz>=hi-.002));
      const blocked=sideStop||pieces.some(b=>b!==o&&b.inBay&&b.y<o.y+o.height-.001&&b.y+b.height>o.y+.001&&
       footprint(o,b,o.x+(axis==='x'?direction*.018:0),o.z+(axis==='z'?direction*.018:0)));
      // An unsupported edge creates a tipping acceleration, never an
      // instant kick. A load bridging two supports can thus actually rest.
      if(!blocked){o.vx+=dx*5.9*dt;o.vz+=dz*5.9*dt}
    }
    if(o.quiet>.47&&o.x>rear+.01&&abs(o.z-t.z)<t.hz&&(rail||support)){
     o.vx=0;o.vz=0
    }
    stable=!o.vx&&!o.vz&&!o.spin&&!o.pitch&&!o.roll&&(!support||support.delivered)
   }
  }
  o.rest=stable&&abs(o.z-t.z)<=t.hz?o.rest+dt:0;
  if(o.delivered&&(o.x<rear||abs(o.z-t.z)>t.hz))unscore(o);
  if(!o.delivered&&o.rest>.22){o.soft=false;o.target=null;score(o)}
 }
 return {advance,begin,launch,placement,place}
}


