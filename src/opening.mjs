import {studioCredit} from './studio-credit.mjs';
import {unlock} from './score.mjs';

// The visual clock runs even if autoplay is blocked or media decoding is slow.
const clip=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=clip(x);return x*x*(3-2*x)};
const beat=(t,c,w)=>Math.exp(-(((t-c)/w)**2));
const {sin,cos,PI}=Math;
const ns='http://www.w3.org/2000/svg';
const duration=6900;
export function makeOpening({logo,stage,onMusic,available}){
 const home=stage.querySelector('#splash'),replay=home.querySelector('.biglogo');
 const motor=document.getElementById('ignition');
 const intro=document.createElement('div');
 intro.id='intro';intro.hidden=true;
 intro.setAttribute('aria-label','Overpacked');
 intro.innerHTML=`
  <div id="introWash" aria-hidden="true"><div id="introSky"></div></div>
  <div class="titleWrap" aria-hidden="true"></div>
  <button id="skipIntro" type="button">Bỏ qua<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M5 5L12 12L5 19M12 5L19 12L12 19"/></svg></button>`;
 stage.append(intro);
 const $=q=>intro.querySelector(q);
 const skipButton=$('#skipIntro'),wrap=$('.titleWrap');
 // The exact same native SVG is used by the menu, header and opening.
 const parsed=new DOMParser().parseFromString(atob(logo.split(',')[1]),'image/svg+xml');
 const art=document.importNode(parsed.documentElement,true);
 art.querySelector('style')?.remove();
 art.removeAttribute('width');art.removeAttribute('height');
 wrap.append(art);
 const drive=$('#drive'),cab=$('#truckType'),wash=$('#introWash');
 // OVER stays together. Change framing only while PACKED is off screen,
 // then keep the menu slot fixed while the truck backs into it.
 let slot;
 function measure(){
  const r=replay.getBoundingClientRect(),s=intro.getBoundingClientRect();
  const w=wrap.offsetWidth||1,d=replay.offsetWidth||1;
  slot={x:r.left+r.width/2-s.left-wrap.offsetLeft,y:r.top+r.height/2-s.top-wrap.offsetTop,
   scale:d/w,exit:Math.max(1630,(s.width*.53/w+.17)*1488),
   enter:Math.max(1800,((s.right-r.left)/d-.37)*1488)};
 }
 const resize=new ResizeObserver(()=>{if(open)measure()});
 resize.observe(wrap);resize.observe(replay);
 const rims=[...intro.querySelectorAll('.spin')],shine=[...intro.querySelectorAll('.glint')];
 const lamp=$('#lightRays'),beams=$('#headlamp');
 const trail=document.createElementNS(ns,'g');
 art.insertBefore(trail,drive);
 const puff=Array.from({length:17},(_,i)=>{
  const el=document.createElementNS(ns,'circle');
  el.setAttribute('fill',i%3===1?'#a8fff0':'#fff7de');
  trail.append(el);return el
 });
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let studio=null;
 let covered=false,open=false,started=false,raf=0,stamp=0,attempt=0,previewing=false;
 const trans=(o,t)=>o.setAttribute('transform',t);
 const opacity=(o,f)=>o.style.opacity=String(clip(f));
 const shift=t=>{const u=clip((t-2.43)/1.28);return slot.exit*u*u*(.8+.2*u)};
 function pose(ms){
  const t=ms*.001;
  const crank=beat(t,.45,.34),rev1=beat(t,1.17,.21),rev2=beat(t,1.87,.22);
  const pull=beat(t,2.63,.34),power=crank*.65+rev1*.86+rev2+pull;
  const fly=smooth((t-3.71)/.87),reverse=clip((t-4.82)/1.40);
  const moveBack=reverse*(1.15+reverse*(.64-.79*reverse));
  const dock=beat(t,6.22,.052),bounce=beat(t,6.34,.082),land=beat(t,4.56,.077);
  const surge=t<3.71?shift(t):slot.enter*(1-moveBack);
  const idle=sin(44*t)*sin(PI*reverse);
  const spring=sin(t*64+sin(t*9)*1.6)*power+.53*idle;
  const squish=beat(t,2.31,.12);
  const x=surge-11*squish+1.9*spring-11*dock+9*bounce;
  const y=2.75*spring+2*power*cos(t*35)-6*rev1-8*rev2+4*squish-4*pull+5*dock-7*bounce;
  const scale=1+(slot.scale-1)*fly;
  wrap.style.transform='translate(-50%,-50%) translate('+(fly*slot.x)+'px,'+
   (fly*slot.y)+'px) rotate('+(-2-fly)+'deg) scale('+scale+')';
  trans(drive,'translate('+x+' 0)');
  trans(cab,'translate(0 '+y+') rotate('+(-1*rev1-1.2*rev2-2*pull+.35*spring)+' 1110 222)');
  for(const w of rims)trans(w,'rotate('+(surge*180/(PI*39)+7*power*sin(22*t)-9*squish)+')');
  const pulse=clip(.24+.14*sin(t*13)+.69*rev1+.93*rev2+smooth((t-2.35)/.3)*(1-smooth((t-5.9)/.59))+.75*bounce);
  opacity(lamp,pulse);trans(lamp,'translate(1460 170) scale('+(.7+.32*pulse)+' 1) translate(-1460 -170)');
  beams.style.filter=pulse>.65?'brightness(1.12)':'';
  const jump=beat(t,2.93,.15)+bounce;
  for(const [i,s] of shine.entries()){
   const flash=beat(t,i?1.9:1.1,.21)+.6*jump+land+beat(t,i?6.48:6.28,.124);
   trans(s,'scale('+(.84+.29*flash)+') rotate('+(flash*30)+')')
  }
  for(const [i,o] of puff.entries()){
   const a=i<3?1.09:i<6?1.83:2.51;
   const j=i<3?i:i<6?i-3:i-6;
   const birth=a+j*(i<6?.042:.073),u=clip((t-birth)/.65);
   const r=(i<6?9:20)*(1+.24*sin(i*17));
   const cx=720+shift(birth)-(i<6?65:140)*u;
   const cy=261+(i%3)*7-u*(32+25*cos(i*47));
   o.setAttribute('cx',cx);o.setAttribute('cy',cy);o.setAttribute('r',r*(.4+u));
   opacity(o,Math.pow(1-u,1.4)*smooth(u*13)*.9);
  }
  const reveal=smooth((t-4.38)/.80);
  opacity(wash,1-reveal);
  intro.style.backdropFilter=reveal>0&&reveal<1?'blur('+(8*(1-reveal))+'px)':'none';
  home.style.opacity=String(reveal);
  const settle=smooth((t-6.64)/.24);
  opacity(wrap,1-settle);opacity(replay,smooth((t-6.58)/.06));
  const skip=1-smooth((t-4.10)/.28);
  opacity(skipButton,skip);
  skipButton.style.visibility=skip?'visible':'hidden';
  covered=t<4.06;
 }
 function clearStudio(){
  if(!studio)return;
  studio.remove();studio=null;intro.classList.remove('credit');
  intro.setAttribute('aria-label','Overpacked')
 }
 function finish(){
  if(!open)return;
  clearStudio();attempt++;cancelAnimationFrame(raf);open=false;started=false;previewing=false;
  motor.pause();motor.currentTime=0;
  intro.hidden=true;intro.classList.remove('running');home.inert=false;
  home.style.removeProperty('opacity');replay.style.removeProperty('opacity');
  onMusic()
 }
 function advance(now){
  if(!open||!started||previewing)return;
  const elapsed=Math.max(0,now-stamp);
  if(elapsed>=duration){finish();return}
  pose(elapsed);raf=requestAnimationFrame(advance)
 }
 function joinSound(gesture=false){
  if(!open||previewing||motor.muted)return;
  if(studio){if(gesture)unlock(true);return}
  if(!started)return;
  if(gesture)unlock(true);
  const n=attempt;
  try{
   motor.volume=.86;
   if(!motor.paused)return;
   if(motor.readyState>=1)motor.currentTime=Math.min(6.89,(performance.now()-stamp)/1000);
   motor.play()?.then(()=>{
    if(n!==attempt||!open||previewing)return;
    const t=(performance.now()-stamp)/1000;
    if(t<duration/1000&&Math.abs(motor.currentTime-t)>.10)motor.currentTime=t
   }).catch(()=>{})
  }catch{}
 }
 function startIfVisible(gesture=false){
  if(!open||started||previewing||document.hidden||!available())return;
  if(studio){studio.resume();return}
  measure();pose(0);
  started=true;stamp=performance.now();intro.classList.add('running');
  raf=requestAnimationFrame(advance);joinSound(gesture)
 }
 function show(again=false){
  if(open)return;
  if(reduced.matches&&!again){onMusic();return}
  open=true;home.inert=true;intro.hidden=false;previewing=false;
  skipButton.hidden=false;
  if(!again){
   covered=true;home.style.opacity='0';
   intro.setAttribute('aria-label','152 Studio');intro.classList.add('credit');
   skipButton.style.opacity='1';skipButton.style.visibility='visible';
   studio=studioCredit(intro,()=>{clearStudio();startIfVisible()})
  }
  onMusic();startIfVisible(again)
 }
 function keys(e){
  if(!open||!available())return;
  if(e.key==='Escape'){e.preventDefault();finish()}
  if((e.code==='Space'||e.key==='Enter')&&!e.repeat&&e.target!==skipButton){
   e.preventDefault();joinSound(true)
  }
 }
 intro.addEventListener('click',e=>{
  if(e.target.closest('#skipIntro')){unlock(true);finish();return}
  if(skipButton.style.visibility==='hidden'){
   const {clientX,clientY}=e;finish();
   const button=document.elementFromPoint(clientX,clientY)?.closest('button');
   if(button&&home.contains(button))button.click()
  }else joinSound(true)
 });
 replay.setAttribute('role','button');replay.setAttribute('tabindex','0');
 replay.setAttribute('aria-label','Xem lại màn nổ máy của Overpacked');
 replay.onclick=()=>show(true);
 replay.onkeydown=e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();show(true)}};
 window.addEventListener('keydown',keys);
 const suspend=()=>{if(open&&!previewing){attempt++;if(studio)studio.pause();else if(started)finish();else motor.pause()}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else startIfVisible()});
 // A deterministic timeline is also used for exporting the opening sequence.
 intro.previewAt=ms=>{
  if(!open)show(true);
  clearStudio();measure();
  if(!previewing){previewing=true;attempt++;cancelAnimationFrame(raf);motor.pause()}
  skipButton.hidden=true;pose(Math.max(0,Math.min(duration,ms)));
 };
 return {show,skip:finish,suspend,ready:()=>startIfVisible(),get active(){return open},get covered(){return open&&covered}}
}
