// This entry is built separately. It never imports a second copy of Three.js.
import {facade} from './facades.mjs';
const sites=Array.from({length:10},(_,i)=>({
 id:i+1,x:(i<5?i-2:7-i)*16,z:i<5?2:-15
}));
const {sin,cos,PI,atan2,abs,min,max,hypot}=Math;
const bound=(x,l,h)=>min(h,max(l,x));
const pad=n=>String(n).padStart(2,'0');
const label=['Hẻm Sữa Đá','Bến Dừa Nước','Chợ Đèn Giấy','Xưởng Gió Mùa','Ga Mây Hồng','Hội Trăng Rằm'];
const curbs=[0xf89056,0x22a994,0x497fbb,0xf76367,0x439967,0x954f9b,0x348494,0xd34a42,0x277099,0x6658ab];
const chunk=globalThis.overpackedDistrict;
if(chunk)chunk(function driveTown({T,scene,camera,stage,prop,position,unlocked,levels,scores,net,onDoor,onBack,onMove,onSync,startPose}){
 const root=new T.Group();root.name='Overpacked_neighborhood';scene.add(root);
 const batches=new Map(),instances=[];
 const material=new T.MeshLambertMaterial();
 const dummy=new T.Object3D(),color=new T.Color(),point=new T.Vector3();
 const shape=(key,make,hex,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>{
   if(!batches.has(key))batches.set(key,{geo:make(),list:[]});
   batches.get(key).list.push([hex,x,y,z,w,h,d,ry,rx,rz])
 };
 const box=()=>new T.BoxGeometry(),b=(hex,x,y,z,w,h,d,ry,rx,rz)=>shape('box',box,hex,x,y,z,w,h,d,ry,rx,rz);
 const oval=()=>new T.SphereGeometry(1,10,7);
 const o=(hex,x,y,z,w,h,d)=>shape('canopy',oval,hex,x,y,z,w,h,d);
 const c=(hex,x,y,z,r,h,t=r,n=12)=>shape('round'+n+'_'+(t/r).toFixed(3),()=>new T.CylinderGeometry(t/r,1,1,n),hex,x,y,z,r,h,r);
 // All static buildings, trees, sidewalks and striping share one material.
 let seed=11;
 const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const road=0x536478,paint=0xfff5ca,grass=0x9bdc80;
 b(0x52c8d3,0,-.53,0,225,.42,225);
 b(grass,0,-.19,-6,106,.32,58);
 for(let n=0;n<65;n++){
  const x=rnd()*126-63,z=rnd()*69-40;
  if(abs(x)>53.3||abs(z+6)>29.4)b(0x94edec,x,-.309,z,.6+1.8*rnd(),.012,.08)
 }
 const cols=[-40,-24,-8,8,24,40],rows=[-24,-7,10];
 for(const x of cols){
   b(road,x,.004,-7,5.7,.04,39.6);
   for(let k=0;k<2;k++)for(let j=0;j<6;j++)
    b(paint,x,.055,rows[k]+4.15+j*1.74,.105,.012,.94)
 }
 for(const z of rows){
   b(road,0,.011,z,85.7,.04,5.7);
   for(let k=0;k<5;k++){
    const x=cols[k];
    for(let j=0;j<5;j++)b(paint,x+4.1+j*1.96,.054,z,1.07,.016,.12);
    for(const a of [-1,1])for(let j=0;j<6;j++)b(0xe5e7de,x+(a<0?3.5:12.5),.058,z+(j-2.5)*.72,.83,.012,.33)
   }
 }
 function tree(x,z,k,h=1){
   const p=[[0x287e58,0x47bb69,0x96d959],[0x17775a,0x25a27b,0x6edea2],[0xc65b38,0xe9843c,0xffbc50],[0xad4775,0xeb7b9a,0xffbfba]][k%4];
   o(0x75b663,x-.25,.055,z+.24,1*h,.035,.73*h);
   c(0x865038,x,.97*h,z,.18*h,1.87*h,.14*h,7);
   if(k%5===4){
    for(let i=0;i<3;i++)c(p[i],x,(1.5+i*.72)*h,z,(1.21-.18*i)*h,1.69*h,0,8)
   }else{
    o(p[0],x,1.89*h,z,1.05*h,.91*h,1.02*h);o(p[1],x+.12*h,2.4*h,z,1.04*h,.97*h,h);
    o(p[2],x+.16*h,2.91*h,z-.1*h,.73*h,.66*h,.75*h)
   }
 }
 for(const site of sites){
  const {x,z,id}=site;
  const g={b:(col,dx,y,dz,...p)=>b(col,x+dx,y+.14,z+dz,...p),o:(col,dx,y,dz,...p)=>o(col,x+dx,y+.14,z+dz,...p),c:(col,dx,y,dz,...p)=>c(col,x+dx,y+.14,z+dz,...p)};
  b(0xe0d8be,x,.055,z-.5,10.31,.13,11.19);
  b([0xabdc78,0x80cd9f,0xaad281,0xb5d973,0x93d37e][(id-1)%5],x,.127,z-.53,9.6,.06,10.4);
  b(0xffe6af,x,.17,z+3.76,3.83,.05,2.72);
  for(const d of [-1,1]){
   b(0xf1e8d2,x+d*3.41,.168,z+4.9,3.2,.10,.51);
   for(let j=0;j<4;j++){
    const xx=x+d*(2.36+.66*j);
    o(0x349768,xx,.36,z+3.8,.45,.34,.4);
    o(j%2?0xffca4a:0xfff1b0,xx,.65,z+3.82,.125,.13,.12)
   }
   b(curbs[id-1],x+d*1.96,.45,z+4.77,.15,.64,.18);
   b(paint,x+d*1.96,.81,z+4.77,.22,.10,.24)
  }
  for(let j=0;j<3;j++)b(0xe9cfa3,x,.199,z+2.95+j*.63,3.8,.007,.042);
  tree(x-4.07,z-3.54,id,.91);tree(x+4.04,z-3.94,id+4,.85);
  // Painted arrival chevrons outside the private property.
  for(const d of [-1,1])b(id<=unlocked?0xffdb4c:0xc4c9d2,x+d*.38,.069,z+5.95,.91,.013,.19,-d*.51);
  facade(g,id)
 }
 for(const x of [-49,-45.3,45.5,49])for(let n=0;n<13;n++)tree(x+rnd(),-31+n*4.3,Math.floor(rnd()*7),.83+.45*rnd());
 for(let n=0;n<31;n++){
  const x=-43+n*2.9;
  tree(x,-29-rnd()*3,n,1.05+rnd()*.56);tree(x,18+rnd()*2,n%5,.72+rnd()*.75);
  if(n%3===1)tree(x+.5,16.5,n%5,.63)
 }
 // Small waterfront promenade, benches, lamps and bollards.
 for(let i=0;i<13;i++){
  let x=-39+i*6.5;
  b(0xffdfa5,x,.018,14.8,6.5,.084,3.72);
  if(i%2===0){
   c(0x304665,x,1.22,14,.076,2.3);b(0x304665,x,2.43,13.67,.126,.11,.73);
   b(0xfff6af,x,2.31,13.4,.46,.21,.39)
  }else{
   b(0xd58047,x,.43,15.1,2.1,.16,.69);b(0xe19a4c,x,.82,15.4,2.1,.5,.13);
   for(const d of [-1,1])b(0x264562,x+d*.73,.21,15.1,.1,.4,.5)
  }
 }
 for(const {geo,list} of batches.values()){
  const mesh=new T.InstancedMesh(geo,material,list.length);
  list.forEach(([col,x,y,z,w,h,d,ry,rx,rz],i)=>{
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.setHex(col))
  });
  mesh.receiveShadow=mesh.castShadow=true;mesh.computeBoundingSphere();root.add(mesh);instances.push(mesh);list.length=0
 }
 const truck=prop('truck');truck.scale.setScalar(.635);truck.name='CampaignTruck';root.add(truck);
 const shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x172640,transparent:true,opacity:.28,depthWrite:false}));
 shade.rotation.x=-PI/2;shade.scale.set(1.1,1.85,1);root.add(shade);
 const dash=document.createElement('div');dash.id='district';
 dash.innerHTML=`<div class="routeHud"><button id="leaveDistrict" aria-label="${net?'Rời phòng':'Menu'}">‹ <span>${net?'Rời phòng':'Menu'}</span></button><div class="routeText"><strong id="routeName"></strong><small id="roadGuide"></small></div><button id="routeZoom" aria-label="Toàn khu phố">⤢</button></div>
 <div id="pins"></div>
 <div id="driveStick" aria-label="Cần lái"><i></i></div>
 <p id="directions"></p>`;
 stage.append(dash);
 const $=s=>dash.querySelector(s),pins=$('#pins'),hint=$('#directions'),stick=$('#driveStick');
 const target=sites[bound(position-1,0,9)];
 let x=target.x,z=target.z+8.7,yaw=PI,speed=0,pause=false,wide=false,until=0,now=0;
 let viewX=x,viewZ=z-3.45,viewH=22,locked=0,manual=[0,0],touch=null,keys=new Set(),auto=[],lastId=0;
 if(startPose){[x,z,yaw]=startPose;viewX=x;viewZ=z-3.45}
 const player=net!=='guest';
 const abort=new AbortController(),listen=(a,n,f)=>a.addEventListener(n,f,{signal:abort.signal});
 const travel=id=>{
  if(!player)return;
  const next=sites[id-1],lane=next.z+8,near=rows.reduce((a,v)=>abs(v-z)<abs(a-z)?v:a);
  const xx=cols.reduce((a,v)=>abs(v-x)<abs(a-x)?v:a);
  auto=[];
  if(abs(z-near)>2.86)auto.push([xx,z],[xx,lane]);
  else if(lane!==near){
    const via=cols.reduce((a,v)=>abs(v-x)+abs(v-next.x)<abs(a-x)+abs(a-next.x)?v:a);
    auto.push([x,near],[via,near],[via,lane])
  }else auto.push([x,near]);
  auto.push([next.x,lane],[next.x,next.z+4.82]);wide=false
 };
 const anchors=sites.map(site=>{
  const link=document.createElement('button');link.className='placePin'+(site.id>unlocked?' shut':scores[site.id-1]?' cleared':'');
  link.setAttribute('aria-label','Nhà '+pad(site.id)+' · '+levels[site.id-1].name);
  link.dataset.house=site.id;
  link.innerHTML='<b>'+pad(site.id)+'</b>'+(site.id>unlocked?'<svg viewBox="0 0 16 18" width="12" height="14"><rect x="1" y="7" width="14" height="10" rx="3" fill="currentColor"/><path d="M4 8V5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>':scores[site.id-1]?'<i>★</i>':'');
  listen(link,'click',()=>travel(site.id));pins.append(link);return link
 });
 const clear=()=>{keys.clear();touch=null;manual=[0,0];stick.firstElementChild.style.transform='';auto=[]};
 listen(window,'keydown',e=>{
  if(pause||document.body.classList.contains('vertical')||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.code==='Escape'){e.preventDefault();onBack();return}
  if(e.code==='KeyV'&&!e.repeat){wide=!wide;return}
  if(e.code==='Enter'&&!e.repeat){e.preventDefault();travel(lastId||position);return}
  if(/^(Key[ASDW]|Arrow(Left|Right|Up|Down))$/.test(e.code)){e.preventDefault();keys.add(e.code)}
 });
 listen(window,'keyup',e=>keys.delete(e.code));listen(window,'blur',clear);
 listen($('#leaveDistrict'),'click',onBack);listen($('#routeZoom'),'click',()=>wide=!wide);
 const drag=e=>{
   if(touch!==e.pointerId)return;
   const r=stick.getBoundingClientRect(),a=(e.clientX-r.left-r.width*.5)/(r.width*.31),b=(e.clientY-r.top-r.height*.5)/(r.width*.31);
   const k=1/max(1,hypot(a,b));manual=[a*k,b*k];
   stick.firstElementChild.style.transform='translate('+a*k*r.width*.31+'px,'+b*k*r.width*.31+'px)'
 };
 listen(stick,'pointerdown',e=>{touch=e.pointerId;stick.setPointerCapture(touch);drag(e)});
 listen(stick,'pointermove',drag);
 for(const ev of ['pointercancel','pointerup','lostpointercapture'])listen(stick,ev,e=>{if(e.pointerId===touch)clear()});
 const status=(s,dur=2)=>{until=now+dur;hint.textContent=s};
 const sayControls=()=>document.body.classList.contains('touchScreen')?'Kéo cần lái hoặc chạm số nhà':'WASD / ↑ ↓ ← → lái xe · V xem toàn khu';
 function interact(site){
  if(locked||!player)return;
  clear();locked=1;
  if(site.id>unlocked){status('Nhà '+pad(site.id)+' khóa · Hoàn thành nhà '+pad(site.id-1)+' trước');return}
  pause=true;speed=0;onDoor(site.id,[x,z,yaw])
 }
 // The truck has two contact circles. The forward one must actually cross a
 // driveway at low speed or on a collision; clicking a pin only plots a route.
 function blocked(tx,tz,a){
  for(const axle of [-.8,.8]){
   const xx=tx+axle*sin(a),zz=tz+axle*cos(a);
   if(abs(xx)>41.94||zz< -25.96||zz>11.94)return true;
   for(const s of sites)if(abs(s.x-xx)<5.95 && zz>s.z-6.86&&zz<s.z+5.93)return true
  }return false
 }
 const key=n=>+keys.has(n);
 function tick(dt,peer){
  now+=dt;locked=max(0,locked-dt);
  let dx=manual[0]+key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft');
  let dz=manual[1]+key('KeyS')+key('ArrowDown')-key('KeyW')-key('ArrowUp');
  if(hypot(dx,dz)>.08){auto=[];wide=false}
  else if(peer&&hypot(...peer)>.08){[dx,dz]=peer;auto=[];wide=false}
  if(!player){onMove?.(dx,dz);return}
  while(auto.length){
   dx=auto[0][0]-x;dz=auto[0][1]-z;
   if(hypot(dx,dz)>.165)break;
   auto.shift();dx=dz=0
  }
  const len=hypot(dx,dz),want=len>.08?atan2(dx,dz):yaw;
  const arc=atan2(sin(want-yaw),cos(want-yaw)),a=yaw+bound(arc,-dt*8,dt*8);
  if(!blocked(x,z,a))yaw=a;
  else if(!blocked(x,z,want))yaw=want;
  const thrust=auto.length?min(1,len*.95):min(len,1);
  const maxSpeed=10.25*thrust;
  speed+=(maxSpeed-speed)*min(1,dt*(len>.08?11:19));
  if(speed<.016)speed=0;
  const vx=len>.08?dx/len:sin(yaw),vz=len>.08?dz/len:cos(yaw);
  const tx=x+vx*dt*speed,tz=z+vz*dt*speed;
  if(!blocked(tx,z,yaw))x=tx;
  if(!blocked(x,tz,yaw))z=tz;
  const frontX=x+1.61*sin(yaw),frontZ=z+1.61*cos(yaw);
  if(speed>.04&&cos(yaw)<-.5&&vz<-.35){
    for(const s of sites)if(abs(frontX-s.x)<2.22&&frontZ<=s.z+5.38&&frontZ>s.z+4.42){interact(s);break}
  }
 }
 function draw(dt,peer){
  const n=max(1,Math.ceil(dt*80));
  if(!pause)for(let i=0;i<n&&!pause;i++)tick(dt/n,peer);
  truck.position.set(x,.071+sin(21*now)*min(.019,speed*.003),z);truck.rotation.y=yaw;
  shade.position.set(x-.08,.051,z+.12);shade.rotation.z=yaw;
  const w=stage.clientWidth||1,h=stage.clientHeight||1,ratio=w/h;
  const size=wide?max(40,97/ratio):max(18,min(26,38/ratio),24/ratio);
  const s=1-Math.exp(-dt*8);
  viewX+=((wide?0:x)-viewX)*s;viewZ+=((wide?-6.6:z-3.45)-viewZ)*s;viewH+=(size-viewH)*s;
  camera.position.set(viewX,41,viewZ+23);camera.lookAt(viewX,0,viewZ);
  camera.left=-viewH*ratio/2;camera.right=-camera.left;camera.top=viewH/2;camera.bottom=-camera.top;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  let nearest=1,dist=Infinity;
  for(const [i,site] of sites.entries()){
   const d=hypot(site.x-x,site.z+7.5-z);if(d<dist){nearest=site.id;dist=d}
   point.set(site.x,4.42,site.z+.2).project(camera);
   const xx=(point.x*.5+.5)*w,yy=(-point.y*.5+.5)*h;
   const pin=anchors[i];pin.hidden=xx<20||xx>w-20||yy<18||yy>h-19;
   if(!pin.hidden)pin.style.transform='translate(-50%,-100%) translate('+xx.toFixed(1)+'px,'+yy.toFixed(1)+'px)'
  }
  if(lastId!==nearest){
   lastId=nearest;const level=levels[nearest-1];
   $('#routeName').textContent=pad(nearest)+' · '+level.name;
   $('#roadGuide').textContent=label[level.region]+'  ·  '+(nearest<=unlocked?(level.tier>1?'Lượt '+level.tier+' · ':'')+level.items.length+' món':'Đang khóa')
  }
  if(until<=now)hint.textContent=auto.length?'Đang lái tới cổng · Lái tay để đổi hướng':dist<3.55?'Lái xe vào cổng theo mũi tên':sayControls();
  if(dash.dataset.x!==x.toFixed(2))dash.dataset.x=x.toFixed(2);
  if(dash.dataset.z!==z.toFixed(2))dash.dataset.z=z.toFixed(2);
  if(player)onSync?.([x,z,yaw,speed])
 }
 draw(.08);
 return {draw,clear,freeze(on){pause=on;clear();if(!on){z+=.27;locked=.45}},
  pose:()=>[x,z,yaw],sync(a){if(a?.length===4&&a.every(Number.isFinite)){[x,z,yaw,speed]=a}},
  dispose(){
   abort.abort();dash.remove();root.removeFromParent();
   for(const inst of instances){inst.dispose();inst.geometry.dispose()}
   shade.geometry.dispose();shade.material.dispose();material.dispose();root.clear();batches.clear();instances.length=0
  }}
})
