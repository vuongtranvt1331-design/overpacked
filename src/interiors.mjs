// Roofless interiors. Flat inlays and prints are batched with the building
// and have no pick targets or collision bodies.
import * as T from 'three';
const {min,max,abs,PI,round,sin,cos}=Math,H=PI/2,signs=[-1,1];
const paper=0xfff5da,ink=0x213756,brass=0xffbe46;
const mix=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),k).getHex();
// Paint, joinery, textiles, glazing and planting follow the local business.
//                   trim   accent    paint     floor     textile   tile      lawn      path      asphalt
const styles=[
  ['sunrise',     0x188a86,0xffab38,0xffe3af,0xf2b57c,0x148480,0x91d4d8,0x94d370,0xf0cf9a,0x63778a],
  ['laundry',     0x287cc2,0xffca35,0xbce6ee,0xf9dca8,0x32669d,0x59c5d6,0x81d6a1,0xffe7c4,0x537e94],
  ['garage',      0x294567,0xff7b2c,0xa8b9c8,0xc48e6d,0x365774,0x88b0bf,0xa1bd7e,0xadb2b5,0x515d6a],
  ['cafe',        0xb44036,0xffbd54,0xffc4a0,0xca845c,0xbd4951,0x80beb2,0xb5d371,0xe6a373,0x796d72],
  ['rain',        0x17705f,0xff8796,0xb9e7be,0xe4b37d,0x157f77,0x6ccdc2,0x69bc83,0xa9c3b4,0x52778a],
  ['lanterns',    0x803460,0xff9b23,0xfeb889,0xc06f47,0x982f50,0x9eaece,0x80bc8e,0xe8ad83,0x605d7b],
  ['print',       0x195479,0xfb447b,0x9de2e1,0xe8c188,0x33699d,0x68c7d3,0x75c5a3,0xe6e0d5,0x5e6a86],
  ['rail',        0x983b34,0xffc741,0xe9b193,0xb8815e,0x205963,0x85b9ba,0xb3c16e,0xc69270,0x616671],
  ['warehouse',   0x375969,0xe5a330,0xc0ccba,0xcc9a61,0x587466,0x89babb,0xb9b173,0xc0b5a3,0x696c70],
  ['lake',        0x3c3f80,0xffae3c,0xd6c4ee,0xc69273,0x64469b,0x6db5d8,0x388b87,0x83acb8,0x414a70]
];
export function styleFor(id){
  const [name,trim,accent,paint,wood,rug,tile,lawn,path,road]=styles[id-1]||styles[0];
  return {id,name,trim,accent,paint,wood,rug,tile,lawn,path,road}
}
const circle=new T.CircleGeometry(1,20),quad=new T.PlaneGeometry();
const stone=['garage','workshop','storage'];
const wet=['kitchen','bath','laundry'];
const mood=(s,t)=>({
  bed:mix(s.paint,0xec99b4,.48),study:mix(s.paint,0x9faddd,.51),bath:s.tile,
  laundry:0x8ed5e4,kitchen:mix(s.accent,0xffecae,.57),music:0xad92d4,garden:0x79cb99,
  garage:0x829eac,storage:0x9aaba3,workshop:mix(s.trim,paper,.33)
})[t]??s.paint;

