// Cosmetic, simulation-owned power leads. One small, reusable cable buffer per appliance.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {flatten,material} from './rig.mjs';

const {sin,cos,hypot,min,max,PI,atan2}=Math, tau=2*PI;
const ink=0x172440, golden=0xffb628, white=0xfff9eb;
const segments=20,sides=6;
const circle=Array.from({length:sides},(_,i)=>[cos(tau*i/sides),sin(tau*i/sides)]);

// Build only two shared static geometries, with color baked into their vertices.
function fitting(male){
  const temp=new T.Group();
  function add(geometry,color,x,y,z){
    const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));
    m.position.set(x,y,z);temp.add(m);
  }
  const round=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,1,r);
  if(!male){
    add(round(.618,.083,.52,.038),ink,0,.058,0);
    add(round(.593,.075,.498,.032),golden,0,.098,0);
    add(round(.432,.051,.376,.023),white,0,.138,0);
    for(const s of [-1,1]){
      add(new T.CylinderGeometry(.064,.064,.013,12),ink,s*.104,.165,0);
      add(new T.CylinderGeometry(.023,.023,.013,8),ink,s*.253,.138,0);
      add(new T.BoxGeometry(.023,.004,.006),white,s*.253,.145,0);
    }
    add(round(.1,.015,.029,.005),0x3acba1,0,.166,-.122);
  }else{
    for(const s of [-1,1])add(new T.CylinderGeometry(.032,.032,.099,8),golden,s*.104,.209,0);
    add(round(.33,.139,.241,.05),ink,0,.284,0);
    add(round(.276,.07,.196,.028),0xff8b24,0,.349,0);
    for(const s of [-1,0,1])add(new T.BoxGeometry(.022,.014,.111),golden,s*.054,.386,0);
    for(let k=0;k<3;k++)add(new T.CylinderGeometry(.067-k*.008,.067-k*.008,.047,10),ink,0,.387+.045*k,0);
  }
  const g=flatten(temp);
  temp.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
  return g;
}

function makeWire(mat){
  const g=new T.BufferGeometry(),idx=[],centers=new Float32Array((segments+1)*3);
  for(let j=0;j<segments;j++)for(let k=0;k<sides;k++){
    const a=j*sides+k,b=j*sides+(k+1)%sides;
    idx.push(a,b,a+sides,b,b+sides,a+sides);
  }
  g.setIndex(idx);
  const attr=name=>{
    const a=new T.BufferAttribute(new Float32Array((segments+1)*sides*3),3);
    a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a;
  };
  const pos=attr('position'),normal=attr('normal'),color=attr('color');
  const mesh=new T.Mesh(g,mat),base=new T.Color(ink),stripe=new T.Color(0xff9b1f),flash=new T.Color(0xffef73);
  mesh.name='PowerCord';mesh.frustumCulled=false;
  // Keep a horizontal wave on the floor until the lead is pulled straight.
  function update(t,o,plug,taut,u,shake){
    const originX=plug.x+.473*plug.nx,originZ=plug.z+.473*plug.nz;
    const dx=o.x-originX,dz=o.z-originZ,dist=hypot(dx,dz);
    const nx=dist>.001?dz/dist:1,nz=dist>.001?-dx/dist:0;
    const end=o.owner?.60:(o.y||0)+.19;
    const slack=max(.02,plug.length-dist),bow=min(.41,Math.sqrt(slack)*.4);
    for(let j=0;j<=segments;j++){
      const a=j/segments,r=1-a;
      const w=taut?shake*r*r+sin(a*tau*2-t*30)*a*r*.085:bow*sin(a*tau)*sin(a*PI);
      const y=taut?.72*r+end*a-.035*sin(a*PI):.066+.654*r**4+(end-.066)*a**3;
      centers[j*3]=originX+dx*a+w*nx;
      centers[j*3+1]=y;
      centers[j*3+2]=originZ+dz*a+w*nz;
    }
    const pulse=Math.floor((t*20)%13)+2;
    for(let j=0;j<=segments;j++){
      const i=j*3,lo=max(0,i-3),hi=min(segments*3,i+3);
      const x=centers[hi]-centers[lo],y=centers[hi+1]-centers[lo+1],z=centers[hi+2]-centers[lo+2];
      const planar=hypot(x,z),d=hypot(x,y,z)||1;
      const ux=planar>.000001?z/planar:nx,uz=planar>.000001?-x/planar:nz;
      const vx=y*uz/d,vy=(z*ux-x*uz)/d,vz=-y*ux/d;
      const c=!taut?base:Math.abs(j-pulse)<2?flash:(j%5===0||j%5===1)?base:stripe;
      const width=taut?.049+.005*u:.038;
      for(let k=0;k<sides;k++){
        const [a,b]=circle[k],p=j*sides+k;
        const xx=a*ux+b*vx,yy=b*vy,zz=a*uz+b*vz;
        pos.setXYZ(p,centers[i]+width*xx,centers[i+1]+width*yy,centers[i+2]+width*zz);
        normal.setXYZ(p,xx,yy,zz);
        color.setXYZ(p,c.r,c.g,c.b);
      }
    }
    pos.needsUpdate=normal.needsUpdate=color.needsUpdate=true;
  }
  return {mesh,update};
}

