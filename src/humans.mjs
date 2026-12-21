// Human chibi variants. One local mesh set per joint, with no external assets.
// Positive Z faces the camera. The shared crew armature supplies every pose.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const V=(...p)=>new T.Vector3(...p), TAU=2*Math.PI;
const fabric=new Map();
function add(parent,geometry,color,x=0,y=0,z=0){
  if(!fabric.has(color))fabric.set(color,new T.MeshBasicMaterial({color}));
  const obj=new T.Mesh(geometry,fabric.get(color));
  parent.add(obj);obj.position.set(x,y,z);
  return obj;
}
function oval(parent,c,x,y,z,a,b,d,segments=12,rings=8){
  return add(parent,new T.SphereGeometry(1,segments,rings).scale(a,b,d),c,x,y,z);
}
function box(parent,c,x,y,z,a,b,d,r=.022){
  return add(parent,new RoundedBoxGeometry(a,b,d,1,Math.min(a*.484,b*.484,d*.484,r)),c,x,y,z);
}
function cuff(parent,c,y,a,b,h,depth=1){
  return add(parent,new T.CylinderGeometry(a,b,h,14).scale(1,1,depth),c,0,y,0);
}
// Hand-shaped loops become tapered locks, with a separate profile for every curl.
function strand(parent,c,points,radial=8,steps=14,aspect=[1,1,1]){
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>V(x,y,z)));
  const frames=path.computeFrenetFrames(steps,false),vertices=[],indexes=[];
  for(let i=0;i<=steps;i++){
    const q=i/steps,ctr=path.getPointAt(q),t=q*(points.length-1),j=Math.min(points.length-2,Math.floor(t));
    const w=points[j][3]*(1-t+j)+points[j+1][3]*(t-j);
    for(let k=0;k<radial;k++){
      const a=k/radial*TAU,n=frames.normals[i],b=frames.binormals[i];
      const p=n.clone().multiplyScalar(w*Math.cos(a)).addScaledVector(b,w*Math.sin(a));
      vertices.push(ctr.x+p.x*aspect[0],ctr.y+p.y*aspect[1],ctr.z+p.z*aspect[2]);
      if(i){
        const u=(i-1)*radial+k,v=(i-1)*radial+(k+1)%radial;
        indexes.push(u,v,u+radial,v,v+radial,u+radial);
      }
    }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geom.setIndex(indexes);geom.computeVertexNormals();
  return add(parent,geom,c);
}
function wire(parent,c,points,radius,n=8){
  const curve=new T.CatmullRomCurve3(points.map(v=>V(...v)));
  add(parent,new T.TubeGeometry(curve,n,radius,6,false),c);
}
function face(B,cfg){
  const red=cfg.id==='ppa',skin=cfg.fur;
  const head=new T.Group();B.Head.add(head);
  // The two silhouettes differ slightly in height and width above the same neck.
  head.position.set(0,red?.018:.064,-.012);
  head.rotation.x=-.109;
  head.scale.set(red?.946:1,red?.966:1,.974);
  const deep=red?0x521c2c:0x201d20,base=red?0x832c40:0x393235,
        mid=red?0x9a3548:0x453d3b,shine=red?0xc85665:0x625752,
        dark=red?0x6b2236:0x2c2729;
  const ink=0x251b1b, lip=red?0xb45043:0xa0442f, frame=0x2b2224;
  const skinShade=red?0xea9980:0xdb855a;
  const rows=[[.005,.008,.015],[.026,.132,.145],[.069,.233,.247],[.147,.338,.336],
    [.241,.419,.395],[.334,.457,.424],[.443,.471,.437],[.562,.472,.426],
    [.676,.432,.39],[.79,.337,.303],[.858,.207,.191],[.888,.007,.007]];
  const zAt=(x,y)=>{
    const j=Math.max(0,rows.findIndex(r=>r[0]>y)-1),a=rows[j],b=rows[j+1],t=(y-a[0])/(b[0]-a[0]);
    const rx=a[1]+t*(b[1]-a[1]),rz=a[2]+t*(b[2]-a[2]);
    return rz*Math.max(.001,1-Math.abs(x/rx)**2.38)**(1/2.38);
  };
  const pos=[],ind=[],N=32;
  const pow=t=>Math.sign(t)*Math.abs(t)**(2/2.38);
  for(const [j,[y,rx,rz]] of rows.entries())for(let i=0;i<N;i++){
    const q=TAU*i/N;
    pos.push(rx*pow(Math.sin(q)),y,rz*pow(Math.cos(q)));
    if(j){
      const a=(j-1)*N+i,b=(j-1)*N+(i+1)%N;
      ind.push(a,b,a+N,b,b+N,a+N);
    }
  }
  const faceMesh=new T.BufferGeometry();
  faceMesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  faceMesh.setIndex(ind);faceMesh.computeVertexNormals();add(head,faceMesh,skin);
  // The back shell stays behind the ears. The silhouette comes from the curled locks.
  oval(head,deep,0,.525,-.134,.536,.45,.421,24,15);
  oval(head,dark,0,.741,-.096,.535,.281,.435,24,14);
  if(red)oval(head,dark,0,.341,-.235,.575,.553,.324,20,15);

  for(const s of [-1,1]){
    const sweep=(c,rows,radial=8,n=14,aspect=[1,1,.86])=>
      strand(head,c,rows.map(([x,y,z,w])=>[s*x,y,z,w]),radial,n,aspect);
    // Ears and a raised rim, leaving space between the cheek and hair.
    oval(head,skin,s*.444,.281,.033,.109,.125,.095,14,10);
    oval(head,skinShade,s*.482,.291,.099,.053,.065,.031).rotation.y=s*.39;
    oval(head,skin,s*.469,.257,.120,.032,.036,.018);
    // Silhouette locks on the far side of the crown.
    for(let j=0;j<3;j++){
      const a=.42+j*.464,dx=Math.sin(a),dz=-Math.cos(a);
      const back=(x,y,w,bend=0)=>[dx*x+bend,y,dz*x-.04,w];
      const pts=[back(.023,.973,.043),back(.245,.921,.126),back(.438,.779,.141),
        back(.486,.552,.128),back(.452,.391,.112,-.024)];
      if(red)pts.push(back(.487,.209,.118,.032),back(.447,.064,.097,-.037),
        back(.491,-.089,.082,.012),back(.42,-.197+j*.015,.032,-.015),back(.407,-.17,.003,-.058));
      else pts.push(back(.368,.207,.067),back(.302,.149,.006,-.043));
      sweep(j%2?base:dark,pts,9,red?24:16);
    }
    if(red){
      sweep(base,[[.065,.899,-.221,.034],[.144,.703,-.423,.107],[.175,.449,-.492,.1],
        [.105,.209,-.508,.09],[.183,.038,-.433,.094],[.142,-.101,-.338,.071],
        [.203,-.165,-.286,.006]],9,22);
      sweep(dark,[[.42,.238,-.074,.096],[.436,.093,-.025,.147],[.404,-.053,-.058,.134],
        [.474,-.176,-.035,.054],[.503,-.149,-.036,.003]],9,19);
      sweep(dark,[[.194,.862,-.097,.083],[.402,.735,-.108,.134],[.552,.533,-.132,.134],
        [.607,.351,-.091,.128],[.517,.199,-.06,.089],[.59,.012,-.091,.128],
        [.529,-.157,-.126,.079],[.432,-.228,-.124,.005]],10,27);
      sweep(base,[[.366,.81,.029,.076],[.508,.649,.02,.097],[.592,.469,.024,.08],
        [.648,.354,.048,.081],[.564,.198,.029,.096],[.617,.039,.011,.077],
        [.579,-.069,-.059,.071],[.682,-.098,-.081,.01]],9,25);
      sweep(mid,[[.422,.621,.245,.068],[.514,.481,.198,.107],[.608,.381,.138,.082],
        [.567,.242,.125,.057],[.511,.135,.091,.061],[.576,.018,.064,.059],
        [.53,-.108,.032,.057],[.459,-.148,.031,.003]],9,24);
      sweep(base,[[.478,.53,.141,.03],[.598,.451,.128,.042],[.725,.265,.064,.021],
        [.661,.116,.038,.027],[.727,.034,.005,.021],[.663,-.022,-.028,.004]],6,20);
      sweep(mid,[[.368,.806,.026,.01],[.52,.763,.109,.025],[.557,.604,.164,.019],
        [.657,.481,.139,.033],[.705,.52,.141,.005]],6,16);
      sweep(shine,[[.572,.414,.218,.002],[.598,.374,.212,.011],[.578,.306,.189,.002]],5,8);
    }else{
      sweep(deep,[[.261,.872,-.092,.095],[.458,.728,-.082,.135],[.515,.531,-.069,.113],
        [.489,.393,-.068,.067],[.452,.28,-.099,.001]],9,16);
      sweep(dark,[[.396,.754,.201,.09],[.487,.618,.158,.091],[.446,.464,.176,.074],
        [.434,.317,.169,.005]],9,14);
      sweep(mid,[[.313,.887,.142,.016],[.49,.827,.166,.023],[.549,.672,.122,.018],
        [.609,.605,.064,.017],[.62,.638,.07,.002]],6,14);
    }
    // Inward part and swept curtain bangs, asymmetry gives the hair a natural break.
    const d=s<0?.023:0;
    sweep(base,[[.009,.943,-.101,.048],[.163,.961,-.08,.091],[.343,.892,-.048,.121],
      [.47,.77,.017,.13],[.523,.62,.104,.105],[.586,.526,.082,.046],
      [.615,.564,.043,.003]],10,20);
    sweep(mid,[[.018,.935,.052,.047],[.129,.947,.174,.103],[.307,.854,.272,.13],
      [.399,.702,.299,.121],[.461,.586,.271,.095],[.563,.54,.151,.067],
      [.627,.593,.095,.002]],10,22);
    sweep(dark,[[.018,.764,.311,.024],[.118,.793,.355,.07],[.242,.718,.4,.078],
      [.278,.584+d,.391,.064],[.376,.511+d,.325,.069],[.47,.554,.273,.002]],9,18);
    sweep(base,[[.007,.766,.302,.02],[.084,.859,.329,.079],[.216,.819,.391,.101],
      [.282,.689,.419,.087],[.326,.574+d,.405,.076],[.429,.529+d,.323,.066],
      [.512,.568,.269,.003]],10,22);
    sweep(mid,[[.007,.769,.333,.008],[.068,.834,.37,.046],[.184,.791,.447,.055],
      [.241,.691,.467,.047],[.277,.598+d,.438,.026],[.347,.549+d,.409,.004]],8,17);
    sweep(shine,[[.142,.83,.479,.002],[.191,.786,.5,.013],[.226,.742,.508,.003]],6,7);
    sweep(shine,[[.328,.825,.386,.002],[.376,.768,.405,.018],[.399,.723,.41,.003]],6,7);
    sweep(mid,[[.003,.927,.018,.007],[.051,.983,-.018,.035],[.165,1.024,-.038,.036],[.243,.988,-.065,.006]],7,12);
    if(red&&s<0)sweep(base,[[.174,.745,.427,.033],[.179,.638,.441,.032],[.148,.56,.427,.018],[.108,.557,.409,.003]],7,12);
  }
  // Eyes and brows are aligned with the curved face. Glasses have open lenses.
  for(const s of [-1,1]){
    const x=.189*s,y=.363,z=zAt(x,y);
    const eye=new T.Group();head.add(eye);eye.position.set(x,y,z+.002);eye.rotation.y=s*.293;
    oval(eye,0xfff9ed,0,0,0,.106,.104,.038,18,12);
    oval(eye,ink,-s*.005,.002,.032,.075,.098,.025,16,12);
    oval(eye,0x56332a,-s*.005,-.019,.041,.068,.075,.021,16,10);
    oval(eye,0x2b1e21,-s*.006,.009,.047,.057,.076,.019,14,10);
    oval(eye,0x945a41,-s*.004,-.067,.057,.036,.016,.005,12,6);
    oval(eye,0xfffefa,-.029,.041,.062,.022,.024,.012,10,7);
    oval(eye,0xffe4c6,.025,-.026,.065,.009,.009,.006,8,6);
    strand(eye,ink,[[-s*.105,.053,.017,.008],[-s*.055,.096,.035,.017],[s*.017,.1,.036,.021],
      [s*.083,.072,.025,.02],[s*.118,.018,.002,.008]],7,12);
    if(red)strand(eye,ink,[[s*.067,.079,.028,.012],[s*.113,.057,.007,.015],[s*.148,.074,-.009,.001]],6,7);
    const browY=(red?.558:.55)+(s<0?.007:0);
    strand(head,red?deep:0x322525,[[s*.083,browY-.019,zAt(.083,browY)+.006,.012],
      [s*.138,browY,zAt(.138,browY)+.005,red?.021:.027],[s*.198,browY-.008,zAt(.198,browY)+.01,.019],
      [s*.237,browY-.029,zAt(.237,browY-.025)+.007,.003]],7,11);
    oval(head,red?0xffab97:0xfa9971,s*.282,.247,zAt(.282,.247)+.002,.073,.036,.012).rotation.set(.291,s*.588,0,'YXZ');
    for(let j=-1;j<=1;j++){
      const xx=s*(.277+j*.03);
      oval(head,red?0xf68077:0xea795a,xx,.247,zAt(xx,.247)+.015,.007,.019,.007,7,5).rotation.z=-.13;
    }
    if(red){
      const lens=new T.Mesh(new T.TorusGeometry(.154,.0125,7,40),fabric.get(ink));
      lens.position.set(s*.201,.354,.472);lens.scale.y=.939;lens.rotation.y=s*.236;head.add(lens);
      wire(head,frame,[[s*.347,.389,.44],[s*.411,.399,.34],[s*.48,.372,.158],[s*.481,.337,.01]],.012,9);
      oval(head,frame,s*.356,.393,.428,.024,.02,.023,8,6);
      oval(head,0xe4ae74,s*.365,.395,.443,.008,.009,.009,8,5);
      wire(head,0xfffbe4,[[s*.26,.464,.474],[s*.295,.439,.466]],.004,3);
    }
  }
  if(red)wire(head,frame,[[-.06,.379,.504],[0,.401,.507],[.06,.379,.504]],.0125,9);
  oval(head,skinShade,0,.267,.414,.022,.019,.022);
  oval(head,skin,0,.273,.415,.021,.016,.021);
  strand(head,lip,[[-.087,.197,zAt(.087,.197)+.006,.009],[-.051,.171,zAt(.051,.171)+.007,.011],
    [0,.165,zAt(0,.165)+.007,.012],[.05,.17,zAt(.05,.17)+.007,.011],[.088,.197,zAt(.088,.197)+.006,.008]],7,14);
}

