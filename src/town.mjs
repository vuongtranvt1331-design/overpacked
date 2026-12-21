// OVERPACKED · house, garden and loading street. Units are metres, +Y up.
import * as T from 'three';
import {flatten,material} from './rig.mjs';
import {kit} from './extra-decor.mjs';
const {min,max,abs,PI,round,ceil,sin,cos,hypot,atan2}=Math,H=PI/2,tau=2*PI,pair=[-1,1];
const navy=0x203a52,ink=0x192b47,cream=0xfff4d6,white=0xfffcee,teal=0x11afa4,
  darkTeal=0x117779,gold=0xffbf34,orange=0xff8225,red=0xf85a47,metal=0xb7cdd4;
const mix=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),k).getHex();
const clamp=(x,a,b)=>min(b,max(a,x));
function addDevices(route,ground,objects,batch,updates){
  let gateId=0;
  (route.devices||[]).forEach(([type,x,z,w,d,dx=0,dz=0],i)=>{
    const a=atan2(dx,dz);
    if(type==='gate'||type==='auto'){
      const auto=type==='auto',n=auto?0:gateId++,hue=auto?0x16a992:[0xf75341,0x8a59df,0x138ba8][n%3];
      const yaw=w>=d?0:H,len=max(w,d),depth=min(w,d),g=kit();
      const foot=ground.sub(x,0,z,yaw);
      foot.b(navy,0,.032,0,len,.042,depth);
      foot.b(0x62dd99,0,.058,0,len-.119,.012,depth*.65);
      g.rb(ink,0,.687,0,len,1.374,depth,.066);
      g.b(hue,0,.723,0,len-.086,.998,depth+.019);
      for(let j=-2;j<=2;j++)g.b(cream,j*len*.155,.723,0,.148,.902,depth+.039,0,.409);
      for(let j=0;j<=n;j++)g.b(hue,(j-n*.5)*.259,1.391,0,.17,.034,depth*.74);
      const door=batch(g,'Gate_'+i);
      door.rotation.y=yaw;door.position.set(x,0,z);
      let rise=0,last=0;
      updates.push((t,ds)=>{
        const dt=clamp(t-last,0,.27);last=t;
        rise=clamp(rise+dt*(ds[i]?.open?6.83:-10.3),0,1);
        door.position.y=rise*2.19;door.scale.y=max(.002,1-rise**3);
        door.visible=rise<.998;
      });
      if(auto){
        for(const s of pair){
          const marker=foot.sub(0,.044,s*.471,s>0?PI:0);
          marker.b(hue,0,0,0,.761,.028,.416);
          chevron(marker,cream,0,.026,0,.753);
        }
        return;
      }
      const plate=objects.sub(dx,0,dz);
      plate.rb(navy,0,.068,0,1.4,.129,1.4,.06);
      plate.cyl(hue,0,.138,0,.652,.05);
      const pad=kit();pad.cyl(hue,0,0,0,.546,.123);pad.ring(white,0,.064,0,.456,.027);
      for(let j=0;j<=n;j++)pad.b(white,(j-n*.5)*.198,.063,0,.124,.027,.418);
      const button=batch(pad,'Press_'+i);button.position.set(dx,.212,dz);
      const ok=kit();ok.cyl(0x2edb93,0,0,0,.552,.033);ok.ring(white,0,.018,0,.456,.026);
      ok.b(navy,-.149,.022,.065,.299,.022,.099,-.796);
      ok.b(navy,.083,.022,-.044,.513,.022,.099,.853);
      const check=batch(ok,'Pressed_'+i,false);check.position.set(dx,.181,dz);
      updates.push((t,ds)=>{
        const pressed=ds[i]?.pressed??ds[i]?.open;
        check.visible=pressed;button.position.y=pressed?.107:.232+.026*sin(5*t);
      });
    }else if(type==='belt'){
      const lane=ground.sub(x,0,z,a),horizontal=abs(dx)>abs(dz);
      const len=horizontal?w:d,width=horizontal?d:w,n=ceil(len/.436);
      lane.rb(ink,0,.042,0,width,.078,len,.038);
      for(let j=0;j<n;j++){
        const Z=((j+.5)/n-.5)*len;
        lane.b(0x405872,0,.084,Z,width-.171,.019,len/n-.047);
        for(const s of pair)lane.b(j%2?metal:gold,s*(width*.5-.051),.098,Z,.066,.017,len/n-.068);
      }
      const k=kit(),count=max(1,round(len/1.328)),ds=(len-.589)/count;
      for(let j=0;j<count;j++)chevron(k,0xcdfff2,0,0,(j-count/2)*ds,min(1,width-.117));
      const m=batch(k,'Belt_'+i,false);m.rotation.y=a;
      updates.push(t=>{const shift=(t*hypot(dx,dz))%ds;m.position.set(x+sin(a)*shift,.115,z+cos(a)*shift)});
    }else if(type==='bumper'){
      const track=ground.sub(x,.067,z,a),length=hypot(dx,dz);
      for(const s of pair){
        track.b(0x945e5e,s*.107,0,0,.069,.023,length*2);
        track.b(red,0,.023,length*s,.477,.04,.154);
      }
      const car=kit();
      car.rb(ink,0,.432,0,w,.795,d,.125);
      car.rb(red,0,.552,0,w+.019,.469,d+.019,.127);
      car.rb(0xff916b,0,.813,0,w,.128,d,.061);
      for(const s of pair)car.b(white,0,.881,0,.531,.026,.11,s*.785);
      const m=batch(car,'Bumper_'+i);
      updates.push((t,ds)=>m.position.set(ds[i]?.x??x,0,ds[i]?.z??z));
    }else if(type==='portal'){
      for(const out of [false,true]){
        const X=out?dx:x,Z=out?dz:z;
        ground.cyl(ink,X,.044,Z,.742,.068);
        ground.cyl(out?0x25ceb6:0x9b70d7,X,.082,Z,.671,.035);
        const p=kit();
        for(let k=0;k<3;k++){
          const b=p.sub(0,0,0,k*tau/3);chevron(b,cream,0,0,.337,.458,out?0:PI);
        }
        const m=batch(p,'Portal_'+i,false);m.position.set(X,.113,Z);
        updates.push(t=>m.rotation.y=t*(out?-.98:.98));
      }
    }else if(type==='spring'){
      ground.rb(ink,x,.045,z,w,.091,d,.04);
      const g=kit();
      g.rb(0x24ba82,0,.026,0,w-.092,.093,d-.092,.044);
      for(const s of pair)chevron(g,s===1?cream:0xc8ff88,0,.082,.197*s,.952);
      const m=batch(g,'Launch_'+i,false);m.position.set(x,.082,z);m.rotation.y=a;
      updates.push(t=>m.position.y=.096+.022*sin(4.98*t));
    }else if(type==='mud'||type==='ice'){
      const ice=type==='ice',s=ground.sub(x,0,z);
      s.rb(ice?0x408cb3:0x8e5838,0,.032,0,w,.046,d,.022);
      s.b(ice?0x8de6f8:0xb57b51,0,.059,0,w-.121,.019,d-.121);
      if(ice){
        for(let k=0;k<3;k++)s.b(white,0,.073,0,.07,.015,min(1.074,d-.15,w-.15),PI*k/3);
        for(const side of pair)for(let j=0;j<3;j++)s.b(0xcfffff,side*(w*.5-.431-j*.122),.078,side*(d*.5-.439),.053,.019,.491,.447);
      }else for(let k=0;k<ceil(w*d*.643);k++){
        const X=sin(k*16.371)*(w-.724)*.5,Z=cos(k*7.68)*(d-.691)*.5;
        s.o(0x9c613d,X,.074,Z,.245,.016,.15);s.o(0xe9b585,X-.027,.094,Z-.046,.119,.016,.023);
      }
    }
  });
}
function chevron(g,c,x,y,z,r=1,yaw=0){
  const arm=g.sub(x,y,z,yaw);
  for(const s of pair)arm.b(c,s*.166*r,0,0,.482*r,.016,.153*r,.678*s);
}

