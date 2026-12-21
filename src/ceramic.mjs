// Visual effects only. The simulation decides when a vase breaks or is loaded.
import * as T from 'three';

const {sin,cos,PI,max,min,sqrt}=Math,turn=2*PI;
const ivory=0xfff2d6,mint=0x20d3b5,gold=0xffbf27,white=0xfffff2;
const glaze=[0x207cc3,ivory,0x12b7a8,ivory,gold,0x18cebb];
const sat=v=>max(0,min(1,v));

function glint(){
  const shape=new T.Shape();
  shape.moveTo(0,1);
  for(const [x,y] of [[1,0],[0,-1],[-1,0],[0,1]]){
    shape.quadraticCurveTo(x*.128-y*.128,y*.128+x*.128,x,y);
  }
  return new T.ShapeGeometry(shape,4);
}

export function makeCeramics(scene,sim){
  const jars=sim.pieces.filter(o=>o.id==='fragile').map(o=>({
    o,seq:o.shatterSeq??0,broken:false,loaded:!!o.loaded,kind:'',start:0,x:0,y:0,z:0
  }));
  if(!jars.length)return {update(){},dispose(){}};
  const root=new T.Group(),pools=[],dummy=new T.Object3D(),color=new T.Color();
  root.name='Porcelain';scene.add(root);
  function pool(name,geometry,count,lit=false){
    const material=lit?new T.MeshStandardMaterial({roughness:.49}):new T.MeshBasicMaterial({side:T.DoubleSide});
    const instances=new T.InstancedMesh(geometry,material,count*jars.length);
    instances.frustumCulled=false;instances.name=name;instances.count=0;
    instances.instanceMatrix.setUsage(T.DynamicDrawUsage);
    pools.push(instances);root.add(instances);
    return (c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
      if(w<.001||h<.001||d<.001)return;
      dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');
      dummy.scale.set(w,h,d);dummy.updateMatrix();
      instances.setColorAt(instances.count,color.setHex(c));
      instances.setMatrixAt(instances.count++,dummy.matrix);
    };
  }
  const chip=pool('Glazed_shards',new T.CylinderGeometry(.81,1,1,3),17,true);
  const dust=pool('Clay_dust',new T.IcosahedronGeometry(1,0),10);
  const flash=pool('Glints',glint(),12);
  const ring=pool('Halo',new T.RingGeometry(.927,1,32),3);
  const check=pool('Careful_delivery',new T.BoxGeometry(1,1,1),4);
  const spark=(c,x,y,z,r,a=0)=>flash(c,x,y,z,r*.831,r,1,-.803,.185,a);
  function burst({x,y,z},age){
    if(age>.88)return;
    const q=sat(age/.21),bloom=(.56+.16*q)*(1-q*q),h=y+.31;
    spark(gold,x,h,z,bloom,.28+q*.36);
    spark(white,x,h+.035,z+.035,bloom*.87,-.41+q*.36);
    for(let i=0;i<17;i++){
      const a=2.399963*i,r=.48+.49*(.5+.5*cos(23.6*i)),speed=1.05+2.14*(.5+.5*sin(i*31.7));
      const fade=sat((.805+.067*sin(i*53)-age)*5.8);
      const size=fade*(.067+.059*(.5+.5*sin(i*74.9)));
      const base=.038+.158*size,start=h+.11*sin(i*17)-base;
      // A short bounce followed by a flat rest. Travel slows after first impact.
      const impact=(speed+sqrt(speed*speed+36*start))/18;
      const u=max(0,age-impact),bounce=sat(u/.151),drift=min(age/impact,1)+.173*bounce;
      const lift=age<impact?start+speed*age-9*age*age:.072*4*bounce*(1-bounce);
      const spin=1-sat(u*5.9);
      chip(glaze[i%glaze.length],x+sin(a)*r*drift,base+lift,z+cos(a)*r*drift,
        size,size*.328,size*.826,(age*13+a)*spin,a+age*4.6,(i%2?15:-17)*age*spin);
    }
    for(let i=0;i<10;i++){
      const a=i*turn/10,u=sat(age/(.39+.076*sin(i))),r=.13+.59*u;
      const size=(.057+.104*sin(PI*sqrt(u)))*(1-u);
      dust(i%3?ivory:0xffdb9d,x+r*sin(a),.078+y*(1-u)+.274*u,z+r*cos(a),size,size*.844,size);
    }
  }
  function settle({x,y,z,kind},age){
    const loaded=kind==='safe',q=sat(age/(loaded?.815:.636));
    if(q>=1)return;
    const h=y+.036,scale=sin(PI*sqrt(q)),r=.215+.327*q;
    ring(loaded?mint:gold,x,h+.366*q,z,r,r,1,-PI/2);
    for(let i=0;i<7;i++){
      const a=i*turn/7+.4*q,range=.258+.24*sin(PI*q);
      spark(i%2?gold:white,x+sin(a)*range,h+.15+.694*q+.143*cos(3*i),z+cos(a)*range,
        (.084+.072*sin(i*46)**2)*scale,a*.126);
    }
    if(!loaded)return;
    const k=sat(q*8)*sat((1-q)*6),cy=h+1.042+.227*q;
    for(const back of [true,false]){
      const c=back?0x067056:white,w=(back?.117:.064)*k,ds=back?.049:0;
      // The facing direction is the gameplay camera's yaw and pitch.
      for(const s of [-1,1]){
        const vx=(s<0?-.121:.062)*k,vy=(s<0?-.036:.006)*k;
        check(c,x+vx,cy+vy*.69-(back?.016:0),z-vy*.72-(back?.019:0),
          (s<0?.204+ds:.37+ds)*k,w,.032,-.803,.185,s<0?-.784:.855);
      }
    }
  }
  function update(clock){
    for(const batch of pools)batch.count=0;
    for(const jar of jars){
      const o=jar.o,seq=o.shatterSeq??0,broken=!!o.shattered,loaded=!!o.loaded;
      let event='';
      if(broken&&(!jar.broken||seq!==jar.seq))event='break';
      else if(loaded&&!jar.loaded)event='safe';
      else if(!broken&&jar.broken)event='return';
      if(event){
        jar.kind=event;jar.start=clock;jar.x=o.x;jar.y=max(0,o.y||0);jar.z=o.z;
      }
      jar.seq=seq;jar.broken=broken;jar.loaded=loaded;
      const age=clock-jar.start;
      if(age<0||age>.91)jar.kind='';
      if(jar.kind==='break')burst(jar,age);
      else if(jar.kind)settle(jar,age);
      if(!broken&&!loaded&&o.owner&&sim.canPlace?.(o.owner.i)){
        const size=.321+.029*sin(6*clock);
        ring(mint,o.x,o.y+.054,o.z,size,size,1,-PI/2);
      }
    }
    for(const batch of pools){
      batch.visible=batch.count>0;
      if(batch.visible){batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true}
    }
  }
  function dispose(){
    root.removeFromParent();
    for(const batch of pools){batch.dispose();batch.geometry.dispose();batch.material.dispose()}
  }
  return {update,dispose};
}
