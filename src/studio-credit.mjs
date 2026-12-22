import mark from './152-studio.png';

// Two carts pass one parcel above the mark. This clock owns no audio and
// yields to the engine sequence only after the final white frame.
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x){x=clamp(x);return x*x*(3-2*x)}
const out=x=>1-(1-clamp(x))**3;
const mix=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2;

function drawMove(canvas,img,t){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const pixel=Math.min(window.devicePixelRatio||1,2);
 const cw=Math.round(w*pixel),ch=Math.round(h*pixel);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 const g=canvas.getContext('2d');
 if(!g)return;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cw,ch);
 if(t<.5||t>=3.5)return;
 const unit=Math.min(w/228,h/136,6);
 const W=w/unit,H=h/unit,mid=W/2,floor=H/2+10;
 g.setTransform(pixel*unit,0,0,pixel*unit,0,0);
 const ink='#172f37',tire='#344761',gold='#ffc74c',teal='#21bdb1';
 const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
 function wheel(x,u){
  g.save();g.translate(x,-4);
  rect(-3,-2,6,4,ink);rect(-2,-3,4,6,ink);rect(-2,-2,4,4,tire);
  rect(-1,-1,2,2,'#e7fbf3');
  rect(Math.round(Math.cos(u)*2),Math.round(Math.sin(u)*2),1,1,'#94adbb');
  g.restore()
 }
 function parcel(x,y,side,accent){
  g.save();g.translate(x,y);g.rotate(side);
  rect(-10,-14,20,14,ink);rect(-9,-15,18,2,ink);rect(-9,-13,18,12,'#d47b2e');
  rect(-9,-13,14,11,'#ffb441');rect(-9,-13,14,1,'#ffe795');
  rect(-9,-9,18,1,'#b86227');rect(-8,-7,12,1,'#ffc44d');
  rect(-4,-13,4,6,'#ffecab');rect(-3,-13,1,5,'#fffada');
  rect(6,-13,2,5,'#ee9840');rect(-2,-6,5,4,'#fff9d4');
  rect(-1,-5,3,1,ink);rect(-1,-4,2,1,accent);
  rect(-8,-5,1,3,'#a95728');rect(-6,-5,1,3,'#a95728');
  g.restore()
 }
 function cart(x,mirror,body,highlight,tilt,compression,speed){
  g.save();g.translate(x,floor);
  if(mirror)g.scale(-1,1);
  rect(-18,-1,36,2,'#172f3710');rect(-13,-1,26,1,'#172f3725');
  for(const side of [-9,9])wheel(side,x*(mirror?-1:1)/3);
  g.translate(0,-7+compression);g.rotate(tilt);
  rect(-15,-2,30,4,ink);rect(-14,-1,28,2,body);
  rect(-12,-1,17,1,highlight);rect(11,-1,2,1,'#fff2bb');
  rect(-15,-13,3,12,ink);rect(-14,-12,1,11,body);
  rect(-18,-16,4,4,ink);rect(-17,-15,2,2,body);
  rect(-22,-17,6,3,ink);rect(-21,-16,4,1,'#617788');
  rect(-11,-2,4,2,ink);rect(8,-2,4,2,ink);
  g.restore();
  if(speed>.1)for(let i=0;i<3;i++){
   const u=(t*3.6+i/3)%1,dx=22+u*12;
   const len=(2+5*i%4)*speed;
   rect(x+(mirror?dx:-dx-len),floor-3-i*2-u*2,len,1,i===0?'#f6d9ac':'#a9d5d1')
  }
 }
 const margin=(W-img.clientWidth/unit)/4;
 const left=margin+1,right=W-margin-1;
 const go=out((t-.5)/.84),meet=out((t-.6)/.89),shoot=clamp((t-1.39)/.98);
 const exit=clamp((t-2.52)/.61),follow=clamp((t-2.39)/1.10);
 const spring=(time,span)=>Math.sin(Math.PI*clamp((t-time)/span))**2;
 const kick=spring(1.22,.34),catching=spring(2.32,.28);
 let a=mix(-30,left,go)+spring(.86,.50)*2-3*kick;
 a=mix(a,W+34,follow*follow*(1.64-.64*follow));
 const b=mix(W+30,right,meet)-spring(1,.41)*2+2*catching+(margin+36)*exit*exit;
 // A soft occlusion strip hides the trailing dolly behind the studio letters.
 const cover=img.clientWidth/unit/2;
 g.globalAlpha=ease((Math.abs(a-mid)-cover-7)/14);
 cart(a,false,teal,'#8af4d0',.11*kick+.035*spring(.94,.33),1.5*kick,clamp(1.4-go*1.5+follow*6));
 parcel(a,floor-9+1.5*kick,.11*kick,teal);
 g.globalAlpha=1;
 cart(b,true,'#fb7656','#ffcc83',.09*catching,1.6*catching,clamp(1.25-1.5*meet+exit*4));
 // The top parcel leaves the green dolly on a parabolic arc.
 const airborne=shoot>0&&shoot<1;
 const rise=4*shoot*(1-shoot);
 const x=shoot===0?a:shoot===1?b:mix(left-2,right,shoot);
 const y=floor-mix(24,9,shoot)-rise*(cover*.73+8)
   +1.5*kick+1.6*catching-2*spring(2.47,.20);
 if(airborne){
  for(let i=0;i<4;i++){
   const u=clamp(shoot-.018*(i+1)),d=2-i*.33;
   rect(mix(left-2,right,u)-1,floor-mix(24,9,u)-4*u*(1-u)*(cover*.73+8)-6,d,d,i%2?'#ffe8a6':'#ffd46b')
  }
 }
 parcel(x,y,airborne?.23*rise-.29*Math.sin(shoot*TAU):kick*.11-.09*catching,gold);
 for(let i=0;i<6;i++){
  const u=clamp((t-2.365-i*.012)/.35);
  if(!u||u===1)continue;
  const rad=(12+u*15),xx=right+Math.cos(i*TAU/6+.23)*rad,yy=floor-18-Math.abs(Math.sin(i*TAU/6+.23))*rad+u*u*6;
  const size=Math.sin(Math.PI*u)*2.4,c=i%2?teal:gold;
  rect(xx-.6,yy-size,1.2,2*size,c);rect(xx-size,yy-.6,2*size,1.2,c)
 }
}