export function makeCords({scene,sim}){
  const wired=sim.pieces.filter(o=>o.plug);
  if(!wired.length)return {update(){},dispose(){}};
  const root=new T.Group();root.name='ApplianceLeads';scene.add(root);
  const socketG=fitting(false),connectorG=fitting(true),solid=material();
  const popMat=new T.MeshBasicMaterial({side:T.DoubleSide}),shape=new T.Shape();
  for(let i=0;i<8;i++){
    const a=i*PI/4,r=i%2?.36:1;
    if(!i)shape.moveTo(0,1);else shape.lineTo(sin(a)*r,cos(a)*r);
  }
  shape.closePath();
  const starG=new T.ShapeGeometry(shape),dummy=new T.Object3D();
  const ringMat=new T.MeshBasicMaterial({color:0xffcc38,side:T.DoubleSide});
  const geometries=new Set([socketG,connectorG,starG]);
  function part(g,m,label){
    const mesh=new T.Mesh(g,m);mesh.name=label;root.add(mesh);return mesh;
  }
  const items=wired.map(o=>{
    const socket=part(socketG,solid,'WallSocket'),connector=part(connectorG,solid,'PlugConnector');
    const wire=makeWire(solid);
    root.add(wire.mesh);geometries.add(wire.mesh.geometry);
    const arc=part(new T.RingGeometry(.376,.459,48,1,PI/2),ringMat,'TugProgress');
    arc.rotation.x=-PI/2;geometries.add(arc.geometry);
    const stars=new T.InstancedMesh(starG,popMat,8);stars.name='UnplugPop';
    stars.frustumCulled=false;stars.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const c=new T.Color();
    for(let i=0;i<8;i++)stars.setColorAt(i,c.setHex([white,golden,0xff7845,0xffea62][i%4]));
    root.add(stars);
    return {o,socket,connector,wire,arc,stars};
  });
  let disposed=false;
  function update(t=0){
    if(disposed)return;
    for(const {o,socket,connector,wire,arc,stars} of items){
      const q=o.plug;
      const released=!q||q.state==='released',taut=q?.state==='taut';
      connector.visible=wire.mesh.visible=!released;
      arc.visible=taut;stars.visible=released&&q?.age>=0&&q.age<.51;
      if(!q)continue;
      socket.position.set(q.x,.72,q.z);
      socket.rotation.set(PI/2,atan2(q.nx,q.nz),0,'YXZ');
      if(released){
        // The remaining mesh and burst are fixed to the outlet, never to the freed object.
        if(stars.visible){
          const a=q.age/.51;
          for(let j=0;j<8;j++){
            const angle=j*PI/4+.23,r=.18+(1-(1-a)**2)*(.42+.155*(j%2));
            dummy.position.set(q.x+sin(angle)*r,.74+sin(a*PI)*(.39+.12*(j%3))+.14*a,q.z+cos(angle)*r);
            dummy.rotation.set(-.63,.25,angle+a*1.25);
            dummy.scale.setScalar((1-a*a)*(.119+.034*(j%2)));
            dummy.updateMatrix();stars.setMatrixAt(j,dummy.matrix);
          }
          stars.instanceMatrix.needsUpdate=true;
        }
        continue;
      }
      const u=min(1,max(0,q.progress||0)),dx=o.x-q.x,dz=o.z-q.z;
      const shake=taut?(.026+.017*u)*sin(43*t):0;
      const dir=atan2(dx,dz);
      connector.position.set(q.x+cos(dir)*shake,.72+(taut?.026*u:0),q.z-sin(dir)*shake);
      connector.rotation.copy(socket.rotation);connector.rotation.y+=taut?shake*3:0;
      if(taut){
        arc.position.set(q.x+q.nx*.22,.72,q.z+q.nz*.22);arc.rotation.set(0,atan2(q.nx,q.nz),0);arc.geometry.setDrawRange(0,6*max(2,Math.round(48*u)));
        arc.scale.setScalar(1+.037*sin(18*t));
      }
      wire.update(t,o,q,taut,u,shake);
    }
  }
  function dispose(){
    if(disposed)return;
    disposed=true;root.removeFromParent();
    for(const {stars} of items)stars.dispose();
    for(const g of geometries)g.dispose();
    solid.dispose();popMat.dispose();ringMat.dispose();
    items.length=0;root.clear();geometries.clear();
  }
  update(0);
  return {update,dispose};
}