export function dressHuman(B,cfg){
  const p=cfg.id==='ppa',skin=cfg.fur,jacket=cfg.suit,pants=p?0x39343e:0x526b8a,
        light=cfg.trim,seam=p?0x55789e:0x706668,stitch=p?0x857574:0x8ca1b6,
        black=0x2f2830,white=0xfff5df,sole=0xffefdc,brass=0xd79f54,rose=0xfa89ad;
  const {Chest:C,Hips:H,Tail}=B;
  // Hip bones are unchanged. The rear belt loop uses the small accessory joint.
  box(H,pants,0,.029,0,.573,.234,.404,.091);
  box(H,black,0,.131,0,.57,.075,.422,.03);
  box(H,p?0xb6a092:0x786f69,0,.132,.213,.107,.06,.018,.008);
  box(H,black,0,.133,.223,.057,.03,.011,.004);
  box(Tail,p?0xb9784c:0x986140,0,.115,-.002,.107,.055,.017,.005);
  box(C,cfg.shirt,0,.155,0,.501,.437,.409,.095);
  box(C,jacket,0,.15,-.121,.61,.52,.247,.099);
  box(C,seam,0,.218,-.247,.478,.013,.009,.004);
  cuff(C,skin,.469,.154,.135,.343,.969);
  if(p){
    for(let j=0;j<4;j++)box(C,0x41373b,0,.006+j*.086,.205,.292,.039,.012,.005);
    wire(C,0xc3a27c,[[-.118,.343,.176],[-.063,.304,.207],[0,.297,.213],[.064,.305,.207],[.119,.344,.176]],.009);
  }else{
    box(C,0x302a2a,0,.236,.211,.062,.162,.015,.006);
    for(const y of [.19,.262])oval(C,0xf5d5af,0,y,.224,.013,.013,.009,8,5);
  }
  for(const s of [-1,1]){
    const t=s>0?'L':'R',a=B['Arm_'+t],e=B['Forearm_'+t],h=B['Hand_'+t],
      leg=B['Thigh_'+t],knee=B['Shin_'+t],foot=B['Foot_'+t];
    // Open jackets with turned lapels and contrasting pocket details.
    box(C,jacket,s*.216,.141,.028,.181,.527,.439,.071);
    box(C,seam,s*.127,.125,.225,.014,.482,.043,.006).rotation.z=-s*.057;
    box(C,light,s*.149,.122,.239,.027,.469,.023,.008).rotation.z=-s*.057;
    box(C,light,s*.222,-.079,.228,.15,.054,.027,.009);
    box(C,jacket,s*.202,.336,.168,.186,.199,.117,.034).rotation.z=s*.42;
    box(C,light,s*.179,.323,.214,.124,.181,.078,.027).rotation.z=s*.526;
    if(p){
      box(C,seam,s*.225,.171,.247,.112,.12,.018,.01);
      box(C,jacket,s*.225,.174,.257,.102,.109,.013,.006);
      box(C,light,s*.225,.198,.267,.119,.047,.019,.009);
      oval(C,brass,s*.225,.19,.28,.016,.016,.008,8,5);
      for(let j=0;j<4;j++)oval(C,brass,s*(.141+j*.006),-.062+j*.094,.26,.01,.011,.008,8,5);
    }else{
      box(C,0x2c2729,s*.067,.318,.192,.095,.102,.052,.013).rotation.z=s*.52;
      box(C,seam,s*.245,.042,.244,.017,.115,.012,.005).rotation.z=-s*.46;
    }
    oval(a,jacket,0,-.051,0,.143,.147,.146);
    cuff(a,jacket,-.166,.142,.123,.255,1.035);
    oval(e,jacket,0,.012,0,.125,.132,.126);
    cuff(e,jacket,-.095,.124,.135,.203);
    cuff(e,seam,-.166,.136,.137,.019);
    cuff(e,light,-.199,.145,.139,.072);
    cuff(e,seam,-.241,.122,.121,.016);
    cuff(e,skin,-.269,.094,.093,.081);
    oval(h,skin,0,-.055,.017,.109,.138,.116);
    oval(h,skin,-s*.068,-.051,.102,.057,.076,.052);
    // High-rise trousers, outside seams, stitched cuffs.
    box(leg,pants,0,-.118,0,.301,.346,.335,.088);
    oval(knee,pants,0,.007,0,.15,.122,.164);
    box(knee,pants,0,-.049,0,.303,p?.234:.197,.33,.069);
    box(knee,pants,0,p?-.154:-.123,0,.309,.07,.338,.032);
    box(knee,stitch,0,p?-.157:-.133,.165,.261,.011,.01,.004);
    for(const [joint,y,height]of [[leg,-.131,.207],[knee,-.081,.153]]){
      box(joint,stitch,s*.113,y,.156,.01,height,.011,.004);
    }
    if(!p)cuff(knee,white,-.22,.116,.106,.123,1.09);
    if(p){
      box(foot,black,0,-.004,.058,.297,.22,.43,.076);
      box(foot,sole,0,-.109,.058,.304,.068,.452,.029);
      box(foot,0xe6cbac,0,-.073,.059,.301,.02,.441,.009);
      box(foot,sole,0,-.022,.204,.285,.137,.17,.057);
      for(let j=0;j<2;j++)box(foot,white,0,.101-j*.021,.183+j*.05,.17,.023,.026,.011);
    }else{
      box(foot,0xd7527b,0,-.119,.061,.306,.049,.45,.023);
      box(foot,rose,0,-.08,.062,.311,.064,.453,.028);
      box(foot,white,0,-.002,.06,.253,.16,.401,.066);
      box(foot,0xbe426c,0,.004,.16,.297,.197,.164,.069);
      box(foot,rose,0,.018,.157,.303,.199,.148,.068);
      box(foot,0xffb5c5,0,.114,.157,.209,.012,.039,.006);
    }
  }
  face(B,cfg);
}