export function studioCredit(parent,done){
 const layer=document.createElement('div');
 layer.id='studioCredit';
 layer.innerHTML='<canvas aria-hidden="true"></canvas><img alt="152 Studio"><span>Present</span>';
 parent.prepend(layer);
 const canvas=layer.querySelector('canvas'),image=layer.querySelector('img'),caption=layer.querySelector('span');
 image.src=mark;
 let id=0,active=true,paused=true,loaded=false,clock=0,last=null;
 function frame(now){
  if(!active||paused)return;
  if(last!==null)clock+=Math.max(0,now-last);
  last=now;
  if(clock>=6500){remove();done();return}
  const t=clock/1000;
  image.style.opacity=ease(t*2)*ease((4-t)*2);
  caption.style.opacity=ease((t-4)*2)*ease((6.5-t)*2);
  if(t<3.5)drawMove(canvas,image,t);else canvas.hidden=true;
  id=requestAnimationFrame(frame)
 }
 function pause(){paused=true;cancelAnimationFrame(id);last=null}
 function resume(){
  if(!active||!paused)return;
  paused=false;if(loaded)id=requestAnimationFrame(frame)
 }
 function remove(){pause();active=false;layer.remove();canvas.width=canvas.height=1}
 Promise.allSettled([image.decode?.(),document.fonts?.load('32px StudioPixel','Present')]).then(()=>{
  if(!active)return;
  loaded=true;if(!paused)id=requestAnimationFrame(frame)
 });
 return {pause,resume,remove}
}

