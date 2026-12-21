// Static scenery uses the same ground footprint as the simulator. Only the
// visual state of an already broken object changes here, never its collision.
import * as T from 'three';
import { flatten, material } from './rig.mjs';

const {abs,sin,cos,PI,min,max,sqrt,round}=Math;
const clamp=(n,a,b)=>min(b,max(a,n));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const swatches={
  timber:[0xa05c37,0xd18a50,0xf1b670,0xffd593,0xb57644],
  leaf:[0x207e58,0x4dbb56,0x99d764,0x19764a,0x6cc47c],
  clay:[0xd5613d,0xff8857,0xf9dfb7,0x157e90,0xefa765],
  glass:[0x96f2ff,0x44c4f0,0xd7fbff,0x378ed8,0x75e9ff]
};
// Tile and grout planes form a single draw call. Everything stays below y=.02.
function tileFloor([x,z,w,d]){
  const vertices=[],colors=[],indices=[],rgb=new T.Color();
  function patch(c,u,v,width,depth,y,az=0){
    if(width<=0||depth<=0)return;
    const i=vertices.length/3;
    rgb.setHex(c);const a=cos(az),b=sin(az);
    for(const [lx,lz] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      const X=lx*width*.5,Z=lz*depth*.5;
      vertices.push(u+X*a+Z*b,y,v+Z*a-X*b);
      colors.push(rgb.r,rgb.g,rgb.b);
    }
    indices.push(i,i+1,i+2,i+2,i+3,i);
  }
  const edge=min(.128,w*.09,d*.09),width=w-2*edge,depth=d-2*edge;
  const nx=max(1,round(width/.557)),nz=max(1,round(depth/.557)),dx=width/nx,dz=depth/nz;
  patch(0x276482,0,0,w,d,.0099);
  patch(0xfffbdd,0,0,w-.083,d-.083,.011);
  patch(0x3f9ba7,0,0,w-.139,d-.139,.012);
  patch(0x77b6c5,0,0,width+.031,depth+.031,.013);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const u=(i+.5-nx/2)*dx,v=(j+.5-nz/2)*dz;
    patch((i+j)%2===0?0xeefbf1:0x9cdeed,u,v,dx-.019,dz-.019,.015);
    if(i>0&&j>0&&(i+j)%2===0){
      patch(0x468ead,u-dx*.5,v-dz*.5,.093,.093,.016,PI/4);
      patch(0xe7fff7,u-dx*.5,v-dz*.5,.044,.044,.017,PI/4);
    }
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const u=sx*(w*.5-edge*.7),v=sz*(d*.5-edge*.7);
    patch(0x215a79,u,v,edge*1.18,edge*1.18,.017);
    patch(0xffcd77,u,v,edge*.642,edge*.642,.018,PI/4);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  const m=new T.Mesh(g,material());
  m.name='Bathroom_Mosaic';m.position.set(x,0,z);m.receiveShadow=true;
  return m;
}

