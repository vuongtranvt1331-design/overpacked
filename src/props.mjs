// Original toy-scale logistics props. Y is up, +Z is the front of the object.
// Every prop has an independent ground pivot, opaque surfaces and no texture maps.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { decorIds, makeDecor } from './extra-decor.mjs';

const categories = [
  ['Hàng hóa', [
    ['box', 'Thùng giấy'], ['fragile', 'Bình gốm'], ['suitcase', 'Vali du lịch'],
    ['crate', 'Két gỗ'], ['books', 'Chồng sách'], ['bag', 'Túi thể thao'],
    ['battery', 'Pin cấp điện'], ['radio', 'Máy nghe nhạc']
  ]],
  ['Nội thất', [
    ['sofa', 'Sofa đôi'], ['table', 'Bàn ăn dài'], ['chair', 'Ghế tựa'],
    ['cabinet', 'Tủ ngăn kéo'], ['bed', 'Giường đơn'], ['plant', 'Chậu cây'],
    ['lamp', 'Đèn đứng'], ['tv', 'Tivi'], ['fridge', 'Tủ lạnh'],
    ['washer', 'Máy giặt'], ['fan', 'Quạt bàn'], ['stove', 'Bếp lò']
  ]],
  ['Vận chuyển', [
    ['truck', 'Xe tải thùng mở'], ['trolley', 'Xe đẩy tay'], ['pallet', 'Pallet gỗ'],
    ['drone', 'Drone chở hàng'], ['conveyor', 'Băng chuyền'], ['ramp', 'Dốc lên hàng'],
    ['spring', 'Bệ lò xo'], ['lever', 'Cần gạt'], ['switch', 'Nút sàn']
  ]],
  ['Bối cảnh', [
    ['door', 'Khung cửa'], ['wall', 'Đoạn tường'], ['window', 'Cửa sổ'],
    ['barrier', 'Rào chắn'], ['cone', 'Cọc tiêu'], ['hydrant', 'Trụ nước'],
    ['mailbox', 'Hộp thư'], ['sign', 'Biển chỉ đường'], ['lampPost', 'Đèn đường']
  ]],
  ['Tiện nghi', [
    ['sink', 'Chậu rửa treo tường'], ['toilet', 'Bồn cầu'], ['shower', 'Buồng tắm hoa sen'],
    ['vanity', 'Tủ chậu rửa và gương'], ['kitchenSink', 'Bồn rửa bát'], ['bathtub', 'Bồn tắm'],
    ['counter', 'Quầy bếp'], ['radiator', 'Két sưởi'], ['towelRack', 'Giá khăn tắm']
  ]],
  ['Có thể phá', [
    ['planter', 'Bồn hoa'], ['fence', 'Hàng rào gỗ'], ['hedge', 'Hàng rào cây'],
    ['pottery', 'Chum hoa'], ['slats', 'Vách nan gỗ']
  ]],
  ['Trong nhà', [
    ['monitor', 'Màn hình máy tính'], ['workstation', 'Bàn làm việc kèm màn hình'],
    ['desk', 'Bàn làm việc'], ['readingTable', 'Bàn đọc sách'], ['bookcase', 'Tủ sách'],
    ['piano', 'Đàn piano'], ['sideboard', 'Tủ thấp'], ['rug', 'Thảm trải sàn'],
    ['coffeeTable', 'Bàn trà'], ['nightstand', 'Tủ đầu giường'], ['loveseat', 'Sofa nhỏ']
  ]],
  ['Sân vườn', [
    ['bbq', 'Bếp nướng ngoài trời'], ['pool', 'Bể bơi phao'], ['parasol', 'Ô che nắng'],
    ['bench', 'Ghế băng'], ['doghouse', 'Nhà cho chó'], ['bush', 'Bụi cây'], ['tree', 'Cây ăn quả']
  ]]
];
export const catalog = categories.flatMap(([category, entries]) =>
  entries.map(([id, name]) => ({id, name, category})));

const navy = 0x233858, ink = 0x162845, steel = 0x617B91, silver = 0xACC7D4, ice = 0xE3F0F4;
const milk = 0xFFF5DF, chalk = 0xFFFEF6, gold = 0xFFB52E, sun = 0xFFDA64, orange = 0xF77C26;
const coral = 0xF05C54, rust = 0xB83D45, mint = 0x39C7AC, deepMint = 0x13877C, jade = 0x0C6165;
const blue = 0x3578E2, cobalt = 0x254C9D, sky = 0x7FCFF5, glass = 0x306182, plum = 0x7756B6;
const oak = 0xCE824C, birch = 0xF2B666, wood = 0x985335, maple = 0xE09950, cocoa = 0x683C31;
const P = Math.PI, H = P/2, both = [-1, 1];

