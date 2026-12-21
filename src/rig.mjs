import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {addHead} from './heads.mjs';
import {dressHuman} from './humans.mjs';
export const crew=[
 {id:'fox',name:'Bắp',species:'Cáo',shirt:0xffb13b,fur:0xf47a2c,suit:0x305cc9,trim:0x96caff,glove:0xfff0d6,shoes:0x243b72},
 {id:'bunny',name:'Bông',species:'Thỏ',shirt:0x53d9c6,fur:0xfff1d8,suit:0xeb632c,trim:0xffcc68,glove:0xfff7ea,shoes:0xa73c23},
 {id:'bear',name:'Mật',species:'Gấu',shirt:0xffc639,fur:0x915335,suit:0x167f84,trim:0x8ceadd,glove:0xffb940,shoes:0x27384e},
 {id:'bot',name:'Tít',species:'Robot',shirt:0x61d8c3,fur:0x548e9c,suit:0x47419a,trim:0x7ffbef,glove:0x85eddf,shoes:0x202e5e},
 {id:'ppa',name:'PPA',species:'Tóc đỏ',shirt:0xffeed8,fur:0xffd1af,suit:0x829fbf,trim:0xb0c6d9,glove:0xffd1af,shoes:0x2f2830},
 {id:'tbv',name:'TBV',species:'Tóc đen',shirt:0x403636,fur:0xf4ad7e,suit:0xa09692,trim:0xc0b3aa,glove:0xf4ad7e,shoes:0xfa89ad}
];
export function flatten(source,bones=null){
 source.updateMatrixWorld(true);
 const points=[],normals=[],colors=[],indices=[],skin=[],weights=[],v=new T.Vector3(),n=new T.Matrix3();
 source.traverse(o=>{
   if(!o.isMesh)return;
   let parent=o;while(parent&&!parent.isBone)parent=parent.parent;
   const k=bones?bones.indexOf(parent):-1;
   if(bones&&k<0)throw Error('Unbound geometry');
   n.getNormalMatrix(o.matrixWorld);
   const g=o.geometry;if(!g.attributes.normal)g.computeVertexNormals();
   const p=g.attributes.position,ns=g.attributes.normal,col=g.attributes.color;
   const c=(Array.isArray(o.material)?o.material[0]:o.material).color||new T.Color(1,1,1);
   const start=points.length/3;
   for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);points.push(v.x,v.y,v.z);
     v.fromBufferAttribute(ns,i).applyNormalMatrix(n);normals.push(v.x,v.y,v.z);
     if(col)colors.push(col.getX(i)*c.r,col.getY(i)*c.g,col.getZ(i)*c.b);else colors.push(c.r,c.g,c.b);
     if(bones){skin.push(k,0,0,0);weights.push(1,0,0,0)}
   }
   const rev=o.matrixWorld.determinant()<0;
   for(let i=0;i<(g.index?.count||p.count);i+=3){
     const a=g.index?g.index.getX(i):i,b=g.index?g.index.getX(i+1):i+1,c2=g.index?g.index.getX(i+2):i+2;
     indices.push(start+a,start+(rev?c2:b),start+(rev?b:c2));
   }
 });
 const g=new T.BufferGeometry();
 g.setIndex(indices);
 for(const [name,data] of [['position',points],['normal',normals],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
 if(bones){g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))}
 g.computeBoundingSphere();g.computeBoundingBox();
 return g;
}
export function material(){return new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:0})}
export function makeCharacter(id){
 const cfg=crew.find(c=>c.id===id),{suit,shirt,fur,glove,trim,shoes}=cfg;
 const rig=new T.Group(),bones=[],B={};rig.name='Crew_'+id;
 function joint(parent,name,x,y,z){
  const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);bones.push(b);B[name]=b;return b;
 }
 const hips=joint(rig,'Hips',0,.69,0),chest=joint(hips,'Chest',0,.20,0),head=joint(chest,'Head',0,.46,0),tail=joint(hips,'Tail',0,.02,-.21);
 const m=(b,g,c,x,y,z)=>{const o=new T.Mesh(g,new T.MeshBasicMaterial({color:c}));o.position.set(x,y,z);b.add(o);return o};
 const box=(b,c,x,y,z,w,h,d,r=.03)=>m(b,new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z);
 const ball=(b,c,x,y,z,w,h,d)=>{const o=m(b,new T.SphereGeometry(1,12,8),c,x,y,z);o.scale.set(w,h,d);return o};
 const band=(b,c,y,rt,rb,h)=>m(b,new T.CylinderGeometry(rt,rb,h,14),c,0,y,0);
 const white=0xfff7dd,navy=0x202943;
 const bot=id==='bot',bulk=id==='bear'?1.09:1;
 const human=id==='ppa'||id==='tbv';
 if(!human){
 box(hips,suit,0,.053,0,.609*bulk,.30,.456,.12);
 box(hips,shoes,0,.133,0,.615*bulk,.068,.465,.033);
 box(hips,trim,0,.141,.241,.152,.074,.04,.018);
 box(chest,shirt,0,.209,0,.633*bulk,.525,.47,.145);
 box(chest,suit,0,.093,.162,.53*bulk,.282,.18,.063);
 box(chest,shoes,0,.063,.248,.31,.146,.04,.021);
 box(chest,suit,0,.073,.268,.277,.112,.027,.014);
 box(chest,trim,.061,.097,.284,.113,.028,.012,.003);
 box(chest,shoes,0,.246,-.245,.48,.37,.153,.079);
 box(chest,suit,0,.26,-.298,.452,.316,.079,.037);
 box(chest,trim,0,.312,-.337,.327,.05,.02,.007);
 box(chest,white,0,.214,-.346,.132,.075,.012,.004);
 band(chest,shoes,.414,.249,.253,.078);
 band(chest,trim,.442,.243,.24,.042);
 }
 for(const s of [-1,1]){
  const side=s>0?'L':'R';
  const arm=joint(chest,'Arm_'+side,s*.354,.296,0),elbow=joint(arm,'Forearm_'+side,0,-.31,0),hand=joint(elbow,'Hand_'+side,0,-.285,0);
  const leg=joint(hips,'Thigh_'+side,s*.172,.01,0),knee=joint(leg,'Shin_'+side,0,-.282,0),foot=joint(knee,'Foot_'+side,0,-.274,0);
  if(human)continue;
  box(chest,suit,s*.183,.295,.187,.111,.314,.107,.035).rotation.x=-.12;
  box(chest,suit,s*.183,.4,-.008,.112,.116,.405,.031);
  box(chest,white,s*.182,.253,.241,.085,.054,.022,.012);
  ball(chest,0xffc84d,s*.18,.193,.26,.031,.031,.017);
  ball(arm,shirt,0,-.064,0,.154,.171,.161);
  band(arm,shirt,-.133,.148,.14,.151);
  band(arm,trim,-.202,.145,.141,.051);
  band(arm,fur,-.271,.106,.105,.099);
  ball(elbow,bot?shoes:fur,0,.008,0,.109,.107,.11);
  band(elbow,fur,-.094,.104,.105,.177);
  band(elbow,shoes,-.195,.128,.13,.090);
  band(elbow,trim,-.219,.133,.13,.034);
  if(bot)box(hand,glove,0,-.06,.018,.267,.291,.287,.072);
  else ball(hand,glove,0,-.056,.017,.143,.158,.149);
  ball(hand,glove,-s*.083,-.042,.114,.08,.099,.079);
  band(leg,suit,-.126,.155,.143,.268);
  ball(knee,suit,0,.02,0,.141,.146,.139);
  band(knee,shoes,-.09,.132,.125,.19);
  band(knee,trim,-.13,.134,.134,.047);
  box(foot,shoes,0,-.005,.059,.32,.231,.445,.088);
  box(foot,white,0,-.109,.059,.334,.068,.46,.028);
  box(foot,trim,0,.097,.123,.204,.028,.046,.012);
  box(foot,suit,0,.082,.187,.202,.035,.043,.014);
 }
 if(human)dressHuman(B,cfg);
 else addHead(head,tail,id);
 const g=flatten(rig,bones);
 for(const b of bones){for(const c of [...b.children])if(!c.isBone)b.remove(c)}
 const skin=new T.SkinnedMesh(g,material());skin.name=id+'_Body';
 rig.add(skin);rig.updateMatrixWorld(true);
 skin.bind(new T.Skeleton(bones));skin.castShadow=true;skin.receiveShadow=true;skin.frustumCulled=false;
 return {rig,skin,bones,B,cfg};
}
