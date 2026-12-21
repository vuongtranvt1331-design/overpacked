// Regenerate self-contained, independently loadable street addresses with Node.js.
// X goes right, Z goes toward the near edge, and one quarter-turn faces +X.
import {writeFileSync,mkdirSync,readFileSync,existsSync} from 'node:fs';
const here=new URL('./',import.meta.url),files=new URL('./levels/',here);
mkdirSync(files,{recursive:true});
const round=n=>Math.round(n*100000)/100000;
const row=a=>a.map(x=>typeof x==='number'?round(x):x);
const levels=[];
const dims={
  sink:[1.04,.86],toilet:[.8,1.19],shower:[1.4,1.31],vanity:[1.36,.84],kitchenSink:[1.9,.85],
  bathtub:[2.32,1.14],counter:[1.82,.99],radiator:[1.70,.26],towelRack:[1.18,.52],stove:[1.05,.94],
  planter:[1.81,.75],fence:[2.13,.23],hedge:[2.18,.75],pottery:[.82,.82],slats:[1.82,.5],
  bed:[1.42,2.27],lamp:[.86,.86],cabinet:[1.29,.71],fridge:[1.04,1],chair:[.69,.73],
  plant:[.77,.87],table:[2.45,1.14],mailbox:[.65,.85],hydrant:[.78,.54],cone:[.51,.51],
  bbq:[1.35,.85],bookcase:[1.65,.52],piano:[1.9,.8],desk:[1.65,.75],pool:[3,2.15],parasol:[1.6,1.6],
  bench:[1.8,.66],doghouse:[1.1,1.25],sideboard:[1.5,.52],bush:[1.05,1.05],tree:[1.85,1.85],
  coffeeTable:[1.08,.58],nightstand:[.62,.58],loveseat:[1.86,.76]
};
function address(id,name,brief,region,difficulty,par,bonus,spawn,truckZ=0){
  const l={id,name,brief,region,difficulty,par,bonus,spawn:row(spawn),cargo:[],walls:[],devices:[],
    fixtures:[],truck:{x:9.8,z:truckZ,cols:3,rows:2},rooms:[],house:[],patio:[]};
  levels.push(l);
  const room=(name,left,top,right,bottom)=>l.rooms.push(row([(left+right)/2,(top+bottom)/2,right-left,bottom-top,name]));
  const prop=(id,x,z,turn=0,k=1)=>{
    const [w,d]=dims[id];
    l.fixtures.push(row([id,x,z,(turn%2?d:w)*k,(turn%2?w:d)*k,turn]));
  };
  const cargo=(id,x,z)=>l.cargo.push(row([id,x,z,0]));
  const device=(type,x,z,w,d,dx=0,dz=0)=>l.devices.push(row([type,x,z,w,d,dx,dz]));
  // Door gaps and windows are cut out of each rail instead of intersecting it.
  function rail(vertical,at,start,finish,gaps=[]){
    const dims=(a,b)=>row(vertical?[at,(a+b)/2,.28,b-a]:[(a+b)/2,at,b-a,.28]);
    for(const [mid,len,material,px,pz] of gaps.sort((a,b)=>a[0]-b[0])){
      const left=mid-len/2,right=mid+len/2;
      if(left<start-.001||right>finish+.001)throw new Error('Bad opening '+id+' '+[at,start,left,right,finish]);
      if(left-start>.001)l.walls.push(dims(start,left));
      if(material==='glass')l.fixtures.push(['glass',...dims(left,right),vertical?1:0]);
      if(material==='gate')device('gate',...dims(left,right),px,pz);
      if(material==='auto')device('auto',...dims(left,right));
      start=right;
    }
    if(finish-start>.001)l.walls.push(dims(start,finish));
  }
  return {l,room,prop,cargo,device,h:(...a)=>rail(false,...a),v:(...a)=>rail(true,...a)};
}