function van(g,{x,z,cols,rows}){
  const w=cols*1.64,d=rows*1.78,h=w/2,l=d/2;
  const truck=g.sub(x,0,z),cab=truck.sub(h+1.13,0,0);
  const {b,rb,cyl}=truck;
  rb(ink,.84,.318,0,w+1.69,.405,d-.41,.113);
  rb(darkTeal,0,.421,0,w,.361,d,.069);
  // Uninterrupted cargo floor, open only at the rear ramp. The boards,
  // non-slip strips and threshold all finish at the same .63 m datum.
  b(0x9a643f,0,.581,0,w,.064,d);
  const boards=round(d/.364),step=d/boards;
  const maple=[0xe8a968,0xf0b878,0xefb373,0xebae72,0xf4bb79];
  for(let j=0;j<boards;j++){
    const zz=(j+.5)*step-l;
    b(maple[j%maple.length],.056,.62,zz,w-.112,.02,step-.014);
    for(const s of pair){
      const xx=s*(h-.268);
      cyl(0x926140,xx,.628,zz,.029,.005,0,0,7);
      b(0xffcf92,s*(.744+sin(j*6.27+s)*.767),.63,zz+step*.186,.543,.002,.018);
    }
  }
  b(navy,-h+.056,.62,0,.112,.02,d);
  const stripes=round(d/.315);
  for(let j=0;j<stripes;j++)b(gold,-h+.056,.631,(j+.5)*d/stripes-l,.117,.004,.162,-.286);
  for(const s of pair){
    // The camera-facing retaining lip is lower and offset outward to show
    // the cargo. Both rails are solid along their entire length.
    const top=s<0?1.471:.946,zSide=s*(l+.053);
    rb(darkTeal,0,.546,zSide,w,.297,.142,.043);
    rb(teal,0,(top+.569)/2,zSide,w,top-.569,.116,.034);
    b(cream,0,top,zSide,w-.077,.066,.151);
    b(gold,0,.624,s*(l+.13),w-.036,.085,.025);
    b(navy,0,.692,s*(l+.125),w-.055,.029,.038);
    for(let j=-2;j<=2;j++){
      const px=(h-.092)*j*.5;
      const pillar=top-.421;
      rb(darkTeal,px,.482+pillar/2,zSide,.141,pillar,.179,.021);
      b(gold,px,top+.061,zSide,.142,.037,.173);
      b(metal,px,top-.079,s*(l+.149),.074,.068,.017);
    }
    if(s<0){
      b(0x0e8b89,0,.854,zSide+.061,w-.163,.121,.019);
      b(0x53d1bc,0,1.247,zSide+.062,w-.163,.035,.017);
      for(let j=-2;j<=2;j++)b(darkTeal,(h-.092)*j*.5,1.014,zSide+.076,.134,.859,.037);
    }
    b(red,-h-.007,.522,s*(l-.142),.054,.158,.208);
    for(const wx of [-h+.73,h+.929]){
      cyl(ink,wx,.441,s*(l+.099),.445,.17,H,0,22);
      cyl(0x415976,wx,.44,s*(l+.168),.362,.038,H,0,20);
      cyl(cream,wx,.441,s*(l+.195),.268,.066,H,0,18);
      cyl(teal,wx,.441,s*(l+.235),.157,.067,H);
      cyl(navy,wx,.441,s*(l+.27),.073,.026,H);
      for(let j=0;j<5;j++)cyl(navy,wx+.204*sin(j*tau/5),.441+.204*cos(j*tau/5),s*(l+.234),.027,.014,H,0,7);
    }
  }
  // The inclined loading plate terminates at the lip of the deck.
  const ramp=truck.sub(-h-.674,.321,0);
  ramp.group.rotation.z=atan2(.611,1.35);
  ramp.b(navy,0,-.079,0,1.492,.145,d-.238);
  ramp.b(metal,0,-.018,0,1.47,.04,d-.34);
  for(const s of pair){
    ramp.b(gold,0,.013,s*(l-.221),1.486,.044,.207);
    for(let j=-2;j<=2;j++)ramp.b(ink,j*.285,.038,s*(l-.221),.129,.015,.222,.329);
  }
  for(let j=-1;j<=1;j++)chevron(ramp,0xfafbf4,j*.395,.017,0,.723,H);
  // Rubber-lined headboard closes the end of the bed against the cab.
  rb(navy,h+.074,1.308,0,.148,1.578,d+.222,.041);
  b(darkTeal,h+.01,1.606,0,.038,.755,d+.125);
  rb(ink,h,1.021,0,.05,.602,d-.064,.024);
  b(gold,h-.014,1.425,0,.037,.126,d+.18);
  b(cream,h+.034,2.081,0,.124,.049,d+.153);
  cab.rb(orange,0,1.013,0,2.21,1.046,d-.079,.188);
  cab.rb(0x133c57,-.169,1.733,0,1.798,1.181,d-.148,.194);
  cab.rb(0x3990a7,-.103,1.817,0,1.817,.751,d-.123,.171);
  cab.rb(orange,-.175,2.278,0,1.911,.273,d-.056,.131);
  cab.rb(gold,-.14,2.386,0,1.824,.132,d-.172,.063);
  cab.rb(orange,.888,1.245,0,.459,.503,d-.146,.156);
  cab.rb(cream,1.046,.641,0,.255,.274,d-.041,.094);
  cab.rb(navy,1.084,.947,0,.122,.362,1.353,.06);
  for(const s of pair){
    cab.rb(cream,1.081,1.091,s*(l-.476),.122,.316,.547,.058);
    cab.rb(0xffe666,1.147,1.092,s*(l-.475),.041,.23,.383,.018);
    cab.rb(orange,-.736,1.78,s*(l-.075),.279,.977,.154,.064);
    cab.b(0xaff5fa,-.219,1.868,s*(l-.052),.102,.469,.02,0,-.447);
    cab.b(0x88d5e6,.013,1.853,s*(l-.05),.043,.304,.024,0,-.447);
    cab.b(navy,-.38,1.306,s*(l-.034),.285,.065,.04);
    cab.b(navy,.607,1.593,s*(l+.055),.072,.091,.31);
    cab.rb(darkTeal,.644,1.738,s*(l+.173),.234,.392,.141,.06);
    cab.b(0xa0f2f8,.812,1.864,s*.821,.028,.422,.087,0,0,-.495);
    cab.b(gold,1.158,.942,s*.299,.028,.055,.405,0,0,-s*.312);
  }
  // Small parcel face embossed on the roof, visible from above.
  const logo=cab.sub(-.136,2.458,0,.201);
  logo.rb(navy,0,0,0,1.198,.084,1.156,.038);
  logo.rb(0xff9638,0,.045,0,1.043,.054,.998,.026);
  logo.b(cream,0,.081,-.267,.233,.022,.429);
  for(const s of pair){
    logo.o(ink,s*.249,.09,.037,.068,.028,.106);
    logo.o(cream,s*.249-.014,.114,.013,.018,.009,.022);
    logo.b(navy,s*.081,.093,.241,.203,.024,.052,s*.443);
    logo.o(0xec5845,s*.334,.084,.199,.068,.013,.035);
  }
}

