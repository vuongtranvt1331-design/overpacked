// Static architecture kept separate from the cargo in every level.
export const fragileScenery=['fence','pottery','hedge','planter','slats','glass'];
export function furnish(routes){
 const dims={sink:[1,.65],toilet:[.78,1.07],shower:[1.03,1.04],vanity:[1.17,.67],kitchenSink:[1.62,.77],bathtub:[2,1],counter:[1.62,.76],radiator:[1.26,.37],towelRack:[.88,.27],planter:[1.54,.7],fence:[1.85,.29],hedge:[1.64,.58],pottery:[.76,.76],slats:[1.5,.28],glass:[2.66,.22]};
 for(const [i,r] of routes.entries()){
  const fixtures=r.fixtures=[];
  const taken=[...r.walls,...r.cargo.map(([id,x,z])=>[x,z,2.85,2.6]),[...r.spawn,2.4,2.4],...r.goals.map(([x,z])=>[x,z,3.22,2.95])];
  for(const [id,x,z,w,d,a,b] of r.devices){
   taken.push([x,z,w+(id==='bumper'?2*Math.abs(a):.1),d+(id==='bumper'?2*Math.abs(b):.1)]);
   if(id==='portal'||id==='gate')taken.push([a,b,2.44,2.44]);
   if(id==='spring')taken.push([x+a,z+b,2.1,2.1])
  }
  function place(id,x,z,turn=0,force=false,override){
   const [l,b]=override||dims[id],w=turn%2?b:l,d=turn%2?l:b;
   if(!force&&taken.some(([px,pz,u,v])=>Math.abs(x-px)<(w+u)/2+.19&&Math.abs(z-pz)<(d+v)/2+.19))return false;
   fixtures.push([id,x,z,w,d,turn]);taken.push([x,z,w,d]);return true
  }
  if(i===0){
   r.brief='Chuyển cả ba món tới A. Thử ném qua kính và kéo TV đến khi bật dây.';r.bonus='noDrop';r.par=47;
   r.cargo.push(['tv',-2.75,2.55,0]);
   r.bath=[-3.77,-3.16,4.24,3.46];
   r.walls.push([-5.815,-3.21,.26,3.38],[-3.79,-4.86,4.5,.25],[-1.68,-3.64,.24,2.67],[-5.13,-1.58,1.51,.23]);
   place('toilet',-5.02,-4.01,0,true);place('sink',-3.86,-4.29,0,true);place('shower',-2.56,-4.096,0,true);
   place('glass',.685,0,1,true,[3.54,.23]);place('fence',.685,-2.84,1,true);
   place('planter',.685,2.83,1,true);place('pottery',-4.64,2.5,0,true);
   place('kitchenSink',4.24,-4.37,0,true);place('counter',2.59,-4.37,0,true);
   continue;
  }
  for(const c of r.cargo)if(c[0]==='radio'&&i%3===0)c[0]='tv';
  // Replace selected solid wall spans with panes, preserving the walking collision footprint.
  if(i%3===1||[3,4,6,11,32].includes(i)){
   const j=r.walls.findIndex(([x,z,w,d])=>Math.max(w,d)>2.58&&Math.min(w,d)<.72);
   if(j>=0){
    const [x,z,w,d]=r.walls.splice(j,1)[0],vertical=d>w,l=Math.max(w,d),wide=Math.min(l,3.05),side=(l-wide)/2;
    place('glass',x,z,vertical?1:0,true,[wide,Math.min(w,d)]);
    if(side>.015)for(const s of [-1,1]){
      const delta=s*(wide+side)/2;r.walls.push(vertical?[x,z+delta,w,side]:[x+delta,z,side,d])
    }
   }
  }
  const decor=['vanity','bathtub','toilet','radiator','towelRack','sink','counter','shower','kitchenSink'];
  const plants=['planter','pottery','hedge','slats','fence'];
  const spots=[[-4.85,-4.26,0],[-2.51,-4.4,0],[.09,-4.34,0],[2.53,-4.32,0],[4.76,-4.32,0],[-5.35,-2.38,1],[5.4,.02,3],[-5.41,1.22,1],[5.36,2.9,3],[-4.53,4.37,2],[1.34,4.36,2],[4.82,4.38,2],[0,4.41,2],[-5.35,3.27,1]];
  const ids=[decor[(i-1)%9],plants[i%5],plants[(i+3)%5]];
  for(let n=0;n<ids.length;n++){
   const id=ids[n];for(let k=0;k<spots.length;k++){
    const [x,z,t]=spots[(k+i*3+n*5)%spots.length],s=dims[id];
    if(Math.abs(x)+(t%2?s[1]:s[0])/2>5.95||Math.abs(z)+(t%2?s[0]:s[1])/2>4.95)continue;
    if(place(id,x,z,t))break;
   }
  }
 }
}