// The first address is arranged by hand so the first box has a clear line to the truck.
function first(){
  const {l,h,v,room,prop,cargo}=address(1,'Chào buổi sáng','Đưa thùng giấy qua cửa bên phải. Bê qua dốc lên sàn gỗ rồi đặt, hoặc ngắm và ném vào xe.',0,1,111,'noSlap',[-4.16,-.03]);
  l.house=[-5.72,0,14.56,14.44];l.patio=[-.56,-9.24,9.29,3.49];
  room('bath',-13,-7.22,-8.35,-2.42);room('kitchen',-8.35,-7.22,1.56,-2.42);
  room('living',-13,-2.42,1.56,2.42);
  room('bed',-13,2.42,-6.31,7.22);room('study',-6.31,2.42,1.56,7.22);
  h(-7.22,-13.14,1.70,[[-1.43,2.56]]);
  h(7.22,-13.14,1.70,[[-8.28,2.58,'glass']]);
  v(-13,-7.08,7.08,[[.07,2.74,'glass']]);
  v(1.56,-7.08,7.08,[[-4.85,3.12,'glass'],[0,3.95],[4.82,2.94,'glass']]);
  h(-2.42,-12.86,1.42,[[-10.43,2.35],[-4.73,2.55],[-.55,2.43]]);
  h(2.42,-12.86,1.42,[[-8.31,2.78],[-2.86,2.52]]);
  v(-8.35,-7.08,-2.56);v(-6.31,2.56,7.08);
  prop('toilet',-12.22,-6.29);prop('vanity',-10.93,-6.55);prop('shower',-9.28,-6.30);
  prop('towelRack',-12.46,-4.23,1);
  prop('fridge',-7.54,-6.41);prop('kitchenSink',-5.92,-6.56);prop('counter',-3.99,-6.52);
  prop('stove',.57,-6.45);prop('pottery',-7.5,-3.28);
  prop('table',-4.09,-4.02,0,.76);
  prop('lamp',-12.28,-1.65);prop('piano',-11.58,1.73,2);prop('plant',-9.43,-1.64);
  prop('sideboard',-5.38,1.94,2);prop('bench',-2.73,-1.89);prop('pottery',.68,1.56);
  prop('coffeeTable',-9.55,-.25,1);
  prop('bed',-11.63,5.74,2,1.08);prop('cabinet',-10.14,6.61,2);prop('nightstand',-10.3,5.57,2);prop('lamp',-12.25,3.34);
  prop('bookcase',-5.08,6.7,2);prop('desk',-.56,6.5,2);prop('plant',.82,5.79);
  prop('radiator',-5.91,4.17,1);
  prop('bbq',-4.07,-9.72);prop('bench',-.31,-10.38);prop('parasol',2.26,-9.03);
  prop('pool',-7.31,-9.27);prop('tree',-11.83,-9.52);prop('bush',-10.21,-8.47);
  prop('tree',4.8,-8.9);prop('hedge',4.92,-6.17,1);prop('fence',2.94,-5.27,1);
  prop('mailbox',3.31,2.52,3);prop('planter',2.83,5.17,1);
  prop('tree',-11.77,9.52);prop('bush',-10.12,9.86);prop('doghouse',-7.27,8.50,2);
  prop('hedge',-4.69,9.97);prop('bench',-1.66,8.28);prop('planter',.55,8.3);
  prop('fence',3.86,8.86,1);prop('tree',2.49,9.83);
  cargo('box',-2.89,0);cargo('sofa',-7.41,-.68);cargo('tv',-7.44,1.47);
  cargo('chair',-2.56,-3.99);cargo('bag',-8.28,5.29);cargo('monitor',-2.29,4.83);
  cargo('suitcase',3.84,-2.83);
}
first();

// Each job defines its own packing list, architectural plan and equipment.
// An upper-case S/T is a long sofa/table, lower-case s/t is luggage/a television.
const goods={b:'box',s:'suitcase',c:'chair',S:'sofa',T:'table',g:'fragile',t:'tv',h:'bag',p:'plant',
  r:'radio',u:'battery',k:'books',w:'washer',f:'fan',x:'crate',B:'bed'};
const jobs=`
Sân phơi nắng|B|-|bswhcfkp|Kéo máy giặt ra sân. Giữ lối vào xe thông thoáng để mang chậu cây lên sau.
Gara của bác Tư|H|gate|uxrhtcbws|Đứng trên nút để ném hàng qua cổng hoặc đi vòng ra cửa bên.
Quán cóc dọn bàn|G|-|bTcchBfskx|Dọn lối qua phòng khách, nhấc bếp từ và đưa đồ qua cửa rộng.
Vườn sau cơn mưa|D|mud garden|pgbhuSxrcwsk|Đưa hàng qua cửa hông và tránh vùng bùn giữa vườn.
Đèn treo hai lối|C|split auto|brusckftwbShxu|Đến gần cửa tự động rồi chọn một trong hai bệ bật để chuyển đồ nhẹ.
Xưởng in cuối ngõ|E|gate warp|kSbhtfwucrkxghsb|Chọn nút mở cửa, cổng dịch chuyển hoặc đi bộ qua lối bên.
Đường ray sơn đỏ|A|double|cxuhskbrtwfTbghurs|Quan sát hai thanh chắn và chọn thời điểm đưa hàng qua sân.
Kho hàng thất lạc|B|lanes home|sShukTbwxfBcrgshkcub|Theo băng chuyền ra xe và dùng cổng bên sân để quay về.
Đêm hội bên hồ|F|double warp|bxSTucfrhBskwuftgchksbx|Lấy đồ ở cả trong nhà lẫn sân sau và đưa lên xe trước giờ hội.
`.trim().split('\n').map(s=>s.split('|'));

const hit=([x,z,w,d],[a,b,u,v],pad=0)=>
  Math.abs(x-a)<(w+u)/2+pad-1e-5&&Math.abs(z-b)<(d+v)/2+pad-1e-5;