export function makeProp(id) {
  if (decorIds.includes(id)) return makeDecor(id);
  const group = new THREE.Group();
  group.name = id;
  const materials = new Map();
  function put(geo, color, x, y, z, ax=0, ay=0, az=0) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({color, roughness:.73}));
    const part = new THREE.Mesh(geo, materials.get(color));
    part.position.set(x,y,z);
    part.rotation.set(ax,ay,az);
    part.castShadow = part.receiveShadow = true;
    group.add(part);
    return part;
  }
  function b(c,x,y,z,w,h,d,r=0,ax=0,ay=0,az=0) {
    const geo = r ? new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.46,h*.46,d*.46)) : new THREE.BoxGeometry(w,h,d);
    return put(geo,c,x,y,z,ax,ay,az);
  }
  function cyl(c,x,y,z,r,h,rBottom=r,ax=0,az=0,n=16) {
    return put(new THREE.CylinderGeometry(r,rBottom,h,n),c,x,y,z,ax,0,az);
  }
  function oval(c,x,y,z,rx,ry,rz,ax=0,ay=0,az=0) {
    return put(new THREE.SphereGeometry(1,12,8).scale(rx,ry,rz),c,x,y,z,ax,ay,az);
  }
  function ring(c,x,y,z,r,t,ax=0,ay=0) {
    return put(new THREE.TorusGeometry(r,t,6,20),c,x,y,z,ax,ay);
  }
  function rod(c,p0,p1,r,n=10) {
    const a = new THREE.Vector3(...p0), end = new THREE.Vector3(...p1);
    const v = end.clone().sub(a), mid = a.add(end).multiplyScalar(.5);
    const piece=cyl(c,mid.x,mid.y,mid.z,r,v.length(),r,0,0,n);
    piece.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
  }
  function wheel(x,y,z,r,w,s=1) {
    cyl(ink,x,y,z,r,w,r,0,H,20);
    cyl(steel,x+s*w*.45,y,z,r*.67,w*.18,r*.67,0,H);
    cyl(ice,x+s*w*.55,y,z,r*.52,w*.14,r*.52,0,H);
    cyl(navy,x+s*w*.65,y,z,r*.22,w*.12,r*.22,0,H,8);
  }
  function arrow(c,x,y,z,size) {
    b(c,x,y-.10*size,z,.15*size,.67*size,.009);
    for(const s of both) b(c,x+s*.15*size,y+.22*size,z,.15*size,.53*size,.009,0,0,0,s*.78);
  }
  function throwPillow(c,button,x,y,z,roll) {
    b(c,x,y,z,.43,.41,.19,.088,-.20,0,roll);
    cyl(button,x,y,z+.096,.035,.026,.035,H,0,10);
  }
  function arrowsOnFloor(c,x,y,z,span) {
    for(const s of both) b(c,x+s*.13*span,y,z,.115*span,.018,.40*span,0,0,-s*.92);
  }
  function feet(xs,zs,h=.13,r=.055) {
    for(const x of both)for(const z of both)cyl(wood,x*xs,h*.5,z*zs,r,h,r*.84);
  }
  function signals(x,y,z) {
    [mint,gold,coral].forEach((c,i)=>cyl(c,x+i*.079,y,z,.025,.024,.025,H,0,10));
  }
  function pipe(color,r,points) {
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    put(new THREE.TubeGeometry(path,points.length*3,r,8,false),color,0,0,0);
  }
  function tap(x,y,z,c=silver,k=1) {
    cyl(steel,x,y+.027,z,.064,.068,.081);
    pipe(c,.035,[[x,y,z],[x,y+.215*k,z],[x,y+.303*k,z+.058],
      [x,y+.307*k,z+.184],[x,y+.227*k,z+.244]]);
    cyl(steel,x,y+.227*k,z+.244,.047,.056);
    for(const s of both) {
      cyl(c,x+s*.157,y+.041,z,.049,.095);
      cyl(s===1?coral:blue,x+s*.157,y+.102,z,.059,.049,.059,0,0,8);
    }
  }
  function bowl(x,y,z,rx,ry,rz,c=chalk){
    const profile=[[0,0],[.42,.028],[.68,.193],[.89,.470],[1,.862],[1,.97],[.958,1],
      [.851,.987],[.797,.724],[.625,.426],[.361,.283],[0,.273]];
    const g=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),24);
    put(g.scale(rx,ry,rz),c,x,y,z);
    cyl(steel,x,y+ry*.30,z,.051,.014,.051,0,0,12);
    cyl(ink,x,y+ry*.30+.008,z,.029,.011,.029,0,0,9);
  }
  function soap(x,y,z,c){
    b(c,x,y+.112,z,.133,.224,.112,.04);
    b(milk,x,y+.112,z+.057,.095,.081,.009);
    cyl(steel,x,y+.245,z,.033,.067);
    b(navy,x+.027,y+.288,z,.11,.026,.038,.01);
  }
  function bud(x,y,z,c,phase) {
    rod(0x31764D,[x-.062*Math.cos(phase),y-.293,z],[x,y,z],.018,6);
    const shapes = (col,px,py,pz,w,h,d,ax=0,ay=0,az=0)=>
      put(new THREE.SphereGeometry(1,7,5).scale(w,h,d),col,px,py,pz,ax,ay,az);
    shapes(0x379153,x-.063,y-.127,z,.105,.038,.063,0,0,-.59);
    shapes(0x7CC957,x+.068,y-.162,z,.104,.037,.068,0,0,.64);
    for(let i=0;i<5;i++){
      const a=i*.4*P+phase;
      shapes(c,x+.065*Math.sin(a),y+.046*Math.cos(a),z-.046*Math.cos(a),.064,.061,.056);
    }
    shapes(orange,x,y+.023,z+.032,.053,.051,.055);
  }
  switch(id) {
    case 'box': {
      b(0xDA9553,0,.261,0,.606,.522,.522,.026);
      for(const s of both) {
        b(0xEDAB66,s*.152,.522,0,.297,.017,.508,.006);
        b(0xB87542,0,.412,s*.261,.112,.185,.011);
        b(0xFFE099,0,.454,s*.266,.108,.134,.006);
        b(0xAB6839,s*.303,.322,0,.014,.065,.164,.006);
        b(0x67432F,s*.308,.326,0,.004,.039,.121);
      }
      b(0xFFE099,0,.535,0,.112,.010,.538,.004);
      b(milk,-.158,.298,.265,.205,.145,.009,.004);
      for(let i=0;i<7;i++) b(navy,-.232+i*.024,.30,.270,.008+(i%3)*.003,.075,.002);
      for(const x of [.116,.204]) arrow(wood,x,.154,.265,.13);
      b(wood,.16,.081,.265,.159,.014,.009);
      b(coral,.179,.533,.075,.123,.006,.122,0,0,.08);
      break;
    }
    case 'bonusVase':
    case 'fragile': {
      const prize=id==='bonusVase';
      const p=[[0,0],[.117,0],[.138,.021],[.131,.052],[.153,.110],[.205,.17],[.23,.252],[.224,.331],[.196,.395],[.147,.443],[.098,.487],[.086,.551],[.105,.599],[.128,.609],[.128,.641],[.089,.641],[.068,.577],[.067,.502],[0,.408]];
      put(new THREE.LatheGeometry(p.map(v=>new THREE.Vector2(...v)),24),prize?sun:milk,0,0,0);
      ring(deepMint,0,.069,0,.14,.016,H);
      ring(prize?orange:blue,0,.623,0,.123,.015,H);
      ring(gold,0,.506,0,.095,.009,H);
      ring(deepMint,0,.359,0,.214,.012,H);
      ring(deepMint,0,.181,0,.211,.012,H);
      if(prize){
        for(let i=0;i<5;i++){
          const a=i*P*2/5;
          for(let j=0;j<6;j++){
            const b=j*P/3,t=a+.202*Math.cos(b);
            oval(chalk,Math.sin(t)*.224,.27+.046*Math.sin(b),Math.cos(t)*.224,.027,.027,.015,0,t,0)
          }
          oval(orange,Math.sin(a)*.226,.27,Math.cos(a)*.226,.031,.031,.018,0,a,0)
        }
      }else for(let i=0;i<10;i++){
        const a=i*P/5, v=oval(i%2?blue:mint,Math.sin(a)*.225,.27,Math.cos(a)*.225,.033,.056,.013,0,a,0);
        v.rotateZ(.58);
      }
      break;
    }
    case 'suitcase': {
      for(const s of both) {
        cyl(ink,s*.207,.053,0,.053,.09,.053,0,H);
        b(silver,s*.104,.87,0,.032,.26,.033);
      }
      b(navy,0,.97,0,.30,.059,.074,.023);
      b(cobalt,0,.443,0,.6,.732,.329,.061);
      for(const s of both)b(blue,0,.443,s*.108,.61,.749,.166,.066);
      for(const x of [-.192,-.098,0,.098,.192]) b(0x71AEFF,x,.45,.193,.022,.537,.02,.009);
      b(gold,-.112,.502,.206,.252,.155,.013,0,0,0,.21);
      b(chalk,-.143,.508,.216,.142,.023,.01,0,0,0,.21);
      b(mint,.14,.351,.208,.153,.153,.013,0,0,0,-.21);
      break;
    }
    case 'crate':{
      b(wood,0,.278,0,.711,.54,.58,.023);
      for(const s of both) {
        for(let k=0;k<4;k++) {
          b(k%2?oak:maple,0,.076+.132*k,s*.299,.71,.124,.05,.009);
          b(k%2?maple:oak,s*.362,.076+.132*k,0,.057,.124,.56,.009);
        }
        for(const x of both) {
          b(birch,x*.319,.275,s*.332,.085,.55,.057,.009);
          for(const y of [.063,.481])cyl(steel,x*.318,y,s*.366,.019,.016,.019,H,0,8);
        }
        b(birch,0,.267,s*.33,.683,.096,.046,.009,0,0,.645);
      }
      for(let k=0;k<4;k++)b(k%2?oak:birch,0,.562,-.241+.161*k,.76,.043,.149,.007);
      break;
    }
    case 'books':{
      [deepMint,gold,coral,blue].forEach((c,i)=>{
        const a=[-.15,.09,-.04,.17][i], w=[.53,.45,.44,.39][i], z=.33-i*.018;
        const y=.051+.102*i;
        b(milk,0,y,0,w-.03,.077,z,.011,0,a);
        for(const s of both)b(c,0,y+s*.044,0,w,.014,z+.023,.005,0,a);
        b(c,-(w-.023)*.5*Math.cos(a),y,(w-.023)*.5*Math.sin(a),.039,.1,z+.02,.011,0,a);
      });
      b(gold,.04,.375,.156,.043,.01,.10,.004,0,.17);
      break;
    }
    case 'bag':{
      b(coral,0,.192,0,.717,.38,.35,.106);
      b(rust,0,.093,0,.745,.176,.362,.069);
      b(gold,0,.25,.17,.462,.183,.043,.021);
      b(navy,0,.281,.196,.368,.02,.009);
      for(const s of both) {
        b(blue,s*.19,.188,0,.056,.37,.389,.019);
        rod(cobalt,[s*.19,.36,.08],[s*.129,.514,0],.025);
      }
      b(navy,0,.517,0,.304,.058,.076,.025);
      break;
    }
    case 'battery':{
      b(navy,0,.281,0,.637,.465,.436,.058);
      for(const y of [.046,.535])b(steel,0,y,0,.71,.092,.487,.027);
      for(const s of both)cyl(s>0?coral:blue,s*.195,.613,0,.073,.098);
      b(ink,0,.286,.213,.474,.213,.055,.026);
      for(let i=0;i<4;i++) b(i===3?jade:mint,-.15+.1*i,.287,.242,.074,.128,.016,.007);
      for(const s of both) b(milk,s*.194,.665,0,.091,.009,.022);
      b(milk,.194,.665,0,.022,.009,.09);
      break;
    }
    case 'radio':{
      b(gold,0,.213,0,.802,.427,.246,.051);
      for(const s of both) {
        b(navy,s*.199,.493,0,.043,.199,.056,.016);
        cyl(navy,s*.211,.187,.122,.149,.039,.149,H,0,22);
        cyl(steel,s*.211,.187,.146,.104,.029,.104,H);
        cyl(ink,s*.211,.187,.166,.056,.02,.056,H);
      }
      b(navy,0,.576,0,.439,.065,.058,.024);
      b(milk,0,.363,.127,.40,.063,.031,.012);
      b(coral,.05,.362,.147,.018,.049,.005);
      break;
    }
    case 'sofa':{
      feet(.986,.346,.194,.084);
      b(jade,0,.285,0,2.41,.318,.935,.097);
      b(deepMint,0,.749,-.372,2.374,.92,.254,.108,-.088);
      for(const s of both) {
        b(0x22AF99,s*1.12,.572,.016,.26,.613,1.045,.116);
        b(0x73DFBD,s*.496,.5,.094,.985,.256,.878,.105);
        b(mint,s*.491,.922,-.277,.973,.661,.273,.128,-.15);
        for(const dx of [-.183,.183])cyl(deepMint,s*.491+dx,.964,-.144,.036,.023,.036,H,0,10);
      }
      throwPillow(gold,orange,-.689,.819,.021,.245);
      throwPillow(milk,birch,.691,.829,-.013,-.183);
      break;
    }
    case 'table':{
      for(const x of both)for(const z of both) {
        b(wood,x*1.029,.415,z*.418,.129,.83,.129,.026);
        b(cocoa,x*1.029,.054,z*.418,.143,.108,.143,.024);
      }
      for(const s of both)b(oak,0,.756,s*.418,2.02,.174,.093,.019);
      b(maple,0,.881,0,2.45,.134,1.143,.058);
      for(const s of both) b(birch,0,.946,s*.26,2.391,.018,.515,.008);
      b(mint,.593,.959,0,.306,.012,1.066);
      for(const z of both)b(milk,.593,.968,z*.415,.311,.008,.041);
      break;
    }
    case 'chair':{
      feet(.251,.232,.515,.056);
      b(maple,0,.513,0,.687,.137,.66,.052);
      b(gold,0,.599,.025,.615,.101,.568,.046);
      for(const s of both)rod(wood,[s*.25,.494,-.23],[s*.25,1.186,-.341],.057);
      b(maple,0,1.09,-.332,.668,.316,.107,.05,-.135);
      b(birch,0,1.095,-.279,.508,.19,.019,.008,-.135);
      break;
    }
    case 'cabinet':{
      feet(.503,.214,.158,.069);
      b(wood,0,.596,0,1.203,.936,.562,.036);
      b(oak,0,1.069,0,1.294,.102,.653,.035);
      for(let i=0;i<3;i++){
        b([maple,birch,maple][i],0,.293+i*.292,.29,1.129,.274,.074,.022);
        for(const s of both) cyl(cocoa,s*.325,.291+i*.292,.349,.044,.06,.044,H);
      }
      break;
    }
    case 'bed':{
      feet(.545,.916,.221,.077);
      b(wood,0,.278,0,1.391,.243,2.215,.062);
      b(oak,0,.628,-1.07,1.423,1.032,.155,.063);
      b(birch,0,.856,-.992,1.252,.355,.062,.027);
      b(milk,0,.495,.054,1.334,.318,2.046,.153);
      b(blue,0,.619,.381,1.394,.271,1.479,.114);
      b(sky,0,.706,-.232,1.397,.164,.264,.076);
      for(const z of [.68,.788])b(milk,0,.758,z,1.232,.013,.047,.005);
      b(chalk,0,.715,-.695,1.064,.23,.508,.105,-.09);
      break;
    }
    case 'plant':{
      cyl(0xE87647,0,.244,0,.314,.488,.225);
      cyl(0xF39D68,0,.469,0,.349,.118);
      cyl(cocoa,0,.529,0,.303,.019);
      ring(milk,0,.284,0,.275,.016,H);
      for(let i=0;i<8;i++){
        const a=2.4*i, y=.981+.125*Math.cos(i*2.28)+.042*i;
        const d=.198-.018*i;
        const x=Math.sin(a)*d,z=Math.cos(a)*d;
        rod(0x317E55,[0,.486,0],[x,y,z],.022,7);
        const leaf=oval([0x1B995D,0x80C95C,0x40B16E,0x93D359][i%4],x*1.359,y+.071,z*1.359,.143,.297,.051);
        leaf.rotation.order='YXZ';leaf.rotation.set(.919-.08*i,a,0,'YXZ');
      }
      break;
    }
    case 'lamp':{
      cyl(navy,0,.045,0,.256,.09,.287);
      cyl(gold,0,.11,0,.185,.062,.228);
      cyl(wood,0,.88,0,.042,1.573,.058);
      cyl(gold,0,1.673,0,.249,.496,.437,0,0,22);
      cyl(sun,0,1.435,0,.435,.051,.447,0,0,22);
      ring(orange,0,1.912,0,.259,.016,H);
      cyl(milk,0,1.926,0,.222,.012);
      rod(cocoa,[.184,1.456,0],[.184,1.185,0],.008,6);
      oval(coral,.184,1.181,0,.038,.047,.038);
      break;
    }
    case 'tv':{
      for(const s of both) {
        b(navy,s*.575,.032,0,.097,.064,.393,.026);
        b(ink,s*.575,.118,0,.065,.172,.068);
      }
      b(ink,0,.672,0,1.725,1.035,.117,.047);
      b(0x20405C,0,.683,.056,1.623,.91,.031,.014);
      b(glass,-.525,.798,.075,.078,.492,.006,0,0,0,-.565);
      b(glass,-.366,.838,.075,.032,.383,.006,0,0,0,-.565);
      cyl(mint,.719,.199,.06,.015,.011,.015,H,0,8);
      b(navy,0,.56,-.084,.876,.531,.119,.052);
      break;
    }
    case 'fridge':{
      b(jade,0,.096,0,.911,.193,.736,.043);
      b(deepMint,0,1.029,-.059,1.027,1.911,.801,.103);
      b(mint,0,.744,.369,1.036,1.295,.222,.093);
      b(0x6ADAC1,0,1.689,.367,1.036,.566,.222,.086);
      for(const y of [1.557,1.206])b(milk,-.273,y,.501,.327,.07,.088,.027);
      b(milk,.187,1.083,.487,.273,.325,.017,0,0,0,-.173);
      b(orange,.215,1.214,.511,.089,.081,.043,.018);
      for(let i=0;i<3;i++)b(steel,.188-.01*i,1.126-.059*i,.499,.154,.012,.005,0,0,0,-.173);
      cyl(gold,.228,1.746,.488,.073,.047,.073,H);
      break;
    }
    case 'washer':{
      b(steel,0,.085,0,.922,.17,.769,.044);
      b(ice,0,.626,0,.983,1.129,.883,.061);
      b(chalk,0,1.178,0,1.022,.099,.904,.042);
      b(silver,0,1.033,.456,.914,.158,.057,.023);
      signals(-.115,1.045,.487);
      cyl(navy,.315,1.028,.499,.076,.073,.076,H);
      b(milk,.315,1.058,.541,.016,.042,.008);
      cyl(steel,0,.553,.451,.358,.097,.358,H,0,24);
      ring(chalk,0,.553,.515,.303,.042);
      cyl(glass,0,.553,.508,.269,.053,.269,H,0,25);
      b(sky,-.103,.621,.54,.032,.197,.007,0,0,0,-.611);
      break;
    }
    case 'fan':{
      b(deepMint,0,.061,0,.459,.122,.424,.06);
      cyl(steel,0,.431,-.097,.051,.741);
      cyl(deepMint,0,.662,-.122,.137,.24,.137,H);
      for(let i=0;i<3;i++) {
        const a=i*P*2/3;
        oval(mint,.158*Math.sin(a),.68+.158*Math.cos(a),0,.094,.169,.044,0,0,-a+.251);
      }
      ring(navy,0,.68,-.041,.359,.023);
      ring(steel,0,.68,.069,.357,.022);
      for(let i=0;i<10;i++){
        const a=i*P/5;
        rod(steel,[0,.68,.112],[.355*Math.sin(a),.68+.355*Math.cos(a),.069],.009,6);
      }
      cyl(gold,0,.68,.093,.08,.109,.08,H);
      break;
    }
    case 'stove':{
      b(navy,0,.507,0,1.016,1.014,.854,.047);
      b(steel,0,.977,0,1.046,.099,.885,.034);
      b(silver,0,.442,.427,.91,.716,.082,.037);
      b(glass,0,.405,.471,.761,.454,.035,.017);
      b(ink,0,.725,.51,.743,.056,.084,.026);
      for(const x of both)for(const z of both){
        cyl(ink,x*.229,1.032,z*.196,.166,.038);
        cyl(steel,x*.229,1.049,z*.196,.098,.031);
      }
      for(let i=0;i<4;i++)cyl(i?ice:coral,-.344+.229*i,.895,.442,.054,.072,.054,H);
      break;
    }
    case 'truck':{
      // Cab at the front, clear deck and open sill behind the cab.
      b(ink,0,.497,0,2.042,.309,4.77,.082);
      b(blue,0,.757,-.847,2.456,.279,3.178,.073);
      b(0xF4BA69,0,.91,-.84,2.281,.1,3.146,.036);
      for(let i=0;i<6;i++)b(oak,0,.963,-2.188+i*.49,2.143,.009,.018);
      b(cobalt,0,1.527,.63,2.339,1.43,.129,.054);
      for(const s of both){
        b(blue,s*1.154,1.137,-.88,.154,.631,3.13,.05);
        b(sky,s*1.16,1.462,-.875,.171,.078,3.14,.031);
        for(let i=0;i<5;i++)b(milk,s*1.234,1.148,-2.027+i*.584,.017,.11,.29);
        b(navy,s*.942,1.572,.53,.12,1.272,.143,.035);
        for(const z of [-1.668,1.54])wheel(1.01*s,.429,z,.429,.323,s);
        b(coral,s*.916,.761,-2.46,.393,.137,.083,.029);
        b(ice,s*.808,.759,-2.509,.104,.087,.018);
      }
      b(gold,0,1.125,1.536,2.18,1.02,1.581,.149);
      b(navy,0,1.947,1.415,2.041,1.04,1.278,.178);
      b(glass,0,2.001,1.974,1.911,.815,.255,.109);
      b(gold,0,2.477,1.419,2.183,.244,1.532,.107);
      b(sun,0,1.376,2.176,2.143,.449,.495,.131);
      b(ink,0,1.019,2.319,.974,.424,.108,.048);
      for(const y of [.916,1.034,1.152])b(steel,0,y,2.379,.779,.039,.026);
      b(navy,0,.67,2.353,2.307,.229,.368,.08);
      b(milk,0,.696,2.539,.475,.131,.026,.01);
      for(const s of both){
        b(glass,s*1.001,1.99,1.405,.126,.698,.867,.054);
        b(gold,s*1.038,1.949,.987,.13,.985,.134,.036);
        b(cocoa,s*1.092,1.39,1.146,.037,.074,.262,.018);
        rod(navy,[s*.952,1.76,1.908],[s*1.323,1.809,1.926],.04);
        b(navy,s*1.325,1.951,1.9,.19,.383,.174,.069);
        b(silver,s*1.325,1.951,1.809,.121,.277,.027,.012);
        cyl(navy,s*.811,1.144,2.387,.199,.102,.199,H);
        cyl(milk,s*.811,1.144,2.45,.157,.06,.157,H);
        cyl(orange,s*.833,2.581,1.954,.106,.154,.121);
      }
      for(const s of both)b(sky,-.574+s*.102,2.039,2.106,.077,.565,.012,0,0,0,-.414);
      break;
    }
    case 'trolley': {
      for(const s of both){
        wheel(.371*s,.165,-.089,.165,.111,s);
        b(blue,s*.274,.72,-.046,.072,1.292,.066,.026,-.097);
        rod(navy,[.274*s,1.346,-.095],[.274*s,1.328,-.354],.051);
      }
      for(const y of [.334,.692,1.106])b(blue,0,y,-.044-(y-.72)*.095,.546,.092,.056,.018);
      b(gold,0,.052,.18,.792,.102,.513,.024);
      break;
    }
    case 'pallet':{
      for(const x of [-.646,0,.646]){
        b(oak,x,.028,0,.194,.056,1.232,.012);
        for(const z of [-.522,0,.522])b(wood,x,.114,z,.183,.126,.181,.015);
      }
      for(let i=0;i<7;i++) {
        b(i%2?birch:maple,0,.211,-.521+i*.174,1.616,.08,.145,.013);
        for(const x of both)cyl(wood,x*.639,.249,-.521+i*.174,.016,.01,.016,0,0,7);
      }
      break;
    }
    case 'drone':{
      b(navy,0,.376,0,.723,.279,.481,.113);
      b(mint,0,.48,0,.655,.212,.478,.095);
      b(ink,0,.379,.235,.467,.19,.069,.032);
      for(const s of both){
        b(sky,.115*s,.377,.27,.071,.122,.015,.007);
        b(ink,.277*s,.035,0,.076,.067,.602,.026);
        for(const t of both){
          rod(steel,[s*.272,.034,t*.165],[s*.17,.348,t*.103],.031);
          rod(navy,[s*.189,.385,t*.142],[s*.604,.476,t*.423],.071);
          cyl(steel,s*.61,.511,t*.425,.1,.203);
          ring(deepMint,s*.61,.61,t*.425,.301,.029,H);
          for(const n of both)rod(jade,[s*.61,.559,t*.425],[s*.61+n*.296,.608,t*.425],.016);
          b(ink,s*.61,.635,t*.425,.523,.031,.077,.014,0,s*t*.53);
          cyl(gold,s*.61,.655,t*.425,.061,.058);
        }
      }
      b(orange,0,.599,0,.219,.067,.119,.029);
      b(gold,0,.143,0,.363,.063,.071,.028);
      for(const s of both)b(orange,.151*s,.197,0,.062,.174,.071,.024);
      break;
    }
    case 'conveyor':{
      for(const s of both){
        b(steel,s*.756,.205,0,.169,.399,2.71,.064);
        b(gold,s*.756,.413,0,.188,.088,2.732,.035);
        for(let i=0;i<8;i++)b(navy,s*.852,.217,-1.119+i*.326,.015,.204,.097,0,.335);
      }
      b(ink,0,.206,0,1.374,.378,2.697,.175);
      for(let i=0;i<12;i++)b(0x3C536B,0,.388,-1.146+i*.208,1.324,.067,.19,.023);
      for(const z of [-.833,0,.833])arrowsOnFloor(mint,0,.429,z,1.252);
      break;
    }
    case 'ramp':{
      const profile=new THREE.Shape();
      profile.moveTo(-1.089,0);profile.lineTo(1.089,0);profile.lineTo(1.089,.872);profile.closePath();
      const wedge=new THREE.ExtrudeGeometry(profile,{depth:1.881,bevelEnabled:false});
      wedge.translate(0,0,-.9405);
      put(wedge,steel,0,0,0,0,H);
      const angle=Math.atan2(.872,2.178);
      b(steel,0,.447,0,1.838,.038,2.306,0,angle);
      for(const s of both)b(gold,s*.885,.469,0,.115,.066,2.338,.022,angle);
      for(let i=0;i<8;i++){
        const z=-.875+i*.255;
        b(silver,0,.476-z*.4004,z,1.49,.027,.078,0,angle);
      }
      break;
    }
    case 'spring':{
      cyl(navy,0,.08,0,.628,.16,.671,0,0,20);
      const p=[];
      for(let i=0;i<=64;i++){
        const a=i*P/8;
        p.push(new THREE.Vector3(.34*Math.sin(a),.11+.42*i/64,.34*Math.cos(a)));
      }
      put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),64,.047,6,false),silver,0,0,0);
      cyl(orange,0,.548,0,.63,.129,.564,0,0,24);
      cyl(gold,0,.63,0,.59,.102,.647,0,0,24);
      ring(milk,0,.676,0,.493,.023,H);
      for(const z of [-.139,.135])arrowsOnFloor(coral,0,.693,z,1.077);
      break;
    }
    case 'lever':{
      b(navy,0,.075,0,.622,.15,.56,.047);
      b(gold,0,.163,0,.493,.121,.469,.041);
      b(ink,0,.222,0,.126,.022,.367,.01);
      cyl(steel,0,.212,0,.091,.285,.091,0,H);
      rod(ice,[0,.217,0],[0,.739,-.194],.051);
      oval(coral,0,.762,-.201,.127,.118,.123);
      for(const s of both)cyl(s>0?mint:coral,.158*s,.226,0,.045,.022);
      break;
    }
    case 'switch':{
      b(ink,0,.059,0,.883,.118,.883,.056);
      b(steel,0,.124,0,.791,.09,.791,.044);
      cyl(rust,0,.191,0,.326,.125,.342,0,0,24);
      cyl(coral,0,.254,0,.303,.052,.327,0,0,24);
      ring(milk,0,.278,0,.218,.016,H);
      break;
    }
    case 'door':{
      for(const s of both){
        b(deepMint,s*.97,1.375,0,.173,2.75,.263,.032);
        b(jade,s*.97,.133,0,.211,.266,.297,.022);
      }
      b(deepMint,0,2.775,0,2.118,.185,.266,.033);
      b(mint,0,2.877,0,2.224,.072,.324,.024);
      b(gold,0,2.786,.143,.49,.091,.046,.022);
      break;
    }
    case 'wall':{
      b(0x8CCCDD,0,1.417,0,2.12,2.834,.183,.012);
      for(const s of both){
        b(0x5A9BB8,0,.491,s*.095,2.117,.981,.036);
        b(ice,0,1.008,s*.105,2.118,.074,.061,.014);
      }
      b(milk,0,.078,0,2.12,.156,.268,.016);
      b(milk,0,2.865,0,2.12,.081,.25,.019);
      break;
    }
    case 'window':{
      b(0x5A9BB8,0,.492,0,2.12,.984,.183,.012);
      b(milk,0,.078,0,2.12,.156,.268,.016);
      b(0x8CCCDD,0,2.649,0,2.12,.394,.183);
      b(milk,0,2.865,0,2.12,.081,.25,.019);
      for(const s of both) {
        b(0x8CCCDD,s*.969,1.716,0,.18,1.496,.183);
        b(milk,s*.852,1.722,0,.1,1.545,.244,.014);
        b(sky,s*.403,1.724,0,.82,1.407,.055);
        for(const off of [-.09,.072])b(ice,s*.403+off,1.856,.031,off>0?.042:.086,.469,.011,0,0,0,-.449);
      }
      b(milk,0,1.734,0,.073,1.456,.211);
      b(milk,0,1.634,0,1.672,.069,.217);
      b(milk,0,2.464,0,1.833,.104,.242,.012);
      b(milk,0,1.013,0,1.977,.099,.411,.025);
      break;
    }
    case 'barrier':{
      for(const s of both){
        b(navy,s*.632,.054,0,.207,.108,.546,.033);
        b(steel,s*.632,.541,0,.097,.948,.103,.028);
        cyl(orange,s*.632,1.099,0,.089,.166);
        cyl(gold,s*.632,1.173,0,.081,.045);
      }
      b(milk,0,.722,0,1.851,.386,.163,.048);
      for(const s of both)for(let i=-2;i<=2;i++)b(coral,i*.323,.722,s*.082,.155,.367,.012,0,0,0,-.439);
      break;
    }
    case 'cone':{
      b(navy,0,.04,0,.51,.08,.51,.032);
      cyl(orange,0,.347,0,.046,.564,.217);
      cyl(milk,0,.387,0,.113,.094,.142);
      cyl(milk,0,.225,0,.163,.076,.186);
      cyl(ink,0,.633,0,.029,.006);
      break;
    }
    case 'hydrant':{
      cyl(rust,0,.069,0,.21,.138,.267);
      cyl(coral,0,.454,0,.179,.778);
      for(const y of [.16,.76])cyl(rust,0,y,0,.222,.053);
      oval(coral,0,.839,0,.215,.157,.212);
      cyl(gold,0,1.004,0,.066,.094,.066,0,0,6);
      for(const s of both){
        cyl(coral,s*.224,.541,0,.119,.212,.119,0,H);
        cyl(rust,s*.309,.541,0,.137,.064,.137,0,H);
        cyl(gold,s*.354,.541,0,.066,.068,.066,0,H,6);
      }
      cyl(rust,0,.451,.173,.106,.102,.106,H);
      break;
    }
    case 'mailbox':{
      b(wood,0,.536,0,.151,1.072,.136,.021);
      b(oak,0,1.04,0,.586,.084,.856,.02);
      b(cobalt,0,1.266,0,.576,.398,.734,.054);
      cyl(blue,0,1.409,0,.287,.738,.287,H,0,20);
      b(navy,0,1.478,.377,.371,.073,.035,.013);
      b(milk,0,1.25,.376,.253,.105,.023,.009);
      b(rust,.304,1.588,0,.055,.493,.052,.015);
      b(coral,.305,1.776,.078,.058,.137,.223,.016);
      cyl(gold,.324,1.386,0,.071,.069,.071,0,H);
      break;
    }
    case 'sign':{
      b(steel,0,.064,0,.516,.128,.474,.044);
      cyl(navy,0,.767,0,.058,1.494);
      b(deepMint,0,1.344,0,1.158,.671,.157,.067);
      b(mint,0,1.344,.074,1.043,.56,.043,.019);
      b(milk,-.024,1.344,.112,.651,.112,.028);
      for(const s of both)b(milk,.221,1.344+s*.091,.112,.379,.115,.028,0,0,0,-s*.725);
      break;
    }
    case 'lampPost':{
      cyl(navy,0,.164,0,.151,.328,.222);
      cyl(steel,0,1.617,0,.064,2.807,.105);
      for(const y of [.331,2.933])cyl(gold,0,y,0,.123,.076);
      b(navy,0,3.031,0,.476,.135,.476,.031);
      b(sun,0,3.341,0,.391,.536,.392,.033);
      for(const x of both)for(const z of both)b(navy,x*.204,3.332,z*.204,.053,.521,.053);
      cyl(navy,0,3.688,0,.107,.24,.503,0,0,4).rotation.y=P/4;
      oval(gold,0,3.814,0,.074,.081,.074);
      break;
    }
    case 'sink':{
      // The trap, supply pipes and mounting plate stay fixed to the back.
      b(0xA9DADF,0,.578,-.334,1.04,1.156,.091,.026);
      b(silver,0,.99,-.263,.832,.254,.096,.026);
      for(const s of both){
        cyl(steel,.286*s,.69,-.268,.089,.107,.089,H);
        pipe(silver,.031,[[.286*s,.69,-.257],[.286*s,.692,-.158],[.286*s,.891,-.145]]);
        cyl(s>0?coral:blue,.286*s,.69,-.187,.042,.042,.042,H);
      }
      pipe(silver,.055,[[0,.862,.071],[0,.516,.071],[0,.415,-.013],[0,.509,-.141],[0,.566,-.27]]);
      cyl(steel,0,.632,.071,.072,.086);
      b(chalk,0,1.001,-.164,1.01,.119,.259,.042);
      bowl(0,.776,.099,.502,.28,.382);
      tap(0,1.061,-.193);
      soap(-.361,1.061,-.175,mint);
      break;
    }
    case 'toilet':{
      b(ice,0,.087,-.008,.574,.174,.723,.072);
      b(ice,0,.31,-.211,.481,.53,.531,.113);
      cyl(ice,0,.253,.054,.233,.337,.223).geometry.scale(1,1,1.16);
      bowl(0,.288,.136,.398,.36,.483);
      cyl(0x7ADCD9,0,.519,.136,.246,.021).geometry.scale(1,1,1.20);
      ring(ice,0,.646,.136,.333,.058,H).geometry.scale(1.02,1.244,1);
      b(chalk,0,.842,-.379,.692,.737,.331,.074);
      b(ice,0,1.193,-.379,.702,.05,.345,.022);
      b(chalk,0,1.246,-.379,.75,.081,.379,.039);
      cyl(steel,0,1.29,-.378,.087,.014);
      cyl(silver,0,1.303,-.378,.068,.018);
      b(steel,-.238,1.083,-.202,.132,.056,.058,.018);
      break;
    }
    case 'shower':{
      b(silver,0,.069,0,1.384,.138,1.303,.053);
      b(ice,0,.14,.051,1.277,.065,1.129,.027);
      for(const s of both)b(chalk,s*.645,.168,.015,.083,.116,1.257,.026);
      b(chalk,0,.166,.609,1.344,.117,.087,.026);
      cyl(steel,-.336,.177,-.18,.086,.01);
      for(let i=-1;i<=1;i++)b(navy,-.336+.033*i,.185,-.18,.012,.008,.118);
      b(silver,0,1.319,-.571,1.384,2.638,.133,.033);
      for(let i=-1;i<=1;i++)for(let j=0;j<6;j++)
        b(j===2?mint:(i+j)%2?0xC6E9EE:ice,.446*i,.382+.405*j,-.502,.433,.391,.043);
      b(deepMint,0,2.62,-.558,1.404,.081,.194,.023);
      pipe(steel,.035,[[.124,1.104,-.396],[.124,2.198,-.396],[.124,2.388,-.264],[.124,2.37,.038],[.124,2.282,.067]]);
      cyl(silver,.124,2.231,.067,.072,.121,.238);
      cyl(navy,.124,2.163,.067,.238,.033);
      for(let i=0;i<8;i++)cyl(sky,.124+.153*Math.sin(i*P/4),2.142,.067+.153*Math.cos(i*P/4),.019,.025,.019,0,0,6);
      b(silver,.124,1.09,-.39,.447,.133,.131,.053);
      for(const s of both)cyl(s>0?coral:blue,.124+s*.143,1.098,-.302,.064,.093,.064,H);
      b(chalk,-.44,1.336,-.368,.397,.063,.232,.027);
      soap(-.507,1.37,-.376,gold);
      soap(-.336,1.37,-.376,coral);
      break;
    }
    case 'vanity':{
      b(jade,0,.445,0,1.24,.883,.685,.043);
      for(const s of both){
        b(mint,.304*s,.468,.344,.576,.739,.066,.028);
        cyl(gold,s*.108,.702,.403,.043,.068,.043,H);
      }
      b(milk,0,.936,0,1.358,.116,.804,.043);
      b(deepMint,0,1.559,-.372,1.177,1.28,.07,.034);
      cyl(milk,0,1.741,-.307,.475,.082,.475,H,0,28);
      cyl(0x80C7DD,0,1.742,-.256,.421,.033,.421,H,0,28);
      b(ice,-.121,1.793,-.233,.052,.508,.014,0,0,0,-.548);
      b(ice,-.011,1.83,-.233,.024,.437,.014,0,0,0,-.548);
      bowl(0,.99,.086,.434,.194,.282);
      tap(0,.996,-.189,gold);
      soap(.521,.996,-.104,coral);
      break;
    }
    case 'kitchenSink':{
      b(wood,0,.491,0,1.784,.982,.706,.025);
      for(const s of both){
        b(0x7AC7BD,.437*s,.52,.356,.839,.819,.066,.026);
        b(milk,.227*s,.841,.406,.253,.042,.052,.018);
      }
      b(silver,0,1.006,-.001,1.896,.11,.83,.042);
      b(ice,0,1.084,-.349,1.89,.085,.137,.031);
      b(steel,-.29,1.059,.049,.938,.053,.57,.026);
      b(0x769EB3,-.29,1.087,.049,.829,.022,.487,.01);
      cyl(navy,-.259,1.104,.047,.061,.021);
      for(let i=0;i<6;i++)b(ice,.312+.097*i,1.065,.053,.034,.029,.481,.014);
      tap(-.307,1.128,-.337,silver,1.23);
      soap(.722,1.129,-.349,gold);
      break;
    }
    case 'bathtub':{
      for(const s of both)for(const t of both){
        cyl(gold,s*.611,.163,t*.208,.066,.291,.088,0,0,10);
        cyl(wood,s*.611,.037,t*.208,.089,.074,.108,0,0,10);
      }
      bowl(0,.121,0,1.148,.689,.572,ice);
      ring(chalk,0,.789,0,.515,.044,H).geometry.scale(2.069,1,1);
      cyl(0x80DBEB,0,.621,.002,.816,.027,.791,0,0,24).geometry.scale(1,1,.493);
      for(const [x,z,r] of [[-.532,.102,.116],[-.658,.008,.088],[-.459,-.008,.098],[-.256,.234,.057]])
        oval(chalk,x,.637,z,r,r*.749,r);
      pipe(steel,.041,[[.813,.459,-.414],[.813,.897,-.414],[.741,1.026,-.332],[.674,.989,-.144],[.671,.887,-.105]]);
      cyl(silver,.671,.882,-.105,.058,.068);
      rod(silver,[.813,.735,-.402],[.734,.689,-.248],.045);
      oval(gold,-.053,.684,-.168,.121,.057,.093);
      break;
    }
    case 'counter':{
      b(wood,0,.518,0,1.662,1.036,.738,.046);
      b(cocoa,-.403,.552,.365,.746,.795,.046);
      b(birch,-.402,.569,.433,.807,.066,.205,.017);
      b(maple,-.402,.148,.433,.807,.066,.205,.017);
      for(let i=0;i<3;i++){
        b(0x7AC7BD,.397,.274+.283*i,.381,.759,.254,.084,.032);
        b(wood,.397,.295+.283*i,.442,.212,.049,.057,.024);
        const x=-.623+i*.218;
        cyl([milk,gold,mint][i],x,.724,.443,.091,.239,.078);
        cyl(cocoa,x,.847,.443,.064,.012);
        cyl(ice,x,.317,.443,.092,.267);
        cyl(coral,x,.461,.443,.097,.042);
      }
      b(birch,0,1.055,.03,1.819,.133,.965,.049);
      b(maple,.388,1.143,.097,.631,.044,.356,.021,0,.131);
      for(const [x,z] of [[.349,.107],[.534,.009]]){
        oval(coral,x,1.249,z,.098,.087,.1);
        cyl(0x2E9465,x,1.332,z,.034,.045,.051,0,0,7);
      }
      break;
    }
    case 'radiator':{
      for(const s of both){
        b(steel,s*.493,.116,0,.105,.232,.261,.036);
        cyl(steel,s*.721,.759,0,.069,.133,.069,0,H);
      }
      for(const y of [.24,.761])cyl(silver,0,y,0,.071,1.374,.071,0,H);
      for(let i=0;i<9;i++)b(i%2?ice:chalk,-.612+i*.153,.517,0,.121,.776,.237,.055);
      cyl(silver,.803,.846,0,.041,.206);
      ring(coral,.803,.968,0,.09,.021,H);
      b(rust,.803,.967,0,.189,.025,.027);
      b(rust,.803,.967,0,.027,.025,.189);
      break;
    }
    case 'towelRack':{
      for(const s of both){
        b(navy,s*.53,.041,0,.122,.082,.523,.029);
        cyl(gold,s*.53,.594,-.093,.035,1.12);
        rod(steel,[s*.53,.798,-.093],[s*.53,.798,.137],.031);
      }
      cyl(gold,0,1.146,-.093,.036,1.118,.036,0,H);
      cyl(silver,0,.801,.137,.036,1.118,.036,0,H);
      b(mint,-.093,.813,-.093,.702,.786,.119,.051);
      for(const s of both)b(milk,-.093,.501,-.093+.058*s,.687,.054,.012);
      b(coral,.202,.578,.137,.41,.553,.122,.053);
      for(const y of [.356,.415])b(sun,.203,y,.197,.39,.024,.011);
      break;
    }
    case 'planter':{
      b(wood,0,.067,0,1.522,.134,.528,.044);
      b(0xCE6646,0,.327,0,1.696,.474,.645,.069);
      b(0xF39C62,0,.541,0,1.809,.123,.747,.052);
      b(cocoa,0,.6,0,1.624,.057,.553,.027);
      for(let i=0;i<6;i++){
        const x=-.667+i*.267;
        oval(i%2?0x339955:0x61B35B,x,.68,.023,.195,.127,.214);
        bud(x,.859+[.049,.135,0][i%3],i%2?-.088:.115,[sun,coral,milk,0xF19ACC][i%4],i);
      }
      break;
    }
    case 'fence':{
      for(const y of [.287,.795])b(wood,0,y,-.036,2.132,.158,.13,.023);
      for(let i=0;i<7;i++){
        const x=(i-3)*.306;
        const c=i%2?0xE9AB65:birch;
        b(c,x,.531,.069,.234,1.062,.104,.016);
        const tip=new THREE.Shape();
        tip.moveTo(-.117,0);tip.lineTo(.117,0);tip.lineTo(0,.172);tip.closePath();
        put(new THREE.ExtrudeGeometry(tip,{depth:.104,bevelEnabled:false}),c,x,1.046,.017);
        for(const y of [.287,.795])cyl(wood,x,y,.124,.024,.013,.024,H,0,7);
      }
      break;
    }
    case 'hedge':{
      b(wood,0,.067,0,1.929,.134,.477,.047);
      b(0x287847,0,.429,0,2.109,.776,.661,.143);
      for(let i=0;i<5;i++){
        const x=(i-2)*.413,y=[.723,.813,.779,.839,.734][i];
        b(i%2?0x57BA5C:0x5FB250,x,y,0,.529,.49,.713,.195);
        oval(0x91D052,x-.089,y+.203,.059,.154,.106,.178);
        oval(0x45A558,x+.025,y-.17,.309,.145,.163,.084);
        if(i%2===0)oval(gold,x-.107,y-.074,.35,.052,.06,.049);
      }
      break;
    }
    case 'pottery':{
      const p=[[0,0],[.214,0],[.252,.06],[.252,.114],[.341,.228],[.406,.386],[.383,.572],
        [.287,.743],[.255,.854],[.317,.885],[.317,.988],[.251,.988],[.208,.837],[0,.718]];
      put(new THREE.LatheGeometry(p.map(k=>new THREE.Vector2(...k)),20),0xCA5D37,0,0,0);
      ring(gold,0,.935,0,.308,.032,H);
      for(const y of [.309,.521])ring(milk,0,y,0,.383,.016,H);
      cyl(cocoa,0,.934,0,.249,.029);
      for(let i=0;i<4;i++){
        const a=i*H+.31;
        bud(.16*Math.cos(a),1.161+i*.019,.164*Math.sin(a),[sun,coral,milk,0xED85C8][i],a);
      }
      break;
    }
    case 'slats':{
      for(const s of both){
        b(cocoa,s*.811,.071,0,.198,.142,.498,.03);
        b(wood,s*.811,.93,0,.114,1.717,.139,.025);
        b(gold,s*.811,1.745,0,.135,.099,.16,.022);
      }
      for(const y of [.187,1.618]) b(wood,0,y,0,1.579,.113,.102,.018);
      for(let i=0;i<9;i++) b(i%2?birch:maple,-.661+i*.165,.911,0,.132,1.381,.063,.017,0,.362);
      break;
    }
    default: throw new RangeError('Unknown prop '+id);
  }
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group,true);
  const offset = bounds.getCenter(new THREE.Vector3());
  offset.y = bounds.min.y;
  for(const child of group.children) child.position.sub(offset);
  group.updateMatrixWorld(true);
  return group;
}
