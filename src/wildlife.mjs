// A house's entire footprint is off limits, including the open doorways.
// Indoor players are safe as soon as their centre crosses the threshold.
const {abs,min,max,hypot,round,atan2}=Math;
function outdoor(a,x,z,pad=0){
 if(a.house){
  const [cx,cz,w,d]=a.house;
  return abs(x-cx)>=w/2+pad||abs(z-cz)>=d/2+pad
 }
 // Standalone practice rooms without a house can define their own boundary.
 return !a.zone||a.zone.some(([x0,z0,x1,z1])=>x>=x0&&x<=x1&&z>=z0&&z<=z1)
}
export function inTerritory(a,x,z){return outdoor(a,x,z,a.hx||0)}
export function newPet(route){
 if(!route.pet)return null;
 const {x,z,kind,zone}=route.pet;
 return {pet:true,kind,house:route.house,zone:route.house?null:zone,x,z,hx:.36,hz:.36,
  y:0,yaw:0,homeX:x,homeZ:z,think:0,rest:0,running:false,time:0,mode:'idle',
  prey:-1,stage:0,resting:true,path:[],cursor:0}
}

// Weighted A* on the real collision map. A .15 m step is smaller than the
// clearance gained by a pet (.72 m) following a mover (.884 m). Reuse scratch
// space between searches. Moving furniture and opening gates are checked anew.
const cell=.15,W=191,H=159,C=W*H,ox=(W-1)/2,oz=(H-1)/2;
const gx=k=>(k%W-ox)*cell,gz=k=>(Math.floor(k/W)-oz)*cell;
const steps=[1,-1,W,-W];
function workspace(){
 return {state:new Uint8Array(C),from:new Int32Array(C),cost:new Uint16Array(C),
  priority:new Float32Array(C),index:new Int32Array(C),heap:new Int32Array(C)}
}
function plan(a,target,block,ignore){
 // Check the full footprint rather than a ray from the pet's eyes.
 function clear(x,z){
  const dx=x-a.x,dz=z-a.z,n=Math.ceil(hypot(dx,dz)/.09);
  for(let i=1;i<=n;i++)if(block(a,a.x+dx*i/n,a.z+dz*i/n,ignore))return false;
  return true
 }
 a.goalX=target.x;a.goalZ=target.z;a.cursor=0;
 a.obstructed=false;
 if(clear(target.x,target.z))return [{x:target.x,z:target.z}];
 const {state,from,cost,priority,index,heap}=a.grid??=workspace();
 state.fill(0);
 let size=0;
 function push(k){
  let i=state[k]===1?index[k]:size++;
  state[k]=1;
  while(i){
   const up=(i-1)>>1,b=heap[up];if(priority[b]<=priority[k])break;
   heap[i]=b;index[b]=i;i=up
  }
  heap[i]=k;index[k]=i
 }
 function pop(){
  const top=heap[0],tail=heap[--size];let i=0;
  while(i*2+1<size){
   let next=i*2+1;
   if(next+1<size&&priority[heap[next+1]]<priority[heap[next]])next++;
   const b=heap[next];if(priority[b]>=priority[tail])break;
   heap[i]=b;index[b]=i;i=next
  }
  heap[i]=tail;index[tail]=i;state[top]=2;return top
 }
 const seed=(round(a.z/cell)+oz)*W+round(a.x/cell)+ox;
 let best=-1,distance=Infinity;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const k=seed+i+j*W,x=gx(k),z=gz(k),d=hypot(x-a.x,z-a.z);
  if(d<distance&&clear(x,z)){best=k;distance=d}
 }
 if(best<0)return [];
 from[best]=-1;cost[best]=0;priority[best]=0;push(best);distance=Infinity;
 while(size){
  const k=pop(),x=gx(k),z=gz(k),d=hypot(x-target.x,z-target.z);
  if(d<distance){distance=d;best=k}
  if(d<.12)break;
  for(const step of steps){
   const n=k+step,g=cost[k]+1;
   if(state[n]===2||state[n]===1&&cost[n]<=g)continue;
   const u=gx(n),v=gz(n);
   if(!state[n]&&block(a,u,v,ignore)){state[n]=2;continue}
   cost[n]=g;from[n]=k;
   priority[n]=g+1.07*(abs(u-target.x)+abs(v-target.z))/cell;
   push(n)
  }
 }
 // Keep only bends, then skip the visible corners. The final move still
 // goes through sim.move so a late obstacle cannot be crossed.
 const path=[];let prev=0;
 for(let k=best;k>=0;k=from[k]){
  const turn=k-from[k];
  if(prev!==turn)path.push({x:gx(k),z:gz(k)});
  prev=turn
 }
 path.reverse();
 if(distance<.12)path.push({x:target.x,z:target.z});
 else a.obstructed=true;
 for(let i=path.length-1;i>0;i--)if(clear(path[i].x,path[i].z))return path.slice(i);
 return path
}

