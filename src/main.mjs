import * as T from 'three';
import {ClipboardList,ChevronRight,Home,Map as Atlas,MapPin,Check,Settings,Clock,BookOpen,CarFront,Compass,X,ArrowLeft,GraduationCap,Users,UserRound,Gamepad2,VolumeX,Volume2,Maximize,Minimize,Download,RotateCcw,Move,Plus,Pause,Play,Truck,Hand,HandHelping,RotateCw,ArrowUp,Wifi} from 'lucide';
import {makeCharacter} from './rig.mjs';
import {lights} from './scene.mjs';
import {campaign} from './journey.mjs';
import {unlockAudio,playSound} from './sound.mjs';
const $=q=>document.querySelector(q);
const icons={list:ClipboardList,forward:ChevronRight,home:Home,map:Atlas,loc:MapPin,check:Check,prefs:Settings,time:Clock,guide:BookOpen,next:ChevronRight,car:CarFront,view:Compass,close:X,back:ArrowLeft,school:GraduationCap,van:Truck,users:Users,solo:UserRound,wifi:Wifi,game:Gamepad2,mute:VolumeX,loud:Volume2,full:Maximize,exit:Minimize,down:Download,reset:RotateCcw,plus:Plus,pause:Pause,play:Play,move:Move,grab:HandHelping,turn:RotateCw,slap:Hand,jump:ArrowUp};
function icon(key){
 const arr=icons[key]||Gamepad2;
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+arr.map(([name,attrs])=>'<'+name+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
}
$('#nub').innerHTML=icon('move');
let soundOn=true;
const stage=$('#stage'),canvas=$('#screen'),scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2,-2,.05,85);
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}
catch(e){
 const msg=document.createElement('section');
 msg.style.cssText='max-width:680px;padding:28px;margin:6vw auto;line-height:1.7';
 msg.innerHTML='<h1>Overpacked</h1><h2>Chưa bật được đồ họa 3D</h2><p>Hãy bật tăng tốc đồ họa hoặc mở trò chơi bằng trình duyệt hỗ trợ WebGL 2.</p><button class="outline">Thử lại</button>';
 msg.querySelector('button').onclick=()=>location.reload();
 document.body.replaceChildren(msg);
 throw e
}
renderer.setClearColor(0x9dd7dd);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const sun=lights(scene);
Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:.1,far:73});
sun.position.set(12.6,25.8,15.3);
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(window.innerWidth<720?1024:2048,window.innerWidth<720?1024:2048);
let messageTimer;
function notify(text,timeout=2300){$('#toast').textContent=text;$('#toast').hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('#toast').hidden=true,timeout)}
function sound(id){if(soundOn)playSound(id,.67)}
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2.15e6/w/h)));renderer.setSize(w,h,false);game.refit();
}
const soundKey='overpacked.sound.enabled';
try{soundOn=localStorage.getItem(soundKey)!=='off'}catch{}
function syncAudio(){
 for(const a of [$('#ignition'),$('#tripMotor')])if(a)a.muted=!soundOn;
}
function toggleAudio(){
 soundOn=!soundOn;syncAudio();
 try{localStorage.setItem(soundKey,soundOn?'on':'off')}catch{}
 if(soundOn){unlockAudio();sound('tap')}
};
syncAudio();
const gameLayer=new T.Group(),movers=new Map();
scene.add(gameLayer);
function getMover(id,seat=0){
 // Identical costumes in co-op still need independent skeletons.
 const key=seat+':'+id;
 if(!movers.has(key))movers.set(key,makeCharacter(id));
 return movers.get(key)
}
function releaseWorld(){
 for(const {skin,rig} of movers.values()){
  rig.removeFromParent();skin.skeleton.dispose();skin.geometry.dispose();skin.material.dispose()
 }
 movers.clear();renderer.renderLists.dispose()
}
const game=campaign({scene:gameLayer,releaseWorld,getActor:getMover,sound,audioEnabled:()=>soundOn,toggleAudio,icon,camera,stage,notify});
game.start();
new ResizeObserver(resize).observe(stage);
resize();
let last=performance.now();
function frame(now){
 const dt=Math.max(0,Math.min((now-last)/1000,.128));last=now;
 if(!game.covered){
  game.draw(dt);
  renderer.render(scene,camera);
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);
