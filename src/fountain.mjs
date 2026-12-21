// A broken water line stays at the toilet's original mounting point.
import * as T from 'three';
import {kit} from './extra-decor.mjs';
import {flatten,material} from './rig.mjs';

const {sin,cos,PI,min}=Math;
const blue=0x1697ee,cyan=0x28d4ff,foam=0xccfcff;

export function makeFountains(scene,sim){
  const toilets=sim.pieces.filter(o=>o.id==='toilet');
  if(!toilets.length)return {update(){},dispose(){}};
  const root=new T.Group();root.name='Broken_water_lines';scene.add(root);
  const pipe=kit();
  pipe.cyl(0x34516b,0,.066,0,.176,.06,0,0,12);
  pipe.cyl(0x8baebd,0,.124,0,.115,.128,0,0,12);
  pipe.cyl(0xdcecf0,0,.189,0,.14,.069,0,0,8);
  pipe.cyl(0x294c60,0,.225,0,.097,.011,0,0,12);
  for(let i=0;i<4;i++)pipe.cyl(0xd8ecef,.142*cos(i*PI/2),.103,.142*sin(i*PI/2),.018,.018,0,0,6);
  const geo=flatten(pipe.group),mat=material();
  const taps=toilets.map(o=>{
    const model=new T.Mesh(geo,mat);
    model.position.set(o.x0,.005,o.z0);model.visible=false;root.add(model);
    return {o,model,start:null};
  });
  const water=new T.MeshBasicMaterial(),shine=new T.MeshBasicMaterial({color:foam,side:T.DoubleSide});
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,9,6),water,taps.length*72);
  const rings=new T.InstancedMesh(new T.RingGeometry(.939,1,32),shine,taps.length*3);
  for(const batch of [drops,rings]){
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.frustumCulled=false;batch.count=0;root.add(batch);
  }
  const cursor=new T.Object3D(),color=new T.Color();
  function puff(c,x,y,z,sx,sy,sz,pitch=0,yaw=0){
    cursor.position.set(x,y,z);cursor.scale.set(sx,sy,sz);
    cursor.rotation.set(pitch,yaw,0,'YXZ');cursor.updateMatrix();
    drops.setColorAt(drops.count,color.setHex(c));drops.setMatrixAt(drops.count++,cursor.matrix);
  }
  function update(time){
    drops.count=rings.count=0;
    for(const tap of taps){
      const {o,model}=tap;
      model.visible=o.detached===true;
      if(!model.visible){tap.start=null;continue}
      if(tap.start===null||time<tap.start)tap.start=time;
      const t=time-tap.start,x=o.x0,z=o.z0;
      const spread=.25+.75*min(1,t*1.37),burst=min(1,.2+6*t);
      // Overlapping lobes keep the spill irregular, with a darker outer rim.
      puff(blue,x,.036,z,.682*spread,.013,.546*spread);
      puff(0x4bd4f8,x,.041,z,.65*spread,.013,.517*spread);
      for(let i=0;i<6;i++){
        const a=i*2.36,r=spread*(.454+.054*sin(i*4.15));
        puff(0x4bd4f8,x+r*cos(a),.037,z+r*sin(a),.232*spread,.012,.18*spread);
      }
      for(let i=0;i<3;i++){
        const u=(t*1.39+i/3)%1,r=(.166+u*.425)*spread;
        cursor.position.set(x,.056,z);cursor.rotation.set(-PI/2,0,0);
        cursor.scale.set(r,r*.863,1);cursor.updateMatrix();
        rings.setMatrixAt(rings.count++,cursor.matrix);
      }
      // The first part of the jet is continuous, then breaks into beads.
      const rise=(.675+.056*sin(9*t)+.041*sin(15*t))*burst;
      for(let j=0;j<8;j++){
        const u=j/7,y=.243+rise*u,r=.084+.012*sin(t*13-j)+.032*u*u;
        const px=x+.061*sin(6*t-u)*u,pz=z+.048*cos(8*t-u)*u;
        puff(j<3?blue:cyan,px,y,pz,r,.128,r);
        puff(foam,px+.024,y,pz+r*.817,.022,.064,.022);
      }
      for(let j=0;j<24;j++){
        const a=j*2.39996,u=(t*(1.32+.183*sin(j*32.7))+j/24)%1;
        const radius=.39+.183*cos(j*2.12),s=radius*u*spread;
        const height=.925+.39*sin(j*1.357);
        const y=.066+.18*(1-u)+4*u*(1-u)*height*burst;
        const r=.025+.019*(1+sin(j*1.74)),splash=u>.929;
        puff(j%4===0?foam:j%2===1?cyan:blue,x+sin(a)*s,y,z+cos(a)*s,
          r*(splash?1.65:1),r*(splash?.7:1.22+1.95*Math.abs(u-.5)),r,
          Math.atan2(radius,4*height*(1-2*u)-.18),a);
        if(splash)puff(foam,x+sin(a)*s,.071,z+cos(a)*s,r*1.8,.019,r*1.8);
      }
    }
    drops.visible=rings.visible=drops.count>0;
    if(drops.visible){
      drops.instanceMatrix.needsUpdate=true;drops.instanceColor.needsUpdate=true;
      rings.instanceMatrix.needsUpdate=true;
    }
  }
  function dispose(){
    root.removeFromParent();geo.dispose();mat.dispose();
    for(const b of [drops,rings]){b.dispose();b.geometry.dispose();b.material.dispose()}
  }
  return {update,dispose};
}