export function makeTown({scene,prop,route,theme={}}){
  const root=new T.Group();root.name='Home_'+route.id;
  const ground=kit(),objects=kit(),shared=material(),owned=[],updates=[];
  const trim=theme.trim??0x288b89,accent=theme.accent??0xff9a39;
  let seed=941+31*(route.id||1);
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const batch=(g,name,shadow=true)=>{
    const m=new T.Mesh(flatten(g.group),shared);
    m.name=name;m.castShadow=shadow;m.receiveShadow=true;root.add(m);owned.push(m);return m;
  };
  const plane=new T.PlaneGeometry();
  function paint(c,x,y,z,w,d,yaw=0){
    if(w>0&&d>0)ground.mesh(plane,c,x,y,z,w,d,1,yaw,0,-H);
  }
  const outside=(id,x,z,scale=1,yaw=.36,y=0)=>{
    const m=prop(id);m.position.set(x,y,z);m.rotation.y=yaw;m.scale.setScalar(scale);objects.group.add(m);
  };
  const [xx,zz,ww,dd]=route.house;
  const left=xx-ww*.5,right=xx+ww*.5,back=zz-dd*.5,front=zz+dd*.5;
  const truck=route.truck;
  const drive=truck.z;
  const {b,rb,cyl,o}=objects;
  // Garden, pavements and narrow street. A second strip of lawn provides
  // scenery beyond the play boundary in extra-wide camera views.
  paint(0x88c872,0,-.061,0,110,88);
  for(let i=-10;i<=10;i++)paint(i%2?0x94d67b:0x9adb7e,-3,-.045,i*1.69,19.1,1.69);
  paint(0x607387,10.54,-.042,0,8.57,78);
  for(const edge of [6.238,14.845]){
    const dir=edge<10?-1:1;
    paint(0xb6bbaf,edge+dir*.763,-.026,0,1.572,47);
    paint(0x506678,edge-dir*.116,-.023,0,.268,47);
    paint(0xffedbd,edge-dir*.385,-.02,0,.078,47);
    for(let i=-13;i<=13;i++){
      paint(i%2?0xf5e5c5:0xe7d9bd,edge+dir*.847,-.016,i*1.466,1.333,1.437);
      ground.b(0xfaf2d4,edge+dir*.065,-.045,i*1.466,.173,.11,1.428);
      if(i%4===2||i%4===-2){
        paint(navy,edge-dir*.122,-.012,i*1.466,.237,.672);
        for(let u=-2;u<=2;u++)paint(metal,edge-dir*.122,-.009,i*1.466+.122*u,.222,.04);
      }
    }
  }
  for(let j=-10;j<=10;j++){
    const pos=drive+j*2.26;
    if(abs(pos-drive)>2.55)paint(0xffdc80,10.49,-.017,pos,.143,1.261);
  }
  for(const n of [-1,1])for(let i=0;i<10;i++)paint(cream,7.129+i*.742,-.015,n*12.373,.406,1.374);
  // Walkway to the loading ramp and lawn edging.
  const cols=max(1,round((4.736-right)/.845)),slab=(4.736-right)/cols;
  for(let i=0;i<cols;i++)for(let j=-1;j<=1;j++)
    paint((i+j)%2?0xf7dab2:0xefd1aa,right+(i+.5)*slab,-.006,drive+j*.903,slab-.039,.872);
  for(let j=0;j<4;j++)paint(0x5da760,5.461,-.011,drive-1.019+j*.686,.946,.036);
  const outsideFence=(x,z,w,angle)=>{
    const g=objects.sub(x,0,z,angle);
    g.b(0x659c7f,0,.293,0,w,.13,.11);
    const n=round(w/.656);
    for(let i=0;i<n;i++){
      const a=w*((i+.5)/n-.5),tall=i%5===0;
      g.b(tall?0xf9ebc4:0xfff7df,a,tall?.43:.342,0,tall?.26:.187,tall?.86:.687,.142);
      if(tall)g.b(0xe7b070,a,.852,0,.29,.088,.18);
    }
  };
  for(const s of pair)outsideFence(-4.68,s*11.677,18.91,0);
  outsideFence(-14.209,0,23.43,H);
  // Soft landscaping outside the footprint, with low foreground shrubs.
  const shrub=(x,z,sz)=>{
    o(0x218d67,x,sz*.367,z,sz,sz*.493,sz*.815);
    o(0x4bb96b,x-.313*sz,sz*.667,z-.032,sz*.655,sz*.488,sz*.629);
    o(0x79cf66,x+.28*sz,sz*.581,z+.045,sz*.698,sz*.444,sz*.621);
  };
  const tree=(x,z,k)=>{
    cyl(0x80533f,x,1.019*k,z,.219*k,2.16*k,0,0,9);
    o(0x237d60,x,2.083*k,z,1.284*k,1.065*k,1.29*k);
    o(0x41a859,x-.52*k,2.5*k,z-.159,1.13*k,.884*k,1.03*k);
    o(0x68c458,x+.525*k,2.54*k,z+.077,1.016*k,.985*k,1.051*k);
    o(0x9bd858,x,3.081*k,z,1.044*k,1.037*k,1.065*k);
  };
  for(let i=-5;i<=5;i++)for(const s of pair)shrub(-5.11+1.802*i,12.49*s,.623+.44*rng());
  for(let i=-5;i<=5;i++)shrub(-14.946,i*2.154,.826+.36*rng());
  for(const [x,z,k] of [[-14.671,-8.43,1.16],[-14.937,.012,.983],[-11,-13.44,1.02],
    [-5.733,-13.81,1.258],[3.32,-13.14,.94],[17.75,-9.44,1.14],[17.66,.49,.95],
    [17.3,7.49,.923],[-9,14.23,.79],[1.35,14.12,.88]])tree(x,z,k);
  for(let i=0;i<292;i++){
    const x=rng()*18.54-13.923,z=rng()*22.68-11.34;
    if(x>left-.18&&x<right+.18&&z>back-.18&&z<front+.18||x>right&&abs(z-drive)<1.48)continue;
    if(route.patio&&abs(x-route.patio[0])<route.patio[2]*.5&&abs(z-route.patio[1])<route.patio[3]*.5)continue;
    const color=i%3?0x70bc69:0xb4e98c;
    for(const s of pair)paint(color,x+s*.055,-.018,z,.048,.142,-s*.44);
    if(i%6===2){
      const c=i%4?0xfff7da:0xffaa5e;
      for(let j=0;j<4;j++)paint(c,x+.061*cos(j*H),.007,z+.061*sin(j*H),.088,.086,PI/4);
      paint(gold,x,.011,z,.076,.076);
    }
  }
  for(const z of [-9.92,8.253])outside('lampPost',15.685,z,.945,-1.23);
  outside('hydrant',15.684,-4.864,.968);outside('mailbox',15.862,3.06,1.1,-1.314);
  for(let i=0;i<3;i++)outside('cone',7.16+i*.723,-11.977,.88);
  // Floor materials serve as room cues, independent of decor and cargo.
  paint(0xa87355,xx,-.012,zz,ww,dd);
  function floor([x,z,w,d,type]){
    const tile=type==='bath'||type==='kitchen'||type==='garage'||type==='patio';
    if(tile){
      const [bg,a,b]={
        bath:[0x61a4b6,0xafe4ea,0xf0fbf2],kitchen:[0xc5b799,0xffeed0,0xe1e9cc],
        garage:[0x8c9d9f,0xb9c5c1,0xc2ceca],patio:[0xbb8061,0xdfa277,0xe9ad83]
      }[type];
      const n=max(1,round(w/(type==='garage'?1.36:.758))),r=max(1,round(d/(type==='garage'?1.36:.758)));
      paint(bg,x,-.006,z,w,d);
      for(let i=0;i<n;i++)for(let j=0;j<r;j++){
        const X=x+((i+.5)/n-.5)*w,Z=z+((j+.5)/r-.5)*d;
        paint((i+j)%2?a:b,X,.001,Z,w/n-.018,d/r-.018);
        if(type==='bath'&&i&&j)paint(0x5297ac,X-w/(2*n),.004,Z-d/(2*r),.106,.106,.785);
      }
      if(type==='patio')for(const s of pair){
        paint(0x986745,x+s*(w*.5-.045),.006,z,.09,d);
        paint(0xffdb9f,x,.006,z+s*(d*.5-.046),w-.183,.092);
      }
    }else{
      const wood={bed:0xffd29d,study:0xe4a771,hall:0xebb074,living:0xf5bc84}[type]??0xf5c68b;
      paint(mix(wood,0x653d2c,.57),x,-.006,z,w,d);
      const n=round(d/.537),plank=2.012;
      for(let j=0;j<n;j++){
        const Z=z+((j+.5)/n-.5)*d;
        for(let start=-j%3*.569;start<w;start+=plank){
          const lo=max(0,start),hi=min(w,start+plank),X=x-w*.5+(hi+lo)*.5;
          const hue=mix(wood,0xffebc2,rng()*.227);
          paint(hue,X,.001,Z,hi-lo-.013,d/n-.013);
          if(hi-lo>1.4&&rng()>.4)paint(mix(hue,0xb3734e,.133),X+.164,.003,Z-.122,.739,.021);
        }
      }
    }
    if(!['living','bed','study'].includes(type)||w<2.45||d<2.25)return;
    const rug=mix(type==='living'?0x248d89:type==='bed'?0xc36b82:0x536ba0,trim,.161);
    const rw=min(w*.641,type==='living'?5.42:3.8),rd=min(d*.554,3.33);
    paint(rug,x,.005,z,rw,rd);paint(0xffdfaf,x,.007,z,rw-.211,rd-.211);
    paint(mix(rug,white,.109),x,.009,z,rw-.308,rd-.308);
    for(const s of pair)for(let j=0;j<11;j++)paint(cream,x+s*(rw/2+.044),.009,z+rd*(j-5)/12,.093,.056);
    for(let j=-1;j<=1;j++){
      const r=min(rd*.31,rw*.139)*(j?.68:1);
      paint(0xffe8c2,x+j*rw*.267,.011,z,r,r,.785);
      paint(rug,x+j*rw*.267,.013,z,r*.717,r*.717,.785);
      paint(0xf9b65b,x+j*rw*.267,.015,z,r*.278,r*.278,.785);
    }
  }
  route.rooms?.forEach(floor);
  if(route.patio)floor([...route.patio,'patio']);
  for(const [x,z,w,d]of route.walls){
    const hor=w>=d,len=max(w,d),th=min(w,d);
    const ext=hor?abs(z-front)<.25||abs(z-back)<.25:abs(x-left)<.25||abs(x-right)<.25;
    const h=ext?(hor&&z>zz?1.03:1.696):1.066;
    const wall=objects.sub(x,0,z,hor?0:H);
    const shell=ext?trim:mix(trim,0xe9fffc,.32);
    wall.b(shell,0,h/2,0,len,h,th);
    wall.b(ext?0xffedcd:0xffe3bc,0,h*.593,0,len-.017,h*.692,th+.009);
    wall.b(shell,0,.175,0,len,.35,th+.019);
    wall.b(mix(shell,cream,.34),0,.38,0,len,.068,th+.047);
    wall.b(0x885945,0,.058,0,len,.116,th+.032);
    wall.b(cream,0,h+.029,0,len,.081,th+.042);
    for(const s of pair){
      wall.b(shell,s*(len/2-.054),h/2,0,.106,h,th+.031);
      wall.b(accent,s*(len/2-.055),h+.084,0,.109,.042,th+.044);
    }
    if(len>3.24){
      for(const s of pair){
        const X=-len*.168*s,Z=s*(th/2+.037);
        wall.b(0x9f6945,X,h*.674,Z,.752,.449,.042);
        wall.b(0x85d5dc,X,h*.674,Z+s*.026,.677,.377,.02);
        wall.cyl(0xffdd67,X-.176,h*.674+.064,Z+s*.05,.079,.021,H);
        wall.b(0x47a078,X,h*.674-.102,Z+s*.045,.673,.137,.019);
      }
    }
  }
  // Walk markers for the front door.
  for(let i=-1;i<=1;i++)paint(0xcd8450,right+.413,.008,drive+i*.569,.716,.566);
  for(let j=-1;j<2;j++)chevron(ground,cream,right+.414,.02,drive+j*.47,.496,H);
  van(objects,truck);
  addDevices(route,ground,objects,batch,updates);
  batch(ground,'Neighborhood_floor',false);batch(objects,'Warehouse_and_house');
  const grills=(route.fixtures||[]).filter(f=>f[0]==='bbq');
  if(grills.length){
    const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({
      transparent:true,color:0xfff6e8,opacity:.49,depthWrite:false}),grills.length*6);
    smoke.name='Charcoal_smoke';smoke.frustumCulled=false;
    root.add(smoke);owned.push(smoke);
    const dummy=new T.Object3D();
    updates.push(t=>{
      let i=0;
      for(const [,x,z] of grills)for(let j=0;j<6;j++){
        const a=(t*.536+j/6)%1,r=.224*sin(PI*a)**.62;
        dummy.position.set(x+.39*a+.067*sin(t*4+j),.827+1.513*a,z+.071*cos(t*3+j));
        dummy.scale.set(r,r*.83,r);dummy.updateMatrix();smoke.setMatrixAt(i++,dummy.matrix);
      }
      smoke.instanceMatrix.needsUpdate=true;
    });
  }
  scene.add(root);
  function update(clock,sim){for(const fn of updates)fn(clock,sim?.devices??[])}
  function dispose(){
    root.removeFromParent();
    for(const m of owned){
      if(m.isInstancedMesh)m.dispose();
      if(m.material!==shared)m.material.dispose();
      m.geometry.dispose();
    }
    shared.dispose();owned.length=updates.length=0;
  }
  update(0);return {update,dispose};
}
