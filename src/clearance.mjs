// node clearance.mjs [level number] [--path]
// Static clearance check for two carriers after clearing light freight. Other
// large pieces stay solid until we have found a route to load them, one by one.
// A grip change requires a clear walk around each mover's own corner.
// All glass sills and unpressed plate gates stay solid. Automatic doors open.
// Dynamic hazards, moving pets, belts and portals are not simulated.
import {makeSim,shapes} from './sim.mjs';
import {readdirSync} from 'node:fs';
const levels=[],dir=new URL('./levels/',import.meta.url);
globalThis.overpackedLevel=r=>levels.push(r);
try{
 for(const file of readdirSync(dir).filter(f=>/^\d+\.js$/.test(f)).sort())await import(new URL(file,dir))
}finally{delete globalThis.overpackedLevel}
const id=Number(process.argv.find(a=>/^\d+$/.test(a)));
const verbose=process.argv.includes('--path');
const P=.442,step=.1,round=x=>+x.toFixed(2);
function examine(route,cargo,remaining){
 const [name,x,z]=cargo,[hx,hz]=shapes[name];
 const monitors=route.cargo.filter(c=>c[0]==='monitor').map(([,x,z])=>[x,z,.6,.45]);
 const others=remaining.filter(b=>b!==cargo).map(([id,x,z])=>[x,z,2*shapes[id][0],2*shapes[id][1]]);
 const stripped={...route,pet:null,cargo:[cargo],walls:route.walls.concat(monitors,others),
  devices:route.devices.filter(d=>d[0]==='gate'),spawn:[0,0]};
 const s=makeSim(stripped,{duo:true}),o=s.pieces[0],t=s.truck;
 // The flat deck is walkable. Mask precisely the cab, headboard and
 // retaining rails used by the gameplay collision solver, leaving the
 // rear ramp open for both carriers and their load.
 const rails=[-1,1].map(sign=>({x:t.x,z:t.z+sign*(t.hz-.0325),hx:t.hx,hz:.0325}));
 const headboard={x:t.front+.035,z:t.z,hx:.035,hz:t.hz};
 const solid=[...s.walls,...rails,headboard,t.cab,...s.devices];
 const [left,right]=s.players,dx=hx+P+.012,dz=hz+P+.012;
 // Every pose puts one mover on either side of the long-axis midpoint.
 // Corner grips accommodate heavy items starting against a wall.
 const X=[-dx,0],Y=[dx,0],a=Math.max(.461,hx*.40);
 const grips=[['ends',X,Y],['north',[-a,-dz],[a,-dz]],['south',[-a,dz],[a,dz]],
  ['NW-SE',[-a,-dz],[a,dz]],['SW-NE',[-a,dz],[a,-dz]],
  ['west-north',X,[a,-dz]],['west-south',X,[a,dz]],
  ['north-east',[-a,-dz],Y],['south-east',[-a,dz],Y]];
 const width=1+Math.ceil(28/step),height=1+Math.ceil(23/step),n=width*height;
 const zeroX=Math.round((x+14)/step),zeroZ=Math.round((z+11.5)/step);
 const ox=x-zeroX*step,oz=z-zeroZ*step,start=zeroX+zeroZ*width;
 const size=n*grips.length,prev=new Int32Array(size).fill(-1),queue=new Int32Array(size);
 const pos=k=>[ox+(k%width)*step,oz+Math.floor((k%n)/width)*step];
 // Inflate each obstacle by each of the three footprints. An edge in the
 // search graph is a cardinal 10 cm movement. Every obstacle's forbidden
 // interval is wider than an edge, so a transition cannot skip a thin wall.
 function mask(cx,cz,w,d,grid){
  for(const b of solid){
   const x0=Math.max(0,Math.ceil((b.x-b.hx-w-cx-ox+.00001)/step));
   const x1=Math.min(width-1,Math.floor((b.x+b.hx+w-cx-ox-.00001)/step));
   const z0=Math.max(0,Math.ceil((b.z-b.hz-d-cz-oz+.00001)/step));
   const z1=Math.min(height-1,Math.floor((b.z+b.hz+d-cz-oz-.00001)/step));
   if(x1>=x0)for(let j=z0;j<=z1;j++)grid.fill(1,j*width+x0,j*width+x1+1)
  }
  const x0=Math.ceil((-13.945+w-cx-ox)/step),x1=Math.floor((13.945-w-cx-ox)/step);
  for(let j=0;j<height;j++){
   if(Math.abs(oz+j*step+cz)+d>11.445)grid.fill(1,j*width,(j+1)*width);
   else{
    grid.fill(1,j*width,j*width+Math.max(0,x0));
    grid.fill(1,j*width+Math.min(width,x1+1),(j+1)*width)
   }
  }
 }
 const base=new Uint8Array(n);mask(0,0,hx,hz,base);
 const masks=grips.map(([,l,r])=>{
  const g=base.slice();mask(...l,P,P,g);mask(...r,P,P,g);return g
 });
 // Validate found grip endpoints against the actual pickup and placement APIs.
 function pose(k,goal=false){
  const [u,v]=pos(k),[,l,r]=grips[Math.floor(k/n)];
  Object.assign(o,{x:u,z:v,owner:null,mate:null});
  for(const [p,offset] of [[left,l],[right,r]])Object.assign(p,{x:u+offset[0],z:v+offset[1],hold:null,gripSide:0});
  if([o,left,right].some(b=>s.bump(b,b.x,b.z)))return false;
  s.act('grab',0);s.act('grab',1);
  return !!(o.mate&&left.gripSide===-1&&right.gripSide===1&&(!goal||s.canPlace(0)))
 }
 // Check that each mover can reach the prescribed corner on foot while the
 // piece is still in its starting position. Test the movers independently.
 const foot=new Uint8Array(n);solid.push(o);mask(0,0,P,P,foot);solid.pop();
 const open=(x,z)=>!solid.concat(o).some(b=>Math.abs(x-b.x)<b.hx+P-1e-5&&Math.abs(z-b.z)<b.hz+P-1e-5);
 function nearbyPoints(x,z){
  const list=[],i0=Math.round((x-ox)/step),j0=Math.round((z-oz)/step);
  for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){
   const k=i+j*width;if(foot[k]===1)continue;
   const [u,v]=pos(k);
   if(open(u,z)||open(x,v))list.push(k)
  }
  return list
 }
 const seeds=nearbyPoints(...route.spawn);let end=0;
 for(const k of seeds){queue[end++]=k;foot[k]=2}
 for(let head=0;head<end;head++){
  for(const d of [1,-1,width,-width]){
   const k=queue[head]+d;
   if(foot[k]===0){foot[k]=2;queue[end++]=k}
  }
 }
 const reachable=p=>nearbyPoints(p.x,p.z).some(k=>foot[k]===2);
 const initial=[];
 for(let g=0;g<grips.length;g++)if(!masks[g][start]&&pose(g*n+start)&&reachable(left)&&reachable(right))initial.push(g*n+start);
 // The mover on each side walks out towards the end, moves around its
 // corner, then walks inward. Swept player rectangles must remain clear.
 function canSwitch(k,g,h){
  const [x,z]=pos(k);
  for(const i of [1,2]){
   const [u,v]=grips[g][i],[p,q]=grips[h][i],edge=i===1?-dx:dx;
   if(u===p&&v===q)continue;
   const spans=[[u,v,edge,v],[edge,v,edge,q],[edge,q,p,q]];
   for(const [a,b,c,d] of spans){
    const cx=x+(a+c)/2,cz=z+(b+d)/2,w=P+Math.abs(a-c)/2,l=P+Math.abs(b-d)/2;
    if(Math.abs(cx)+w>13.945||Math.abs(cz)+l>11.445)return false;
    for(const f of solid)if(Math.abs(cx-f.x)<f.hx+w-1e-5&&Math.abs(cz-f.z)<f.hz+l-1e-5)return false
   }
  }
  return true
 }
 function search(regrip){
  prev.fill(-1);let tail=0;
  for(const k of initial){prev[k]=k;queue[tail++]=k}
  for(let head=0;head<tail;head++){
   const k=queue[head],j=k%n,g=Math.floor(k/n);
   const px=ox+(j%width)*step,pz=oz+Math.floor(j/width)*step;
   if(px-hx>=t.rear-.00001&&px+hx<=t.front+.00001&&Math.abs(pz-t.z)<=t.hz-hz-.065+.00001&&pose(k,true)){
    const nodes=[k];while(prev[nodes.at(-1)]!==nodes.at(-1))nodes.push(prev[nodes.at(-1)]);
    const path=nodes.reverse().filter((k,i)=>!i||i===nodes.length-1||k-nodes[i-1]!==nodes[i+1]-k);
    const waypoints=path.map(k=>[grips[Math.floor(k/n)][0],...pos(k).map(round)]);
    const gripChanges=waypoints.filter((pt,i)=>i&&pt[0]!==waypoints[i-1][0]).length;
    return {grip:waypoints[0][0],gripChanges,steps:nodes.length-1,waypoints}
   }
   for(const delta of [1,-1,width,-width]){
    const next=k+delta;if(prev[next]!==-1||masks[g][j+delta])continue;
    prev[next]=k;queue[tail++]=next
   }
   if(regrip)for(let h=0;h<grips.length;h++){
    const next=h*n+j;if(prev[next]!==-1||masks[h][j]||!canSwitch(k,g,h))continue;
    prev[next]=k;queue[tail++]=next
   }
  }
 }
 const result=search(false)||search(true);
 if(verbose&&result)console.log(JSON.stringify(result.waypoints));
 return {level:route.id,name,startGrips:initial.length,route:result?result.grip:'unresolved',
  changes:result?.gripChanges,metres:result&&round((result.steps-result.gripChanges)*step)}
}
const rows=[];
for(const r of levels)if(!id||r.id===id){
 const remaining=r.cargo.filter(c=>shapes[c[0]][0]>.7);
 while(remaining.length){
  const failed=[];let moved=false;
  for(const cargo of remaining){
   const result=examine(r,cargo,remaining);
   if(result.route==='unresolved'){failed.push(result);continue}
   rows.push(result);remaining.splice(remaining.indexOf(cargo),1);moved=true;break
  }
  if(!moved){rows.push(...failed);break}
 }
}
console.table(rows);
console.log('Cargo',rows.length,'fixed grip',rows.filter(r=>r.changes===0).length,
 'regrip',rows.filter(r=>r.changes>0).length,'unresolved',rows.filter(r=>r.route==='unresolved').length);
if(!rows.length||rows.some(r=>r.route==='unresolved'))process.exitCode=1;
