import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Original courier mascots. +Z is the front. All vertices end in bone-local
// coordinates so the same artwork works with rigid bones or a skinned atlas.
const ink = 0x18263c, cream = 0xffedcb, white = 0xfffcf2;
const mat = new Map();
const signed = (x,p) => Math.sign(x)*Math.pow(Math.abs(x),p);
const V = (...xyz) => new T.Vector3(...xyz);

// Smooth stacked superellipses can taper, bend and shift off centre.
// A row gives y, x-radius, z-radius and optional centre x, z.
function shell(rows, p=1, segments=24){
  const pos=[], index=[], rings=[];
  for(const [y,w,d,x=0,z=0] of rows){
    const ring=[];
    for(let i=0;i<(w===0?1:segments);i++){
      const a=i*Math.PI*2/segments;
      ring.push(pos.length/3);
      pos.push(x+w*signed(Math.sin(a),p),y,z+d*signed(Math.cos(a),p));
    }
    const last=rings.at(-1);
    if(last) for(let i=0;i<segments;i++){
      const j=(i+1)%segments;
      const a=last[i%last.length],b=last[j%last.length],
            c=ring[i%ring.length],d=ring[j%ring.length];
      if(a!==b)index.push(a,b,c);
      if(c!==d)index.push(b,d,c);
    }
    rings.push(ring);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function front(rows,p,x,y){
  let top=rows.findIndex(r=>r[0]>y);
  if(top===-1)top=rows.length-1;
  const a=rows[Math.max(top-1,0)],b=rows[top];
  const f=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0]||1)));
  const lerp=i=>(a[i]||0)*(1-f)+(b[i]||0)*f;
  return lerp(4)+lerp(2)*Math.pow(Math.max(0,1-Math.pow(Math.abs((x-lerp(3))/lerp(1)),2/p)),p/2);
}

