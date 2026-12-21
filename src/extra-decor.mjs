// Original miniature home and garden objects. The front faces positive Z.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const {PI,cos,sin,min,abs}=Math,H=PI/2,both=[-1,1];
const ink=0x20324b,dark=0x1b253b,ivory=0xfff3d6,red=0xf05244,amber=0xffbb3d,
  oak=0xb76641,maple=0xe49a58,oak2=0x7d4637,pine=0x1f8a65,
  teal=0x22b9ad,sky=0x76d9ef,steel=0x9db5c1;

// Reuse unit meshes during construction. The caller may then batch their vertices.
export function kit(group=new T.Group()){
  const mats=new Map(),geos=new Map();
  const geo=(key,fn)=>{if(!geos.has(key))geos.set(key,fn());return geos.get(key)};
  function mesh(g,c,x,y,z,w=1,h=1,d=1,yaw=0,roll=0,pitch=0){
    if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));
    const m=new T.Mesh(g,mats.get(c));
    m.position.set(x,y,z);m.rotation.set(pitch,yaw,roll,'YXZ');m.scale.set(w,h,d);
    m.castShadow=m.receiveShadow=true;group.add(m);return m;
  }
  const box=geo('b',()=>new T.BoxGeometry());
  const b=(c,x,y,z,w,h,d,yaw=0,roll=0,pitch=0)=>mesh(box,c,x,y,z,w,h,d,yaw,roll,pitch);
  const rb=(c,x,y,z,w,h,d,r=.06,yaw=0,roll=0,pitch=0)=>mesh(geo('r'+[w,h,d,r],()=>
    new RoundedBoxGeometry(w,h,d,1,min(r,w*.48,h*.48,d*.48))),c,x,y,z,1,1,1,yaw,roll,pitch);
  const o=(c,x,y,z,w,h,d,yaw=0,roll=0,pitch=0)=>mesh(geo('o',()=>new T.SphereGeometry(1,10,7)),c,x,y,z,w,h,d,yaw,roll,pitch);
  const cyl=(c,x,y,z,r,h,rx=0,rz=0,n=14)=>mesh(geo('c'+n,()=>new T.CylinderGeometry(1,1,1,n)),c,x,y,z,r,h,r,0,rz,rx);
  const ring=(c,x,y,z,r,t,rx=H)=>mesh(geo('t'+[r,t],()=>new T.TorusGeometry(r,t,6,22)),c,x,y,z,1,1,1,0,0,rx);
  const rod=(c,a,end,r)=>{
    const dir=new T.Vector3().subVectors(new T.Vector3(...end),new T.Vector3(...a));
    const q=cyl(c,(a[0]+end[0])/2,(a[1]+end[1])/2,(a[2]+end[2])/2,r,dir.length(),0,0,8);
    q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return q;
  };
  const sub=(x=0,y=0,z=0,a=0)=>{
    const g=new T.Group();group.add(g);g.position.set(x,y,z);g.rotation.y=a;return kit(g);
  };
  return {group,b,rb,o,cyl,ring,rod,mesh,sub};
}

export const decorIds=['bbq','bookcase','piano','desk','pool','parasol','bench','doghouse','sideboard','bush','tree','rug','coffeeTable','nightstand','loveseat','monitor','workstation','readingTable'];

// Both moveable screens and desk assemblies share this model and its base plane.
function screen({b,rb,cyl}){
  rb(ink,0,.025,0,.418,.05,.32,.023);
  rb(steel,0,.055,-.006,.371,.023,.276,.011);
  rb(ink,0,.206,-.067,.107,.311,.082,.027);
  rb(0x405670,0,.424,-.071,.466,.343,.091,.043);
  rb(dark,0,.455,-.006,.94,.57,.086,.039);
  rb(ink,0,.454,.019,.924,.543,.052,.019);
  b(0x2462a2,0,.465,.048,.858,.448,.015);
  b(0x69cce5,0,.534,.058,.856,.305,.01);
  cyl(0xffe17b,.217,.583,.066,.062,.009,H,0,20);
  b(0xe9fffe,-.036,.594,.068,.147,.025,.009);
  b(0xe9fffe,-.045,.617,.068,.073,.025,.008);
  for(const s of both)b(0x239389,-.184+.102*s,.394,.068,.303,.119,.01,0,-s*.631);
  b(0x2462a2,0,.321,.08,.856,.132,.009);
  b(0x8de8ea,.211,.357,.086,.174,.016,.009);
  b(0x8de8ea,.183,.325,.086,.083,.016,.009);
  b(ink,0,.271,.088,.856,.057,.01);
  for(let i=0;i<5;i++)b([teal,red,amber,sky,ivory][i],(i-2)*.065,.271,.097,.039,.034,.009);
  b(steel,0,.207,.046,.095,.012,.011);
  cyl(teal,.382,.209,.049,.01,.009,H);
  for(let i=-4;i<=4;i++)b(dark,i*.071,.614,-.052,.043,.055,.009);
}

