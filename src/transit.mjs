// A shared transition for going into a house, starting practice and retrying.
// It only borrows the title artwork and never keeps a level or renderer alive.
export function makeTransit(stage,logo){
 const panel=document.createElement('div'),motor=document.getElementById('tripMotor');
 panel.id='tripIntro';panel.hidden=true;panel.setAttribute('role','status');
 panel.innerHTML='<div class="tripSky"></div><div class="movingType"><img alt="Overpacked" draggable="false"></div><div class="tripCaption"><b></b><span></span></div>';
 stage.append(panel);
 const holder=panel.querySelector('.movingType'),caption=panel.querySelector('span');
 // Both halves share the same SVG viewBox. Keep OVER in normal flow and
 // animate only the transparent layer with the PAC body, K and ED cab.
 const image=atob(logo.split(',')[1]);
 const without=id=>'data:image/svg+xml;base64,'+btoa(image.replace('</style>','#'+id+'{display:none}</style>'));
 holder.firstElementChild.src=without('drive');
 const car=document.createElement('img');
 car.alt='';car.className='tripCar';car.draggable=false;car.src=without('overType');
 holder.append(car);
 const duration=1800;
 let active=null;
 function stop(){
  if(!active)return;
  const state=active;active=null;panel.hidden=true;motor.pause();
  clearTimeout(state.timer);
  for(const motion of state.motions)motion.cancel();
  state.ready()
 }
 function start(id,name,volume){
  stop();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
  panel.querySelector('b').textContent='NHÀ '+String(id).padStart(2,'0');
  caption.textContent=name;panel.hidden=false;
  let ready;const done=new Promise(ok=>ready=ok);
  active={ready,done,motions:[]};
  const animate=(node,frames)=>active.motions.push(node.animate(frames,{duration,fill:'both'}));
  const rev=(offset,x,y,a,scale,easing='ease-in-out')=>({offset,transform:'translate('+x+','+y+'px) rotate('+(a+2)+'deg) scale('+scale+')',easing});
  const out=Math.ceil(stage.clientWidth*.53+holder.offsetWidth*.13)+35;
  animate(car,[
   rev(0,'0px',0,-2,1),rev(.13,'0px',0,-2,1),rev(.18,'0px',-5,-2.6,1.02),
   rev(.215,'0px',1,-1.7,1),rev(.245,'0px',-3,-2.4,1),rev(.29,'0px',0,-2,1),
   rev(.36,'-.45%',2,-1,1,'cubic-bezier(.45,0,.88,.65)'),
   rev(.845,out+'px',-6,-2,1),rev(1,out+'px',-6,-2,1)
  ]);
  animate(panel.querySelector('.tripSky'),[{transform:'translateX(0)',offset:.38},{transform:'translateX(-9%)',offset:.84}]);
  animate(panel.querySelector('.tripCaption'),[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)',offset:.16},{opacity:1,offset:1}]);
  // Keep the destination legible if the network is slower than the drive.
  active.timer=setTimeout(ready,duration);
  try{motor.currentTime=0;motor.volume=Math.min(1,Math.max(0,volume));if(volume>0)motor.play()?.catch(()=>{})}catch{}
  return done
 }
 return {start,stop,get visible(){return !!active}}
}
