import * as T from 'three';
import {ClipboardList,ChevronRight as Forward,Home,Map as Atlas,MapPin,Check,Settings,Clock,BookOpen,ChevronRight,CarFront,Clapperboard,Compass,X,Layers,ArrowLeft,GraduationCap,Users,Box,Gamepad2,VolumeX,Volume2,Maximize,Minimize,Download,Camera,RotateCcw,Orbit,Bone,Minus,Plus,Pause,Play,Repeat,Move,Boxes,Package,Footprints,PersonStanding,ChevronsRight,ArrowUp,ArrowDown,ArrowLeftRight,RotateCw,CornerRightUp,ArrowDownToLine,ArrowDownRight,Undo2,ArrowUpFromLine,PackageOpen,Truck,Hand,Shield,ShieldAlert,Wind,Star,Smile,Music,PartyPopper,HeartCrack,Pointer,Send,HandHelping,ArrowBigRight,ArrowBigLeft,Weight,MousePointer2,Activity,MoveUpRight,Flashlight,TriangleAlert,Sparkles,Zap,ArrowUpRight,CircleDot} from 'lucide';
import {crew,makeCharacter} from './rig.mjs';
import {catalog} from './props.mjs';
import {moves,categories,actions,sat,pose} from './motion.mjs';
import {lights,studio,prop,preview,shadow} from './scene.mjs';
import {campaign} from './journey.mjs';
import {unlockAudio,playSound} from './sound.mjs';
import {exportCharacter,exportProp} from './export.mjs';
import thumbs from './thumbs.json';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const icons={list:ClipboardList,forward:Forward,home:Home,map:Atlas,loc:MapPin,check:Check,prefs:Settings,time:Clock,guide:BookOpen,next:ChevronRight,car:CarFront,view:Compass,close:X,layers:Layers,back:ArrowLeft,school:GraduationCap,van:Truck,users:Users,box:Box,game:Gamepad2,mute:VolumeX,loud:Volume2,full:Maximize,exit:Minimize,down:Download,camera:Camera,reset:RotateCcw,orbit:Orbit,bone:Bone,minus:Minus,plus:Plus,pause:Pause,play:Play,loop:Repeat,move:Move,mesh:Boxes,cube:Package,grab:Hand};
const sym=[PersonStanding,Footprints,ChevronsRight,Undo2,ArrowLeftRight,RotateCw,ArrowUp,ArrowDownToLine,ArrowDown,ArrowDownRight,ArrowUpFromLine,PackageOpen,Box,Truck,ArrowDownToLine,Send,HandHelping,ArrowBigRight,ArrowBigLeft,Users,MoveUpRight,Flashlight,Hand,Star,Hand,Pointer,HandHelping,PartyPopper,HeartCrack,Smile,Music,Weight,Zap];
moves.forEach((m,i)=>{icons[m.id]=sym[i]||Activity});
function icon(key){
 const arr=icons[key]||CircleDot;
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+arr.map(([name,attrs])=>'<'+name+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
}
all('[i]').forEach(e=>e.outerHTML=icon(e.getAttribute('i')));
let mode='crew',char='ppa',current='idle',selected='box',clock=0,playing=true,loop=true,auto=false,showBone=false,speed=1,soundOn=true,group=-1,propGroup=-1;
let yaw=.558,pitch=.634,zoom=1,preset=0,view,yard,model,skeleton,focus,turn=0;
const stage=$('#stage'),canvas=$('#screen'),scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2,-2,.05,85);
const actors=new Map(),getActor=id=>{if(!actors.has(id))actors.set(id,makeCharacter(id));return actors.get(id)};
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}
catch(e){
 const msg=document.createElement('section');
 msg.style.cssText='max-width:680px;padding:28px;margin:6vw auto;line-height:1.7';
 msg.innerHTML='<h1>Overpacked</h1><h2>Trình duyệt không mở được WebGL 2</h2><p>Hãy mở tệp HTML trong trình duyệt có tăng tốc đồ họa. Bạn vẫn có thể tải các nhân vật GLB ở đây.</p>';
 for(const c of crew){const btn=document.createElement('button');btn.className='outline';btn.style.cssText='margin:6px;flex-direction:column;padding:10px';btn.innerHTML='<img width="92" alt="" src="'+thumbs[c.id]+'">'+c.name+' · GLB';
 btn.onclick=async()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await exportCharacter(c.id)],{type:'model/gltf-binary'}));a.download=c.id+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};msg.append(btn)}
 document.body.replaceChildren(msg);
 throw e
}
renderer.setClearColor(0x9dd7dd);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const sun=lights(scene);const set=studio();scene.add(set.set);const itemShade=shadow();scene.add(itemShade);
sun.shadow.mapSize.set(window.innerWidth<720?1024:2048,window.innerWidth<720?1024:2048);
const Y=Math.PI/180;
let messageTimer;
function notify(text,timeout=2300){$('#toast').textContent=text;$('#toast').hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('#toast').hidden=true,timeout)}
function sound(id){if(soundOn)playSound(id,.67)}
function flip(b,v){b.classList.toggle('active',v);b.setAttribute('aria-pressed',String(v))}
function togg(b,v){b.classList.toggle('on',v);b.setAttribute('aria-pressed',String(v))}
function triCount(mesh){$('#faces').textContent=(mesh.geometry.index.count/3).toLocaleString('vi-VN')+' tam giác'}
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2.15e6/w/h)));renderer.setSize(w,h,false);updateCamera();
}
function updateCamera(){
 const aspect=stage.clientWidth/Math.max(1,stage.clientHeight)||1;
 const team=mode==='crew'&&['team','toss'].includes(current);
 const tossing=mode==='crew'&&['throw','catch'].includes(current);
 const jumping=mode==='crew'&&['jump','win','land'].includes(current);
 const sy=mode==='yard';
 if(sy){yard?.refit();return}
 const framing=team?Math.max(4.9,5.1/aspect):tossing?Math.max(5.15,4.5/aspect):jumping?4.77:mode==='props'?4.36:4.03;
 const touchZone=sy&&aspect<1.36;
 const size=sy?Math.max(13.34,16.52/aspect):Math.max(framing,3.59/aspect)/zoom;
 const targetY=sy?.62:mode==='props'?1.00:team?.88:jumping?1.34:tossing?.88:.992;
 const target=new T.Vector3(0,targetY,tossing?.66:team&&current==='toss'?.46:0);
 const q=sy?.42:yaw,el=sy?.75:pitch;
 const dir=new T.Vector3(Math.sin(q)*Math.cos(el),Math.sin(el),Math.cos(q)*Math.cos(el));
 camera.position.copy(target).addScaledVector(dir,21);camera.lookAt(target);
 camera.left=-size*aspect/2;camera.right=size*aspect/2;
 const ofs=touchZone?Math.min(.079,40/stage.clientHeight)*size:0;
 camera.top=size*.5-ofs;camera.bottom=-size*.5-ofs;camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function resetCam(){yaw=.558;pitch=.634;zoom=1;preset=0;turn=0;$('#angle').textContent='Góc game';updateCamera()}
$('#camera').onclick=()=>{
 preset=(preset+1)%3;[yaw,pitch,zoom]=[[.558,.634,1],[.105,.09,1.13],[.72,.36,1.06]][preset];
 $('#angle').textContent=['Góc game','Chính diện','Ba phần tư'][preset];updateCamera()
};
$('#recenter').onclick=resetCam;
function zoomBy(v){zoom=T.MathUtils.clamp(zoom*v,.68,2.6);updateCamera()}
$('#less').onclick=()=>zoomBy(1/1.13);$('#more').onclick=()=>zoomBy(1.13);
canvas.addEventListener('wheel',e=>{if(mode==='yard')return;e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0012))},{passive:false});
const fingers=new Map();
const distance=()=>{let [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.onpointerdown=e=>{if(mode==='yard')return;canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
canvas.onpointermove=e=>{
 if(!fingers.has(e.pointerId)||mode==='yard')return;
 const prev=fingers.get(e.pointerId),dist=fingers.size===2?distance():0;
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(dist>3){zoomBy(distance()/dist);return}
 yaw-=(e.clientX-prev.x)*.009;pitch=T.MathUtils.clamp(pitch+(e.clientY-prev.y)*.007,.05,1.405);
 $('#angle').textContent='Tự do';preset=2;updateCamera()
};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>fingers.delete(e.pointerId);
function play(b){playing=b;$('#play').innerHTML=icon(playing?'pause':'play');$('#play').title=playing?'Tạm dừng':'Phát'}
$('#play').onclick=()=>{if(!playing&&clock>=1)clock=0;play(!playing)};
$('#loop').onclick=()=>{loop=!loop;togg($('#loop'),loop)};
$('#speed').onchange=e=>speed=+e.target.value;
$('#seek').oninput=e=>{play(false);clock=e.target.value/1000;tickPreview(0)};
$('#auto').onclick=()=>{auto=!auto;flip($('#auto'),auto);$('#auto').style.background=auto?'#dce9ff':''};
$('#skeleton').onclick=()=>{showBone=!showBone;applyBone()};
function applyBone(){
 if(!skeleton)return;
 skeleton.visible=showBone;togg($('#skeleton'),showBone);
 const m=focus.skin.material;m.opacity=showBone?.46:1;m.transparent=showBone;m.depthWrite=!showBone;m.needsUpdate=true;
}
const soundKey='overpacked.sound.enabled';
try{soundOn=localStorage.getItem(soundKey)!=='off'}catch{}
function syncAudio(){
 const button=$('#audio');
 button.innerHTML=icon(soundOn?'loud':'mute');
 button.ariaLabel=button.title=soundOn?'Tắt âm thanh':'Bật âm thanh';
 button.setAttribute('aria-pressed',String(soundOn));
 for(const a of [$('#ignition'),$('#tripMotor')])if(a)a.muted=!soundOn;
}
$('#audio').onclick=()=>{
 soundOn=!soundOn;syncAudio();
 try{localStorage.setItem(soundKey,soundOn?'on':'off')}catch{}
 if(soundOn){unlockAudio();sound('tap')}
};
syncAudio();
$('#full').hidden=!document.fullscreenEnabled;$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Trình duyệt chưa cho phép toàn màn hình.')}};
document.onfullscreenchange=()=>$('#full').innerHTML=icon(document.fullscreenElement?'exit':'full');
$('#download').onclick=async()=>{
 const isProp=mode==='props',id=isProp?selected:char;
 try{
  $('#download').disabled=true;
  const file=await (isProp?exportProp(id):exportCharacter(id));const url=URL.createObjectURL(new Blob([file],{type:'model/gltf-binary'}));
  const el=document.createElement('a');el.href=url;el.download=id+'.glb';document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);notify('Đã tạo '+id+'.glb');
 }catch(e){console.error(e);notify('Chưa xuất được tệp. Hãy dùng GLB trong bộ tài nguyên.')}finally{$('#download').disabled=false}
};
$('#download').setAttribute('aria-label','Tải mô hình GLB');
const gameLayer=new T.Group(),movers=new Map();
scene.add(gameLayer);
function getMover(id){
 if(!movers.has(id))movers.set(id,makeCharacter(id));
 return movers.get(id)
}
function releaseWorld(){
 for(const {skin,rig} of movers.values()){
  rig.removeFromParent();skin.skeleton.dispose();skin.geometry.dispose();skin.material.dispose()
 }
 movers.clear();renderer.renderLists.dispose()
}
const game=campaign({scene:gameLayer,releaseWorld,getActor:getMover,sound,audioEnabled:()=>soundOn,toggleAudio:()=>$('#audio').click(),icon,selectSkin:chooseCharacter,camera,stage,switchMode,notify});
const pic=(id,name)=>'<img draggable="false" alt="" src="'+thumbs[id]+'">'+name;
$('#crew').innerHTML=[...crew.slice(4),...crew.slice(0,4)].map(c=>'<button data-char="'+c.id+'" title="'+c.species+'">'+pic(c.id,c.name)+'</button>').join('');
$('#objects').innerHTML=catalog.map(c=>'<button data-object="'+c.id+'">'+pic(c.id,c.name)+'</button>').join('');
$('#motion').innerHTML=moves.map(m=>'<button data-action="'+m.id+'">'+icon(m.id)+m.name+'</button>').join('');
const cats=[...new Set(catalog.map(o=>o.category))],normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
function filters(){
 const isObj=mode==='props',list=isObj?cats:categories;
 $('#filters').innerHTML=['Tất cả',...list].map((n,i)=>'<button data-filter="'+(i-1)+'">'+n+'</button>').join('');
 all('[data-filter]').forEach(e=>e.onclick=()=>{if(isObj)propGroup=+e.dataset.filter;else group=+e.dataset.filter;applyFilter();e.scrollIntoView({inline:'nearest',block:'nearest'})});
 applyFilter();
}
function applyFilter(){
 const isObj=mode==='props',g=isObj?propGroup:group;
 all('[data-filter]').forEach(e=>flip(e,+e.dataset.filter===g));
 if(isObj)all('[data-object]').forEach((e,i)=>{const r=catalog[i];e.hidden=(g!==-1&&r.category!==cats[g])||!normal(r.name+' '+r.id).includes(normal($('#find').value).trim())});
 else all('[data-action]').forEach((e,i)=>{e.hidden=g!==-1&&moves[i].group!==g});
 const n=all((isObj?'[data-object]':'[data-action]')+':not([hidden])').length;$('#total').textContent=String(n).padStart(2,'0');$('#empty').hidden=n!==0;$('#scroll').scrollTop=0
}
$('#find').oninput=applyFilter;
function chooseMove(id){
 current=id;clock=0;play(true);
 const act=actions[id];$('#clipName').textContent=act.name;$('#clipCat').textContent=categories[act.group];
 all('[data-action]').forEach(e=>flip(e,e.dataset.action===current));
 updateCamera();tickPreview(0);
}
function chooseObject(id){
 selected=id;turn=0;
 model?.removeFromParent();model=prop(id);scene.add(model);
 const size=model.geometry.boundingBox.getSize(new T.Vector3());
 const s=Math.min(2.39/size.y,2.56/Math.hypot(size.x,size.z));model.scale.setScalar(s);
 itemShade.scale.set(Math.max(.6,s*size.x),Math.max(.52,s*size.z),1);
 itemShade.visible=true;
 const spec=catalog.find(o=>o.id===id);
 $('#objName').textContent=spec.name;$('#label').textContent=spec.category;
 $('#size').textContent=size.toArray().map(v=>v.toFixed(2).replace('.',',')).join(' × ')+' m';
 triCount(model);all('[data-object]').forEach(e=>flip(e,e.dataset.object===id));
}
function removePreview(){
 if(skeleton){skeleton.removeFromParent();skeleton.dispose();skeleton=null}
 if(view){view.unit.removeFromParent();view.dispose();view=null}
 if(focus){focus.rig.removeFromParent();focus.skin.material.transparent=false;focus.skin.material.opacity=1;focus.skin.material.depthWrite=true;focus.skin.material.needsUpdate=true}
}
function chooseCharacter(id){
 char=id;all('[data-char]').forEach(e=>flip(e,e.dataset.char===char));
 if(mode==='yard'){
   if(yard)game.chooseSkin(id);
   else{yard=game;game.start(id)}
   return
 }
 removePreview();focus=getActor(id);
 const actor=focus.rig;actor.visible=true;actor.position.set(0,0,0);actor.rotation.set(0,0,0);pose(focus.B,'idle',0);
 const name=focus.cfg.name+' · '+focus.cfg.species;
 $('#label').textContent=name;triCount(focus.skin);
 const partner=getActor(id==='tbv'?'ppa':crew[(crew.findIndex(c=>c.id===char)+1)%crew.length].id);
 view=preview(focus,partner);scene.add(view.unit);skeleton=new T.SkeletonHelper(focus.B.Hips);skeleton.material.depthTest=false;skeleton.renderOrder=9;scene.add(skeleton);
 applyBone();chooseMove(current);
}
function switchMode(next){
 clearTimeout(messageTimer);$('#toast').hidden=true;
 if(yard){game.park();yard=null}removePreview();focus=null;
 model?.removeFromParent();model=null;itemShade.visible=false;mode=next;
 document.body.dataset.mode=mode;
 const big=mode==='yard',ww=big?18:6;
 Object.assign(sun.shadow.camera,{left:-ww,right:ww,top:ww,bottom:-ww,near:.1,far:big?73:28});
 sun.position.set(4.2,8.6,5.1).multiplyScalar(big?3:1);sun.shadow.camera.updateProjectionMatrix();
 const y=mode==='yard',o=mode==='props',c=mode==='crew';set.set.visible=!y;set.stuff.visible=c;
 for(const [id,show] of Object.entries({choose:!o,browse:!y,objects:o,motion:c,find:o,playback:c,objectInfo:o,views:!y,bottomHud:!y,joystick:y,hint:false,yardInfo:y,jointStat:c,skeleton:c}))$('#'+id).hidden=!show;
 $('#section').textContent=o?'Kho đạo cụ':'Chuyển động';
 all('nav button').forEach(b=>flip(b,b.dataset.mode===mode));
 if(!y)filters();resetCam();
 if(o)chooseObject(selected);else chooseCharacter(char);
 resize()
}
all('nav button').forEach(b=>b.onclick=()=>{if(b.dataset.mode!==mode)switchMode(b.dataset.mode)});
for(const [sel,fn,key] of [['char',chooseCharacter,'char'],['object',chooseObject,'object'],['action',chooseMove,'action']])all('[data-'+sel+']').forEach(e=>e.onclick=()=>{fn(e.dataset[key]);sound('tap')});
window.addEventListener('keydown',e=>{
 if(mode==='crew'&&e.code==='Space'&&!['INPUT','SELECT','BUTTON'].includes(e.target.tagName)){e.preventDefault();$('#play').click()}
});
window.addEventListener('blur',()=>fingers.clear());
function tickPreview(dt){
 if(!view)return;const m=actions[current],before=clock;
 if(playing){
  clock+=dt*speed/m.seconds;
  if(clock>=1){if(loop)clock%=1;else{clock=1;play(false)}}
  const crossed=t=>(clock<before?before<t||clock>=t:before<t&&clock>=t);
  if(m.sound&&crossed(m.trigger))sound(m.sound);
  if(m.sound==='step'&&m.group!==3&&crossed(m.trigger+.5))sound('step');
  if(m.id==='jump'&&crossed(.76))sound('land');

 }
 view.update(current,clock);
 $('#seek').value=Math.round(clock*1000);const info=(clock*m.seconds).toFixed(2)+' / '+m.seconds.toFixed(2)+' s';
 if($('#clock').textContent!==info)$('#clock').textContent=info;
}
new ResizeObserver(resize).observe(stage);
switchMode('yard');
let last=performance.now();
function frame(now){
 const dt=Math.max(0,Math.min((now-last)/1000,.128));last=now;
 if(yard&&game.covered){requestAnimationFrame(frame);return}
 if(yard)game.draw(dt);
 else if(mode==='crew')tickPreview(dt);
 else if(model){if(auto)turn+=dt*.72;model.rotation.y=turn;itemShade.rotation.z=turn}
 renderer.render(scene,camera);
 for(const k of ['geometries','textures'])if(stage.dataset[k]!==String(renderer.info.memory[k]))stage.dataset[k]=renderer.info.memory[k];
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);