export function makeFixtures({scene,prop,route,sim}){
  const root=new T.Group();root.name='Fixtures';scene.add(root);
  const geo=new Set(),mats=new Set(),runs=[],pools=new Map();
  const own=m=>{geo.add(m.geometry);mats.add(m.material);return m};
  if(route.bath)root.add(own(tileFloor(route.bath)));
  let pane,glint;
  function windowFrame(base,width,depth){
    const shell=new T.Group(),trim=new Map(),unit=new T.BoxGeometry(1,1,1);
    const b=(color,x,y,z,w,h,d)=>{
      if(!trim.has(color))trim.set(color,new T.MeshBasicMaterial({color}));
      const m=new T.Mesh(unit,trim.get(color));
      m.position.set(x,y,z);m.scale.set(w,h,d);shell.add(m);
    };
    const navy=0x245271,blue=0x4089a0,ivory=0xfff4d7,orange=0xffb349;
    const post=min(.098,width*.084),sill=.44,header=2.30;
    b(navy,0,.159,0,width,.282,depth*.9);
    b(blue,0,.212,0,width-.018,.198,depth*.945);
    b(navy,0,.333,0,width,.078,depth);
    b(ivory,0,.406,0,width,.068,depth);
    b(navy,0,header-.045,0,width,.10,depth*.812);
    b(ivory,0,header+.022,0,width,.057,depth);
    for(const side of [-1,1]){
      const x=side*(width-post)*.5;
      b(navy,x,1.333,0,post,1.855,depth*.709);
      b(blue,x,1.333,0,post*.58,1.809,depth*.737);
      for(const y of [.543,2.135])b(orange,x,y,0,post*1.07,.062,depth*.808);
      b(orange,x,header+.042,0,post*1.035,.047,depth*.975);
    }
    const frame=own(new T.Mesh(flatten(shell),material()));
    frame.name='Window_permanent_frame';frame.castShadow=frame.receiveShadow=true;base.add(frame);
    unit.dispose();for(const m of trim.values())m.dispose();
    // A single sheet prevents the near and far faces from double-darkening.
    if(!pane){
      pane=new T.MeshPhongMaterial({color:0x4bd8ff,emissive:0x0f3952,specular:0xdeffff,
        shininess:35,transparent:true,opacity:.365,depthWrite:false,side:T.DoubleSide});
      glint=new T.MeshBasicMaterial({color:0xedffff,transparent:true,opacity:.85,
        side:T.DoubleSide,depthWrite:false});
      pane.forceSinglePass=glint.forceSinglePass=true;
    }
    const glass=new T.Group();glass.name='Window_pane';base.add(glass);
    const w=width-post*1.94,h=header-.094-sill;
    const sheet=own(new T.Mesh(new T.PlaneGeometry(w,h),pane));
    sheet.position.y=sill+h*.5;sheet.renderOrder=1;glass.add(sheet);
    function stripe(x,y,length,thickness,angle=-.46){
      const m=own(new T.Mesh(new T.PlaneGeometry(thickness,length),glint));
      m.position.set(x,y,0);m.rotation.z=angle;m.renderOrder=2;glass.add(m);
    }
    const f=min(w/2.24,1);
    stripe(-w*.24,1.563,.83*f,.071*f);
    stripe(-w*.16,1.518,.587*f,.037*f);
    stripe(w*.29,1.102,.49*f,.047*f);
    stripe(w*.337,1.179,.243*f,.021*f);
    return glass;
  }
  // Compact chip batches share the same buffers across all simultaneous impacts.
  const limit=max(1,sim.fixtures?.length||0)*36;
  function pool(kind){
    if(pools.has(kind))return pools.get(kind);
    let shape;
    if(kind==='leaf')shape=new T.OctahedronGeometry(.63);
    else if(kind==='timber')shape=new T.BoxGeometry(1,1,1);
    else shape=new T.CylinderGeometry(.682,.632,1,3);
    const surface=new T.MeshStandardMaterial({roughness:kind==='glass'?.22:.83,metalness:kind==='glass'?.104:0});
    const m=own(new T.InstancedMesh(shape,surface,limit));
    m.name='Splinters_'+kind;m.frustumCulled=false;m.count=0;m.visible=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(m);pools.set(kind,m);return m;
  }
  function debris(f,i,h){
    const glass=f.id==='glass',wide=f.id==='slats'||f.id==='fence';
    const count=glass?33:wide?19:21;
    let seed=1577+i*571;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    return Array.from({length:count},(_,k)=>{
      const kind=glass?'glass':wide?'timber':f.id==='hedge'?'leaf':
        k%3===1?'leaf':f.id==='pottery'?'clay':'timber';
      const palette=swatches[kind],color=new T.Color(palette[k%palette.length]);
      const x=f.x+(rand()*2-1)*f.hx*.91,z=f.z+(rand()*2-1)*f.hz*.91;
      const y=glass?.495+rand()*1.649:.128+h*(.12+rand()*.645);
      const vy=glass?.41+rand()*1.83:1.13+rand()*2.25;
      const sx=(rand()-.5)*2.77,sz=(rand()-.5)*2.77;
      const landing=(vy+sqrt(vy*vy+25.6*y))/12.8;
      const a=rand()*2*PI,b=rand()*2*PI;
      const size=(glass?.102:.12)+rand()*.125;
      const dims=kind==='timber'?[size*1.52,size*.44,size*.61]:
        kind==='leaf'?[size*.853,size*.394,size*1.54]:
        kind==='glass'?[size,.024,size*1.38]:[size,size*.253,size*1.18];
      return {kind,color,x,y,z,vy,sx,sz,landing,a,b,dims,
        delay:(glass?0:.054)+rand()*.076,life:(glass?.94:1.27)+rand()*(glass?.53:1.013)};
    });
  }
  for(const [index,f]of (sim.fixtures||[]).entries()){
    const turn=f.turn||0,odd=abs(turn)%2===1;
    const w=2*(odd?f.hz:f.hx),d=2*(odd?f.hx:f.hz);
    const base=new T.Group();base.name='Fixture_'+f.id+'_'+index;
    base.position.set(f.x,0,f.z);base.rotation.y=turn*PI/2;root.add(base);
    const glass=f.id==='glass';
    let art,height;
    if(glass){
      art=windowFrame(base,w,d);height=2.3;
    }else{
      art=new T.Group();base.add(art);art.position.y=.02;
      const m=prop(f.id);art.add(m);
      const box=m.geometry.boundingBox??new T.Box3().setFromBufferAttribute(m.geometry.attributes.position);
      const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
      const sx=w/max(.001,size.x),sz=d/max(.001,size.z);
      const sy=clamp(sqrt(sx*sz),.71,1.18);
      m.scale.set(sx,sy,sz);
      m.position.set(-center.x*sx,-box.min.y*sy,-center.z*sz);
      m.castShadow=m.receiveShadow=true;height=size.y*sy;
    }
    if(f.breakable||glass)runs.push({index,art,glass,since:null,chips:debris(f,index,height),
      side:cos(turn*PI/2)*f.z+sin(turn*PI/2)*f.x>0?-1:1});
  }
  const scratch=new T.Object3D();
  function update(t){
    for(const m of pools.values())m.count=0;
    for(const run of runs){
      const {art,index,glass,side,chips}=run;
      if(!sim.fixtures[index]?.broken){
        if(run.since!==null){
          art.visible=true;art.scale.setScalar(1);art.rotation.set(0,0,0);run.since=null;
        }
        continue;
      }
      if(run.since===null||t<run.since)run.since=t;
      const age=t-run.since;
      if(glass||age>=.303)art.visible=false;
      else {
        art.visible=true;
        art.rotation.x=side*smooth(age/.306)*1.47;
        art.rotation.z=-side*.137*sin(PI*age/.31);
        art.scale.setScalar(1-smooth((age-.129)/.174));
      }
      if(age>2.55)continue;
      for(const c of chips){
        const u=age-c.delay;
        if(u<0||u>=c.life)continue;
        const t1=min(u,c.landing),elapsed=max(0,u-c.landing);
        const fall=1-smooth((u-c.life+.388)/.388);
        const distance=t1+.079*(1-Math.exp(-elapsed*12));
        const v=clamp(elapsed/.188,0,1),settle=1-smooth(v);
        const bounce=.11*4*v*(1-v),flight=max(0,c.y+t1*(c.vy-6.4*t1));
        const [sx,sy,sz]=c.dims;
        scratch.position.set(clamp(c.x+c.sx*distance,-5.87,5.87),
          .024+flight+bounce+sy*(.215+.28*settle)*fall,clamp(c.z+c.sz*distance,-4.87,4.87));
        scratch.rotation.set((c.a*.46+u*4.2)*settle,c.b+t1*3.7,(c.b*.34-u*4.71)*settle,'YXZ');
        scratch.scale.set(sx*fall,sy*(.38+.62*settle)*fall,sz*fall);
        scratch.updateMatrix();
        const m=pool(c.kind);
        m.setColorAt(m.count,c.color);m.setMatrixAt(m.count++,scratch.matrix);
      }
    }
    for(const m of pools.values()){
      m.visible=m.count>0;
      if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
    }
  }
  function dispose(){
    root.removeFromParent();
    for(const m of pools.values())m.dispose();
    for(const g of geo)g.dispose();
    for(const m of mats)m.dispose();
    root.clear();geo.clear();mats.clear();pools.clear();runs.length=0;
  }
  return {update,dispose};
}