function rooms({route,s,paint,disc,rand}){
  const n=s.id;
  function wood(x,z,w,d,type){
    const tint=type==='bed'?mix(s.wood,paper,.28):type==='study'?mix(s.wood,0x593638,.27):s.wood;
    const square=type==='music'||[4,6,9].includes(n)&&type!=='bed';
    const vertical=(type==='study')!==([2,5,8].includes(n));
    paint(mix(tint,0x58332b,.61),x,-.006,z,w,d);
    if(square){
      const cols=max(1,round(w/1.41)),rows=max(1,round(d/1.41)),a=w/cols,b=d/rows;
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        const X=x+(i+.5-cols/2)*a,Z=z+(j+.5-rows/2)*b,flip=(i+j)%2;
        for(let k=-1;k<=1;k++){
          const c=mix(tint,flip?0xffefbe:0x86533f,.087+rand()*.114);
          paint(c,X+(flip?k*a/3:0),.001,Z+(flip?0:k*b/3),a/(flip?3:1)-.016,b/(flip?1:3)-.016);
        }
      }
      return
    }
    const width=vertical?d:w,depth=vertical?w:d,rows=max(1,round(depth/(n===8?.35:.523)));
    const step=depth/rows,len=n===8?2.95:1.99;
    for(let j=0;j<rows;j++)for(let edge=-(j%3)*.66;edge<width;edge+=len){
      const a=max(0,edge),b=min(width,edge+len),u=(a+b-width)/2,v=(j+.5-rows/2)*step;
      const tint2=mix(tint,0xffedbd,rand()*.24);
      const board=(c,y,a,b,l,t)=>paint(c,x+(vertical?b:a),y,z+(vertical?a:b),vertical?t:l,vertical?l:t);
      board(tint2,.001,u,v,b-a-.014,step-.013);
      if(b-a>1.31&&rand()>.34)board(mix(tint2,0x86442c,.116),.003,u+.141,v-.078,.731,.017)
    }
  }
  function tile(x,z,w,d,t){
    const patio=t==='patio',bath=t==='bath',wash=t==='laundry',industry=stone.includes(t);
    const garden=t==='garden',cafe=t==='dining'||t==='kitchen'&&n===4;
    const c=industry?mix(s.path,0x9eafb8,.52):garden?0x91c998:patio?s.path:cafe?0xe9936e:
      bath||wash?s.tile:mix(s.paint,0xffedae,.57);
    const grout=mix(c,ink,industry?.32:.49),cream=bath||wash?0xe6fcf8:paper;
    const unit=industry?1.48:garden?.94:patio?.87:bath?.616:cafe?.73:.813;
    const cols=max(1,round(w/unit)),rows=max(1,round(d/unit)),a=w/cols,b=d/rows;
    const style=industry?0:cafe?1:patio?(n+1)%4:wash?3:garden?2:bath?n%4:(n+2)%4;
    paint(grout,x,-.006,z,w,d);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const X=x+(i+.5-cols/2)*a,Z=z+(j+.5-rows/2)*b,odd=(i+j)%2;
      const base=style===1&&odd?cream:mix(c,cream,.068+rand()*.09+(odd&&!industry?.104:0));
      paint(base,X,.001,Z,a-.019,b-.019);
      if(industry){
        if(i&&j)paint(mix(c,ink,.42),X-a*.5,.003,Z-b*.5,.104,.104);
        if((i+j)%3===0)paint(mix(c,ink,.09),X-.23,.003,Z-.27,.36,.026,.21)
      }else if(style===2||style===3){
        if(i&&j){
          const l=min(a,b)*.251;
          paint(style===2?s.trim:cream,X-a/2,.003,Z-b/2,l,l,PI/4);
          if(style===3)paint(mix(s.tile,s.trim,.63),X-a/2,.005,Z-b/2,l*.55,l*.55,PI/4);
        }
        if(style===2&&odd){
          const r=min(a,b)*.13;
          for(const k of signs){
            paint(cream,X+k*r,.003,Z,r*.92,r*.92,PI/4);
            paint(cream,X,.003,Z+k*r,r*.92,r*.92,PI/4);
          }
        }
      }else if(!style&&j%2===0)paint(mix(c,cream,.47),X,.003,Z,a*.84,.034);
    }
    if(industry){
      const band=t==='workshop'?s.accent:n===8?0xdd4337:brass;
      for(const sign of signs){
        const Z=z+sign*(d/2-.342);
        paint(ink,x,.004,Z,w-.56,.124);paint(band,x,.006,Z,w-.57,.083);
        for(let k=0;k<3;k++)paint(band,x+sign*(w/2-.5-k*.242),.006,Z-sign*.192,.086,.234,.54)
      }
    }else if(bath||patio||wash){
      for(const sign of signs){
        paint(grout,x+sign*(w/2-.111),.006,z,.085,d-.156);
        paint(grout,x,.006,z+sign*(d/2-.111),w-.215,.085);
      }
    }
  }
  function textile(x,z,w,d,t){
    const a=min(w*.642,t==='living'?5.32:3.65),b=min(d*.552,3.31);
    if(a<1.88||b<1.38)return;
    const base=t==='bed'?mix(s.rug,0xe77184,.59):t==='study'?mix(s.rug,0x405c9c,.59):s.rug;
    const hue=mix(base,paper,.114),pattern=t==='music'?4:(n+(t==='bed'?1:t==='study'?2:0))%5;
    const shape=pattern===0||pattern===2?disc:paint;
    shape(base,x,.005,z,a,b);shape(paper,x,.007,z,a-.17,b-.17);
    shape(hue,x,.009,z,a-.262,b-.262);
    if(pattern===2||pattern===0){
      const r=min(a,b)*.219;
      for(let k=0;k<8;k++){
        const u=PI*k/4;
        paint(k%2?s.accent:paper,x+r*sin(u),.011,z+r*cos(u),.078,r*.56,u)
      }
      disc(paper,x,.011,z,r*1.26,r*1.26);
      disc(s.accent,x,.013,z,r*.87,r*.87);
      if(pattern===2)for(const q of signs)disc(base,x+a*.294*q,.011,z,r*.666,r*.666)
    }else{
      for(const sign of signs)for(let i=-4;i<=4;i++)
        paint(paper,x+sign*(a/2+.039),.009,z+i*b/10,.091,.048);
      if(pattern===3||pattern===4){
        for(const sign of signs)for(let k=0;k<3;k++)
          paint(k===1?s.accent:paper,x+sign*(a/2-.248-k*.118),.011,z,k===1?.084:.035,b-.261);
        if(pattern===4)for(const sign of signs)
          paint(base,x,.011,z+sign*b*.237,a-1.18,.068)
      }else for(let j=-1;j<=1;j++){
        const side=min(b*.31,a*.142)*(j?.65:1);
        paint(paper,x+j*a*.262,.011,z,side,side,PI/4);
        paint(base,x+j*a*.262,.013,z,side*.71,side*.71,PI/4);
        paint(s.accent,x+j*a*.262,.015,z,side*.33,side*.33,PI/4)
      }
    }
  }
  const floor=([x,z,w,d,t])=>{
    if(wet.includes(t)||stone.includes(t)||['patio','dining','garden'].includes(t))tile(x,z,w,d,t);
    else if(t==='bed'&&[2,3,6,10].includes(n)){
      const wool=mood(s,t);
      paint(wool,x,.001,z,w,d);
      for(const sign of signs)for(let i=0;i<3;i++)
        paint(mix(wool,s.rug,.29),x,.003,z+sign*(d/2-.24-i*.086),w-.3,.035)
    }else wood(x,z,w,d,t);
    if(['living','bed','study','music'].includes(t))textile(x,z,w,d,t)
  };
  route.rooms?.forEach(floor);
  if(route.patio)floor([...route.patio,'patio'])
}