const bounds=([x,z,w,d])=>Math.abs(x)+w/2<13.945&&Math.abs(z)+d/2<11.445;
const long=id=>['table','sofa','bed','workstation','bench','bookcase','sideboard'].includes(id);
const actual={bed:[2.38,1.47],monitor:[.60,.45],toilet:[.8,1.1],bbq:[1.32,.84],
  parasol:[1.28,1.28],bench:[1.72,.66],workstation:[1.68,.84],stove:[1.04,.94],
  cabinet:[1.3,.72],bookcase:[1.56,.6],coffeeTable:[1.2,.66],sideboard:[1.48,.64],nightstand:[.8,.68]};
const size=id=>actual[id]||[long(id)?1.655:.82,.8];
function obstacles(l){
  const map=[...l.walls,...l.fixtures.map(f=>f.slice(1,5)),[10.64,l.truck.z,6.6,l.truck.rows*1.78]];
  for(const [id,x,z,w,d,a,b] of l.devices){
    map.push([x,z,w+(id==='bumper'?2*Math.abs(a):0),d+(id==='bumper'?2*Math.abs(b):0)]);
    if(id==='gate'||id==='portal')map.push([a,b,1.54,1.54]);
    if(id==='spring')map.push([x+a,z+b,1.14,1.14]);
  }
  return map;
}
const patterns={
  // Top and bottom wing split points, central wall count and preferred egress.
  A:[[.348],[.36,.63],0,0],B:[[.393],[.327,.665],1,-1],C:[[.325,.656],[.499],0,1],
  D:[[.473],[.424],1,2],E:[[.328,.674],[.355,.678],2,0],F:[[.339],[.327,.689],0,-1],
  G:[[.34,.663],[.388],2,1],H:[[.5],[.339,.664],1,0]
};
function house(id,job,pass){
  const [name,key,machines,tiles,brief]=job,has=k=>machines.split(' ').includes(k);
  const region=id===10?5:Math.floor((id-1)/2),difficulty=Math.ceil(id/2);
  let seed=id*971623+pass*82279;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const [up,down,partitions,dir]=patterns[key];
  const L=pick([-13.24,-13.04,-12.78]),R=pick([.86,1.14,1.38,1.59]);
  const width=R-L,z=pick([-.48,-.28,0,.31,.5]),hh=pick([2.42,2.52,2.61]);
  const gate=has('gate'),closed=dir===2&&!gate,side=dir<0?-1:dir>0?1:pick([-1,1]);
  const truckZ=pick([-.8,0,.8]);
  const large=[...tiles].filter(c=>long(goods[c])).length;
  const par=Math.round((tiles.length*12+large*8+16+(gate||closed?15:0)+(partitions*4))/5)*5;
  const bonus=['noSlap','noJump','useDevice','jumpOnce','noSlap','useDevice','useDevice','noHit','useDevice','noHit'][id-1];
  const spawn=[R-4.57,z-.38];
  const {l,h,v,cargo,prop,room,device}=address(id,name,brief,region,difficulty,par,bonus,spawn,truckZ);
  l.truck.rows=id<=5?2:id===10?4:3;
  l.house=row([(R+L)/2,0,width,14.72]);
  l.patio=row([-1.7,-9.38,9.74,3.48]);
  const rooms=[],extra=[];
  // Both wings open onto a common hall. Several homes have a second outside door.
  const right=[gate?[z,3.68,'gate',R-1.63,z]:closed?[z,3.57,'glass']:[z,pick([3.24,3.42,3.78,4.01]),has('auto')?'auto':undefined]];
  for(const s of [-1,1]){
    const spans=s===-1?up:down,divs=[L,...spans.map(f=>L+width*f+(random()-.5)*.36),R];
    const outer=s*7.36,inner=z+s*hh,len=Math.abs(outer-inner),mid=(outer+inner)/2;
    const low=Math.min(inner,outer),high=Math.max(inner,outer);
    const rear=[],gaps=[];
    const exterior=s===side||(gate&&key==='H')||key==='E';
    right.push([mid-s*.16,Math.min(len-1,exterior?2.96:2.82),exterior?undefined:'glass']);
    const names=s===-1?['bath',...(divs.length===4?['study']:[]),'kitchen']:
      ['bed',...(divs.length===4?['study']:[]),up.length===2||down.length===2?'garage':'study'];
    for(let j=0;j<divs.length-1;j++){
      const a=divs[j],b=divs[j+1],w=b-a,x=(a+b)/2,kind=names[j];
      const opening=kind==='bed'&&tiles.includes('B')?3.24:Math.min(w-1.05,pick([2.56,2.76,3.04,3.24]));
      const door=x+(random()-.5)*Math.min(1.28,w-opening-.72);
      gaps.push([door,opening]);
      if(w>7.12&&key!=='H'&&kind!=='bed') {
        gaps.pop();gaps.push([a+w*.253,2.48],[b-w*.246,2.53]);
      }
      if(j>0){
        const gap=(key==='B'||key==='F'||key==='E')&&j===divs.length-2&&j>1;
        v(a,low+.14,high-.14,gap?[[mid-s*.28,2.28]]:[]);
      }
      if(j===divs.length-2&&s<0&&w>6.1){
        rear.push([b-1.89,2.46]);
      }else if(j===divs.length-2||w>6.47){
        rear.push([b-1.66,2.21,'glass']);
      }
      rooms.push({s,kind,x,mid,inner,outer,a,b,w,len,door,exit:exterior&&j===divs.length-2});
      room(kind,a,low,b,high);
    }
    h(outer,L-.14,R+.14,rear);
    h(inner,L+.14,R-.14,gaps);
  }
  v(L,-7.22,7.22,[[z,2.72,'glass']]);v(R,-7.22,7.22,right);
  const sections=[L,...partitions===2?[L+3.83,L+7.06]:partitions===1?[L+5.33]:[],R];
  for(let i=1;i<sections.length;i++){
    room('living',sections[i-1],z-hh,sections[i],z+hh);
    if(i>1)v(sections[i-1],z-hh+.14,z+hh-.14,[[z+(tiles.includes('B')||gate?0:((id+i)%2?-.52:.52)),tiles.includes('B')||gate?3.53:2.86]]);
  }
  const front=(type,x,dz,w,d,a=0,b=0)=>device(type,x,z+dz,w,d,a,b);
  if(has('belt'))front('belt',4.06,0,3.77,2.07,1.88,0);
  if(has('reverse'))front('belt',4.39,.12,3.48,2.17,-1.73,0);
  if(has('lanes')){front('belt',4.23,-1.14,3.79,1.84,1.72,0);front('belt',4.23,1.14,3.79,1.84,-1.76,0)}
  if(has('mud'))front('mud',4.44,.01,3.8,4.16);
  if(has('current'))front('belt',4.43,0,2.43,5.07,0,id%2?1.46:-1.46);
  if(has('ice'))front('ice',4.49,0,4.07,4.78);
  if(has('pair')){front('ice',4.29,-1.45,3.73,2.31);front('mud',4.21,1.45,3.68,2.31)}
  if(has('spring'))front('spring',2.92,0,1.5,1.5,3.09,0);
  if(has('split'))for(const s of [-1,1])front('spring',2.93,s*1.63,1.57,1.51,3.01,-s*.98);
  if(has('warp')||has('round')){
    front('portal',L+1.53,-.82,1.53,1.53,4.57,z-3.99);
  }
  if(has('home')||has('round'))front('portal',4.89,4.1,1.53,1.53,L+2.01,z+1.13);
  if(has('bumper'))front('bumper',4.85,0,.93,1.09,0,2.86);
  if(has('double')){
    front('bumper',3.18,-.15,.83,1.05,0,2.33);
    front('bumper',5.63,.07,.85,1.09,0,-2.53);
  }
  if(has('drift')||has('slip')||has('dodge')){
    front('bumper',4.84,.02,.84,1.05,0,2.47);
    if(has('dodge'))front('spring',2.59,0,1.36,1.36,3.67,0);
    else front(has('drift')?'belt':'ice',2.99,0,2.09,2.78,has('drift')?1.77:0,0);
  }
  const fixed=obstacles(l);
  fixed.push([...spawn,.89,.89],[spawn[0],spawn[1]+1.37,.89,.89]);
  const free=(r,pad=.055)=>bounds(r)&&!fixed.some(q=>hit(q,r,pad));
  function place(id,x,z,turn=0,k=1){
    const [w,d]=dims[id],r=[x,z,(turn%2?d:w)*k,(turn%2?w:d)*k];
    if(!free(r,.038))return false;
    fixed.push(r);prop(id,x,z,turn,k);return true;
  }
  for(const r of rooms){
    const {a,b,s,outer,kind,w,inner,mid}=r,t=s===1?2:0;
    const along=(id,offset,k=1)=>place(id,a+offset,outer-s*(.25+dims[id][1]*k/2),t,k);
    if(kind==='bath'){
      along('toilet',.79,.95);along(id%2?'vanity':'sink',1.97,.93);
      if(w>5.71&&id%3===0)along('bathtub',3.92,.96);else along('shower',3.38,.9);
      if(w>6.37)along('towelRack',w-1.01);
    }else if(kind==='bed'){
      if(tiles.includes('B')){
        const at=[r.door,r.inner+r.s*2.08];
        cargo('bed',...at);fixed.push([...at,2.38,1.47]);
      }else along('bed',w>5.64?1.48:1.17,.96);
      along('nightstand',tiles.includes('B')?.79:w>5.64?2.73:2.39,.99);
      along('cabinet',w-1.03,.95);
    }else if(kind==='kitchen'){
      if(w<5.24){
        along('fridge',.73,.8);along('stove',1.78,.82);along('kitchenSink',3.14,.76);
      }else{
        along('fridge',.82,.96);along('stove',2.07,.96);along('kitchenSink',3.71,.91);
        if(w>9.66)along('counter',5.62,.85);
      }
    }else if(kind==='study'){
      along('desk',1.19,.99);
      along('bookcase',2.97,w>4.3?.92:.73);
    }else if(kind==='garage'){
      along('sideboard',1.15);along('cabinet',2.69,.89);
    }else{
      along('piano',1.33,.96);along('plant',2.89,.86);
    }
    if(w>6.2&&!r.exit&&kind!=='bath')place(kind==='bed'||kind==='study'?'lamp':'plant',b-.72,mid+s*.49,t,.8);
    if(!r.exit&&w>5.5&&kind==='bath')place('towelRack',a+.53,inner+s*1.51,1,.85);
  }
  // A matching sofa and low table face one another. Avoid blocking room doors.
  const offers=[];
  for(let x=L+1.3;x<R-1.16;x+=.2){
    if(partitions===2&&x<sections.at(-2)+1.23&&x>L+1.86)continue;
    const y=z-hh+.87,chair=[x,y,1.86,.8],table=[x,y+1.17,1.08,.58];
    if(!free(chair,.12)||!free(table,.16))continue;
    const avoidDoors=Math.min(...rooms.filter(r=>r.s<0).map(r=>Math.abs(x-r.door)));
    offers.push({x,y,score:Math.min(avoidDoors,2.5)-Math.abs(x-L-4)*.14});
  }
  const seat=offers.sort((a,b)=>b.score-a.score)[0];
  if(!seat)throw Error('No lounge area');
  if(tiles.includes('S')){
    cargo('sofa',seat.x,seat.y);fixed.push([seat.x,seat.y,...size('sofa')]);
  }else place('loveseat',seat.x,seat.y);
  place('coffeeTable',seat.x,seat.y+1.17);
  for(const s of [-1,1]){
    place(s===1?'plant':'lamp',L+.79,z+s*(hh-.73),0,.85);
    for(const x of [L+4.09,L+9.15,R-1.89]){
      if(!l.walls.some(([wx,wz,ww])=>Math.abs(wz-(z+s*hh))<.03&&Math.abs(wx-x)<ww*.5-.78))continue;
      place(s===1?'sideboard':'radiator',x,z+s*(hh-.59),s===1?2:0,.81);
    }
  }
  // The backyard is kept free of cargo clutter at dining-table height.
  place('bbq',-5.28,-9.86);place('bench',-3.18,-10.47);
  place('parasol',1.99,-9.68);place('tree',-11.92,-9.61,0,.97);
  if(id%3===1)place('pool',-8.34,-9.14);
  else {place('bench',-8.78,-8.67);place('bush',-7.21,-10.11)}
  place('tree',4.63,-8.98,0,.8);
  for(const s of [-1,1]){
    place(s===-1?'hedge':'fence',3.98,s*6.91,1);
    place('planter',2.65,s*6.64,1,.84);
    place(s===-1?'hydrant':'mailbox',5.72,s*5.96,3);
  }
  place('tree',pick([-11.84,-10.84]),9.42);place('bush',-9.21,10.51);
  if(id===2||id===8)place('doghouse',-7.51,8.59,2);
  else place('planter',-7.51,8.59,2);
  place('hedge',-5.67,10.34);
  place(id%2?'planter':'bench',-.64,8.34);
  place('tree',2.68,9.54);place('fence',.29,10.83);
  if(has('garden')){
    place('slats',-3.11,10.44);
    place('pottery',4.74,z+side*4.42);
  }
  if(id===2||id===5||id===8){
    const [x,y]=id===2?[-5.41,8.73]:id===5?[4.52,-4.52]:[-3.46,8.63];
    if(!free([x,y,.72,.72],.22))throw Error('No room for pet');
    l.pet={kind:id===5?'cat':'dog',x,z:y};fixed.push([x,y,.72,.72]);
  }
  // Only offer plausible addresses for each item. Packed boxes on the path
  // have already been carried outside. Clothes and luggage stay in dry rooms.
  const candidates=[];
  const spot=(x,y,zone)=>candidates.push({x,z:y,zone,roll:random()});
  for(const r of rooms){
    const d=(r.kind==='bed'?1.35:1.99);
    for(const x of [r.door,r.a+r.w*.49,r.b-1.17,r.a+1.14])spot(x,r.inner+r.s*d,r.kind);
    for(let x=r.a+.97;x<r.b-.89;x+=1.65){
      spot(x,r.inner+r.s*.93,r.kind);spot(x,r.inner+r.s*2.42,r.kind);
    }
  }
  for(const xx of [L+1.55,L+3.15,L+5.47,L+7.96,R-2.24]){
    for(const dz of [-1.25,.19,1.31])spot(xx,z+dz,'living');
  }
  for(const [x,y] of [[-1.11,-9.2],[-4.98,-8.64],[-2.47,-8.64],[.23,-8.64]])spot(x,y,'patio');
  for(const s of [-1,1]){
    for(const x of [2.71,4.63,6.42])spot(x,4.16*s,'yard');
    for(const x of [3.27,5.31])spot(x,3.47*s,'yard');
  }
  const used={};
  const areas={
    table:['kitchen','living'],tv:['living'],washer:['bath','garage'],battery:['garage','study'],
    books:['study','bed','living'],fragile:['living','study','kitchen'],radio:['living','study','garage','kitchen'],
    chair:['kitchen','study','patio'],fan:['study','bed','living','kitchen'],
    crate:['garage','yard','patio'],plant:['patio','yard','living'],
    suitcase:['bed','living','garage','yard'],bag:['bed','living','garage','yard'],
    box:['yard','garage','living','study','bed']
  };
  for(const type of Object.keys(areas)){
    for(let j=0;j<[...tiles].filter(c=>goods[c]===type).length;j++){
    const prefer=areas[type];
    const score=p=>p.roll*.52-prefer.indexOf(p.zone)*.69-(used[p.zone]||0)*.27;
    const trySpots=candidates.filter(p=>prefer.includes(p.zone)).sort((a,b)=>score(b)-score(a));
    if(type==='box'&&!j)trySpots.unshift({x:spawn[0]+1.23,z:spawn[1],zone:'living'});
    let ok=false;
    for(const p of trySpots){
      const r=[p.x,p.z,...size(type)];
      if(!free(r,j===0?.21:.27))continue;
      if(long(type)&&!['living','garage','kitchen'].includes(p.zone))continue;
      if(l.cargo.some(([,a,b])=>Math.hypot(a-p.x,b-p.z)<1.67))continue;
      cargo(type,p.x,p.z);fixed.push(r);used[p.zone]=(used[p.zone]||0)+1;ok=true;break;
    }
    if(!ok)throw Error('No cargo position for '+type);
    }
  }
  if(l.cargo.length!==tiles.length)throw Error('Wrong cargo count');
  for(const required of ['nightstand','coffeeTable','toilet','stove','kitchenSink','fridge','bbq']){
    if(!l.fixtures.some(([type])=>type===required))throw Error('Missing '+required);
  }
  return l;
}