export function addHead(head,tail,id) {
  if(!['fox','bunny','bear','bot'].includes(id))throw new Error('Unknown courier '+id);
  const tilt=new T.Matrix4().makeTranslation(0,.41,0)
    .multiply(new T.Matrix4().makeRotationX(id==='bot'?-.21:-.235))
    .multiply(new T.Matrix4().makeTranslation(0,-.41,0));
  let bone=head;
  function part(name,color,g,at=[0,0,0],r=[0,0,0]){
    if(!mat.has(color))mat.set(color,new T.MeshStandardMaterial({color,roughness:.75}));
    const local=new T.Matrix4().makeRotationFromEuler(new T.Euler(...r,'YXZ'));
    local.setPosition(...at);
    if(bone===head)local.premultiply(tilt);
    g.applyMatrix4(local);
    const mesh=new T.Mesh(g,mat.get(color));
    mesh.name=id+'_'+name;
    bone.add(mesh);
  }
  function oval(name,color,at,radii,rot,n=14,m=10){
    part(name,color,new T.SphereGeometry(1,n,m).scale(...radii),at,rot);
  }
  function soft(name,color,at,dims,rad,rot){
    part(name,color,new RoundedBoxGeometry(...dims,rad>.09?3:1,rad),at,rot);
  }
  function line(name,color,points,r,n=8){
    const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)));
    part(name,color,new T.TubeGeometry(curve,n,r,6,false));
    for(const k of [0,points.length-1])
      oval(name,color,points[k],[r,r,r],undefined,6,4);
  }
  function pin(x,y,z,c,f,scale=1){
    // Shipping arrow enamel pin.
    oval('patch',c,[x,y,z],[.085*scale,.084*scale,.017],undefined,16,8);
    for(const s of [-1,1])
      soft('patch_arrow',f,[x+s*.021*scale,y+.008*scale,z+.016],
        [.075*scale,.023*scale,.018],.006,[0,0,-s*.74]);
    soft('patch_arrow',f,[x,y-.013*scale,z+.016],[.024*scale,.06*scale,.02],.005);
  }
  if(id==='bot'){
    // Soft-shell delivery droid, with a projecting glass display and status lights.
    const mint=0x61d8c3, dark=0x173b53, pale=0xaff8df, teal=0x298d93, gold=0xffba35;
    soft('back_shell',teal,[0,.413,-.108],[1.038,.796,.685],.245);
    soft('head_shell',mint,[0,.439,-.003],[1.058,.805,.752],.24);
    soft('bezel',0xd4ffef,[0,.418,.283],[.966,.666,.281],.14);
    soft('gasket',teal,[0,.412,.315],[.939,.636,.253],.126);
    soft('screen',0x112840,[0,.41,.336],[.907,.603,.243],.121);
    for(const s of [-1,1]){
      const x=.203*s;
      soft('pixel_eye',0x52ebd1,[x,.446,.46],[.10,.174,.035],.017);
      soft('eye_light',0xb6ffe8,[x,.468,.476],[.066,.116,.013],.006);
      soft('glint',white,[x-.011,.502,.483],[.039,.034,.01],.004);
      for(let j=-1;j<=1;j++){
        soft('warm_led',0xff997c,[s*.308+j*.027,.339,.456],[.015,.046,.012],.005,[0,0,-.27]);
      }
      soft('ear_cushion',dark,[s*.501,.407,-.006],[.134,.442,.459],.067);
      soft('ear_shell',0x287887,[s*.559,.407,-.006],[.094,.37,.38],.047);
      oval('ear_button',gold,[s*.6,.411,.006],[.033,.131,.131],undefined,14,8);
      oval('ear_centre',cream,[s*.622,.411,.006],[.021,.078,.078],undefined,12,8);
      soft('headset',dark,[s*.489,.624,-.051],[.116,.288,.155],.047,[0,0,s*.32]);
    }
    line('smile',0x8effdf,[[-.084,.354,.46],[-.051,.324,.46],[.006,.311,.46],[.056,.324,.46],[.086,.354,.46]],.014);
    soft('display_reflection',0x28516a,[-.222,.646,.45],[.178,.015,.012],.005);
    soft('display_reflection',0x28516a,[-.094,.646,.45],[.03,.015,.012],.005);
    soft('headloop',dark,[0,.810,-.051],[.746,.096,.155],.042);
    for(const s of [-1,1]){
      soft('headloop_joint',dark,[s*.394,.768,-.051],[.199,.105,.155],.042,[0,0,-s*.65]);
    }
    soft('aerial_socket',teal,[0,.864,-.051],[.225,.094,.197],.04);
    line('aerial',dark,[[0,.88,-.051],[.031,1,-.051],[.081,1.094,-.051]],.024,5);
    oval('signal',gold,[.084,1.11,-.051],[.098,.098,.098]);
    oval('signal_light',cream,[.06,1.157,.027],[.023,.023,.012],undefined,8,6);
    for(let i=-1;i<=1;i++)soft('cooling_vent',dark,[i*.123,.463,-.45],[.052,.204,.022],.01);
    bone=tail;
    soft('battery',dark,[0,.061,-.073],[.31,.27,.172],.055);
    soft('battery_lip',mint,[0,.061,-.158],[.257,.17,.031],.015);
    soft('battery_display',dark,[0,.061,-.174],[.224,.132,.02],.01);
    for(let i=-1;i<=1;i++)soft('charge',i===1?gold:pale,[i*.066,.061,-.187],[.046,.078,.011],.005);
    return;
  }
  const fox=id==='fox', rabbit=id==='bunny', bear=id==='bear';
  const fur=fox?0xf47a2c:rabbit?0xfff1d8:0x915335;
  const accent=fox?0x305cc9:rabbit?0xff812d:0xffc639;
  const faceRows=[
    [-.003,0,0],[.011,.165,.138],[.051,.317,.272],[.129,.439,.368],
    [.232,fox?.526:.504,.426],[.337,fox?.554:.534,.458],
    [.453,fox?.536:.54,.47],[.565,fox?.497:.518,.452],
    [.669,fox?.435:.459,.404],[.75,.353,.326],[.809,.222,.208],[.842,0,0]
  ];
  const p=fox?.835:.84;
  const zface=(x,y)=>front(faceRows,p,x,y);
  const surface=(x,y)=>{
    const nx=(zface(x-.006,y)-zface(x+.006,y))/.012;
    const ny=(zface(x,y-.006)-zface(x,y+.006))/.012;
    return [-Math.atan2(ny,Math.hypot(1,nx)),Math.atan2(nx,1),0];
  };
  function sticker(name,col,x,y,radii,depth=0,slant=0,n=14,m=9){
    const r=surface(x,y);
    r[2]=slant;
    oval(name,col,[x,y,zface(x,y)+depth],radii,r,n,m);
  }
  part('face',fur,shell(faceRows,p,28));
  for(const s of [-1,1]){
    if(fox){
      // Tall pointed ears, a light fleece surround and a darker top.
      const ear=(name,c,rows)=>part(name,c,shell(rows.map(([y,w,d,x,z])=>[y,w,d,s*x,z]),.93,14));
      ear('ear',0xe86622,[
        [.531,0,0,.293,-.048],[.639,.187,.126,.303,-.056],
        [.749,.176,.116,.328,-.06],[.865,.146,.096,.364,-.068],
        [1.034,.089,.064,.413,-.078],[1.172,.029,.035,.444,-.089],[1.197,0,0,.444,-.089]]);
      ear('ear_tip',0x6a3729,[
        [1.044,0,0,.414,-.079],[1.052,.088,.064,.417,-.078],
        [1.137,.053,.049,.438,-.084],[1.197,.029,.029,.446,-.09],[1.215,0,0,.445,-.09]]);
      ear('ear_lining',cream,[
        [.713,0,0,.342,.028],[.752,.124,.047,.346,.031],[.832,.107,.046,.368,.019],
        [.986,.053,.033,.41,-.007],[1.115,0,0,.438,-.027]]);
      ear('ear_inset',0xe08a6e,[
        [.759,0,0,.366,.073],[.807,.072,.026,.369,.055],[.931,.043,.023,.401,.031],[1.049,0,0,.424,.004]]);
      oval('ruff',0xffdcaa,[s*.417,.237,.11],[.16,.103,.18],[0,0,s*.36],12,8);
      oval('ruff',cream,[s*.368,.163,.143],[.151,.09,.142],[0,0,s*.32],12,8);
    }else if(rabbit){
      oval('ear',fur,[s*.257,.902,-.058],[.146,.454,.108],[.02,s*.15,-s*(s===1?.225:.127)],18,14);
      oval('inner_ear',0xffb39a,[s*.263,.946,-.002],[.094,.342,.065],[.02,s*.15,-s*(s===1?.225:.127)],14,12);
      oval('ear_light',0xffd7bb,[s*.281,1.004,.027],[.044,.234,.041],[.02,s*.15,-s*(s===1?.225:.127)],12,8);
    }else{
      oval('ear',0x704029,[s*.438,.724,-.044],[.181,.191,.123],[.04,s*.34,0],18,12);
      oval('ear_inset',0xd9885b,[s*.45,.74,.024],[.116,.127,.068],[.04,s*.34,0],14,10);
    }
  }
  // Bead eyes, catchlights and curved brows follow the actual face profile.
  for(const s of [-1,1]){
    const x=s*(rabbit?.207:.225),y=bear?.453:.462;
    const ew=fox?.063:rabbit?.066:.055,eh=fox?.089:rabbit?.095:.073;
    sticker('eye',ink,x,y,[ew,eh,.032],.003,0,16,12);
    sticker('iris',0x365273,x+s*.004,y-eh*.56,[ew*.52,.017,.008],.029,0,9,6);
    sticker('eye_shine',white,x-.015,y+.031,[.019,.021,.012],.032,0,10,7);
    sticker('spark',0xe4f9ff,x+.021,y-.008,[.008,.008,.007],.034,0,8,5);
    const brow=[];
    for(const [dx,dy] of [[-.054,0],[0,.017],[.052,.003]]){
      const bx=x+s*dx,by=y+eh+(rabbit?.023:.047)+dy+(s===-1?.009:0);
      brow.push([bx,by,zface(bx,by)+.003]);
    }
    line('brow',rabbit?0xad6750:fox?0x7a3423:0x492a23,brow,bear?.018:.013,6);
    sticker('blush',rabbit?0xff9c8d:fox?0xf15337:0xde7357,s*.344,.342,[.075,.036,.014],.002,0,12,8);
  }
  const muzzle=fox?0xffefd3:rabbit?0xfffcf1:0xf7c284;
  if(bear){
    oval('snout',muzzle,[0,.28,.402],[.25,.159,.15],undefined,20,12);
  }else{
    for(const s of [-1,1]){
      oval('cheek',muzzle,[s*.102,.244,.399],[fox?.178:.149,.125,.122],[0,s*.16,s*.165],16,12);
    }
    oval('snout',muzzle,[0,.257,.425],[.135,.118,.116],undefined,16,10);
  }
  const sn= bear?.553:.539;
  if(rabbit)soft('tooth',white,[0,.195,.515],[.073,.067,.028],.012);
  line('lip',ink,[[0,.298,sn],[0,.266,sn+.003],[0,.245,sn+.001]],.011,4);
  for(const s of [-1,1]){
    line('smile',ink,[[0,.248,sn],[s*.041,.226,sn-.005],[s*.075,.228,sn-.013],[s*.104,.25,sn-.019]],.011,7);
    if(fox||bear){
      const zx=bear?.525:.51;
      oval('freckle',bear?0xaa6339:0xc5774a,[s*.143,.289,zx],[.01,.01,.009],undefined,7,5);
      oval('freckle',bear?0xaa6339:0xc5774a,[s*.169,.264,zx-.009],[.009,.009,.008],undefined,7,5);
    }
  }
  const w=fox?.084:rabbit?.062:.103;
  part('nose',rabbit?0xd75c62:ink,shell([
    [.276,0,0,0,sn],[.293,.51*w,.036,0,sn],[.328,w,.05,0,sn-.003],
    [.35,.97*w,.044,0,sn-.006],[.366,.67*w,.026,0,sn-.007],[.371,0,0,0,sn-.008]
  ],.86,14));
  oval('nose_glint',rabbit?0xffad9a:0x526782,[-.016,.347,sn+.04],[.022,.009,.006],[-.16,0,.08],8,5);
  if(fox){
    part('cap',accent,shell([
      [.648,0,0,0,.045],[.671,.455,.422,0,.045],[.698,.455,.427,0,.045],
      [.754,.422,.398,0,.044],[.823,.329,.316,0,.042],[.884,.207,.189,0,.034],[.916,0,0,0,.028]
    ],.91,24));
    oval('visor_trim',0x204092,[0,.676,.388],[.379,.035,.196],[-.03,0,0],22,8);
    oval('visor',0x417af4,[0,.694,.391],[.38,.036,.196],[-.03,0,0],22,8);
    oval('cap_button',0xffb642,[0,.923,.034],[.054,.028,.054],undefined,12,6);
    pin(0,.796,.432,cream,0x2854bc,.88);
  }else if(rabbit){
    part('headband',accent,shell([
      [.609,0,0],[.629,.5,.443],[.651,.493,.44],[.737,.426,.391],[.75,.41,.353],[.751,0,0]
    ],.84,24));
    oval('visor_edge',0xce471c,[0,.652,.367],[.398,.034,.201],undefined,22,8);
    oval('visor',accent,[0,.673,.367],[.402,.033,.207],undefined,22,8);
    oval('tuft',fur,[-.026,.778,.153],[.067,.13,.082],[-.14,-.05,.47],12,8);
    oval('tuft',fur,[.062,.778,.163],[.055,.103,.074],[-.12,.02,-.49],12,8);
    pin(0,.742,.392,0x177f84,white,.69);
  }else{
    part('helmet',accent,shell([
      [.649,0,0],[.687,.515,.467],[.726,.508,.467],[.792,.469,.429],
      [.861,.392,.376],[.921,.279,.269],[.951,.155,.156],[.968,0,0]
    ],.89,24));
    oval('helmet_rim',0xec8d21,[0,.68,.043],[.554,.042,.502],undefined,24,8);
    oval('helmet_brim',accent,[0,.702,.043],[.558,.041,.503],undefined,24,8);
    oval('central_rib',0xffde63,[0,.753,0],[.064,.237,.457],undefined,16,12);
    for(const s of [-1,1]){
      oval('side_rib',0xffda5b,[s*.21,.73,-.041],[.039,.221,.387],[0,0,-s*.26],12,10);
    }
    pin(0,.803,.446,0x233c56,white,.93);
  }
  bone=tail;
  if(fox){
    part('brush',fur,shell([[-.085,0,0,0,-.08],[-.061,.092,.102,0,-.103],
      [.015,.128,.146,0,-.159],[.113,.155,.158,0,-.236],
      [.187,.145,.131,0,-.299],[.27,.084,.07,0,-.358],[.309,0,0,0,-.366]],.95,14));
    part('tail_tip',cream,shell([[.168,0,0,0,-.329],[.198,.144,.134,0,-.305],
      [.26,.132,.107,0,-.345],[.345,.073,.067,0,-.395],[.432,0,0,0,-.433]],.96,14));
  }else if(rabbit){
    oval('puff',0xfff8e3,[0,.058,-.12],[.172,.172,.17],undefined,16,12);
  }else{
    oval('tail',fur,[0,.06,-.075],[.136,.125,.129],undefined,14,10);
  }
}