// A small gallery rendered directly on the wall fronts. Frames sit below
// the coping so a print cannot obscure a character walking behind the wall.
function gallery(wall,s,x,y,z,h,topic){
  const w=h*1.76;
  wall.b(ink,x,y,z,w,h,.044);
  const flat=(geo,c,u,v,a,b,k,turn=0)=>wall.mesh(geo,c,x+u*w,y+v*h,z+.024+.002*k,a*w,b*h,1,0,turn);
  const rect=(...args)=>flat(quad,...args);
  const dot=(c,u,v,r,k)=>flat(circle,c,u,v,r/1.76,r,k);
  rect(0xe5994c,0,0,.976,.939,1);rect(paper,0,0,.913,.845,2);
  const sky=[0x69cfe2,0x327c9f,0x456692,0x2e7183,0x337e8c,0x613865,0xffe4bc,0xf8bb6d,0x3b6683,0x434380][s.id-1];
  rect(sky,0,0,.81,.708,3);
  if(topic==='sunrise'||topic==='rain'||topic==='lake'){
    dot(0xffcc4d,.219,.116,.163,4);
    if(topic!=='sunrise')dot(sky,.259,.155,.131,5);
    for(const k of signs)rect(k>0?0x198878:0x205875,-.079+k*.129,-.049,.22,.333,6+(k+1)/2,PI/4);
    rect(0x20779c,0,-.207,.81,.294,8);
    rect(0xbdf6ed,.15,-.138,.341,.041,9);rect(0x7ce3da,-.22,-.245,.217,.031,9);
  }else if(topic==='bloom'){
    rect(0x1d5145,-.027,-.092,.023,.288,4,.21);
    rect(0xabe87b,.057,-.094,.139,.083,5,.42);
    rect(0x66bf76,-.14,-.085,.141,.079,5,-.51);
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      dot(0xffafa2,.079*cos(a)-.01,.097+.119*sin(a),.095,6);
    }
    dot(0xffcd34,-.011,.094,.091,7);
    rect(0xf27551,-.045,-.215,.191,.153,8);
    rect(paper,-.045,-.175,.223,.059,9)
  }else if(topic==='cafe'||topic==='lanterns'){
    dot(paper,.143,-.03,.113,4);dot(sky,.143,-.03,.066,5);
    rect(paper,-.03,-.05,.265,.242,6);
    rect(brass,-.024,-.211,.415,.047,7);
    for(const k of signs)rect(0xffc29c,.046*k-.033,.208,.033,.137,7,-.34)
  }else if(['garage','rail','warehouse'].includes(topic)){
    rect(ink,0,-.203,.81,.072,4);
    rect(s.accent,0,-.024,.54,.217,5);rect(paper,.045,.132,.258,.159,5);
    for(const k of signs){dot(ink,.159*k,-.134,.105,6);dot(paper,.159*k,-.134,.05,7)}
  }else if(topic==='laundry'){
    rect(0x59bccb,0,-.215,.81,.275,4);rect(paper,0,-.114,.447,.102,5);
    rect(ink,0,.072,.022,.38,6);rect(0xffc436,-.081,.075,.119,.236,5,-.32);
    dot(0xffd964,.26,.143,.086,5);
  }else{
    for(let k=0;k<3;k++)dot([0x08abb9,0xeb4776,0xffc031][k],(k-1)*.191,k===1?.09:-.066,.192,k+4);
    rect(ink,0,-.271,.517,.035,8)
  }
}

