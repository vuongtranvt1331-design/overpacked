// OVERPACKED · The truck follows the same centreline used to draw the road.
// Map coordinates are in the local SVG viewBox, so resizing never interrupts travel.
const stops=[[112,457],[289,474],[501,453],[683,473],[867,449],
  [867,194],[683,216],[501,193],[289,207],[112,189]];
const link=stops.slice(1).map(([x,y],i)=>{
  const [a,b]=stops[i],m=(x+a)/2;
  return i===4?`C1046 449 1046 194 867 194`:`C${m} ${b} ${m} ${y} ${x} ${y}`;
});
const road='M112 457'+link.join('');
const node=(tag,a,contents='')=>`<${tag} ${a}>${contents}</${tag}>`;
const g=(x,y,body,extra='')=>node('g',`transform="translate(${x} ${y})" ${extra}`,body);
const path=(d,c,attrs='')=>`<path d="${d}" fill="${c}" ${attrs}/>`;
const line=(d,c,w,attrs='')=>path(d,'none',`stroke="${c}" stroke-width="${w}" ${attrs}`);
const rect=(x,y,w,h,c,r=0,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${a}/>`;
const dot=(x,y,r,c,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${a}/>`;
const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const text=(x,y,s,c,size,a='')=>node('text',`x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="middle" ${a}`,s);
const encode=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const ink='#15344c',ice='#fff9df',white='#fffefa',orange='#ff8536',yellow='#ffcf43';
const routeId=n=>Math.max(1,Math.min(10,Math.floor(+n)||1));
const tr=(tf,body,att='')=>node('g',`transform="${tf}" ${att}`,body);
const scale=(s,body)=>tr('scale('+s+')',body);
const rotated=(r,body)=>tr('rotate('+r+')',body);
const trees=[
  ['#288669','#59bf69','#a0dc65'],['#177b68','#19a980','#59d783'],
  ['#298969','#8fc74c','#d9e957'],['#d47247','#f89850','#ffd654']
];
function tree(x,y,s=1,t=0){
  const [a,b,c]=trees[t];
  return g(x,y,scale(s,oval(-5,0,17,6,'#295b512e')+rect(-3,-21,6,22,'#915045',2)
    +oval(0,-22,16,17,a)+oval(2,-26,14,14,b)+oval(4,-32,10,8,c)
    +dot(10,-24,2.3,c)+dot(-6,-18,1.6,b)+dot(-8,-29,2.6,c)));
}
function pine(x,y,s=1){
  return g(x,y,scale(s,oval(-6,0,15,4.4,'#295b512e')+rect(-2,-16,4,17,'#945340',1)
      +path('M-14 -7L0 -36L14 -7Q0 -1 -14 -7','#1a7964')
      +path('M-12 -17L0 -42L12 -17Q0 -11 -12 -17','#209e75')
      +path('M-9 -26L0 -47L9 -26Q0 -21 -9 -26','#54cb86')));
}
const flowers=(x,y)=>g(x,y,[0,1,2,3,4].map(i=>dot(i*3.7,Math.sin(i*4)*2,i%2===1?1.8:2.2,['#fffeca','#ff9251','#fa6073'][i%3])).join(''));
const fence=(x,y,n)=>g(x,y,rect(-1,-6,n*8,4,'#d99b61')+repeat(n,i=>rect(i*8,-9,5,10,ice,1)));
function building(i){
  const [roof,low,light,siding,shade]=[
    ['#f55d3e','#ac3d37','#ff9560','#fff5cc','#efb979'],
    ['#149890','#176575','#45c4ad','#ffd660','#dd8a50'],
    ['#4582c5','#2a456a','#77c4ef','#fffcdf','#df9e63'],
    ['#ffb339','#c25935','#ffdc7a','#ffefd8','#e7966d'],
    ['#eb7178','#9e425f','#ff9e88','#fff0c4','#efa064'],
    ['#9058a7','#643d77','#cb91c5','#f1fdff','#b591ce'],
    ['#2f6783','#284461','#4587a9','#f2ae6b','#c96652'],
    ['#ed4949','#a33149','#ff8980','#fff2cb','#da995c'],
    ['#328daa','#224a68','#5abed2','#ffc562','#cc7546'],
    ['#7456ba','#492f85','#b882e8','#fff0bb','#fc9c67']
  ][i];
  const tall=[1,5,9].includes(i),extra=tall?19:0;
  const win=(x,y,w=15,h=18)=>g(x,y,
    rect(-w/2-2,-h-2,w+4,h+5,low,2)+rect(-w/2-1,-h-3,w+2,h+4,white,1)
    +rect(-w/2,-h-2,w,h+1,'#246384',1)+rect(-w/2,-h+2,w,h-3,'#78e3eb',1)
    +path(`M${-w/2} -1l${w} -${h*.83}V-1Z`,'#47accc')
    +rect(-1,-h-3,2,h+4,ice)+rect(-w/2,-h*.53,w,1.6,ice)+rect(-w/2-3,0,w+6,2.8,ice,1));
  const door=(x)=>g(x,0,rect(-10,-28,20,27,white,2)+rect(-8,-26,16,25,low,1)+rect(-6,-24,12,21,roof)
    +rect(-4,-22,8,8,'#96ebef',2)+dot(4,-10,1.4,yellow)+rect(-11,-3,22,5,'#c88154',1)+rect(-12,-3,24,3,ice,1));
  const peak=(x,y,w,h)=>g(x,y,path(`M-${w} 0 L0 -${h} L${w} 0Z`,siding)
    +line(`M-${w+2} 0 L0 -${h+2} L${w+2} 0`,low,8)+line(`M-${w+2} -3 L0 -${h+5} L${w+2} -3`,ice,4)
    +dot(0,-h*.45,6,low)+dot(0,-h*.45,4,'#81dced'));
  let house=oval(-7,-1,62,10,'#294b602c')
    +path(`M-52 -7V-${51+extra}L-36 -${39+extra}V-1Z`,shade)
    +rect(-36,-41-extra,84,40+extra,siding,1)+rect(-36,-6,84,5,shade)
    +rect(-36,-38-extra,84,7,'#5c415225');
  house+=repeat(4,k=>rect(-49+k*3,-29-extra+k,2,14+extra,low,1));
  if(tall)house+=repeat(4,k=>win(-23+k*19,-35,11,11))+rect(-40,-32,92,4,roof,1)+rect(-42,-33,95,2,light,1);
  if([2,6,8].includes(i)){
    house+=rect(-28,-29,46,28,low,1.5)+rect(-25,-26,40,25,'#557384')
      +repeat(4,k=>rect(-25,-25+k*6,40,4.7,k===0?'#9ed9de':'#e1e9dc',1))+door(33);
  }else if(i===3){
    house+=win(-11,-8,35,18)+door(31)+repeat(9,k=>g(k*9.6-37,0,
      rect(0,-33,9.8,17,k%2?ice:'#df4d47',4)+path('M0 -21h9.7l4 -12H4Z',k%2?white:'#ff7472')));
    house+=rect(-24,-5,29,5,'#bd644b',2)+rect(-19,-11,19,7,'#36a559',3)+flowers(-17,-11);
  }else house+=win(-20,-11)+door(6)+win(32,-11);
  let top=rect(-27,-73,11,22,low,1)+rect(-29,-75,15,6,shade,1)
    +path('M-56 -43L-41 -68H38L55 -43V-38H-56Z',low)
    +path('M-56 -43L-41 -68H38L55 -43Z',roof)
    +path('M-56 -43L-41 -68H-24L-38 -43Z',low)
    +line('M-40 -68H38',light,4)+line('M-39 -43H54',light,2)
    +repeat(6,k=>line(`M${-21+k*11} -65l${(k-2)*3} 19`,light,1.4,'opacity=".65"'));
  if(i===6)top=repeat(3,k=>g(-54+k*34,-38,path('M0 0V-19L23 -29L38 -10V0Z',low)
    +path('M6 -5V-17L22 -24L36 -5Z',roof)+path('M7 -8V-15L20 -21V-8Z','#84e6ea')+line('M2 -20L23 -29L38 -10',light,3.5)))
    +rect(-54,-42,105,4,low)+rect(25,-79,10,29,shade)+rect(23,-80,14,6,low,1);
  else if(i===8)top+=rect(-9,-63,23,23,ice,3)+rect(-7,-61,19,19,shade,1)+rect(0,-61,5,7,ice)
    +line('M-3 -52V-47M-5 -50L-3 -52L-1 -50',low,1.5);
  else if(i===5)top+=peak(-12,-41,16,15)+peak(24,-41,16,15);
  else if([0,1,4,9].includes(i))top+=peak(i===4?19:5,-38,i===9?31:24,i===9?33:25);
  if(i===5||i===9)top+=line('M-42 -44 Q-20 -26 5 -39 Q24 -28 50 -42',low,1.4)
    +repeat(7,k=>g(-36+k*13,-38+Math.sin(k*1.04)*1.7,rect(-4,-1,8,11,k%2?'#ea4c43':yellow,4)+rect(-2,9,4,3,orange)));
  if(i===2)top+=rect(-23,-61,60,20,low,4)+line('M-11 -51H23',ice,4)+dot(-11,-51,5,ice)+dot(-11,-51,2,low)
    +dot(23,-51,6,ice)+path('M22 -52L30 -57V-45L22 -50Z',low);
  if(i===7)top+=dot(6,-52,17,low)+dot(6,-52,13,ice)+line('M6 -61v9l6 4',ink,3);
  if(i===3)top+=g(4,-54,oval(0,1,16,10,low)+rect(-6,-6,13,11,ice,3)+dot(7,-2,3,'none','stroke="'+ice+'" stroke-width="2"'));
  return house+g(0,-extra,top);
}
function residence([x,y],i,title,locked){
  const deep=i===9||i===5;
  const labelled=encode(title),width=Math.min(163,Math.max(121,title.length*7.8+(locked?32:19)));
  const plot=rect(-78,-164,156,121,'#37845029',22)+rect(-78,-168,156,120,deep?'#87d589':'#a7e485',22)
    +rect(-70,-160,140,103,'#c7eb83',16)+rect(-17,-80,34,54,'#ecd99f',3)
    +repeat(4,j=>rect(-14,-75+j*11,28,9,'#fff0cc',2));
  const garden=fence(-74,-137,19)+tree(52,-125,1.16,i%4)+tree(64,-105,.91,(i+1)%3)
    +pine(-56,-83,.88)+flowers(44,-70)+flowers(-70,-68);
  const emblem=(locked?'#44607c':'#0e8b86');
  const badge=g(-50,-129,dot(0,2,20.2,ink)+dot(0,0,19.7,white)+dot(0,0,16.7,emblem)
    +text(0,6.1,i+1,white,18));
  const lock=locked?g(-width*.5+14,-49,line('M-4 0v-4a4 4 0 0 1 8 0v4',ice,2.4)+rect(-6,-2,12,9,ice,2)+dot(0,2,1.4,ink)):'';
  const label=rect(-width/2,-61,width,26,ink,13)+rect(-width/2,-63,width,25,locked?'#34516a':'#fffbe6',13,`stroke="${ink}" stroke-width="2"`)
    +lock+text(locked?8:0,-46,title.length<19?labelled:encode(title.slice(0,17))+'…',locked?white:ink,13.1);
  const active=rect(-83,-174,166,137,'#ffe163',25,'stroke="#fffdf2" stroke-width="4"');
  return g(x,y,node('title','',`Nhà ${i+1} · ${labelled}`)+(node('g','data-active=""',active))+plot+garden
    +g(0,-67,building(i))+badge+label+rect(-82,-178,164,147,'transparent',23),
    `data-house="${i+1}" role="button" aria-label="Nhà ${i+1}, ${labelled}" aria-disabled="${locked}" tabindex="0" style="cursor:${locked?'help':'pointer'};touch-action:manipulation;outline-offset:3px"`);
}
function truckShape(){
  const tires=repeat(2,i=>g(i*34-17,0,rect(-6,-18,12,36,ink,4)));
  const cargo=rect(-30,-15,39,30,ink,4)+rect(-28,-13,36,26,'#077a83',3)
    +rect(-27,-13,34,23,'#16b7aa',3)+rect(-26,-12,32,2,'#78ead8',1)
    +rect(-21,-10,21,19,ink,3)+rect(-19,-8,17,15,'#ffb34c',2)
    +rect(-13,-8,5,6,ice)+dot(-15,.2,1.4,ink)+dot(-6,.2,1.4,ink)+line('M-13 3q3 3 5 0',ink,1.2);
  const cab=rect(8,-15,21,30,ink,5)+rect(9,-13,18,26,orange,3)
    +rect(10,-12,15,22,yellow,3)+rect(14,-10,9,20,ink,2)
    +rect(15,-9,7,16,'#2b7191',2)+path('M15 -6V-1L22 -4V-9Z','#a4f4ff')
    +rect(12,-12,4,22,orange,2)+rect(27,-10,3,5,ice,1)+rect(27,5,3,5,ice,1);
  return node('g','data-car=""',oval(-1,4,32,18,'#142e494d')+
    node('g','data-truck=""',tires+cargo+cab)+path('M-10 -30L0 -19L10 -30Z',yellow,'stroke="#173043" stroke-width="2"'));
}
function city(){
  let land=rect(-1200,-300,3500,1500,'#9bdc86');
  land+=repeat(24,i=>tree(-24-(i%4)*42,Math.floor(i/4)*103+34,1.67,i%3)+pine(1050+(i%4)*42,Math.floor(i/4)*103+64,1.79));
  const wave='M-47 102C83 139 177 -11 290 -40M377 -80C477 40 333 183 401 288S314 477 425 604';
  const boat=(x,y,a)=>g(x,y,rotated(a,oval(-1,5,20,5,'#269abc')+
    path('M-19 1h38l-5 7h-24Z','#ed7652')+line('M-18 1h36',white,3)+line('M1 1v-26',ink,2)
    +path('M-15 -3H-1V-25Z',white)+path('M13 -3H3V-19Z',yellow)));
  land+=line(wave,'#75c873',93)+line(wave,'#fff0b9',79)+line(wave,'#a3f0f7',68)+line(wave,'#4ecbe9',56)
    +line(wave,'#64d7f4',42)+line(wave,'#afeffc',1.9,'stroke-dasharray="12 46 4 26"')
    +boat(391,90,-5)+boat(396,343,7)+boat(22,98,3);
  // Narrow-gauge railway, bridge and a miniature freight train at the park.
  land+=rect(346,238,96,31,'#a15d47',3)+rect(343,242,102,23,'#c68759',2)
    +repeat(99,i=>rect(i*10-8,244,5,20,'#bb855a',1))
    +line('M-30 248H985M-30 260H985','#5f6360',3)
    +line('M-30 247H985M-30 259H985','#f9dec7',1.5);
  land+=g(552,254,repeat(3,i=>g(i*44,0,rect(-2,-11,43,24,ink,4)
    +rect(0,-11,39,21,[orange,'#e74748','#1a9ea7'][i],3)
    +repeat(3,j=>rect(j*10+5,-8,8,15,'#fff2cb',1))))
    +rect(131,-12,47,24,ink,4)+rect(131,-12,42,22,'#bf374a',3)
    +rect(132,-13,21,24,'#fc5547',3)+dot(165,-1,6,ink)+dot(165,-2,3,'#687581'));
  land+=repeat(23,i=>tree((i*125+298)%1040,9+Math.sin(i*.7)*15,.9+(i%4)*.06,i%3));
  land+=repeat(33,i=>pine((i*49+27)%1040,562+(i%3)*7,1.11));
  land+=repeat(7,i=>tree(-4+(i%2)*14,151+i*46,1.43,i%3))
    +repeat(14,i=>tree(963+(i%4)*27,5+i*13,1.18,i%3))
    +repeat(10,i=>pine(948+(i%4)*28,443+i*15,1.26));
  for(const [x,y] of [[194,104],[599,102],[774,80],[202,390],[589,382],[770,353]]){
    land+=tree(x,y,1.24,0)+tree(x+8,y+26,1.15,2)+tree(x-4,y+43,1.09,1)+flowers(x-7,y+50);
  }
  return land;
}
function pavement(){
  const street='M-300 457H112'+link.join('')+'H-300';
  const streets='M-350 457H112M-350 189H112';
  const cross=(x,y)=>g(x,y,repeat(6,j=>rect(-6,j*6-17,12,3.3,ice,.5)));
  const palettes=[['#346274',63],['#fff6d5',58],['#bfbfae',48],['#547083',44],['#658093',39]];
  return palettes.map(([c,w])=>line(street,c,w)).join('')+
    line(streets,ice,2.2,'stroke-dasharray="9 11"')+line(road,ice,2.2,'stroke-dasharray="9 11" data-road=""')
    +cross(207,198)+cross(777,205)+cross(201,466)+cross(778,461)
    +[[389,201,-7],[389,463,-8]].map(([x,y,a])=>g(x,y,rotated(a,[-1,1].map(s=>g(0,29*s,rect(-44,-4,88,8,'#874532',2)+rect(-44,-6,88,6,'#ed6a45',2)+repeat(5,k=>rect(-44+20*k,-7,8,10,ice,1)))).join('')))).join('');
}
function paint(levels,max){
  return city()+pavement()+stops.map((pt,i)=>residence(pt,i,levels[i]?.name??'Nhà '+(i+1),i>=max)).join('')+truckShape();
}
export function street(container,{levels,unlocked,position,onArrive,onPosition}){
  const max=routeId(unlocked);
  let here=Math.min(max,routeId(position)),timer=0,frame=0,moving=false,dead=false;
  const host=document.createElement('div');
  host.tabIndex=-1;
  host.style.cssText='isolation:isolate;position:relative;width:100%;height:100%;overflow:hidden;background:#9bdc86;border-radius:inherit;user-select:none;';
  host.innerHTML=`<div style="position:absolute;inset:0;overflow:auto;overscroll-behavior:contain;touch-action:manipulation;scrollbar-width:none">
    <svg viewBox="0 0 1040 540" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Các nhà trên tuyến chuyển đồ" stroke-linejoin="round" stroke-linecap="round" style="display:block;margin:auto;height:100%;max-width:none;max-height:none;font-family:inherit;font-weight:900;overflow:visible">
      ${paint(levels,max,here)}
    </svg></div>
    <div role="status" aria-live="polite" style="position:absolute;bottom:7px;left:50%;transform:translateX(-50%);padding:5px 12px;font-size:clamp(10px,1.24vw,13px);line-height:1.2;font-weight:800;color:#fffdeb;background:#12344ce8;border-radius:30px;pointer-events:none;white-space:nowrap"></div>`;
  container.replaceChildren(host);
  const scroller=host.firstElementChild,svg=scroller.firstElementChild,status=host.lastElementChild;
  const track=svg.querySelector('[data-road]'),vehicle=svg.querySelector('[data-car]'),truck=svg.querySelector('[data-truck]');
  const houses=Array.from(svg.querySelectorAll('[data-house]'));
  const lens=[0];let prefix='M112 457';
  const measure=track.cloneNode(false);
  for(const d of link){prefix+=d;measure.setAttribute('d',prefix);lens.push(measure.getTotalLength())}
  const tip=()=>host.clientWidth<810||host.clientHeight<420?'Vuốt bản đồ · Chạm vào nhà để lái xe':'Chọn nhà để lái xe  ·  WASD hoặc phím mũi tên để di chuyển  ·  Enter để vào';
  function tell(s){clearTimeout(timer);status.textContent=s||tip();if(s)timer=setTimeout(()=>status.textContent=tip(),1900)}
  let scale=1,dist=lens[here-1],direction=1;
  function positionCar(s,bob=0){
    dist=s;
    const pt=track.getPointAtLength(s),prev=track.getPointAtLength(Math.max(0,s-2)),next=track.getPointAtLength(s+2);
    const yaw=Math.atan2((next.y-prev.y)*direction,(next.x-prev.x)*direction)*180/Math.PI;
    vehicle.setAttribute('transform',`translate(${pt.x} ${pt.y})`);
    truck.setAttribute('transform',`translate(0 ${bob}) rotate(${yaw})`);
    const cx=pt.x*scale,w=scroller.clientWidth,x=scroller.scrollLeft,m=Math.min(w*.4,96*scale);
    if(cx-x<m||cx-x>w-m)scroller.scrollLeft=cx-(cx-x<m?m:w-m);
    if(scroller.clientHeight<540*scale){
      const y=pt.y*scale;
      scroller.scrollTop=y-scroller.clientHeight*.742;
    }
  }
  function layout(){
    const w=host.clientWidth,h=host.clientHeight;
    scale=Math.max(.795,Math.min(w/1040,h/540));
    svg.style.width=(1040*scale)+'px';
    svg.style.height=(540*scale)+'px';
    svg.style.marginTop=Math.max(0,(h-540*scale)/2)+'px';
    svg.style.overflow=w>1040*scale||h>540*scale?'visible':'hidden';
    positionCar(dist);
    scroller.scrollLeft=stops[here-1][0]*scale-w/2;
    tell();
  }
  const resize=new ResizeObserver(layout);resize.observe(host);layout();
  function focusHouse(){
    houses.forEach((e,i)=>{
      e.setAttribute('aria-current',i+1===here?'true':'false');
      e.querySelector('[data-active]').style.visibility=i+1===here?'visible':'hidden';
    });
  }
  function go(id,enter){
    if(moving||dead||id<1||id>10)return;
    if(id>max){tell('Hoàn thành nhà '+(id-1)+' để mở nhà '+id);return}
    const from=dist,to=lens[id-1],start=performance.now();
    const duration=from===to||matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.min(2250,186+Math.abs(to-from)*1.4);
    moving=true;direction=to===from?direction:Math.sign(to-from);
    if(duration)tell('Đang đến nhà '+id+' · '+levels[id-1].name);
    function drive(t){
      if(dead)return;
      const u=duration?Math.min(1,Math.max(0,(t-start)/duration)):1,k=u*u*(3-2*u);
      positionCar(from+(to-from)*k,Math.sin(u*duration*.038)*1.3*(1-u));
      if(u<1){frame=requestAnimationFrame(drive);return}
      moving=false;here=id;focusHouse();tell();
      if(!enter&&houses.includes(document.activeElement))houses[id-1].focus({preventScroll:true});
      onPosition?.(id);if(enter&&!dead)onArrive?.(id);
    }
    drive(start);
  }
  houses.forEach((el,i)=>{
    el.addEventListener('click',()=>go(i+1,true));
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();go(i+1,true)}});
  });
  function key(e){
    if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||e.target?.matches?.('input,textarea,select,[contenteditable]'))return;
    const k=e.key.toLowerCase();
    if(k==='enter'&&e.target?.closest?.('button,a'))return;
    let next=here;
    if(k==='w'||k==='arrowup')next++;
    else if(k==='s'||k==='arrowdown')next--;
    else if(k==='d'||k==='arrowright')next++;
    else if(k==='a'||k==='arrowleft')next--;
    else if(k!=='enter')return;
    e.preventDefault();e.stopPropagation();
    if(!e.repeat)go(next,k==='enter');
  }
  focusHouse();host.focus({preventScroll:true});window.addEventListener('keydown',key);
  return ()=>{dead=true;clearTimeout(timer);cancelAnimationFrame(frame);resize.disconnect();window.removeEventListener('keydown',key);host.remove()};
}
