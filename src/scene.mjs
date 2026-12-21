import {decorIds,makeDecor} from './extra-decor.mjs';
import {makeEffort} from './effort.mjs';
import * as T from 'three';
import {flatten,material,makeCharacter,crew} from './rig.mjs';
import {pose,ease,sat} from './motion.mjs';
import {makeProp} from './props.mjs';
const cache=new Map(),mat=material(),pi=Math.PI,v3=(x,y,z)=>new T.Vector3(x,y,z);
export function prop(id){
 if(!cache.has(id))cache.set(id,flatten(decorIds.includes(id)?makeDecor(id):makeProp(id)));
 const mesh=new T.Mesh(cache.get(id),mat);mesh.name=id;mesh.castShadow=mesh.receiveShadow=true;return mesh
}
// A separate geometry pool for a single active world. Gallery meshes
// can remain available while the house or neighbourhood is released.
export function worldProps(){
 const pool=new Map(),paint=material();
 function prop(id){
  if(!pool.has(id))pool.set(id,flatten(decorIds.includes(id)?makeDecor(id):makeProp(id)));
  const mesh=new T.Mesh(pool.get(id),paint);mesh.name=id;mesh.castShadow=mesh.receiveShadow=true;return mesh
 }
 return {prop,dispose(){for(const g of pool.values())g.dispose();pool.clear();paint.dispose()}}
}
export function lights(scene){
 const hemi=new T.HemisphereLight(0xfff8fe,0xfff0dc,1.66);scene.add(hemi);
 const light=new T.DirectionalLight(0xfff0d8,2.04);light.position.set(4.2,8.6,5.1);scene.add(light);
 const rim=new T.DirectionalLight(0xbeecff,1.35);rim.position.set(-3.1,4.2,-5.5);scene.add(rim);
 light.castShadow=true;light.shadow.mapSize.set(1024,1024);
 Object.assign(light.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:28});
 light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.00044;light.shadow.normalBias=.016;light.shadow.radius=3.2;
 return light;
}
export function studio(){
 const set=new T.Group(),stuff=new T.Group(),flat=new T.Group();
 const put=(g,c,x,y,z,ry=0)=>{const o=new T.Mesh(g,new T.MeshBasicMaterial({color:c}));o.position.set(x,y,z);o.rotation.y=ry;flat.add(o);return o};
 const cube=(c,x,y,z,a,b,d,r=0)=>put(new T.BoxGeometry(a,b,d),c,x,y,z,r);
 cube(0x74bcc3,0,-.433,0,40,.22,40);
 for(let i=-10;i<=10;i++){
  cube(0x95cfd2,i*1.15,-.320,0,.014,.006,33);cube(0x95cfd2,0,-.32,i*1.15,33,.006,.014)
 }
 const disk=(c,r,y,h)=>put(new T.CylinderGeometry(r,r,h,80),c,0,y,0);
 disk(0x245863,1.755,-.263,.125);disk(0xf6b332,1.754,-.195,.06);disk(0xdee6dc,1.75,-.098,.144);disk(0xfff6e2,1.708,-.022,.044);
 const ring=(r,w,c)=>put(new T.RingGeometry(r-w,r,100),c,0,.002,0).rotation.x=-pi/2;
 ring(1.628,.016,0xe3d9bd);ring(1.546,.013,0xe3d9bd);
 for(let i=0;i<36;i++){
  const a=i*pi/18;cube(i%3?0xe3d8be:0xf4ac32,Math.sin(a)*1.586,.004,Math.cos(a)*1.586,i%3?.044:.104,.006,.037,a)
 }
 for(let d of [-1,1]){
  cube(0xc5eee1,d*3.41,-.315,0,.049,.012,18);
  for(let i=-14;i<14;i++)cube(0xa7dcda,d*3.22,-.315,i*.408,.213,.008,.131,-.54);
 }
 cube(0xbde5df,0,-.315,-3.4,19,.009,.047);
 for(let i=-10;i<11;i++)cube(0xe9f0d6,i*.47,-.314,-3.52,.24,.012,.069);
 const fg=new T.Mesh(flatten(flat),material());fg.receiveShadow=true;fg.castShadow=true;set.add(fg,stuff);
 function deco(id,x,z,scale,a,y=-.317){
   const o=prop(id);o.scale.setScalar(scale);o.position.set(x*.848+z*.53,y,-x*.53+z*.848);o.rotation.y=a;stuff.add(o);return o;
 }
 deco('pallet',-2.72,-1.57,1.12,.13);deco('box',-2.84,-1.66,1.21,.14,-.04);deco('box',-2.81,-1.66,.99,.32,.617);deco('crate',-2.133,-1.31,.88,.08,-.04);
 deco('plant',2.49,-1.52,1.1,.86);deco('box',3.11,-1.03,1.05,.29);deco('radio',2.143,-.94,.79,.95);
 deco('cone',-2.46,.67,1.12,.12);deco('box',2.59,1.28,1.19,.12);deco('box',3.37,1.02,1.31,.28);
 return {set,stuff}
}
export function shadow(){
 const t=document.createElement('canvas');t.width=t.height=128;const c=t.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,63);
 g.addColorStop(0,'rgba(15,37,60,.46)');g.addColorStop(.56,'rgba(20,40,55,.22)');g.addColorStop(1,'rgba(20,40,60,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
 const m=new T.Mesh(new T.PlaneGeometry(1.56,1.1),new T.MeshBasicMaterial({map:new T.CanvasTexture(t),transparent:true,depthWrite:false,opacity:.65}));
 m.rotation.x=-pi/2;m.position.y=.009;return m
}
export function preview(actor,partner){
 const unit=new T.Group(),cargo=prop('box'),crate=prop('crate'),board=prop('table'),lever=makeProp('lever'),shade=shadow(),shade2=shadow(),stars=new T.Group();
 const sweat=makeEffort(unit),heavyBox=prop('crate'),tv=prop('tv');unit.add(heavyBox,tv);
 const stick=new T.Group();stick.position.set(0,.217,.022);lever.add(stick);lever.updateMatrixWorld(true);
 for(const c of lever.children.slice(4,6))stick.attach(c);
 lever.traverse(o=>{if(o.isMesh)o.castShadow=true});
 for(let j=0;j<4;j++){
  const geo=new T.OctahedronGeometry(.081),star=new T.Mesh(geo,new T.MeshBasicMaterial({color:j%2?0xffb626:0xffed61}));star.scale.y=1.63;stars.add(star);
 }
 unit.add(actor.rig,partner.rig,cargo,crate,board,lever,shade,shade2,stars);
 const reset=()=>{for(const o of [cargo,crate,board,lever,shade2,partner.rig,stars])o.visible=false;actor.rig.rotation.y=.105;actor.rig.position.set(0,0,0);shade.position.x=0;shade.position.z=.03};
 const local=(x,y,z)=>v3(x,y,z).applyAxisAngle(v3(0,1,0),actor.rig.rotation.y).add(actor.rig.position);
 const palm=new T.Vector3(),palm2=new T.Vector3();
 function update(id,u){
  reset();pose(actor.B,id,u);
  heavyBox.visible=id==='heavy';tv.visible=id==='tug';
  sweat.update(u*1.24,actor.rig,id==='heavy'?1:id==='tug'?.68:0);
  if(heavyBox.visible||tv.visible){
   const m=heavyBox.visible?heavyBox:tv;actor.B.Hand_L.getWorldPosition(palm);actor.B.Hand_R.getWorldPosition(palm2);palm.lerp(palm2,.5);unit.worldToLocal(palm);
   m.position.copy(palm).add(v3(.008,-.27,.11));m.rotation.y=actor.rig.rotation.y;m.scale.setScalar(heavyBox.visible?1.05:.53)
  }
  const s=Math.sin(u*Math.PI*2),toss=id==='toss';
  if(id==='team'||toss){
   actor.rig.rotation.y=Math.PI/2;actor.rig.position.x=-1.395;partner.rig.visible=shade2.visible=board.visible=true;partner.rig.rotation.y=-Math.PI/2;partner.rig.position.x=1.395;shade.position.x=-1.395;shade2.position.x=1.395;
   pose(partner.B,id,u);
   board.rotation.set(0,0,0);board.scale.set(.802,.846,.76);
   board.position.set(0,.121+.018*s*s,0);
   if(toss){
    partner.B.Hips.position.x=-actor.B.Hips.position.x;partner.B.Chest.rotation.z=-actor.B.Chest.rotation.z;
    const k=sat((u-.64)/.36);
    actor.B.Hand_L.getWorldPosition(palm);actor.B.Hand_R.getWorldPosition(palm2);palm.lerp(palm2,.5);
    board.position.y=k?.49*(1-k)+2.77*k*(1-k):Math.max(.009,palm.y-.785);
    board.position.z=k?.232+2.51*k:palm.z;board.rotation.x=.36*k*(1-k);
   }
  }
  if(['hold','carry','pickup','drop','throw','catch'].includes(id)){
   cargo.visible=true;actor.rig.updateMatrixWorld(true);
   actor.B.Hand_R.getWorldPosition(palm);actor.B.Hand_L.getWorldPosition(palm2);
   palm.lerp(palm2,.5);unit.worldToLocal(palm);
   cargo.rotation.set(0,.105,0);cargo.position.copy(palm).add(v3(.005,-.266,.078));cargo.position.y=Math.max(.002,cargo.position.y);
   if(id==='pickup'||id==='drop'){
    const v=id==='pickup'?u:1-u;
    const ground=local(0,.002,.59);
    cargo.position.lerp(ground,1-ease(.43,.685,v));
   }
   if(id==='throw'||id==='catch'){
    const h=id==='throw'?sat((u-.46)/.47):sat((.43-u)/.43);
    if(h>0){
     const end=local(0,Math.max(.019,.732+2.63*h*(1-h)-.73*h),.68+h*2.16);
     cargo.position.lerp(end,ease(0,.147,h));cargo.rotation.x=h*Math.PI*2;
    }
   }
  }
  if(id==='push'||id==='pull'){
   crate.visible=true;crate.scale.set(1.4,1.69,1.27);crate.rotation.y=.105;
   actor.rig.position.z=-.42;crate.position.copy(local(0,0,id==='push'?1.2:1.015));shade.position.z=-.415
  }
  if(id==='lever'){
   lever.visible=true;lever.position.copy(local(.356,.005,.534));lever.rotation.set(0,.105,0);stick.rotation.x=.695*ease(.294,.604,u);
  }
  if(id==='jump'||id==='win'||id==='land')shade.material.opacity=.65/(1+Math.max(0,actor.B.Hips.position.y-.68)*3);else shade.material.opacity=.65;
  if(id==='stun'||id==='win'){
   stars.visible=true;stars.children.forEach((o,i)=>{const a=i*Math.PI/2+u*8;o.position.set(Math.cos(a)*.815,actor.B.Hips.position.y+1.73+.094*Math.cos(a*2),Math.sin(a)*.815);o.rotation.y=a});
  }
 }
 return {unit,update,dispose(){sweat.dispose();unit.remove(actor.rig,partner.rig);lever.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});for(let o of [shade,shade2]){o.geometry.dispose();o.material.map.dispose();o.material.dispose()}stars.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})}}
}