function walls({route,s,objects}){
  const [xx,zz,ww,dd]=route.house,rooms=route.rooms||[];
  const roomAt=(x,z)=>rooms.find(([X,Z,w,d])=>abs(x-X)<w*.5+.015&&abs(z-Z)<d*.5+.015)?.[4];
  const blockers=[...(route.fixtures||[]),...(route.cargo||[]).map(([id,x,z])=>[id,x,z,1.35,1.12])];
  let number=0;
  for(const [x,z,w,d]of route.walls){
    const hor=w>=d,len=max(w,d),th=min(w,d);
    const ext=hor?abs(abs(z-zz)-dd*.5)<.25:abs(abs(x-xx)-ww*.5)<.25;
    const h=ext?(hor&&z>zz?1.03:1.696):1.066;
    const wall=objects.sub(x,0,z,hor?0:H);
    const shell=ext?s.trim:mix(s.trim,paper,.116);
    wall.b(shell,0,h/2,0,len,h,th);
    // Split paint where a partition meets another room on either face.
    const cuts=[-len/2,len/2];
    for(const [X,Z,W,D]of rooms){
      const mid=hor?X-x:z-Z,r=hor?W/2:D/2;
      for(const k of signs){
        const u=mid+k*r;
        if(abs(u)<len/2-.08&&!cuts.some(c=>abs(u-c)<.06))cuts.push(u)
      }
    }
    cuts.sort((a,b)=>a-b);
    for(let i=0;i<cuts.length-1;i++)for(const side of signs){
      const u=(cuts[i]+cuts[i+1])/2,len2=cuts[i+1]-cuts[i];
      const t=roomAt(hor?x+u:x+side*(th/2+.065),hor?z+side*(th/2+.065):z-u);
      const field=t?mood(s,t):s.paint,face=side*(th/2+.007);
      wall.b(field,u,h*.6,face,len2,h*.714,.017);
      if(side<0||len2<.6)continue;
      if(wet.includes(t)){
        wall.b(mix(field,paper,.48),u,h*.71,face+.012,len2,.038,.012);
        const bars=round(len2/.57);
        for(let j=1;j<bars;j++)wall.b(mix(field,paper,.5),u+len2*(j/bars-.5),h*.637,face+.012,.024,h*.554,.012)
      }else if([2,4,6,10].includes(s.id)){
        const bars=round(len2/.391);
        for(let j=0;j<bars;j++)wall.b(mix(field,paper,.23),u+len2*((j+.5)/bars-.5),h*.645,face+.013,.114,h*.596,.012);
      }else if(stone.includes(t)||s.id===8){
        wall.b(s.accent,u,h*.66,face+.012,len2,.1,.016)
      }
    }
    wall.b(shell,0,.175,0,len,.35,th+.027);
    wall.b(mix(shell,paper,.37),0,.382,0,len,.068,th+.057);
    wall.b(mix(s.wood,ink,.49),0,.058,0,len,.116,th+.039);
    wall.b(mix(s.paint,paper,.63),0,h+.029,0,len,.081,th+.057);
    for(const k of signs){
      wall.b(shell,k*(len/2-.054),h/2,0,.106,h,th+.071);
      wall.b(s.accent,k*(len/2-.055),h+.084,0,.109,.042,th+.079);
    }
    if(!hor||len<1.49||ext&&z>zz)continue;
    const size=h>1.4?.891:.573,r=size*.88;
    const count=max(1,round(len/4.42));
    for(let k=0;k<count;k++){
      const mid=((k+.5)/count-.5)*len;
      for(const shift of [0,.22,-.22,.35,-.35]){
        const X=mid+shift*len/count;
        if(abs(X-mid)+r>len/count*.5-.14)continue;
        if(blockers.some(([,X0,Z0,W,D])=>Z0>z&&Z0-z<D/2+.874&&abs(X0-(x+X))<W/2+r+.04))continue;
        const t=roomAt(x+X,z+th/2+.089);
        const favorite=({dining:'cafe',garage:'garage',bath:'laundry',workshop:'print',kitchen:'cafe',music:'lake',bed:'bloom'})[t];
        const theme=[s.name,favorite||'bloom','laundry',favorite||'print','sunrise','bloom'];
        gallery(wall,s,X,h>1.4?1.021:.709,th/2+.046,size,theme[number++%theme.length]);
        break
      }
    }
  }
}

