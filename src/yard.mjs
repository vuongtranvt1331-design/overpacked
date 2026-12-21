import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { flatten, material } from './rig.mjs';
import { pose, actions, ease } from './motion.mjs';

const {min,max,hypot,cos,sin,PI,atan2}=Math;
const clamp=(v,lo,hi)=>max(lo,min(hi,v));
const tx=2.6,tz=-1.72;
const dark=0x16565e, ocean=0x28787b, mint=0x82d6bc, cream=0xfff4d4,
      teal=0x4fae9a, yellow=0xffca46, orange=0xf58034, ink=0x213852;

// Fixed camera-friendly, 9 × 7 loading yard. One opaque batch for the static art.
export function scenery(prop){
  const group=new T.Group(), swatches=new Map();
  const block=(color,x,y,z,w,h,d,r=0,yaw=0)=>{
    if(!swatches.has(color))swatches.set(color,new T.MeshBasicMaterial({color}));
    const geo=r?new RoundedBoxGeometry(w,h,d,1,min(r,h*.49,d*.49,w*.49)):new T.BoxGeometry(w,h,d);
    const m=new T.Mesh(geo,swatches.get(color));
    m.position.set(x,y,z);m.rotation.y=yaw;group.add(m);
    return m;
  };
  block(dark,0,-.286,0,8.91,.30,6.91,.13);
  block(ocean,0,-.16,0,9,.23,7,.1);
  block(0x65bfa9,0,-.067,0,8.97,.124,6.97,.06);
  // Offset tile seams just below the painted road markings.
  for(let ix=-4;ix<=4;ix++)for(let iz=-3;iz<=3;iz++){
    block((ix+iz)%2?mint:0x86d9c0,ix,-.023,iz,.985,.046,.985,.01);
  }
  for(const s of [-1,1]){
    const h=s===-1?.31:.127;
    block(ocean,s*4.402,h*.46,0,.19,h,6.85,.043);
    block(ocean,0,h*.46,s*3.402,8.87,h,.19,.043);
    block(cream,s*4.402,h,0,.184,.052,6.78,.02);
    block(cream,0,h,s*3.402,8.75,.052,.184,.02);
    block(cream,s*4.06,.003,0,.051,.01,6.13);
    block(cream,0,.003,s*3.06,8.10,.01,.05);
    for(const n of [-1,1]){
      block(dark,s*4.32,.174,n*3.32,.335,.42,.335,.044);
      block(yellow,s*4.32,.397,n*3.32,.35,.094,.35,.037);
      block(orange,s*4.32,.455,n*3.32,.195,.045,.195,.018);
      for(let j=0;j<4;j++){
        block(orange,s*(3.84-j*.25),h+.014,n*3.403,.123,.053,.18,0,.28);
        block(orange,s*4.403,h+.014,n*(2.84-j*.25),.18,.053,.123,0,.28);
      }
    }
    for(let j=-2;j<=2;j++){
      block(ink,j*1.17,-.178,s*3.50,.51,.084,.033,.012);
      block(ink,s*4.5,-.178,j*.905,.032,.084,.4,.012);
    }
  }
  // Loading rectangle with hazard tape on both sides and a white painted arrow.
  block(dark,tx,.003,tz,2.81,.028,2.37,.013);
  block(yellow,tx,.018,tz,2.69,.023,2.25,.01);
  block(orange,tx,.026,tz,2.25,.017,1.88,.006);
  for(const s of [-1,1]){
    block(cream,tx+s*1.095,.037,tz,.055,.014,1.85);
    block(cream,tx,.036,tz+s*.906,2.24,.012,.071);
    for(let i=-3;i<=3;i++)block(ink,tx+s*1.228,.036,tz+.272*i,.181,.017,.133,0,-.42);
    block(cream,tx+s*.232,.047,tz-.22,.66,.018,.153,.009,-s*.696);
  }
  block(cream,tx,.044,tz+.123,.179,.017,.848);
  for(let j=0;j<5;j++)block(cream,tx,.007,.046+.525*j,.086,.014,.295);
  for(let j=0;j<3;j++){
    const x=-1.46+j*.763;
    for(const s of [-1,1])block(0xf5ffe1,x,.005,-1.7+s*.13,.117,.012,.355,0,s*-.78);
  }
  // Light painted staging guides.
  for(const x of [-3.23,-2.16,-1.09]){
    block(teal,x,.003,2.375,.049,.011,.768);
    block(teal,x+.301,.003,2.752,.585,.011,.051);
  }
  const decor=(id,x,z,yaw,scale)=>{
    const m=prop(id);m.position.set(x,.01,z);m.rotation.y=yaw;m.scale.setScalar(scale);group.add(m);
  };
  decor('cone',-3.79,-2.81,.2,.85);decor('cone',-3.15,-2.92,-.2,.68);
  decor('plant',-3.85,2.84,.1,.8);
  const mesh=new T.Mesh(flatten(group),material());
  mesh.name='Dock_Yard';mesh.receiveShadow=true;
  return mesh;
}