export function makeDecor(id){
  const {group,b,rb,o,cyl,ring,rod,mesh}=kit();
  group.name=id;
  const feet=(x,z,h,r=.093)=>{for(const s of both)for(const t of both)b(oak2,s*x,h/2,t*z,r,h,r)};
  switch(id){
    case 'coffeeTable':{
      feet(.437,.194,.39,.067);
      rb(oak,0,.137,0,.949,.054,.445,.023);
      rb(oak2,0,.354,0,1.027,.068,.51,.033);
      rb(maple,0,.399,0,1.08,.073,.58,.036);
      rb(0xffe1aa,0,.435,0,1.026,.014,.527,.006);
      const zine=kit(group).sub(-.222,.458,.019,.246);
      zine.b(ivory,0,0,0,.325,.032,.403);
      zine.b(teal,0,.018,0,.332,.016,.412);
      zine.b(ivory,-.04,.028,-.141,.209,.007,.044);
      zine.b(amber,.019,.028,.041,.199,.007,.173);
      zine.b(ivory,.008,.033,.018,.047,.006,.124);
      cyl(ivory,.232,.453,-.037,.138,.027);
      cyl(red,.232,.53,-.037,.088,.14);
      cyl(oak2,.232,.602,-.037,.072,.008);
      ring(red,.321,.536,-.037,.047,.014,0);
      break;
    }
    case 'nightstand':{
      feet(.218,.202,.11,.075);
      rb(oak2,0,.301,0,.588,.423,.541,.041);
      for(let i=0;i<2;i++){
        rb(i?maple:oak,0,.204+.192*i,.246,.541,.181,.08,.026);
        cyl(amber,0,.211+.192*i,.306,.033,.051,H);
      }
      rb(maple,0,.54,0,.62,.081,.58,.031);
      cyl(0x125968,-.075,.603,-.061,.128,.047);
      o(teal,-.075,.693,-.061,.105,.126,.105);
      cyl(oak2,-.075,.834,-.061,.029,.189);
      mesh(new T.CylinderGeometry(.132,.211,.235,16),amber,-.075,.96,-.061);
      ring(ivory,-.075,.846,-.061,.208,.011);
      ring(ivory,-.075,1.076,-.061,.132,.01);
      o(ivory,-.075,1.076,-.061,.122,.031,.122);
      b(0x486798,.157,.618,.107,.172,.073,.23,.163);
      b(ivory,.157,.655,.107,.143,.011,.186,.163);
      break;
    }
    case 'loveseat':{
      feet(.755,.267,.218,.104);
      rb(0x923c53,0,.23,0,1.826,.209,.72,.083);
      rb(0xb03551,0,.566,-.284,1.77,.694,.18,.078);
      for(const s of both){
        rb(0xde4e5e,.809*s,.464,.016,.242,.493,.713,.107);
        rb(0xff8177,.341*s,.393,.06,.677,.216,.639,.096);
        rb(0xf96b68,.341*s,.701,-.18,.669,.523,.288,.117,0,0,-.145);
        rb(s===1?amber:ivory,.457*s,.662,.041,.336,.311,.141,.069,-.283*s,-.234*s,-.174);
        o(s===1?ivory:amber,.439*s,.662,.114,.031,.03,.018);
      }
      break;
    }
    case 'bbq':{
      for(const s of both){
        for(const t of both)rod(ink,[s*.252,.626,t*.178],[s*.363,.046,t*.279],.035);
        cyl(ink,-.363,.099,s*.281,.099,.074,H);cyl(steel,-.363,.099,s*.317,.043,.015,H);
        rb(maple,.513,.705,s*.139,.292,.057,.257,.024);
      }
      b(ink,0,.251,0,.628,.057,.467);
      o(0xad3439,0,.633,0,.427,.203,.417);
      cyl(red,0,.667,0,.425,.177,0,0,24);
      cyl(dark,0,.759,0,.412,.028,0,0,24);
      ring(ink,0,.767,0,.421,.032);
      for(let j=-3;j<=3;j++)b(steel,j*.099,.785,0,.018,.019,2*Math.sqrt(.4**2-(j*.099)**2));
      for(const s of both){
        o(0x8c4033,s*.148,.816,-.131,.126,.039,.115);
        for(let j=-1;j<=1;j++)b(0x552e29,s*.148+j*.05,.852,-.131,.015,.008,.148,.34);
        o(0xe46138,s*.132,.823,.123,.121,.046,.044,-.15);
        b(amber,s*.132,.868,.123,.151,.008,.015,-.15);
      }
      rod(ink,[-.39,.719,-.163],[-.604,.719,-.163],.026);
      rod(ink,[-.39,.719,.163],[-.604,.719,.163],.026);
      rod(oak2,[-.604,.719,-.19],[-.604,.719,.19],.042);
      for(const s of both)cyl(ink,s*.128,.66,.412,.046,.039,H);
      break;
    }
    case 'bookcase':{
      feet(.664,.171,.149);
      b(oak2,0,.895,-.207,1.59,1.538,.067);
      for(const s of both)b(oak,s*.776,.831,0,.08,1.52,.498);
      for(let j=0;j<4;j++)b(j===3?maple:oak,0,.144+.488*j,0,1.643,.086,.533);
      const colors=[teal,ivory,amber,0xff8272,0x717dda,pine];
      for(let j=0;j<3;j++)for(let i=0;i<11;i++){
        const x=(i-5)*.132,y=.19+j*.488,h=.279+((i*13+j*7)%6)*.025;
        if(j!==1||i<4||i>7){
          b(colors[(i+j*3+Math.floor(i/4))%6],x,y+h*.5,.042,.117,h,.291);
          b(0xffdeb2,x,y+.076,.19,.095,.026,.012);
        }
      }
      for(let i=0;i<3;i++)b([amber,teal,ivory][i],.071,.724+i*.091,.041,.383,.084,.296,i*.067);
      break;
    }
    case 'piano':{
      for(const s of both){
        b(oak2,s*.848,.58,0,.121,1.16,.73);
        b(ink,s*.854,.047,0,.178,.094,.79);
        rb(oak,s*.848,.663,.273,.142,.159,.222,.034);
        b(amber,s*.077,.081,.205,.079,.037,.226);
      }
      b(oak2,0,.577,-.121,1.694,1.077,.44);
      rb(oak,0,.944,.117,1.616,.369,.079,.035);
      b(0x502d31,0,.538,.197,1.66,.152,.38);
      for(let j=0;j<18;j++){
        const x=(j-8.5)*.086;
        b(ivory,x,.628,.258,.079,.065,.269);
        if(j<17&&![2,6].includes(j%7))b(dark,x+.043,.677,.204,.044,.071,.178);
      }
      b(amber,0,.771,.152,1.521,.026,.031);
      rb(0x69383b,0,1.167,-.078,1.915,.127,.687,.057);
      for(const s of both){
        b(ivory,s*.129,.966,.204,.25,.325,.026,0,0,-.279);
        for(let k=0;k<4;k++)b(ink,s*.129,.911+k*.045,.24-k*.013,.19,.009,.01);
      }
      break;
    }
    case 'monitor':screen(kit(group));break;
    case 'readingTable':{
      feet(.437,.213,.677,.087);
      rb(oak,0,.156,0,.932,.055,.434,.021);
      rb(oak2,0,.582,0,.967,.182,.502,.02);
      rb(0xffd794,0,.583,.248,.904,.134,.046,.018);
      rb(oak,0,.583,.279,.209,.028,.034,.013);
      rb(maple,0,.7,0,1.08,.1,.6,.035);
      break;
    }
    case 'desk':
    case 'workstation':{
      feet(.69,.268,.724);
      rb(oak2,0,.659,0,1.533,.122,.63,.034);
      rb(0xd58a4f,0,.747,0,1.65,.106,.76,.041);
      rb(oak,-.493,.488,0,.521,.44,.619,.031);
      for(let i=0;i<2;i++){
        rb(0xffd794,-.493,.386+.194*i,.309,.477,.172,.036,.016);
        rb(0x9e5136,-.493,.386+.194*i,.338,.167,.036,.04,.017);
      }
      if(id==='workstation')screen(kit(group).sub(.056,.8,-.106));
      break;
    }
    case 'pool':{
      for(const [i,c]of [0x158db2,0xf9b940,0xfffbdf,0x27cdd8].entries()){
        const g=new T.TorusGeometry(1,.116,8,34);
        mesh(g,c,0,.073+i*.121,0,1.337,.959,.699,0,0,H);
      }
      mesh(new T.CylinderGeometry(1,1,1,36),0x4be4fc,0,.242,0,1.296,.203,.929);
      for(const [x,z]of [[-.834,.215],[-.59,.476],[.46,-.382],[.241,.51]])o(0xbcf9fd,x,.351,z,.17,.008,.047);
      o(amber,.41,.415,.041,.19,.114,.142);o(amber,.316,.549,.041,.117,.116,.116);
      o(red,.209,.524,.048,.085,.045,.08);for(const s of both)o(ink,.266,.574,s*.094,.017,.017,.013);
      break;
    }
    case 'parasol':{
      cyl(ivory,0,.078,0,.296,.155);cyl(oak2,0,1,0,.043,1.98);
      for(let j=0;j<10;j++){
        const a=j*PI/5,c=j%2?0xfff1c3:0xf56347;
        mesh(new T.ConeGeometry(.799,.384,2,1,false,a,PI/5),c,0,1.792,0);
        o(c,sin(a+PI/10)*.742,1.584,cos(a+PI/10)*.742,.243,.104,.081,a+PI/10);
      }
      o(amber,0,1.998,0,.077,.095,.077);break;
    }
    case 'bench':{
      feet(.713,.232,.499,.121);
      for(let i=0;i<3;i++)rb(i===1?maple:oak,0,.493,.203*(i-1),1.766,.085,.186,.027);
      for(const s of both)b(oak2,s*.713,.775,-.284,.083,.665,.104,0,0,-.104);
      for(let j=0;j<2;j++){
        rb(maple,0,.813+j*.208,-.277,1.792,.177,.073,.028);
        for(const s of both)cyl(oak2,s*.712,.813+j*.208,-.239,.028,.019,H);
      }
      break;
    }
    case 'doghouse':{
      rb(oak,0,.348,0,.879,.688,1.092,.037);
      for(const s of both){
        b(red,s*.252,.863,0,.681,.123,1.243,0,-s*.686);
        b(ivory,s*.247,.862,.623,.681,.084,.049,0,-s*.686);
      }
      b(0xebaf69,0,.714,.03,.485,.485,1.068,0,PI/4);
      for(const [r,c,z]of [[.242,ivory,.571],[.191,ink,.592]]){
        b(c,0,.165,z,r*2,.33,.037);cyl(c,0,.329,z,r,.04,H);
      }
      b(amber,0,.748,.591,.243,.069,.04);
      for(const s of both)for(const u of both)o(amber,.112*s,.746+u*.033,.597,.037,.032,.031);
      break;
    }
    case 'sideboard':{
      feet(.626,.171,.154);
      rb(oak,0,.424,0,1.501,.641,.532,.047);
      b(maple,0,.756,0,1.537,.079,.559);
      for(const s of both){
        b(0xf2c089,s*.363,.418,.266,.688,.503,.024);
        cyl(oak2,s*.086,.418,.294,.047,.057,H);
      }
      for(let j=0;j<3;j++)b([red,ink,ivory][j],-.39,.831+j*.068,.024,.357,.058,.294,j*.22);
      o(teal,.36,.942,0,.142,.166,.142);cyl(pine,.36,1.072,0,.071,.142);
      for(let i=-1;i<=1;i++){
        rod(pine,[.36,1.103,0],[.36+i*.15,1.372-abs(i)*.09,.027],.012);
        o(i?ivory:amber,.36+i*.15,1.372-Math.abs(i)*.09,.027,.083,.074,.07);
      }
      break;
    }
    case 'tree':{
      cyl(oak2,0,.77,0,.181,1.532,0,0,9);
      for(const s of both)rod(oak,[0,.829,0],[s*.515,1.657,.08],.094);
      o(pine,0,1.774,0,.923,.734,.889);
      o(0x39ac67,-.416,2.061,.131,.614,.596,.677);
      o(0x5ebf63,.403,2.015,.091,.615,.56,.681);
      o(0x87ce59,.047,2.403,-.149,.745,.642,.723);
      for(const [x,y,z]of [[-.68,2.33,.64],[.5,2.39,.575],[.18,1.789,.846],[-.308,2.884,.208]]){
        o(0xff8847,x,y,z,.109,.12,.105);o(0x2d875c,x+.047,y+.102,z,.086,.029,.054,0,.39);
      }
      break;
    }
    case 'bush':{
      o(pine,0,.248,0,.522,.295,.501);o(0x4dbe72,.158,.391,.05,.384,.337,.431);
      o(0x72cf66,-.147,.483,-.04,.353,.329,.298);
      for(const [x,y,z]of [[-.27,.673,.213],[.191,.514,.43],[.37,.664,-.006]])o(0xffdc6c,x,y,z,.077,.07,.071);
      break;
    }
    case 'rug':{
      b(0x1b8d8f,0,.008,0,2.9,.016,1.9);b(ivory,0,.016,0,2.69,.013,1.697);
      b(teal,0,.023,0,2.57,.01,1.589);
      for(let j=-1;j<=1;j++)b(0x8eedce,j*.751,.031,0,.492,.008,.492,.785);
      break;
    }
    default:throw new RangeError('Unknown home decoration: '+id);
  }
  const extents=new T.Box3().setFromObject(group,true),pivot=extents.getCenter(new T.Vector3());
  pivot.y=extents.min.y;
  for(const m of group.children)m.position.sub(pivot);
  group.updateMatrixWorld(true);return group;
}