function garden({route,s,objects,paint,disc}){
  const {b,cyl,o}=objects;
  const drive=route.truck.z,right=route.house[0]+route.house[2]/2;
  const industrial=[3,7,8,9].includes(s.id);
  if(industrial){
    const width=4.75-right;
    for(const k of signs){
      const z=drive+3.65*k;
      paint(mix(s.path,ink,.22),right+width/2,-.032,z,width,4.57);
      for(let j=0;j<3;j++)paint(mix(s.path,ink,.12),right+width/2,-.026,z+(j-1)*1.515,width-.025,1.493);
      const band=s.id===7?0xff639a:s.id===8?0xf06447:brass;
      for(let i=0;i<6;i++)paint(band,right+.31+(width-.62)*i/5,-.019,z+k*1.97,.156,.455,.53)
    }
  }
  if(s.id===2||s.id===4||s.id===7){
    // The clothesline and canvas sun shades are behind the boundary rail.
    const x=s.id===2?-6:-2,z=-11.89;
    for(const k of signs)cyl(s.trim,x+k*3.5,.873,z,.067,1.774,0,0,8);
    b(ink,x,1.676,z,7,.046,.041);
    const tones=s.id===2?[paper,s.accent,0x69bef0,0xef8795]:s.id===7?[0x24bcc3,0xfb527a,0xffc836,ink]:[paper,s.trim];
    for(let i=0;i<10;i++){
      const X=x+(i-4.5)*.666,c=tones[i%tones.length];
      if(s.id===2){
        b(c,X,1.265,z,.573,.759,.046,0,.032*sin(i));
        b(mix(c,s.trim,.26),X,1.007,z+.031,.526,.064,.024);
        b(s.wood,X,1.68,z,.111,.173,.099)
      }else{
        b(c,X,1.565,z-.513,.664,.097,1.24,0,0,.25);
        b(c,X,1.299,z+.078,.664,.304,.077);
        if(s.id===7)b(c,X,1.093,z+.077,.321,.154,.06)
      }
    }
  }
  if(s.id===5||s.id===10){
    const lake=s.id===10;
    paint(lake?0x236982:0x498c89,-3.9,-.039,-16.943,20.55,10.527);
    for(let j=0;j<16;j++){
      const X=-12.4+1.12*j,Z=-12.388-.63*(j%3);
      paint(lake?0x6acabf:0x9cdec9,X,-.019,Z,.615,.059);
      if(j%3)paint(0x91dad2,X+.18,-.018,Z+.159,.31,.034);
      if(!lake&&j%3===1){
        disc(0x50a961,X,.008,Z,.793,.611);
        disc(0xffb5cf,X,.019,Z,.262,.24);disc(brass,X,.021,Z,.095,.08)
      }
    }
  }
  if(s.id===6||s.id===10){
    for(const side of signs){
      const z=side*11.958,high=side<0?1.932:1.274;
      for(let i=0;i<=3;i++)cyl(ink,-13.91+i*6.24,high/2,z,.064,high,0,0,8);
      b(ink,-4.55,high-.041,z,18.727,.039,.037);
      for(let i=0;i<15;i++){
        const x=-13.28+i*1.248,light=i%2?s.accent:0xf05355;
        cyl(ink,x,high-.144,z,.084,.244,0,0,8);
        o(light,x,high-.402,z,.237,.283,.232);
        cyl(0xffcf56,x,high-.708,z,.059,.19,0,0,7);
      }
    }
  }
  if(s.id===3||s.id===9){
    for(let j=0;j<6;j++){
      const x=-8.45+j*1.153,z=-12.125;
      if(s.id===9){
        const h=j%3===1?1.275:.899;
        b(j%2?0xc18142:0xd39b5f,x,h/2,z,1.087,h,.88);
        for(const k of signs)b(0xf7c67c,x+k*.425,h/2,z+.447,.113,h,.067);
        b(paper,x,h*.5,z+.455,.311,.213,.053)
      }else for(let k=0;k<2+j%3;k++){
        cyl(ink,x,.166+k*.297,z,.481,.278,0,0,12);
        cyl(0x435769,x,.302+k*.297,z,.293,.031,0,0,12)
      }
    }
  }
  if(s.id===8){
    paint(0x866658,-3,-.037,-12.31,20.4,1.43);
    for(let j=0;j<39;j++)b(0x5e4541,-13.08+j*.515,.032,-12.31,.254,.103,1.368);
    for(const k of signs)b(0xc33e34,-3,.124,-12.31+k*.441,20.4,.123,.143)
  }
}

export function dressHome(data){
  const disc=(c,x,y,z,w,d)=>data.ground.mesh(circle,c,x,y,z,w*.5,d*.5,1,0,0,-H);
  const scene={...data,disc};
  garden(scene);rooms(scene);walls(scene)
}
