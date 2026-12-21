// Each yard is a union of rectangles [left, back, right, front]. A pet can
// see and pursue only movers inside it, and switches target on the same tick.
export function inTerritory(a,x,z){
 return !a.zone||a.zone.some(([x0,z0,x1,z1])=>x>=x0&&x<=x1&&z>=z0&&z<=z1)
}
export function newPet(route){
 if(!route.pet)return null;
 const {x,z,kind,zone}=route.pet;
 return {pet:true,kind,zone,x,z,hx:.36,hz:.36,y:0,yaw:0,homeX:x,homeZ:z,think:0,rest:0,
    running:false,time:0,mode:'idle',prey:-1,stage:0,resting:true}
}
export function petStep(s,dt,move,block,say,sound){
 const a=s.pet;if(!a)return;
 a.time+=dt;a.think-=dt;a.rest=Math.max(0,a.rest-dt);a.stage=Math.max(0,a.stage-dt);
 const dist=p=>Math.hypot(p.x-a.x,p.z-a.z),dog=a.kind==='dog',name=dog?'Cún':'Mèo';
 const change=(mode,t=0,i=-1)=>{
   a.stage=t;a.mode=mode;a.next=null;a.think=0;a.prey=i;a.running=a.resting=false
 };
 const home={x:a.homeX,z:a.homeZ};
 if(a.mode==='bite'&&a.stage>0)return;
 // Keep the current target until it leaves. P1 outside the yard can never
 // attract the animal away from P2 inside the yard, even if P1 is closer.
 const inside=p=>inTerritory(a,p.x,p.z);
 let p=s.players[a.prey];
 if(!p||!inside(p)){
  if(a.prey!==-1)change('back');
  p=s.players.filter(inside).sort((a,b)=>dist(a)-dist(b))[0]
 }
 if(a.mode==='bite'||a.mode==='chase'&&a.stage<=0){
  a.rest=Math.max(a.rest,1.8);change('back')
 }
 const back=a.rest>0||!p;
 if(back){
  if(dist(home)<.34){
    if(a.mode!=='idle')change('idle');
    a.running=false;a.resting=true;return
  }
  if(a.mode!=='back')change('back')
 }else{
  if(a.mode!=='warn'&&a.mode!=='chase'){
    change('warn',dog?.61:.52,p.i);
    sound(dog?'bark':'meow');
    say(name+' trong sân · Chạy nhanh hoặc nhảy né!',1.1)
  }
  if(a.mode==='warn'){
   a.yaw=Math.atan2(p.x-a.x,p.z-a.z);
   if(a.stage>0)return;
   change('chase',5.4,p.i)
  }
  if(dist(p)<1.14&&s.pathClear(a,p)){
   a.rest=dog?3.8:3.2;a.yaw=Math.atan2(p.x-a.x,p.z-a.z);
   if(p.air>0){
    say('Đã né được '+name.toLowerCase()+'!',.8);change('back')
   }else{
    const slow=dog?1.55:1.15;
    p.slow=slow;p.slowFactor=dog?.52:.63;
    s.stats.petBumps=(s.stats.petBumps||0)+1;
    p.anim={id:'stun',dt:.18,t:0};
    p.vx*=p.slowFactor;p.vz*=p.slowFactor;
    change('bite',.25);sound('nip');
    say((s.players.length>1?'P'+(p.i+1)+' · ':'')+(dog?'Cún cắn gấu quần':'Mèo vồ chân')+' · Đi chậm '+slow.toFixed(1).replace('.',',')+' giây',slow)
   }
   return
  }
 }
 const target=back?home:p;
 if(a.think<=0||!a.next){
  a.think=.22;
  // Breadth-first search. Allow the target cell to be occupied by the pursued player.
  const grid=.48,queue=[{x:a.x,z:a.z,i:0,j:0}],seen=new Set([0]);
  let best=Infinity,b=null;
  for(let i=0;i<queue.length&&i<2700;i++){
   const n=queue[i],d=Math.hypot(n.x-target.x,n.z-target.z);
   if(d<best){best=d;b=n}
   if(d<.4)break;
   for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const I=n.i+di,J=n.j+dj,key=I*160+J;
    if(seen.has(key))continue;seen.add(key);
    const x=a.x+grid*I,z=a.z+grid*J;
    if(!inTerritory(a,x,z)||block(a,x,z,back?null:[p]))continue;
    queue.push({x,z,i:I,j:J,first:n.first||{x,z}})
   }
  }
  a.next=b?.first||target
 }
 const x=a.next.x-a.x,z=a.next.z-a.z,l=Math.hypot(x,z),speed=back?3.32:a.kind==='dog'?3.72:3.44;
 const f=Math.min(1,dt*speed/Math.max(.001,l));
 if(l<=speed*dt)a.think=0;
 const [mx,mz]=move([a],x*f,z*f);
 a.running=Math.hypot(mx,mz)>.0001;
 if(a.running)a.yaw=Math.atan2(mx,mz);
 if(!a.running){a.think=0;a.next=null}
}