function validate(l,solo=false){
  const obs=obstacles(l);
  if(l.pet)obs.push([l.pet.x,l.pet.z,.72,.72]);
  const all=[...obs,...l.cargo.map(([id,x,z])=>[x,z,...size(id)]),[...l.spawn,.884,.884],[l.spawn[0],l.spawn[1]+1.37,.884,.884]];
  for(const [i,r] of all.entries())for(const q of all.slice(i+1))if(hit(r,q))throw Error('Overlap '+[r,' / ',q]);
  for(const r of all)if(!bounds(r))throw Error('Outside '+r);
  const fixed=[...l.walls,...l.fixtures.map(f=>f.slice(1,5)),...l.devices.filter(d=>d[0]==='gate').map(d=>d.slice(1,5)),
   [10.64,l.truck.z,6.6,l.truck.rows*1.78]];
  if(solo)for(const [id,x,z] of l.cargo)if(long(id))fixed.push([x,z,...size(id)]);
  const grid=(hx,hz)=>{
    const n=4,w=28*n,h=23*n;
    const seen=new Uint8Array(w*h),queue=[];
    function at(x,z){
      const ix=Math.round((x+14)*n),iz=Math.round((z+11.5)*n);
      if(ix<0||ix>=w||iz<0||iz>=h)return;
      const k=ix+w*iz;if(seen[k])return;
      const xx=ix/n-14,zz=iz/n-11.5,r=[xx,zz,hx*2,hz*2];
      seen[k]=1;
      if(!bounds(r)||fixed.some(f=>hit(r,f)))return;
      queue.push([xx,zz]);
    }
    at(5.98,l.truck.z);
    for(const [x,z] of queue){at(x+1/n,z);at(x-1/n,z);at(x,z+1/n);at(x,z-1/n)}
    return (cx,cz,d)=>queue.some(([x,z])=>Math.abs(x-cx)<d&&Math.abs(z-cz)<d);
  };
  const walk=grid(.47,.47),carry=solo?null:grid(.85,.5);
  if(!walk(...l.spawn,.48))throw Error('cannot reach truck');
  for(const [id,x,z] of l.cargo){
    if(solo&&long(id))continue;
    if(!walk(x,z,.48))throw Error('inaccessible '+[id,x,z]);
    if(long(id)&&!carry(x,z,.53))throw Error('large '+[id,x,z]);
    if(id==='bed'&&!grid(1.2,.76)(x,z,.56))throw Error('bed too tight');
  }
  for(const d of l.devices)if(d[0]==='gate'&&!walk(d[5],d[6],.47))throw Error('inaccessible pressure plate');
}
validate(levels[0]);
for(const [i,job] of jobs.entries()){
  let error;
  const approvedSeed=[0,0,4,0,0,0,0,0,70][i];
  for(let trial=0;trial<88;trial++){
    const pass=(trial+approvedSeed)%88;
    levels.length=i+1;
    try{
      const l=house(i+2,job,pass);validate(l);
      console.log(l.id,l.name,l.cargo.length,'items',l.fixtures.length,'fixtures, pass',pass);
      error=null;break;
    }catch(e){error=e}
  }
  if(error)throw Error('Mission '+(i+2)+' '+error.message);
}
// Convert actual fittings into removal targets. Unhook them from the room's
// static collision list so the player never grabs a duplicate object.
function prepareRemoval(l){
  const find=id=>l.cargo.find(q=>q[0]===id);
  function swap(old,id,which=0){
    const target=l.cargo.filter(q=>q[0]===old)[which];
    if(!target)throw Error('Missing '+old+' at '+l.id);
    if(id==='monitor'){target[0]=id;return}
    const i=l.fixtures.findIndex(q=>q[0]===(id==='workstation'?'desk':id));
    if(i<0)throw Error('Missing fixture '+id);
    const [,x,z]=l.fixtures.splice(i,1)[0];
    target.splice(0,4,id,x,z,0);
  }
  switch(l.id){
    case 2:swap('books','workstation');break;
    case 3:swap('bag','bbq');swap('washer','toilet');break;
    case 4:
      find('bed')[1]=-10.84;
      swap('box','parasol');swap('books','monitor');swap('fan','toilet');break;
    case 5:
      swap('battery','toilet');swap('books','monitor');swap('crate','bench');break;
    case 6:
      swap('books','workstation');swap('battery','toilet',1);swap('crate','bbq');break;
    case 7:
      swap('books','workstation');swap('books','monitor');swap('box','parasol',1);break;
    case 8:
      swap('books','workstation');swap('bag','toilet');swap('radio','bbq',1);swap('crate','bench');break;
    case 9:
      swap('books','monitor');swap('books','toilet');swap('crate','bbq');swap('bag','parasol');break;
    case 10:
      swap('books','workstation');swap('books','toilet');swap('fan','bbq',1);swap('crate','parasol');swap('crate','bench');break;
  }
  const starter=find(l.id===4?'suitcase':'box');
  starter[1]=round(l.spawn[0]+1.23);starter[2]=l.spawn[1];
  // Keep each piece in its actual furnished room, including the display
  // objects modelled on the shelves and the lamp attached to the nightstand.
  const extras={
    4:['stove','cabinet'],
    5:['coffeeTable','plant','cabinet'],
    6:['stove','bookcase','cabinet','coffeeTable'],
    7:['bookcase','coffeeTable','nightstand','cabinet'],
    8:['stove','sideboard','coffeeTable','nightstand','plant'],
    9:['stove','bookcase','cabinet','nightstand','coffeeTable','plant'],
    10:['stove','bookcase','cabinet','nightstand','coffeeTable','plant','cabinet']
  }[l.id]||[];
  for(const type of extras){
    const i=l.fixtures.findIndex(q=>q[0]===type);
    if(i<0)throw Error('Missing '+type+' for address '+l.id);
    const [,x,z]=l.fixtures.splice(i,1)[0];
    l.cargo.push([type,x,z,0]);
  }
  if(l.id===9)l.truck.rows=4;
  if(extras.length)l.par=5*Math.round((l.par+12*extras.length+8*extras.filter(long).length)/5);
  const slots=l.cargo.length+l.cargo.filter(q=>long(q[0])).length;
  if(slots>3*l.truck.cols*l.truck.rows)throw Error('Review load size for this address');
  l.cargo.sort((a,b)=>Number(long(b[0]))-Number(long(a[0])));
  if(find('books'))throw Error('Books should be shelved');
  validate(l);
}
for(const l of levels.slice(1))prepareRemoval(l);