function advance(a,target,dt,move,block,back){
 const ignore=back?null:[target];
 const drift=hypot(a.goalX-target.x,a.goalZ-target.z);
 if(a.think<=0&&(a.cursor>=a.path.length||drift>.28||a.refresh<=0)){
  a.path=plan(a,target,block,ignore);
  a.think=a.obstructed?.66:.22;a.refresh=.83
 }
 while(a.cursor<a.path.length&&hypot(a.path[a.cursor].x-a.x,a.path[a.cursor].z-a.z)<.023)a.cursor++;
 const n=a.path[a.cursor];a.running=false;
 if(!n)return;
 const dx=n.x-a.x,dz=n.z-a.z,l=hypot(dx,dz),speed=back?3.32:a.kind==='dog'?3.72:3.44;
 const step=min(1,dt*speed/l);
 const [mx,mz]=move([a],dx*step,dz*step);
 a.running=hypot(mx,mz)>.0001;
 if(a.running)a.yaw=atan2(mx,mz);
 if(!a.running||abs(mx-dx*step)+abs(mz-dz*step)>.001){
  a.path=[];a.cursor=0;a.think=min(a.think,.085)
 }
}
export function petStep(s,dt,move,block,say,sound){
 const a=s.pet;if(!a)return;
 a.time+=dt;a.think-=dt;a.refresh=(a.refresh||0)-dt;
 a.rest=max(0,a.rest-dt);a.stage=max(0,a.stage-dt);
 a.y=s.ground(a.x,a.z);
 const dist=p=>hypot(p.x-a.x,p.z-a.z),dog=a.kind==='dog',name=dog?'Cún':'Mèo';
 const change=(mode,t=0,i=-1)=>{
  a.stage=t;a.mode=mode;a.think=0;a.path=[];a.cursor=0;a.prey=i;a.running=a.resting=false
 };
 const eligible=p=>outdoor(a,p.x,p.z);
 let p=s.players[a.prey];
 if(!p||!eligible(p)){
  p=null;
  for(const other of s.players)if(eligible(other)&&(!p||dist(other)<dist(p)))p=other
 }
 if(!p){
  const home={x:a.homeX,z:a.homeZ};
  if(dist(home)<.045){
   if(a.mode!=='idle')change('idle');
   a.running=false;a.resting=true;return
  }
  if(a.mode!=='back')change('back');
  advance(a,home,dt,move,block,true);a.y=s.ground(a.x,a.z);return
 }
 // A catch gives the mover time to escape. The pet stays in the vicinity
 // and warns again if anyone remains outside, with no pursuit time limit.
 if(a.rest>0){
  if(a.mode==='bite'&&a.stage>0)return;
  if(a.mode!=='rest')change('rest',.32,p.i);
  a.resting=true;a.prey=p.i;
  if(a.stage>0){
   const d=max(.01,dist(p)),v=dt*1.62/d;
   move([a],(a.x-p.x)*v,(a.z-p.z)*v);a.y=s.ground(a.x,a.z)
  }
  return
 }
 if(a.prey!==p.i||a.mode!=='warn'&&a.mode!=='chase'){
  change('warn',dog?.61:.52,p.i);
  sound(dog?'bark':'meow');
  say(name+' đuổi theo · Nhảy né hoặc chạy vào nhà!',1.1)
 }
 if(a.mode==='warn'){
  a.yaw=atan2(p.x-a.x,p.z-a.z);
  if(a.stage>0)return;
  change('chase',0,p.i)
 }
 if(dist(p)<1.14&&s.pathClear(a,p)){
  a.yaw=atan2(p.x-a.x,p.z-a.z);
  if(p.air>0){
   a.rest=1.55;say('Đã né được '+name.toLowerCase()+'!',.8);change('rest',.32,p.i)
  }else{
   a.rest=dog?3.4:3.15;
   const slow=dog?1.55:1.15;
   p.slow=slow;p.slowFactor=dog?.52:.63;
   s.stats.petBumps=(s.stats.petBumps||0)+1;
   p.anim={id:'stun',dt:.18,t:0};
   p.vx*=p.slowFactor;p.vz*=p.slowFactor;
   change('bite',.25,p.i);sound('nip');
   say((s.players.length>1?'P'+(p.i+1)+' · ':'')+(dog?'Cún cắn gấu quần':'Mèo vồ chân')+' · Đi chậm '+slow.toFixed(1).replace('.',',')+' giây',slow)
  }
  return
 }
 advance(a,p,dt,move,block,false);a.y=s.ground(a.x,a.z)
}
