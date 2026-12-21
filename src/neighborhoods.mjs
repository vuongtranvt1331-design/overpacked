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

// The packing order is part of the replay and truck capacity contract.
const jobs=[
  {"id":2,"name":"Sân phơi nắng","brief":"Kéo máy giặt ra sân. Giữ lối vào xe thông thoáng để mang chậu cây lên sau.","region":0,"difficulty":1,"par":115,"bonus":"noJump","spawn":[-3.71,-0.38],"items":["workstation","washer","chair","fan","plant","suitcase","bag","box"],"devices":[],"truck":{"x":9.8,"z":-0.8,"cols":3,"rows":2},"house":[-6.09,0,13.9,14.72],"patio":[-1.7,-9.38,9.74,3.48],"pet":{"kind":"dog","x":3.42,"z":3.66,"zone":[[1.06,-0.75,5.58,7.55]]}},
  {"id":3,"name":"Gara của bác Tư","brief":"Đứng trên nút để ném hàng qua cổng hoặc đi vòng ra cửa bên.","region":1,"difficulty":2,"par":145,"bonus":"useDevice","spawn":[-2.98,-0.07],"items":["tv","toilet","battery","radio","chair","crate","suitcase","bbq","box"],"devices":[],"truck":{"x":9.8,"z":0.8,"cols":3,"rows":2},"house":[-5.595,0,14.37,14.72],"patio":[-1.7,-9.38,9.74,3.48]},
  {"id":4,"name":"Quán cóc dọn bàn","brief":"Dọn lối qua phòng khách, nhấc bếp từ và đưa đồ qua cửa rộng.","region":1,"difficulty":2,"par":185,"bonus":"jumpOnce","spawn":[-2.98,-0.38],"items":["bed","table","monitor","chair","chair","toilet","crate","suitcase","bag","parasol","stove","cabinet"],"devices":[],"truck":{"x":9.8,"z":0.8,"cols":3,"rows":2},"house":[-5.825,0,14.83,14.72],"patio":[-1.7,-9.38,9.74,3.48]},
  {"id":5,"name":"Vườn sau cơn mưa","brief":"Đưa hàng qua cửa hông và tránh vùng bùn giữa vườn.","region":2,"difficulty":3,"par":220,"bonus":"noSlap","spawn":[-3.19,-0.66],"items":["sofa","bench","washer","toilet","monitor","fragile","radio","chair","plant","suitcase","bag","box","coffeeTable","plant","cabinet"],"devices":[["mud",4.44,-0.27,3.8,4.16,0,0]],"truck":{"x":9.8,"z":-0.8,"cols":3,"rows":2},"house":[-5.93,0,14.62,14.72],"patio":[-1.7,-9.38,9.74,3.48],"pet":{"kind":"cat","x":4.52,"z":-4.52,"zone":[[1.6,-7.26,5.58,0.66]]}},
  {"id":6,"name":"Đèn treo hai lối","brief":"Đến gần cửa tự động rồi chọn một trong hai bệ bật để chuyển đồ nhẹ.","region":2,"difficulty":3,"par":245,"bonus":"useDevice","spawn":[-3.43,-0.07],"items":["sofa","workstation","bookcase","tv","washer","battery","toilet","radio","chair","fan","bbq","suitcase","bag","box","box","stove","cabinet","coffeeTable"],"devices":[["spring",2.93,-1.32,1.57,1.51,3.01,0.98],["spring",2.93,1.94,1.57,1.51,3.01,-0.98]],"truck":{"x":9.8,"z":-0.8,"cols":3,"rows":3},"house":[-5.95,0,14.18,14.72],"patio":[-1.7,-9.38,9.74,3.48]},
  {"id":7,"name":"Xưởng in cuối ngõ","brief":"Chọn nút mở cửa, cổng dịch chuyển hoặc đi bộ qua lối bên.","region":3,"difficulty":4,"par":295,"bonus":"useDevice","spawn":[-3.43,0.12],"items":["sofa","workstation","bookcase","tv","washer","battery","monitor","fragile","radio","chair","fan","crate","suitcase","bag","bag","box","parasol","coffeeTable","nightstand","cabinet"],"devices":[["portal",-11.71,-0.32,1.53,1.53,4.57,-3.49]],"truck":{"x":9.8,"z":-0.8,"cols":3,"rows":3},"house":[-6.05,0,14.38,14.72],"patio":[-1.7,-9.38,9.74,3.48]},
  {"id":8,"name":"Đường ray sơn đỏ","brief":"Quan sát hai thanh chắn và chọn thời điểm đưa hàng qua sân.","region":3,"difficulty":4,"par":310,"bonus":"noHit","spawn":[-3.71,-0.66],"items":["table","workstation","bench","sideboard","tv","washer","battery","battery","fragile","radio","bbq","chair","fan","suitcase","suitcase","toilet","bag","box","box","stove","coffeeTable","nightstand","plant"],"devices":[["bumper",3.18,-0.43,0.83,1.05,0,2.33],["bumper",5.63,-0.21,0.85,1.09,0,-2.53]],"truck":{"x":9.8,"z":-0.8,"cols":3,"rows":3},"house":[-5.96,0,13.64,14.72],"patio":[-1.7,-9.38,9.74,3.48],"pet":{"kind":"dog","x":2.6,"z":-4.76,"zone":[[1.06,-8.74,5.58,0.08],[-6.34,-11.15,3.94,-7.55]]}},
  {"id":9,"name":"Kho hàng thất lạc","brief":"Theo băng chuyền ra xe và dùng cổng bên sân để quay về.","region":4,"difficulty":5,"par":365,"bonus":"useDevice","spawn":[-3.71,-0.38],"items":["bed","sofa","table","bookcase","washer","battery","battery","monitor","toilet","fragile","radio","chair","chair","fan","bbq","suitcase","suitcase","parasol","bag","box","box","stove","cabinet","nightstand","coffeeTable","plant"],"devices":[["belt",4.23,-1.14,3.79,1.84,1.72,0],["belt",4.23,1.14,3.79,1.84,-1.76,0],["portal",4.89,4.1,1.53,1.53,-11.23,1.13]],"truck":{"x":9.8,"z":0.8,"cols":3,"rows":4},"house":[-6.19,0,14.1,14.72],"patio":[-1.7,-9.38,9.74,3.48]},
  {"id":10,"name":"Đêm hội bên hồ","brief":"Lấy đồ ở cả trong nhà lẫn sân sau và đưa lên xe trước giờ hội.","region":5,"difficulty":5,"par":405,"bonus":"noHit","spawn":[-2.98,-0.07],"items":["bed","sofa","table","workstation","bench","bookcase","tv","washer","battery","battery","toilet","fragile","radio","chair","chair","fan","bbq","parasol","suitcase","suitcase","bag","bag","box","box","stove","cabinet","nightstand","coffeeTable","plant","cabinet"],"devices":[["portal",-11.25,-0.51,1.53,1.53,4.57,-3.68],["bumper",3.18,0.16,0.83,1.05,0,2.33],["bumper",5.63,0.38,0.85,1.09,0,-2.53]],"truck":{"x":9.8,"z":-0.8,"cols":3,"rows":4},"house":[-5.595,0,14.37,14.72],"patio":[-1.7,-9.38,9.74,3.48]}
];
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
// Every split subdivides its parent rectangle and makes a real opening in
// the partition. X splits west/east, Z splits north/south. The coordinate
// in each opening is measured along the rail, in world metres.
const X=(at,gaps,a,b)=>['x',at,gaps,a,b],Z=(at,gaps,a,b)=>['z',at,gaps,a,b];
const G=(mid,w)=>[mid,w,'glass'];
function buildAddress(job){
  const {id,name,brief,region,difficulty,par,bonus,spawn,truck,house,patio,pet}=job;
  const {l,h,v,cargo,prop:f,room}=address(id,name,brief,region,difficulty,par,bonus,spawn,truck.z);
  Object.assign(l,{truck,house,patio});if(pet)l.pet=pet;
  const L=round(house[0]-house[2]/2),R=round(house[0]+house[2]/2),N=-7.36,D=7.36;
  function divide(node,left,top,right,bottom){
    if(typeof node==='string'){room(node,left,top,right,bottom);return}
    const [axis,at,gaps,a,b]=node;
    if(axis==='x'){
      v(at,top+.14,bottom-.14,gaps);
      divide(a,left,top,at,bottom);divide(b,at,top,right,bottom)
    }else{
      h(at,left+.14,right-.14,gaps);
      divide(a,left,top,right,at);divide(b,left,at,right,bottom)
    }
  }
  function plan(interior,east,north,south,west){
    h(N,L-.14,R+.14,north);h(D,L-.14,R+.14,south);
    v(L,N+.14,D-.14,west);v(R,N+.14,D-.14,east);
    divide(interior,L,N,R,D);
    l.devices.push(...job.devices)
  }
  const packed=new Map();
  function c(kind,x,z){
    if(!packed.has(kind))packed.set(kind,[]);
    packed.get(kind).push([x,z])
  }
  const starter=()=>c(id===4?'suitcase':'box',spawn[0]+1.23,spawn[1]);
  function fit(...rows){for(const args of rows)f(...args)}
  const eastGate=(z)=>[z,3.68,'gate',R-1.63,z];
  // WEST WING. Bath, washroom and bedroom line a vertical run of doors.
  // The washer has its own backyard exit. The workstation has a direct
  // path down the bright south studio and out of the side of the house.
  if(id===2){
    plan(X(-8.21,[[-5.10,1.41],[-.3,2.39],[4.62,1.82]],
      Z(-2.51,[[-10.28,1.36]],'bath',Z(2.23,[],'laundry','bed')),
      Z(-1.82,[[-5.76,2.05],[-1.53,1.78]],'kitchen',Z(2.47,[[-4.27,2.98]],'living','study'))),
      [G(-4.31,2.84),[.14,3.03],[4.93,2.58]],
      [[-5.12,2.54],G(-1.61,2.36)],[G(-10.35,2.3),G(-3.16,2.33)],[G(-.6,2.81)]);
    fit(['shower',-12.08,-6.38],['toilet',-10.72,-6.43],['sink',-9.31,-6.51],
        ['towelRack',-12.48,-3.74,1],['radiator',-10.94,1.78,2],['cabinet',-9.30,1.59,2,.83],
        ['bed',-11.88,5.77,2],['nightstand',-11.88,4.23],['lamp',-9.2,3.06],
        ['fridge',-7.26,-6.54],['counter',-7.41,-4.84,1],['kitchenSink',-3.61,-3.36,2],
        ['stove',.1,-6.41],['table',-3.78,-5.07,0,.72],
        ['loveseat',-6.66,1.73,2],['coffeeTable',-6.58,.46],['plant',-.04,1.79],
        ['bookcase',-6.75,6.81,2],['lamp',-.04,6.62],['sideboard',-2.17,3.04]);
    c('workstation',-5.58,4.96);c('washer',-11.97,-1.68);c('chair',-2.24,-5.03);
    c('fan',-7.33,3.45);c('plant',-2.47,-8.64);c('suitcase',-10.21,3.24);
    c('bag',-9.01,6.46);starter()
  }
  // GARAGE. An uninterrupted tall motor bay with a side gate and a
  // separate walk-out at the south end. The flat occupies the west half.
  if(id===3){
    plan(X(-5.83,[[-4.95,1.68],[.45,2.44],[4.85,1.54]],
      Z(-3.09,[[-11.36,1.6],[-7.15,1.48]],
        X(-9.03,[],'bath','bed'),Z(2.38,[[-9.38,2.26]],'living','kitchen')),
      Z(-3.45,[[-3.68,2.60],[-.42,1.85]],'study','garage')),
      [G(-5.39,2.57),eastGate(.31),[5.14,2.28]],
      [[-1.69,2.58],G(-7.34,1.83)],[G(-3.14,3.01),G(-7.72,1.92)],[G(-.21,2.38)]);
    fit(['shower',-11.84,-6.44],['sink',-10.29,-6.52],['towelRack',-9.56,-4.3,3,.8],
        ['bed',-8.04,-5.94,0,.88],['nightstand',-6.69,-3.94],['lamp',-8.19,-3.87],
        ['loveseat',-9.84,-2.41],['coffeeTable',-9.84,-1.1],['plant',-12.02,1.22],
        ['fridge',-11.87,6.41,2],['stove',-10.62,6.52,2],['kitchenSink',-8.52,3.09],
        ['table',-10.10,4.83,2,.76],['desk',-4.48,-6.61],['bookcase',-2.67,-4.08,2],
        ['sideboard',-4.50,6.65,2],['cabinet',-1.18,6.57,2],['lamp',.73,2.93],
        ['cone',-5.13,-2.75],['cone',-4.34,-2.75],['slats',.66,-2.74,0,.64]);
    c('tv',-10.61,1.61);c('toilet',-11.83,-4.58);c('battery',-4.85,3.51);
    c('radio',-3.44,-5.65);c('chair',-8.41,4.82);c('crate',-2.43,5.05);
    c('suitcase',-6.78,-6.48);c('bbq',-5.28,-9.86);starter()
  }
  // STREET CAFE. The long bedroom opens directly to the van side.
  // The cafe uses a service counter rather than a central corridor.
  if(id===4){
    plan(Z(2.46,[[-10.4,1.52],[-4.54,3.28]],
      X(-7.68,[[-4.67,2.84],[-.23,1.52]],
       Z(-2.24,[],'kitchen','bath'),Z(-2.82,[[-5.62,2.56],[-1.46,2.97]],'study','dining')),
      X(-5.73,[[4.95,3.35]],'bed','living')),
      [G(-5.22,2.71),[.14,3.38],[4.98,3.18]],
      [[-2.25,2.57],G(-10.06,2.63)],[G(-7.59,2.38),G(-2.98,2.44)],[G(-4.76,2.3)]);
    fit(['fridge',-12.26,-6.45],['kitchenSink',-10.38,-3.06,2],['counter',-10.33,-6.54],
        ['shower',-12.16,-1.27],['vanity',-10.42,-1.51],['towelRack',-12.72,.94,1],
        ['bookcase',-6.38,-6.71],['plant',.78,-6.59],['desk',-3.83,-4.35,2],
        ['counter',-6.11,-2.07],['coffeeTable',-5.75,1.78],['plant',.83,1.75],
        ['nightstand',-12.24,6.55,2],['lamp',-12.37,3.23],['loveseat',-4.37,6.66,2],
        ['sideboard',-.21,3.11],['lamp',.83,6.62]);
    c('bed',-10.24,4.91);c('table',-5.98,-.29);
    c('monitor',-4.2,-6.48);c('chair',-6.03,.81);c('chair',-4.62,-.26);
    c('toilet',-8.53,-1.26);c('crate',-8.47,-3.16);starter();c('bag',-8.39,6.41);
    c('parasol',1.99,-9.68);c('stove',-8.41,-6.51);c('cabinet',-10.01,6.73)
  }
  // COURTYARD. A glass garden room with a wide opening into a lower
  // lounge. The dry exit is well south of the mud. The bench is outside.
  if(id===5){
    plan(Z(-1.43,[[-10.36,1.81],[-5.54,2.58],[-1.16,2.06]],
      X(-8.38,[[-4.24,1.48]],'kitchen','garden'),
      X(-9.25,[[.67,1.51]],Z(3.04,[[-10.47,1.68]],'bath','laundry'),
        Z(3.55,[[-6.68,1.74],[-1.79,2.1]],'living',X(-4.68,[[5.21,1.53]],'bed','study')))),
      [[-4.89,2.84],G(-.08,2.31),[2.29,1.96],G(5.52,2.24)],
      [[-4.96,3.72],G(-1.03,2.8)],[G(-2.56,2.82),G(-10.61,2.14)],[G(-3.6,2.47)]);
    fit(['fridge',-12.42,-6.47],['kitchenSink',-10.49,-6.55],['stove',-9.21,-2.32],
        ['counter',-12.35,-3.26,1],['shower',-12.29,2.03,2],['sink',-11.08,-.67],
        ['radiator',-12.82,5.85,1],['towelRack',-10.54,6.7,2],
        ['bed',-8.12,5.88,2,.94],['nightstand',-6.91,6.75,2],
        ['bookcase',.04,6.74,2],['desk',-3.35,4.24],['lamp',.72,4.32],
        ['pottery',-7.71,-6.59],['bench',-7.65,-4.61,1],['bush',-2.07,-6.5],
        ['planter',-3.42,-3.96,1],['pottery',.52,-6.6],['plant',.65,-2.22],
        ['sideboard',-7.39,-.78],['lamp',-8.58,2.82]);
    c('sofa',-6.23,2.51);c('bench',-3.18,-10.47);c('washer',-10.55,3.9);
    c('toilet',-12.45,-.50);c('monitor',-2.28,6.46);c('fragile',-6.34,-4.16);
    c('radio',-8.11,.62);c('chair',-.49,-3.93);c('plant',-4.98,-8.64);
    c('suitcase',-5.54,4.35);c('bag',-11.61,5.16);starter();
    c('coffeeTable',-6.18,1.19);c('plant',-2.11,-2.22);c('cabinet',-5.58,6.72)
  }
  // CROSSROADS. The vertical gallery has no lateral partitions, so both
  // freight traffic and a couple of side exits can use the entire strip.
  if(id===6){
    plan(X(-8.53,[[-4.33,2.12],[.23,2.68],[5.18,1.79]],
      Z(-2.31,[],'bath',Z(2.73,[[-10.61,2.82]],'study','laundry')),
      X(-4.82,[[-4.62,2.26],[.52,3.08],[4.96,1.67]],'hall',
        Z(-2.39,[[-2.27,1.82]],'kitchen',Z(3.09,[[-1.36,1.87]],'living','bed')))),
      [G(-4.89,2.73),[.31,3.24,'auto'],[5.17,2.02]],
      [[-6.68,2.66],G(-11.01,2.52)],[[-6.62,2.41],G(-1.74,2.18)],[G(-.28,2.49)]);
    fit(['shower',-12.04,-3.33,2],['sink',-9.39,-6.57],['radiator',-12.62,-5.3,1,.81],
        ['towelRack',-9.32,6.78,2],['lamp',-12.25,3.44],
        ['fridge',-4.03,-6.47],['kitchenSink',-1.08,-6.56],['counter',-.06,-3.21,2,.74],
        ['bed',-3.42,5.76,2],['nightstand',-2.22,6.66,2],['lamp',.32,3.93],
        ['plant',-7.99,-6.36,0,.77],['pottery',-5.6,6.41],['sideboard',-6.69,3.18,0,.8]);
    c('sofa',-2.53,2.27);c('workstation',-10.88,-1.49);c('bookcase',-10.71,1.96);
    c('tv',-3.84,-1.62);c('washer',-12.16,6.39);c('battery',-9.52,3.49);
    c('toilet',-11.18,-6.28);c('radio',-6.04,-2.39);c('chair',-11.29,-.12);
    c('fan',-3.93,4.07);c('bbq',-5.28,-9.86);c('suitcase',-1.54,4.83);c('bag',-6.93,5.67);
    starter();c('box',6.42,-4.16);c('stove',-2.68,-6.48);c('cabinet',.09,6.7);c('coffeeTable',-2.08,1.17)
  }
  // PRINT SHOP. The two movers can re-grip in a wide production room
  // and take the north delivery door while the central gate is shut.
  if(id===7){
    plan(X(-4.94,[[-4.83,3.17],[.22,2.92],[5.15,1.54]],
      Z(2.09,[[-11.26,1.68],[-7.26,2.48]],'workshop',X(-9.49,[],'bath','bed')),
      Z(-2.19,[[-2.44,3.17]],'study',Z(2.83,[[-2.38,1.94]],'living','kitchen'))),
      [[-4.8,3.16],eastGate(.5),G(5.25,2.75)],
      [G(-10.37,3.08),[-1.42,2.67]],[G(-7.3,2.53),G(-1.97,2.2)],[G(-3.89,2.64)]);
    fit(['toilet',-12.46,6.33,2],['sink',-10.37,4.54,3],['shower',-10.47,6.33,2],
        ['bed',-8.44,5.71,2],['fridge',-4.09,6.47,2],['stove',-3.96,3.66],
        ['kitchenSink',-.13,6.59,2],['counter',-12.05,-6.53],['counter',-6.59,-6.57],
        ['radiator',-12.81,-2.04,1,.86],['slats',-6.17,.88],['lamp',-4.12,-6.55],
        ['plant',.37,-6.43],['sideboard',-2.21,-1.55]);
    c('sofa',-8.81,.43);c('workstation',-9.73,-4.83);c('bookcase',-2.94,-3.11);
    c('tv',-.06,-1.44);c('washer',-12.29,3.17);c('battery',-6.31,-5.34);
    c('monitor',-3.3,-5.97);c('fragile',-.31,4.28);c('radio',-8.28,-6.57);
    c('chair',-10.37,-3.69);c('fan',-5.92,3.09);c('crate',-7.71,-3.65);
    c('suitcase',-6.34,5.18);c('bag',-8.43,3.19);c('bag',-1.91,5.61);starter();
    c('parasol',1.99,-9.68);c('coffeeTable',-8.81,-.92);c('nightstand',-7.18,6.57);c('cabinet',-6.02,6.59)
  }
  // RAIL WORKSHOP. The open plan runs across the south half. Its doors
  // bypass the bumpers, while the north bedroom sits behind a private den.
  if(id===8){
    plan(Z(1.56,[[-10.9,1.6],[-6.92,2.72],[-2.09,1.98]],
      X(-7.67,[[-4.6,2.06],[-.47,1.95]],Z(-2.61,[],'bed','bath'),
        Z(-3.28,[[-5.93,1.59],[-1.57,1.68]],'kitchen','living')),
      X(-4.43,[[4.41,3.61]],'workshop','garage')),
      [G(-5.42,2.53),[-.66,2.49],[4.49,3.27]],
      [[-4.23,2.57],G(-9.76,2.54)],[G(-10.17,2.26),[-2.33,2.66]],[G(4.56,2.7)]);
    fit(['bed',-11.61,-5.66],['cabinet',-8.71,-6.49],['lamp',-11.87,-3.4],
        ['shower',-11.71,-1.55],['sink',-8.54,-1.81],['radiator',-12.29,.28,1,.86],
        ['kitchenSink',-6.31,-6.53],['fridge',-.07,-6.47],['counter',-1.78,-6.51],
        ['loveseat',-5.84,-2.46],['plant',-6.83,.72],
        ['counter',-11.33,6.59,2],['bookcase',-5.85,6.72,2],['pottery',-5.29,2.39],
        ['cone',.06,2.23],['cone',-.78,2.23],['slats',-3.91,2.74,1]);
    c('table',-10.44,4.45);c('workstation',-7.51,2.49);c('bench',-3.18,-10.47);
    c('sideboard',-1.86,5.85);c('tv',-4.1,-2.49);c('washer',-9.84,-1.71);
    c('battery',-.02,6.58);c('battery',-8.85,6.45);c('fragile',-2.59,-4.22);
    c('radio',-9.74,2.52);c('bbq',-5.28,-9.86);c('chair',-8.64,3.74);c('fan',-9.64,-3.4);
    c('suitcase',-10.4,-5.22);c('suitcase',-4.96,.57);c('toilet',-8.67,.73);c('bag',-8.39,-4.02);
    starter();c('box',6.42,-4.16);c('stove',-6.7,-4.18);c('coffeeTable',-5.94,-.94);
    c('nightstand',-10.35,-6.53);c('plant',-3.79,-8.65)
  }
  // STORAGE LOFT. Three north rooms feed an open loading floor. The
  // storage area is a double-height bay on the left with its own portal.
  if(id===9){
    plan(X(-8.04,[[-5.02,1.84],[-.12,3.66],[4.76,2.68]],
      Z(-3.04,[],'bath','storage'),
      Z(-2.64,[[-5.86,2.45],[-1.87,1.74]],
        X(-3.55,[[ -4.83,1.6]],'study','kitchen'),
        Z(2.52,[[-5.18,2.86],[-1.18,1.67]],'living','bed'))),
      [[-4.72,1.92],[-.03,3.06],G(4.92,3.14)],
      [G(-11.28,2.32),[-5.71,2.89]],[G(-9.94,2.08),[-1.61,2.32]],[G(-.73,2.83),G(5.59,1.98)]);
    fit(['shower',-9.06,-6.41],['vanity',-11.45,-3.76,2],['towelRack',-12.69,-5.09,1],
        ['fridge',-.08,-6.52],['kitchenSink',-2.03,-6.56],['counter',-11.85,6.57,2],
        ['sideboard',-11.76,-2.37],['slats',-8.89,6.08,1],['lamp',-7.37,6.56],
        ['desk',-5.72,-6.56],['lamp',-4.38,-6.56],['plant',-.02,1.71]);
    c('bed',-5.86,4.89);c('sofa',-5.81,1.67);c('table',-10.52,4.48);c('bookcase',-9.71,-1.89);
    c('washer',-11.74,-6.48);c('battery',-12.36,3.35);c('battery',-8.89,2.22);
    c('monitor',-7.19,-6.45);c('toilet',-9.10,-4.04);c('fragile',-2.68,3.55);
    c('radio',-6.97,-3.45);c('chair',-5.63,-4.07);c('chair',-10.13,3.09);c('fan',-3.85,6.57);
    c('bbq',-5.28,-9.86);c('suitcase',-.51,5.8);c('suitcase',-6.97,3.37);
    c('parasol',1.99,-9.68);c('bag',3.27,3.47);starter();c('box',4.63,-4.16);
    c('stove',-2.77,-3.61);c('cabinet',-5.88,6.66);c('nightstand',-4.04,4.97);
    c('coffeeTable',-5.64,.24);c('plant',-9.1,-.43)
  }
  // LAKESIDE PARTY. The band and the dining room share a broad opening,
  // with an exit from the bedroom wing and glass along the service wing.
  if(id===10){
    plan(Z(-2.72,[[-9.13,3.28],[-3.7,2.35]],
      X(-5.37,[[-5.18,3.5]],'bed','living'),
      Z(2.58,[[-10.43,1.56],[-5.13,2.4],[-1.17,1.84]],
        X(-6.46,[[-.26,3.63]],'music','dining'),
        X(-8.54,[],'bath',X(-3.94,[[4.53,2.69]],'study','kitchen')))),
      [[-5.21,3.28],[.32,3.48],G(4.86,2.79)],
      [G(-10.08,3.17),[-3.13,2.54]],[G(-6.33,2.63),G(-.72,2.7)],[G(.03,3.82)]);
    fit(['shower',-11.84,6.44,2],['sink',-10.24,6.52,2],['towelRack',-12.29,3.84,1,.82],
        ['fridge',-3.11,6.57,2],['kitchenSink',-2.66,3.3],['counter',-.92,6.56,2,.78],
        ['lamp',-4.8,6.58],['piano',-12.09,1.34,1],['pottery',-7.28,1.83],
        ['lamp',-11.88,-6.43],['plant',-6.19,-6.56],['sideboard',-.06,-6.59]);
    c('bed',-9.71,-5.12);c('sofa',-2.87,-3.58);c('table',-4.94,1.57);
    c('workstation',-6.49,3.41);c('bench',-3.18,-10.47);c('bookcase',-8.28,-1.99);
    c('tv',-4.56,-6.51);c('washer',-9.44,3.53);c('battery',-9.26,1.83);c('battery',-7.66,5.42);
    c('toilet',-11.12,3.53);c('fragile',-1.39,1.81);c('radio',-11.58,-1.94);
    c('chair',-4.86,.34);c('chair',-6.55,4.68);c('fan',-4.59,-1.81);
    c('bbq',-5.28,-9.86);c('parasol',1.99,-9.68);c('suitcase',-6.52,-3.56);
    c('suitcase',-9.25,-3.49);c('bag',-7.34,-5.33);c('bag',6.42,4.16);starter();c('box',2.71,4.16);
    c('stove',.83,6.48);c('cabinet',-7.16,6.69);c('nightstand',-11.61,-5.08);
    c('coffeeTable',-2.84,-4.83);c('plant',-.58,-3.68);c('cabinet',-8.01,-6.61)
  }
  // Side yards, back patios and civic fittings. Preserve openings in both
  // long paths around the house, including a 72 cm pet corridor.
  if([2,4,5,7].includes(id))f('bbq',-5.28,-9.86);
  if(![5,8,10].includes(id))f('bench',-3.18,-10.47);
  if(![4,7,9,10].includes(id))f('parasol',id===8?1.05:1.99,id===8?-8.92:-9.68);
  f('tree',-11.92,-9.61,0,.97);
  if([4,7,10].includes(id))f('pool',-8.34,-9.14);
  else fit(['bench',-8.78,-8.67],['bush',-7.21,-10.11]);
  f('tree',4.63,-8.98,0,.8);
  for(const s of [-1,1]){
    f(s===-1?'hedge':'fence',3.98,s*6.91,1);
    f('planter',2.65,s*6.64,1,.84);
    f(s===-1?'hydrant':'mailbox',5.72,s*5.96,3)
  }
  fit(['tree',-11.84,9.42],['bush',-9.21,10.51],
    [id===2||id===8?'doghouse':'planter',-7.51,8.59,2],['hedge',-5.67,10.34],
    [id%2?'planter':'bench',-.64,8.34],['tree',2.68,9.54],['fence',.29,10.83]);
  if(id===5)fit(['slats',-3.11,10.44],['pottery',4.74,4.14]);
  for(const kind of job.items){
    const at=packed.get(kind)?.shift();if(!at)throw Error('Missing '+kind+' at house '+id);
    cargo(kind,...at)
  }
  if([...packed.values()].some(q=>q.length))throw Error('Unexpected cargo at '+id);
  return l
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
for(const job of jobs){
 const l=buildAddress(job);
 for(const solo of [false,true])try{validate(l,solo)}catch(e){
   console.error('Address',l.id,solo?'solo':'duo',e.message);process.exitCode=1
 }
}
function publish(){
  const index=[];
  for(const l of levels){
    const {id,name,region,brief,par,difficulty,cargo,bonus}=l;
    const body='globalThis.overpackedLevel('+JSON.stringify(l)+');\r\n';
    const out=new URL(String(id).padStart(2,'0')+'.js',files);
    if(!existsSync(out)||readFileSync(out,'utf8')!==body)writeFileSync(out,body);
    console.log('Address',id,cargo.length,'to move,',l.fixtures.length,'stationary,',par,'seconds');
    index.push({id,name,region,brief,par,difficulty,items:cargo.map(c=>c[0]),bonus});
  }
  const manifest=new URL('index-levels.json',here),text=JSON.stringify(index,null,2).replaceAll('\n','\r\n')+'\r\n';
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