// Adjust jambs only after furnishing, so the addresses and furniture stay
// stable when a passage width changes. Keep all load-bearing routes intact.
function passages(l){
  const east=round(l.house[0]+l.house[2]/2);
  const close=(a,b)=>Math.abs(a-b)<.001;
  const span=(rail,axis)=>rail[axis+2]/2;
  const change=(a,b,axis,desired)=>{
    const before=b[axis]-span(b,axis)-a[axis]-span(a,axis);
    if(before<=desired)return;
    const add=(before-desired)*.5;
    for(const [piece,sign] of [[a,1],[b,-1]]){
      piece[axis]=round(piece[axis]+sign*add*.5);
      piece[axis+2]=round(piece[axis+2]+add-.00004)
    }
  };
  for(const [x,z,w,d,type] of l.rooms){
    if(type==='living')continue;
    const inner=z-Math.sign(z)*d/2;
    const rails=l.walls.filter(([a,b,u,v])=>close(b,inner)&&v===.28).sort((a,b)=>a[0]-b[0]);
    const heavy=l.cargo.some(([id,a,b])=>long(id)&&Math.abs(a-x)<w/2&&Math.abs(b-z)<d/2);
    // Larger exits also carry furniture arriving from a different room.
    if(heavy||type==='study'&&[4,5].includes(l.id)||type==='kitchen'&&[5,7].includes(l.id)||type==='garage'&&l.id===7)continue;
    const limit={bed:1.58,bath:l.id%2?1.34:1.22,study:1.38,garage:1.52,kitchen:1.54}[type];
    for(let j=1;j<rails.length;j++){
      const a=rails[j-1],b=rails[j];
      const mid=(a[0]+span(a,0)+b[0]-span(b,0))*.5;
      if(Math.abs(mid-x)<w/2)change(a,b,0,limit)
    }
  }
  const eastWall=l.walls.filter(([x,z,w])=>close(x,east)&&w===.28).sort((a,b)=>a[1]-b[1]);
  const [north,gateA,gateB,south]=eastWall;
  if(eastWall.length!==4)throw Error('Unexpected facade');
  if(l.id===3||l.id===7){
    const [a,b]=l.id===3?[north,gateA]:[gateB,south];
    const start=a[1]+span(a,1),end=b[1]-span(b,1);
    l.fixtures.push(row(['glass',east,(start+end)/2,.28,end-start,1]));
  }
  if([2,9,10].includes(l.id))change(north,gateA,1,l.id===2?1.63:2.32);
  if([4,6,8].includes(l.id))change(gateB,south,1,l.id===8?2.35:1.61);
  const central={2:2.36,8:2.52,9:2.72,10:2.84}[l.id];
  if(central)change(gateA,gateB,1,central);
}
for(const l of levels.slice(1)){
  passages(l);
  if(l.id===2)l.pet={kind:'dog',x:3.42,z:3.66,zone:[[1.06,-.75,5.58,7.55]]};
  if(l.id===5)l.pet={kind:'cat',x:4.52,z:-4.52,zone:[[1.6,-7.26,5.58,.66]]};
  if(l.id===8)l.pet={kind:'dog',x:2.6,z:-4.76,zone:[[1.06,-8.74,5.58,.08],[-6.34,-11.15,3.94,-7.55]]};
  for(const solo of [false,true])try{validate(l,solo)}catch(e){
    console.error('Address',l.id,solo?'solo':'duo',e.message);
    process.exitCode=1;
  }
}
function publish(){
  const index=[];
  for(const l of levels){
    const {id,name,region,brief,par,difficulty,cargo,bonus}=l;
    const body='globalThis.overpackedLevel('+JSON.stringify(l)+');\n';
    const out=new URL(String(id).padStart(2,'0')+'.js',files);
    if(!existsSync(out)||readFileSync(out,'utf8')!==body)writeFileSync(out,body);
    console.log('Address',id,cargo.length,'to move,',l.fixtures.length,'stationary,',par,'seconds');
    index.push({id,name,region,brief,par,difficulty,items:cargo.map(c=>c[0]),bonus});
  }
  const manifest=new URL('index-levels.json',here),text=JSON.stringify(index,null,2)+'\n';
  if(!existsSync(manifest)||readFileSync(manifest,'utf8')!==text)writeFileSync(manifest,text);
  console.log('Published',levels.length,'independent addresses');
}
// Stage one test carton in a cleared room. Keep fixed furniture, walls, the
// actual simulated glass and truck, without pets or moving hazards.
async function verifyWindows(){
  const {makeSim}=await import('./sim.mjs');
  for(const l of levels.slice(1)){
    const east=round(l.house[0]+l.house[2]/2);
    const windows=l.fixtures.filter(([kind,x])=>kind==='glass'&&Math.abs(x-east)<.001);
    if(!windows.length)throw Error('Missing east window '+l.id);
    for(const [,x,z] of windows){
      let success=false;
      for(const off of [0,-.48,.48,-.91,.91]){
        const sim=makeSim({...l,pet:null,devices:[],spawn:[x-2.39,z+off],cargo:[['box',x-1.55,z+off,0]]});
        const [box]=sim.pieces,[p]=sim.players;
        if(sim.bump(p,p.x,p.z)||sim.bump(box,box.x,box.z))continue;
        sim.act('grab');
        if(p.hold!==box)continue;
        sim.act('throw');sim.step(.62);
        if(box.x>x+.48&&sim.fixtures.some(f=>f.id==='glass'&&f.x===x&&f.z===z&&f.broken)){
          console.log('House',l.id,'east window passed at z',round(z+off));success=true;break
        }
      }
      if(!success)throw Error('Blocked glass at '+[l.id,x,z]);
    }
  }
}
if(process.argv.includes('--check-doors'))await verifyWindows();
else if(!process.exitCode)publish();
