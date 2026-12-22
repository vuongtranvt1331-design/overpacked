import {lan,openLink} from './link.mjs';
import {snapshot,mirror} from './mirror.mjs';
import * as T from 'three';
import {contract,tiers,nextTier,bestAt,win} from './rounds.mjs';
import routes from './index-levels.json';
import {street} from './atlas.mjs';
import {worldProps} from './scene.mjs';
import {checkpoint,restore,loadHistory,saveCheckpoint,clearCheckpoint,recordWin,validCheckpoint} from './history.mjs';
import {medals,medalAt,bonusText,carryRate,SOLO_NUDGE} from './sim.mjs';
import {playScene} from './play.mjs';
import {crew} from './rig.mjs';
import {catalog} from './props.mjs';
import {music,track} from './score.mjs';
import {makeTransit} from './transit.mjs';
import {makeOpening} from './opening.mjs';
import thumbs from './thumbs.json';
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],pad=n=>String(n).padStart(2,'0'),time=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60));
const names=Object.fromEntries(catalog.map(c=>[c.id,c.name]));
Object.assign(names,{monitor:'Màn hình',workstation:'Bàn và màn hình',bbq:'Bếp nướng',bench:'Ghế dài',parasol:'Ô sân vườn',toilet:'Bồn cầu'});
const themes=[[0x247b83,0xffb638],[0x217699,0xff7857],[0xad5a53,0xfabe44],[0x505d97,0xf29b3c],[0xad5980,0x27cfa7],[0x7650a2,0xffc242]].map(([trim,accent])=>({trim,accent}));
const areas=['Hẻm Sữa Đá','Bến Dừa Nước','Chợ Đèn Giấy','Xưởng Gió Mùa','Ga Mây Hồng','Hội Trăng Rằm'];
const key='overpacked.town.v3',input=[['grab','Nắm','E','O'],['context','Vả','F','P'],['jump','Nhảy','Space','I'],['turn','Xoay','Q','U']];
const az=.185,world=(x,y)=>[Math.cos(az)*x+Math.sin(az)*y,Math.cos(az)*y-Math.sin(az)*x];
// Inverse of world(): express the signed throw vector in screen directions.
const arrow=(dx,dz,sign)=>'→↘↓↙←↖↑↗'[(Math.round((Math.atan2(dz,dx)+az)*4/Math.PI)+(sign<0?4:0)+8)%8];
const pic=id=>'<img alt="" draggable="false" src="'+thumbs[id]+'">';
const waiting=new Map();
// Player and cargo field order must match across the two browsers.
const roomRevision=15;
globalThis.overpackedLevel=r=>{const job=waiting.get(r.id);if(!job)return;job.loaded=true;job.ok(r)};
function house(id){
 if(waiting.has(id))return waiting.get(id).job;
 let ok,fail;const job=new Promise((res,rej)=>{ok=res;fail=rej});
 const entry={job,ok};waiting.set(id,entry);const s=document.createElement('script');s.src='./levels/'+pad(id)+'.js?v=11';
 s.onload=s.onerror=()=>{s.remove();waiting.delete(id);if(!entry.loaded)fail(new Error('levels/'+pad(id)+'.js'))};
 document.head.append(s);return job
}
export function campaign({scene,releaseWorld,getActor,sound,audioEnabled,toggleAudio,icon,camera,stage,notify}){
 let idx=0,who='ppa',second='tbv',duo=false,assist=false,current=null,sim=null,screen='',won=false,stickX=0,stickZ=0,touch=null;
 let home=true,wide=false,driving=null,position=1,loadId=0,startedRun=false,bgm=.79,alternate=true,pool=null,roadPose=null,lastSave=0;
 let history=loadHistory(),outfits=[who,second],coopSkin=who;
 const buttonKeys=new Set(),pointers=new Map(),grabKeys=[null,null],controls={grab:'toggle',context:'toggle',turn:'toggle'},scores={};
 try{const old=JSON.parse(localStorage.getItem(key)||'{}');if(Array.isArray(old.outfits)&&old.outfits.length===2&&old.outfits[0]!==old.outfits[1]&&old.outfits.every(id=>crew.some(c=>id===c.id))){
   outfits=old.outfits;[who,second]=outfits
  }
  coopSkin=crew.some(c=>c.id===old.coopSkin)?old.coopSkin:outfits[0];
  Object.assign(scores,old.scores||{});position=old.position||1;bgm=old.bgm??bgm;alternate=old.alternate??true;for(const k of Object.keys(controls))if(old.controls?.[k]==='hold')controls[k]='hold'}catch{}
 const unlock=()=>Math.max(history.unlocked,Math.min(routes.length,routes.findIndex((r,i)=>!scores[i])<0?routes.length:routes.findIndex((r,i)=>!scores[i])+1));
 position=Math.max(1,Math.min(position,unlock()));idx=position-1;
 const save=()=>{try{localStorage.setItem(key,JSON.stringify({scores,position,bgm,alternate,controls,outfits,coopSkin}))}catch{}};
 const highest=i=>nextTier(scores[i]||history.best[i+1]);
 const progress=()=>routes.reduce((n,_,i)=>n+(scores[i]?.stars||0),0);
 const sheet=document.createElement('dialog');sheet.id='sheet';document.body.appendChild(sheet);
 const stick=$('#stick'),replace=(q,t)=>{const e=$(q);if(e&&e.textContent!==t)e.textContent=t};
 const button=(id,ic,txt,cl='')=>'<button id="'+id+'" class="'+cl+'">'+icon(ic)+'<span>'+txt+'</span></button>';
 const click=(id,f)=>{const el=$(id);if(el)el.onclick=f};
 const logo=$('#logoSource').src;
 const transit=makeTransit(stage,logo);
 $('#stage').insertAdjacentHTML('beforeend',`
  <div id="splash">
   <div class="splashBody">
    <img class="biglogo" alt="Overpacked" src="${logo}" draggable="false">
    <div class="homeList">
     ${button('goNow','play','Bắt đầu chơi','gold')}
     <div class="homeCols">${button('crewHome','users','Nhân vật')}${button('learn','school','Hướng dẫn')}</div>
     <div class="homeCols homeSettings">${button('settingsHome','prefs','Cài đặt')}${button('installHome','down','Cài game')}</div>
    </div>
   </div>
   <div id="pinHome"></div>
  </div>
  <div id="loadArea" hidden></div><div id="tips" class="hud"></div>
  <div id="sync" hidden>
   <div class="swingHead"><strong id="swingLabel"></strong><span id="swingTime"></span></div>
   <div id="swingRail" aria-hidden="true"><i></i></div>
  </div>
  <div id="dashboard">
   <button id="manifest" aria-haspopup="dialog" aria-label="Nhiệm vụ" aria-keyshortcuts="M" title="Nhiệm vụ (M)">
    <span class="hudName">${icon('list')}<strong>Nhiệm vụ</strong><b id="pct"></b>${icon('forward')}</span>
    <span id="headName"></span>
    <span class="numbers">${icon('van')}<b id="countGoods"></b><i></i>${icon('time')}<b id="timer"></b><small id="par"></small></span>
    <span class="meters"><i id="jobFill"></i><i id="timeFill"></i></span>
    <span id="manifestBar" aria-hidden="true"></span>
   </button>
   <div class="hudControls">
    <button id="wide" aria-label="Toàn cảnh" aria-pressed="false" aria-keyshortcuts="V" title="Toàn cảnh (V)">${icon('view')}</button>
    <button id="pauseGame" aria-haspopup="dialog" aria-label="Tạm dừng" title="Tạm dừng (Esc)" aria-keyshortcuts="Escape">${icon('pause')}</button>
   </div>
  </div>
  <div id="keytips"><b>WASD</b> Đi <b>E</b> Nắm / đặt <b>F</b> Ném / vả <b>Q</b> Xoay / dừng <b>Space</b> Nhảy</div>
  <div id="vanBeacon">${icon('van')}<span>Xe</span> ›</div>`);
 $('#actlist').innerHTML=input.map(([a,name,k])=>'<button data-act="'+a+'">'+icon(a==='context'?'slap':a==='turn'?'turn':a)+'<span>'+name+'</span><kbd>'+k+'</kbd></button>').join('');
 let opening;
 const stateMusic=()=>music(home||!scene.visible?'menu':'play',!audioEnabled()||vertical.matches||opening?.active||transit.visible?0:bgm,!!screen);
 const audioAction=()=>audioEnabled()?'Tắt âm thanh':'Bật âm thanh';
 track(alternate);music('menu',0);
 // A connected mouse can make a phone report a fine primary pointer.
 // Detect its touch screen at startup, before the first gameplay event.
 const coarse=matchMedia('(any-pointer:coarse), (pointer:coarse)');
 const portrait=matchMedia('(orientation:portrait)');
 const mobile=navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
 // Some Windows mouse-only browsers report touch points unconditionally.
 // Also cover iPadOS in desktop mode and mobile embedded webviews.
 const fine=matchMedia('(any-pointer:fine)');
 const touchControls={get matches(){return coarse.matches||mobile||
  navigator.maxTouchPoints>0&&(!fine.matches||navigator.platform==='MacIntel'||'ontouchstart' in window)}};
 const vertical={get matches(){return portrait.matches&&touchControls.matches}};
 const joystick=$('#joystick'),loading=$('#loadArea');
 const installButton=$('#installHome');
 const portraitInstall=document.createElement('button');
 portraitInstall.id='installPortrait';
 portraitInstall.innerHTML='<img alt="" src="./assets/apple-touch-icon.png"><span>Cài Overpacked</span>';
 portraitInstall.onclick=()=>installButton.click();
 const standalone=matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
 const appleMobile=/iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>0;
 let installPrompt=null,installedHere=false;
 function syncInstall(){
  installButton.hidden=!touchControls.matches||!isSecureContext||!/^https?:$/.test(location.protocol)||
    standalone.matches||navigator.standalone===true||installedHere;
  portraitInstall.hidden=installButton.hidden;
  installButton.parentElement.classList.toggle('single',installButton.hidden);
 }
 function installGuide(){
  const share='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1h-3M12 15V2m-4 4 4-4 4 4"/></svg>';
  modal('install','Cài Overpacked',`
   <div class="installTabs" role="group" aria-label="Thiết bị">
    <button id="iosGuide" aria-controls="iosSteps">iPhone / iPad</button>
    <button id="androidGuide" aria-controls="androidSteps">Android</button>
   </div>
   <section id="iosSteps">
    <ol><li>Mở trang này trong <b>Safari</b> rồi chạm ${share} <b>Chia sẻ</b>.</li>
     <li>Cuộn xuống và chọn <b>Thêm vào Màn hình chính</b>.</li>
     <li>Bật <b>Mở dưới dạng ứng dụng web</b> nếu có, rồi chạm <b>Thêm</b>.</li></ol>
    <p>Thiếu tùy chọn ở bước 2? Chọn <b>Sửa tác vụ</b> ở cuối danh sách.</p>
   </section>
   <section id="androidSteps">
    <ol><li>Mở trang này trong <b>Chrome</b> rồi chạm <strong>⋮</strong> cạnh thanh địa chỉ.</li>
     <li>Chọn <b>Cài đặt và tạo lối tắt</b> hoặc <b>Thêm vào Màn hình chính</b>.</li>
     <li>Chọn <b>Cài đặt</b> và xác nhận.</li></ol>
    <p>Nếu chỉ có <b>Tạo lối tắt</b>, chọn mục đó để mở nhanh trò chơi.</p>
   </section>`);
  function platform(ios){
   $('#iosSteps').hidden=!ios;$('#androidSteps').hidden=ios;
   $('#iosGuide').setAttribute('aria-pressed',String(ios));
   $('#androidGuide').setAttribute('aria-pressed',String(!ios))
  }
  click('#iosGuide',()=>platform(true));click('#androidGuide',()=>platform(false));
  platform(appleMobile)
 }
 // Save the browser's one-use prompt. Only this explicit home action
 // can request installation, never a page load or gameplay gesture.
 window.addEventListener('beforeinstallprompt',event=>{
  if(installButton.hidden)return;
  event.preventDefault();installPrompt=event
 });
 function markInstalled(){
  installedHere=true;installPrompt=null;syncInstall();
  if(screen==='install')exitPanel()
 }
 window.addEventListener('appinstalled',markInstalled);
 standalone.addEventListener('change',syncInstall);
 window.addEventListener('pageshow',syncInstall);
 click('#installHome',async()=>{
  const request=installPrompt;
  if(!request)return installGuide();
  installPrompt=null;installButton.disabled=true;
  try{
    const answer=await request.prompt();
    if((answer?.outcome||(await request.userChoice)?.outcome)==='accepted')markInstalled()
  }catch{
    if(home&&!screen&&!installButton.hidden)installGuide()
  }finally{installButton.disabled=false}
 });
 syncInstall();
 function syncTouch(){
  const touchScreen=touchControls.matches;
  syncInstall();
  document.body.classList.toggle('touchScreen',touchScreen);
  joystick.hidden=!(touchScreen&&active()&&loading.hidden&&!sheet.open)
 }
 const curtain=document.createElement('div');curtain.id='turnPhone';curtain.innerHTML='<img src="'+$('#logoSource').src+'" alt="Overpacked"><svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><rect x="39" y="18" width="42" height="84" rx="9"/><path d="M57 93h6"/></svg><h2>Xoay ngang điện thoại</h2><p>Để thấy trọn căn nhà và dùng hai tay điều khiển, hãy xoay máy sang ngang.</p><small>Nếu màn hình chưa xoay, hãy bật tự động xoay.</small>';
 curtain.append(portraitInstall);
 document.body.append(curtain);
 function turnPhone(){
  if(vertical.matches)opening?.suspend();else opening?.ready();
  if(room?.ready&&vertical.matches&&!screen&&sim&&!sim.finished)pauseRoom();
  if(vertical.matches)driving?.clear();
  if(vertical.matches){if(sheet.open&&screen!=='install')sheet.close();clear()}
  else if(screen&&!sheet.open)sheet.showModal();
  document.body.classList.toggle('vertical',vertical.matches);
  syncTouch();stateMusic();refit()
 }
 portrait.addEventListener('change',turnPhone);
 coarse.addEventListener('change',turnPhone);
 fine.addEventListener('change',turnPhone);
 document.body.classList.toggle('vertical',vertical.matches);
 const timing=$('#sync'),rail=$('#swingRail');
 const keyName=(i,action)=>touchControls.matches?({grab:'Nắm',context:'Ném',turn:'Xoay'})[action]:
  input.find(row=>row[0]===action)[!room&&i===1?3:2];
 const occupied=p=>!!(p?.hold||p?.reaching||p?.hug);
 const held=id=>demo?id!=='grab':controls[id]==='hold';
 const beginVerb=id=>held(id)?'Giữ ':'Bấm ';
 const stopVerb=id=>held(id)?'Nhả ':'Bấm lại ';
 const otherDevice=i=>room&&i!==(room.host?0:1);
 const finishKey=(i,id)=>otherDevice(i)?'P'+(i+1)+' dùng nút '+({grab:'Nắm',context:'Ném',turn:'Xoay'})[id]:stopVerb(id)+keyName(i,id);
 function showSwing(){
  const s=sim.swing;
  timing.hidden=!s||sim.finished;if(timing.hidden)return;
  const moving=s.active,beat=moving&&!!s.sign&&Math.abs(s.wave)>=.78;
  const next=s.need,local=!room||next===(room.host?0:1);
  const timer=Math.max(0,s.until-sim.elapsed).toFixed(1).replace('.',',')+' s';
  const direction=arrow(s.dx,s.dz,s.sign);
  replace('#swingLabel',!moving?'Chờ P'+(next+1)+(local?' · '+beginVerb('context')+keyName(next,'context'):' lấy đà'):
   beat?direction+'  '+(held('context')?'Nhả ngay!':'Bấm lại ngay!'):'Chờ mũi tên sáng');
  replace('#swingTime',moving?'':timer);
  timing.classList.toggle('beat',beat);
  rail.hidden=!moving;
  if(moving)rail.style.setProperty('--beat',Math.max(0,Math.min(100,50+50*s.wave))+'%')
 }
 function clear(){
  stickX=stickZ=0;touch=null;$('#nub').style.transform='';buttonKeys.clear();pointers.clear();
  if(sim&&!demo&&(!room||room.host))for(const p of sim.players){
   if(p.turning||p.aim!=null||sim.swing)sim.act('cancel',p.i);
   if(grabKeys[p.i]!=null&&p.gripId===grabKeys[p.i])sim.act('ungrip',p.i)
  }
  grabKeys.fill(null);timing.hidden=true
 }
 function refreshHome(){
   const id=startedRun&&!sim?.finished?idx+1:position;
   $('#pinHome').innerHTML=icon('loc')+'<span>Nhà '+pad(id)+' · '+routes[id-1].name+'</span><b id="starsNow">★ '+progress()+' / '+routes.length*5+'</b>';
   $('#crewHome').innerHTML=pic(outfits[0])+'<span>Nhân vật</span>'
 }
 function exitPanel(){screen='';sheet.close();sheet.oncancel=null;sheet.replaceChildren();clear();syncTouch();stateMusic()}
 function modal(type,title,inner,back=exitPanel){
  driving?.freeze(true);
  clear();screen=type;sheet.className=type;
  sheet.innerHTML='<div class="sheetTop"><h2>'+title+'</h2>'+(type==='result'?'':'<button id="closeSheet" aria-label="Đóng">'+icon('close')+'</button>')+'</div><div class="inside">'+inner+'</div>';
  sheet.scrollTop=0;sheet.oncancel=e=>{e.preventDefault();if(type!=='result')back()};
  if(!sheet.open&&(!vertical.matches||type==='install'))sheet.showModal();click('#closeSheet',back);syncTouch();stateMusic()
 }
 function lobby(on){
  home=on;document.body.classList.toggle('atHome',on);$('#splash').hidden=!on;clear();
  document.body.classList.toggle('demoMode',demo&&!home);if(on)refreshHome();syncTouch();stateMusic();refit()
 }
 function menu(){exitPanel();lobby(true)}
 // A saved room can have a different pair than the local player's defaults.
 // Only an explicit confirmation on the home screen updates those defaults.
 const personName=id=>crew.find(c=>c.id===id).name;
 function wardrobe(){
  const pair=outfits.slice();
  let seat=0;
  modal('wardrobe','Chọn nhân vật',`
   <div class="seats" role="group" aria-label="Chọn người chơi">
    <button data-seat="0"></button><button data-seat="1"></button>
   </div>
   <div class="roster" role="group" aria-label="Nhân vật">${[...crew.slice(4),...crew.slice(0,4)].map(c=>'<button data-skin="'+c.id+'">'+pic(c.id)+'<span>'+c.name+'</span></button>').join('')}</div>
   <button class="go" id="applyPair">${icon('check')} Xác nhận</button>`);
  function paint(){
   all('[data-seat]').forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===seat);
    b.innerHTML=pic(pair[i])+'<span><small>Người '+(i+1)+'</small><b>'+personName(pair[i])+'</b></span>'+icon('check')
   });
   all('[data-skin]').forEach(b=>{
    b.setAttribute('aria-pressed',pair[seat]===b.dataset.skin);
    const i=pair.indexOf(b.dataset.skin);
    b.dataset.badge=i<0?'':'P'+(i+1)
   })
  }
  all('[data-seat]').forEach((b,i)=>b.onclick=()=>{seat=i;paint()});
  all('[data-skin]').forEach(b=>b.onclick=()=>{
   const id=b.dataset.skin;
   if(pair[1-seat]===id)pair[1-seat]=pair[seat];
   pair[seat]=id;paint();sound('tap')
  });
  click('#applyPair',()=>{
   outfits=pair;[who,second]=outfits;coopSkin=who;
   if(current&&sim)current.swap(sim.players.map((_,i)=>getActor(pair[i],i)));
   save();refreshHome();exitPanel()
  });
  paint()
 }
 function chooseMode(){
  const live=startedRun&&sim&&!sim.finished;
  const option=(id,glyph,title,detail)=>'<button id="'+id+'"><i>'+icon(glyph)+'</i><span><b>'+title+'</b><small>'+detail+'</small></span>'+icon('forward')+'</button>';
  modal('modePicker','Chọn chế độ chơi',`
   ${live?'<button class="go" id="continueRun">'+icon('play')+' Chơi tiếp · Nhà '+pad(idx+1)+' · '+(sim.players.length===1?'1P':'2P')+'</button>':''}
   <div class="modeChoices">
    ${option('soloBtn','solo','Chơi đơn','Một người · Chỉ chuyển đồ nhẹ')}
    ${option('duoBtn','users','Chơi đôi','Cùng máy · Dùng chung bàn phím')}
    ${option('roomHome','wifi','Co-op','Hai thiết bị · Kết nối bằng mã phòng')}
   </div>`);
  click('#continueRun',()=>{duo=sim.players.length===2;resume()});
  const local=two=>{duo=two;[who,second]=outfits;atlas()};
  click('#soloBtn',()=>local(false));click('#duoBtn',()=>local(true));
  click('#roomHome',()=>roomMenu())
 }
 function saveDuo(force=false){
  if(!sim||practice||demo||!startedRun||room&&(!room.host||!room.inGame)||sim.players.length!==2||!sim.started||sim.finished)return;
  const now=performance.now();if(!force&&now-lastSave<1700)return;
  const data=checkpoint(sim,[who,second],assist);
  if(!data)return;
  lastSave=now;saveCheckpoint(data);history.resume=data;
  if(room?.ready)room.link.send({k:'save',data})
 }
 window.addEventListener('pagehide',()=>saveDuo(true));
 function releaseLevel(){
  saveDuo(true);
  if(driving){roadPose=driving.pose();driving.dispose();driving=null}
  document.body.classList.remove('onRoad');
  current?.dispose();current=null;sim=null;
  pool?.dispose();pool=null;releaseWorld();
  startedRun=false;lastSave=0
 }
 function start(){
  if(!opening){
   opening=makeOpening({logo,stage:$('#stage'),onMusic:stateMusic,available:()=>!vertical.matches&&!screen&&home});
   opening.show()
  }
  scene.visible=true;lobby(true);if(!current)load(idx,true)
 }
 function resume(){exitPanel();lobby(false);startedRun=true}
 function depart(index,tier){const task=transit.start(index+1,routes[index].name+(tier>1?' · Lượt '+tier:''),audioEnabled()?bgm:0);stateMusic();return task}
 async function load(index=idx,preview=false,kind="",resumeData=null,tier=resumeData?.tier||1){
  if(index<0||index>=routes.length||kind!=='guest'&&!resumeData&&index>=unlock())return;
  const job=++loadId;
  exitPanel();releaseLevel();const out=loading;out.hidden=false;syncTouch();out.textContent='Đang đến nhà '+pad(index+1)+'…';
  if(preview)transit.stop();
  const leaving=preview?null:room?.host&&room.trip?room.trip:depart(index,tier);
  if(room)room.trip=null;
  let r;try{[r]=await Promise.all([house(index+1),leaving])}catch(e){
   if(job===loadId)transit.stop();
   opening?.skip();
   if(job===loadId){out.hidden=true;lobby(true);modal('error','Không thể mở căn nhà','<p>Hãy giải nén cả thư mục game. Tệp cần đặt cạnh Overpacked.html trong thư mục <b>'+e.message+'</b>.</p>')}return
  }
  if(job!==loadId)return;
  idx=index;practice=kind==='practice'||kind==='demo';demo=kind==="demo";tick=bank=0;won=wide=false;
  if(!preview&&!practice)r=contract(r,tier,duo);
  pool=worldProps();
  current=playScene({scene,prop:pool.prop,actors:[getActor(who),...(duo?[getActor(second,1)]:[])],sound:id=>{sound(id);if(room?.host&&room.sounds.length<16)room.sounds.push(id)},route:r,assist,theme:themes[r.region]});
  sim=current.sim;out.hidden=true;transit.stop();
  if(resumeData){
   if(restore(sim,resumeData)){saveCheckpoint(resumeData);history.resume=resumeData;lastSave=performance.now()}
   else notify('Bản lưu khác bố cục nhà. Bắt đầu lại từ cửa chính.')
  }
  if(!preview){if(!practice&&kind!=='guest'){position=Math.min(index+1,unlock());save()}startedRun=true;sound('pickup')}
  replace('#headName',(room?.inGame?(room.host?'P1 · ':'P2 · '):'')+pad(r.id)+' · '+r.name+(r.tier>1?' · Lượt '+r.tier:''));
  $('#manifestBar').innerHTML=sim.required.map(o=>'<span title="'+names[o.id]+'">'+pic(o.id)+'</span>').join('');
  $('#manifestBar').dataset.extra=sim.required.length>7?'+'+(sim.required.length-6):'';
  timing.hidden=true;
  lobby(preview);draw(0)
  if(preview)opening?.ready()
 }
 function roadBack(){
  if(room){stopRoom();return}
  exitPanel();load(Math.min(unlock(),position)-1,true)
 }
 function returnRoad(){
  exitPanel();driving?.freeze(false);
  if(room?.host)room.link.send({k:'roadBack'})
 }
 function choices(i,tier,paired){
   const top=highest(i);
   return '<div class="tierPicker" role="group" aria-label="Chọn lượt chuyển nhà">'+tiers.map(t=>{
    const r=contract(routes[i],t,paired);
    return '<button type="button" data-tier="'+t+'" aria-pressed="'+(t===tier)+'" '+(t>top?'disabled':'')+'><b>Lượt '+t+'</b><span>'+r.items.length+' món · '+time(Math.ceil(r.par*(assist?1.65:1)))+'</span><small>'+(t>top?'Xong lượt '+(t-1)+' để mở':r.tierName)+'</small></button>'
   }).join('')+'</div>'
 }
 function bindTiers(change){all('[data-tier]').forEach(b=>b.onclick=()=>change(Number(b.dataset.tier)))}
 function sideList(r,s=null){
  if(!r.side)return '<p class="bonus">★ '+bonusText[r.bonus]+'</p>';
  const marks=s?.rating()||[];
  const {gold,silver,bronze}=medals(s?.par??Math.ceil(r.par*(assist?1.65:1)));
  const strip='<div class="medalStrip">'+[['Vàng',gold],['Bạc',silver],['Đồng',bronze]].map(([label,t])=>'<span'+(s&&s.elapsed>t?' class="past"':'')+'><i></i>'+label+' <b>'+time(t)+'</b></span>').join('')+'</div>';
  return strip+'<p class="timeNote">Đạt Đồng để mở nhà kế tiếp. Lượt chơi kết thúc ngay khi đủ hàng hoặc hết giờ. Muốn thêm sao, hãy làm nhiệm vụ phụ trước khi giao món cuối.</p><div class="sideList"><div><b>Thưởng thêm</b><span>Mỗi mục +1 ★</span></div>'+
   '<div class="'+(marks[3]?'got':'')+'">'+pic('fragile')+'<span>Đặt 3 bình hoa sao vàng lên xe</span><b>'+(s?s.extras+'/3':'')+'</b></div>'+
   '<div class="'+(marks[4]?'got':'')+'"><i>★</i><span>'+bonusText[r.bonus]+'</span><b>'+(marks[4]?'✓':'')+'</b></div></div>'
 }
 function arrive(id,tier=highest(id-1)){
  if(!driving||!routes[id-1])return;
  if(!room||room.host){position=id;save()}
  if(!room){brief(id-1,returnRoad);return}
  const r=contract(routes[id-1],tier,true),host=room.host;
  if(host)room.link.send({k:'door',id,tier,pose:[...driving.pose(),0]});
  modal('brief','Nhà '+pad(id)+' · '+r.name,`
   <div class="briefMeta"><b>${areas[r.region]}</b><span>Độ khó ${r.difficulty}/5</span></div>
   ${host?choices(id-1,tier,true):'<p>Lượt '+tier+' · '+r.tierName+'</p>'}
   <p>${r.brief}</p><div class="totals">${icon('van')}${r.items.length} món ${icon('time')}${time(Math.ceil(r.par*(assist?1.65:1)))}</div>${sideList(r)}${goods(r)}
   ${host?'<button id="depart" class="go">Cùng vào nhà '+pad(id)+'</button>':'<p>Chờ chủ phòng đưa cả hai vào nhà…</p>'}`,host?returnRoad:stopRoom);
  if(host){bindTiers(t=>arrive(id,t));click('#depart',()=>{if(!room?.ready)return;$('#depart').disabled=true;room.launch(id-1,null,false,tier)})}
  else $('#closeSheet').hidden=true
 }
 async function atlas(start=position,allowed=unlock()){
  if(!Number.isInteger(start))start=position;
  const job=++loadId;
  if(driving&&!room){returnRoad();return}
  exitPanel();releaseLevel();lobby(true);document.body.classList.add('onRoad');
  const out=loading;out.hidden=false;out.textContent='Đang mở khu phố 3D…';
  try{
   const factory=await street();if(job!==loadId)return;
   pool=worldProps();const r=room;
   let lastSent=-100;
   const send=m=>{if(r&&r===room&&r.ready&&performance.now()-lastSent>43){
     r.link.send(m);lastSent=performance.now()
   }};
   driving=factory({T,scene,camera,stage,prop:pool.prop,levels:routes.map((base,i)=>contract(base,r?.levels?.[i]||highest(i),!!r||duo)),unlocked:allowed,position:start,scores,
    net:r?(r.host?'host':'guest'):null,onDoor:arrive,onBack:roadBack,startPose:r?null:roadPose,
    onSync:pose=>send({k:'drive',pose}),onMove:(x,z)=>send({k:'wheel',x,z})});
   out.hidden=true
  }catch(e){console.error(e);out.hidden=true;roadBack();notify('Không mở được khu phố. Hãy kiểm tra tệp assets/district.js.')}
 }
 function goods(r){
   const list=[...new Set(r.items)];
   return '<div class="stock">'+list.map(id=>'<span>'+pic(id)+'<b>'+names[id]+'</b><i>×'+r.items.filter(i=>i===id).length+'</i></span>').join('')+'</div>'
 }
 function brief(i,back=exitPanel,tier=highest(i)){
  if(i<0||i>=unlock())return;
  const r=contract(routes[i],tier,duo),best=bestAt(scores[i],tier),items=r.items;
  const par=Math.ceil(r.par*(assist?1.65:1));
  modal('brief','Nhà '+pad(i+1)+' · '+r.name,`
  <div class="briefMeta"><b>${areas[r.region]}</b><span>Độ khó ${r.difficulty}/5</span></div>
  ${choices(i,tier,duo)}
  <p>${r.brief}</p>
  <div class="totals">${icon('van')}${items.length} món ${icon('time')}${time(par)} <b>${best?'★ '+best.stars+'/5 · '+time(best.time):''}</b></div>
  <p>${duo?'Chuyển đồ sao xanh và tím. Cùng nắm hai đầu đồ nặng.':'Chỉ chuyển đồ có sao xanh. Đồ nặng ở lại làm vật cản.'}</p>
  ${sideList(r)}
  <p>Đặt nhẹ bình trên sàn xe. Bình vỡ nếu bị ném hoặc va đập ba lần.</p>
  <details class="inventory" ${tier===1?'open':''}><summary>Hàng bắt buộc · ${items.length} món</summary>${goods({items})}</details>
  ${duo?'<p><b>P1</b> · WASD, E, F, Q, Space &nbsp; <b>P2</b> · Phím mũi tên, O, P, U, I</p>':''}
  <button class="go" id="depart">${icon('van')} Vào nhà ${pad(i+1)}</button>`,back);
  bindTiers(t=>brief(i,back,t));
  click('#depart',()=>load(i,false,'',null,tier))
 }
 function guide(back=exitPanel){
  modal('guide','Sổ tay chuyển nhà',`
  <p><b>01 · Chọn nhà.</b> Chọn nhân vật ở menu chính. Bấm Bắt đầu chơi rồi chọn Chơi đơn, Chơi đôi hoặc Co-op. Dùng WASD, phím mũi tên hoặc cần lái. Đưa đầu xe vào cổng có mũi tên để xem nhiệm vụ. Bấm V xem toàn khu hoặc chạm số nhà để xe tự lái. Hoàn thành một nhà để mở nhà tiếp theo.</p>
  <div class="keygrid"><b>Thao tác</b><b>Người 1</b><b>Người 2</b><span>Di chuyển</span><kbd>WASD</kbd><kbd>← ↑ ↓ →</kbd>${input.map(([id,name,k,j])=>'<span>'+({grab:'Nắm / đặt',context:'Ném / vả',turn:'Xoay / dừng',jump:'Nhảy'}[id])+'</span><kbd>'+k+'</kbd><kbd>'+j+'</kbd>').join('')}</div>
  <p>Trong <b>Cài đặt → Điều khiển</b>, chọn riêng cách dùng Nắm, Ném và Xoay. Mặc định bấm một lần để ném đồ nhẹ. Với Nắm và Xoay, bấm lại để dừng. Nếu chọn <b>Bấm giữ</b>, nhả nút để kết thúc. Nhảy và Vả chỉ cần bấm một lần.</p>
  <p><b>02 · Chọn đồ.</b> Chơi đơn chỉ chuyển đồ nhẹ có sao xanh. Đồ nặng ở nguyên vị trí và có thể chắn lối. Chơi đôi chuyển đủ danh sách. Mỗi người nắm một đầu có sao tím để cùng khiêng đồ nặng.</p>
  <p><b>Tốc độ khi bê đồ.</b> Trên nền phẳng, ôm thùng hoặc ghế đi được 80% tốc độ chạy tay không. Bê TV hay máy giặt còn 65%. Hai người cùng khiêng sofa đi được 50%, khiêng giường còn 40%. Hãy đi cùng hướng để đạt tốc độ này.</p>
  <p><b>Nắm tay không.</b> Giơ tay trước rồi bước tới món đồ hoặc đồng đội. Có thể ôm và kéo bạn khi đứng sát nhau. Hai người cũng có thể nắm cùng một kiện nhỏ từ hai phía. Đi cùng hướng để kéo đi, ngược hướng để giằng co, lệch nhau để xoay. Để buông tay, ${held('grab')?'nhả':'bấm lại'} nút Nắm.</p>
  <p><b>03 · Ném đồ nhẹ.</b> ${held('context')?'Giữ F hoặc P, chỉnh hướng bằng phím đi hoặc cần ảo rồi thả để ném.':'Quay mặt về phía cần ném rồi bấm F, P hoặc nút Ném. Đồ rời tay ngay, mũi tên lóe lên theo hướng ném.'} Tầm ném là 4,92 m. Đồ đang bay có thể xoay và đẩy lệch kiện khác khi va vào. Chơi qua mã dùng F trên mỗi máy.</p>
  <p><b>04 · Xếp lên xe.</b> Bê đồ qua dốc đến khi toàn bộ đáy món đồ nằm trên sàn gỗ. Một người ${held('grab')?'nhả':'bấm lại'} E hoặc O để đặt nhẹ. Thả trước xe, đồ rơi ngay tại chỗ. Trên dốc, đồ có thể trượt ngược xuống. Chỉ tính điểm khi đồ nằm yên trong xe. Hàng xếp quá cao có thể trượt qua thành xe. Đến gần món hàng trên cùng và nắm lại nếu muốn xếp lại.</p>
  <p><b>05 · Xoay từ từ.</b> ${beginVerb('turn')}Q, U hoặc nút Xoay rồi ${held('turn')?'nhả nút':'bấm lại'} khi vừa góc. Đồ giữ nguyên góc khi đặt xuống. Khi đổi hướng đi, đồ nhẹ quay dần theo bạn.</p>
  <p>Trong lượt chơi đôi, một người nắm một đầu đồ nặng chỉ có thể đẩy hoặc kéo nhích tối đa ${Math.round(SOLO_NUDGE*100)} cm để chỉnh vị trí. Đi vòng để xoay đồ. Cần hai người để khiêng. Vị trí và hướng nhìn của hai người quyết định hướng ném, kể cả hướng chéo.</p>
  <p>Hai người bắt đầu lấy đà bằng nút Ném trong vòng 1,8 giây (F và P trên cùng bàn phím). Khi mũi tên sáng đúng hướng, <b>chỉ một người</b> cần ${held('context')?'nhả nút':'bấm lại'} để cả hai cùng ném ngay. Thiếu người hoặc thả giữa nhịp sẽ làm rơi đồ.</p>
  <p><b>06 · Đồ đặc biệt.</b> Đặt nhẹ bình gốm vì bình vỡ sau ba va chạm hoặc một cú ném. Kéo đồ điện đến khi phích cắm bật ra. Tháo bồn cầu làm nước phun lên. Có thể ném đồ nhỏ qua kính để mở lối.</p>
  <p><b>07 · Cửa hẹp.</b> Xoay đồ trước khi qua cửa. Đứng sát kính, tay trống rồi bấm Vả để đập vỡ. Đi về phía cửa sổ và bấm Nhảy để lao qua, kể cả khi kính còn nguyên. Cần chỗ trống để đáp. Ném kiện vừa khung qua cửa sổ cũng làm vỡ kính. Đưa giường qua cửa lớn. Với cửa bàn đạp, đứng giữ nút cho bạn đi qua. Chơi đơn có thể đứng trên nút để ném hàng rồi đi vòng lấy.</p>
  <p><b>08 · Coi chừng dấu !</b> Chó và mèo đuổi theo bạn ở mọi nơi ngoài nhà, kể cả đường và dốc xe. Nhảy né hoặc chạy vào nhà. Khi tất cả đã vào trong, chúng quay về chỗ cũ. Nếu bị tóm, bạn đi chậm tới khi vòng cam biến mất. Dấu ! cũng báo thanh chắn đang di chuyển gần bạn.</p>
  <p><b>09 · Đồng hồ.</b> Đưa đủ hàng lên xe trước khi hết giờ để mở nhà tiếp theo. Khi món cuối nằm vững, lượt chơi tự kết thúc. Hết giờ mà thiếu hàng thì phải thử lại. Mỗi nhà có ba lượt, lượt sau thêm 5 món và giảm khoảng 5% thời gian. Bạn luôn có thể chọn lượt cũ.</p>
  <p><b>10 · Huy chương.</b> Thời gian hoàn thành quyết định huy chương Đồng, Bạc hoặc Vàng, tương ứng 1, 2 hoặc 3 sao. Mỗi nhiệm vụ phụ thêm 1 sao. Nếu muốn thưởng, hãy giao 3 bình hoa sao vàng và làm thử thách riêng của căn nhà trước món cuối.</p>
  <p><b>11 · Va chạm.</b> Vả khi tay trống để đẩy đồ nhẹ. Màn hình có thể đổ úp. Đặt đồ lớn dưới, đồ nhỏ sát tâm để chồng hàng đứng vững.</p>
  <p>V đổi góc nhìn · R chơi lại · Esc tạm dừng. Điện thoại dùng cần ảo và nút trên màn hình.</p>
  <button id="backGuide" class="go">Đã hiểu</button>`,back);click('#backGuide',back)
 }
 const bindingList=[['grab','modeGrab','Nắm / đặt'],['context','modeThrow','Ném / lấy đà'],['turn','modeTurn','Xoay / dừng']];
 function controlPanel(){
   return '<section class="controlPrefs" aria-label="Cách bấm nút"><div><b>Điều khiển</b><button id="restoreModes" type="button">Mặc định</button></div>'+
   bindingList.map(([k,id,title])=>'<label for="'+id+'"><span>'+title+'</span><select id="'+id+'"><option value="toggle">Bấm một lần</option><option value="hold">Bấm giữ</option></select></label>').join('')+
   '<p>Đồ nhẹ bay ngay khi bấm Ném. Chọn <b>Bấm giữ</b> để ngắm rồi thả. Khi cùng khiêng, cả hai lấy đà rồi một người bấm lại hoặc nhả nút.</p></section>'
 }
 function bindModes(){
   function setMode(k,value){
    // A toggle grip restored as a hold cannot wait for a missing keyup.
    const local=room?(room.host?0:1):null;
    if(k==='grab'&&controls[k]!==value&&value==='hold'&&sim&&!home&&!demo){
     if(room&&!room.host)room.link.send({k:'dropOnResume'});
     else for(const p of sim.players)if(local===null||local===p.i)grabKeys[p.i]=occupied(p)?p.gripId:null
    }
    controls[k]=value;save()
   }
   for(const [k,id] of bindingList){
    const select=$('#'+id);
    select.value=controls[k];
    select.onchange=()=>setMode(k,select.value)
   }
   click('#restoreModes',()=>{for(const [k,id] of bindingList){
    setMode(k,'toggle');$('#'+id).value='toggle'
   }})
 }

 function prefs(back=exitPanel){
   modal('prefs','Cài đặt',`
    ${controlPanel()}
    <p><b>Nhạc nền</b> · <span id="volNow">${Math.round(bgm*100)}</span>%</p><input type="range" min="0" max="100" id="vol" aria-label="Âm lượng nhạc" value="${Math.round(bgm*100)}">
    <p>Nhạc trong màn chơi</p><select id="trackSelect"><option value="file" ${alternate?'selected':''}>Monkeys Spinning Monkeys</option><option value="play" ${!alternate?'selected':''}>Overpacked · Chuyến xe mùa hè</option></select>
    <p class="credit">“Monkeys Spinning Monkeys” · Kevin MacLeod (<a href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011" target="_blank" rel="noopener">incompetech.com</a>) · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Bản gốc phát lặp.</p>
    <div class="options"><button id="fx"  class="outline">${audioAction()}</button><button id="assist" class="outline">${assist?'Tắt':'Bật'} thêm giờ</button></div>
    <p>Thêm giờ tăng 65% thời gian từ lần vào nhà tiếp theo. Khi hết giờ, lượt chơi kết thúc.</p>
    <button class="go" id="backPref">Xong</button>`,back);
   bindModes();
   $('#vol').oninput=e=>{bgm=+e.target.value/100;replace('#volNow',e.target.value);save();stateMusic()};
   $('#trackSelect').onchange=e=>{alternate=e.target.value==='file';track(alternate);save();stateMusic()};
   click('#fx',()=>{toggleAudio();stateMusic();replace('#fx',audioAction())});
   click('#assist',()=>{assist=!assist;replace('#assist',(assist?'Tắt':'Bật')+' thêm giờ')});
   click('#backPref',back)
 }
 let practice=false,demo=false,tape=[],tick=0,bank=0;
 function practiceMenu(){
  modal('brief','Hướng dẫn',`
   <button id="rulesHome" class="outline">${icon('guide')} Cách chơi và điều khiển</button>
    <p><b>Tập chơi đôi · 7 món.</b> ${beginVerb('grab')}E để nắm thùng. ${held('context')?'Giữ F để ngắm, nhả để ném.':'Bấm F để ném ngay theo hướng đang nhìn.'} ${beginVerb('turn')}Q hoặc U để xoay, ${held('turn')?'nhả nút':'bấm lại'} để dừng. Với sofa, mỗi người nắm một đầu. Cùng bê qua dốc lên sàn gỗ rồi ${held('grab')?'nhả':'bấm lại'} E để đặt nhẹ. Muốn ném, cả hai ${held('context')?'giữ':'bấm'} F và P. Khi mũi tên sáng đúng hướng, chỉ một người cần ${held('context')?'nhả nút':'bấm lại'} để cả hai cùng ném.</p>
   <p>Chế độ tập và lượt chơi mẫu không tính sao hay mở khóa nhà mới.</p>
   <button class="go" id="train">${icon('game')} Tự tập chơi</button>
   <button id="watch" class="outline">${icon('play')} Xem chơi mẫu · Phối hợp đôi</button>`);
  const begin=kind=>{duo=true;[who,second]=outfits;load(0,false,kind)};
  click('#rulesHome',()=>guide(practiceMenu));
  click('#train',()=>begin('practice'));
  click('#watch',async()=>{if(!tape.length)tape=await playback();begin('demo')})
 }
 function playback(){return new Promise(resolve=>{
   globalThis.overpackedTour=t=>{resolve(t);delete globalThis.overpackedTour};
   const s=document.createElement('script');s.src='./assets/tour.js';s.onload=()=>s.remove();
   s.onerror=()=>{s.remove();notify('Thiếu tệp assets/tour.js')};document.head.append(s)
 })}
 // A private two-device match. The host sends the authoritative position of every
 // piece, including bouncing goods. A slower phone never creates a second score.
 let room=null;
 function stopRoom(){
   const r=room;if(!r)return;
   saveDuo(true);
   transit.stop();clearTimeout(r.pickTimer);room=null;r.link.close();document.body.classList.remove('paired');
   if(r.inGame||driving){loadId++;startedRun=false;$('#loadArea').hidden=true;duo=false;assist=r.oldAssist;[who,second]=outfits;menu();load(Math.min(unlock(),position)-1,true)}
   else exitPanel()
 }
 function roomMenu(error=''){
   history=loadHistory();
   const resume=history.resume,omit=resume?.tier?3:0;
   const summary=resume?'Nhà '+pad(resume.id)+' · Lượt '+(resume.tier||1)+' · '+(resume.count-(omit?resume.pieces.slice(-omit).filter(row=>row[5]&1).length:0))+'/'+(resume.total-omit)+' món · '+time(resume.readyAt||resume.elapsed):'';
   const options=routes.slice(0,unlock()).flatMap((base,j)=>tiers.slice(0,highest(j)).map(t=>{
     const r=contract(base,t,true);
     return '<option value="'+(j+routes.length*(t-1))+'">'+pad(j+1)+' · '+r.name+' · Lượt '+t+' · '+r.items.length+' món</option>'
   })).join('');
   const finished=Object.entries(history.best);
   const cancel=()=>driving?returnRoad():chooseMode();
   const notice=lan?'Cả hai máy cùng Wi-Fi, mở cùng địa chỉ có đuôi ?lan=1.':'Khi tạo hoặc vào phòng, game dùng PeerJS và STUN qua Internet để kết nối trực tiếp. Chỉ chia sẻ mã với bạn cùng chơi.';
   modal('brief','Chơi trên hai thiết bị',`
   <p class="netBadge">${icon('users')} ${lan?'Cùng Wi-Fi · LAN':'Kết nối trực tiếp · Internet'}</p>
   <div class="netLabel" id="myLook">Nhân vật của bạn</div>
   <div class="roster" id="coopRoster" role="group" aria-labelledby="myLook">${[...crew.slice(4),...crew.slice(0,4)].map(c=>'<button data-avatar="'+c.id+'" aria-pressed="'+(coopSkin===c.id)+'">'+pic(c.id)+'<span>'+c.name+'</span></button>').join('')}</div>
   <p class="netMessage" id="netIssue" role="alert" hidden></p>
   <label for="selectHouse" class="netLabel">Chủ phòng chọn điểm bắt đầu</label>
   <select id="selectHouse"><option value="-2" selected>Cùng lái xe qua khu phố 3D</option>${resume?'<option value="-1">Chơi tiếp · '+summary+'</option>':''}${options}</select>
   ${resume?'<p class="netNote">Lượt gần nhất · '+summary+'</p><div class="options"><button class="outline" id="useSave">Dùng bản lưu</button><button class="outline" id="sameSave">Chơi tiếp · Cùng máy</button></div>':''}
   <button class="go" id="createRoom">${icon('plus')} Tạo phòng · P1</button>
   <div class="orLine">Hoặc nhập mã của bạn cùng chơi</div>
   <div class="joinLine"><input type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" id="joinCode" maxlength="6" placeholder="MÃ PHÒNG" aria-label="Mã phòng 6 ký tự"><button class="outline" id="joinRoom">Vào phòng · P2</button></div>
   <p class="netNote">Cả hai máy tự lưu lượt chơi đôi mới nhất. Máy có bản lưu có thể làm chủ phòng để cả hai chơi tiếp. ${notice}</p>
   ${finished.length?'<details class="netNote"><summary>Lịch sử chơi đôi · '+finished.length+' nhà</summary>'+finished.map(([id,b])=>'<p>'+pad(id)+' · '+routes[id-1].name+' · ★ '+b.stars+' · '+time(b.time)+'</p>').join('')+'</details>':''}
   ${lan?'':'<details class="netNote"><summary>Chơi cùng Wi-Fi không cần Internet</summary><p>Trên máy có Node.js 18 trở lên, mở Choi-LAN.cmd. Cả hai cùng mở đường dẫn LAN được in ra trên máy chủ rồi vào mục này.</p></details>'}`,cancel);
   all('[data-avatar]').forEach(b=>b.onclick=()=>{
    coopSkin=b.dataset.avatar;save();sound('tap');
    for(const el of all('[data-avatar]'))el.setAttribute('aria-pressed',el===b)
   });
   click('#sameSave',()=>{duo=true;[who,second]=resume.skins;assist=resume.assist;load(resume.id-1,false,'',resume)});
   click('#useSave',()=>{$('#selectHouse').value='-1';$('#createRoom').focus()});
   const alert=msg=>{$('#netIssue').hidden=false;replace('#netIssue',msg)};
   if(error)alert(error);
   const field=$('#joinCode');
   field.oninput=()=>field.value=field.value.toUpperCase().replace(/[^A-Z0-9]/g,'');
   field.onkeydown=e=>{if(e.key==='Enter')$('#joinRoom').click()};
   click('#joinRoom',()=>{if(field.value.length!==6){alert('Mã phòng gồm 6 chữ cái hoặc số.');field.focus();return}connect(false,field.value,0)});
   click('#createRoom',()=>{
    const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('');
    const selection=Number($('#selectHouse').value);
    connect(true,code,selection===-1?resume.id-1:selection===-2?Math.min(position,unlock())-1:selection%routes.length,selection===-1?resume:null,selection===-2,selection===-1?resume.tier||1:selection<0?1:1+Math.floor(selection/routes.length))
   })
 }
 function connect(host,code,index,carry=null,road=false,tier=1){
   const r=room={host,code,index,carry,road,skin:coopSkin,partner:null,inGame:false,ready:false,oldAssist:assist,remote:[0,0],sounds:[],lastSend:0,stamp:0};
   modal('brief',host?'Mời bạn cùng chuyển nhà':'Đang vào phòng',
    '<div class="netBadge">'+icon('users')+(host?'P1 · Nhà '+pad(index+1)+' · '+routes[index].name+' · Lượt '+tier:'P2 · Khách')+'</div><p class="netNote">'+(host?'Gửi mã này cho bạn chơi. Khi bạn vào phòng, cả hai sẽ cùng bắt đầu.':'Mã phòng của bạn')+'</p><div id="roomCode">'+code+'</div><p id="connText" role="status">Đang tạo kết nối…</p><button class="outline" id="cancelLink">Hủy</button>',stopRoom);
   click('#cancelLink',stopRoom);
   if(host&&road)replace('.netBadge','P1 · Cùng lái xe qua khu phố 3D');
   $('#roomCode').insertAdjacentHTML('beforebegin','<div class="myParticipant">'+pic(r.skin)+'<b>'+personName(r.skin)+'</b></div>');
   r.launch=(id,data=null,map=false,chosen=1)=>{
     if(!host||r!==room||!r.partner)return;
     who=r.skin;second=r.partner;
     if(data){data={...data,skins:[who,second]};assist=data.assist}
     if(!map){exitPanel();driving?.freeze(true);r.trip=depart(id,chosen)}
     r.index=id;r.tier=chosen;r.levels=routes.map((_,i)=>highest(i));r.carry=data;r.road=map;r.ready=false;r.remote=[0,0];
     r.link.send({k:'begin',rev:roomRevision,id,tier:chosen,levels:r.levels,a:who,b:second,assist,carry:data,road:map,allowed:unlock()})
   };
   function disconnected(msg){
    if(room!==r)return;
    const played=r.inGame;stopRoom();
    if(played)notify(msg);else roomMenu(msg)
   }
   async function onData(m){
    if(room!==r)return;
    if(['pick','appearance','begin','ready'].includes(m.k)&&m.rev!==roomRevision){
     disconnected('Hai máy khác phiên bản. Hãy tải lại game trên cả hai máy rồi tạo phòng mới.');return
    }
    if(m.k==='pick'&&!host&&!r.inGame){
     r.link.send({k:'appearance',rev:roomRevision,skin:r.skin});return
    }
    if(m.k==='appearance'&&host&&!r.partner&&!r.inGame){
     if(!crew.some(c=>c.id===m.skin)){disconnected('Không nhận được lựa chọn nhân vật.');return}
     clearTimeout(r.pickTimer);r.partner=m.skin;
     r.launch(index,carry,road,tier);return
    }
    if(m.k==='begin'&&!host){
     if(!tiers.includes(m.tier)||!Number.isInteger(m.id)||!routes[m.id]||!crew.some(c=>c.id===m.a)||!crew.some(c=>c.id===m.b)||m.b!==r.skin){disconnected('Hai máy cần mở cùng phiên bản game.');return}
     if(m.carry&&(!validCheckpoint(m.carry)||m.carry.id!==m.id+1||(m.carry.tier||1)!==m.tier)){disconnected('Không đọc được bản lưu của chủ phòng.');return}
     r.ready=false;r.inGame=true;r.index=m.id;r.levels=Array.isArray(m.levels)?m.levels.map(x=>tiers.includes(x)?x:1):null;r.road=!!m.road;duo=true;assist=!!m.assist;who=m.a;second=m.b;
     if(r.road)await atlas(m.id+1,Math.min(10,Math.max(1,Number(m.allowed)||1)));
     else await load(m.id,false,'guest',m.carry,m.tier);
     if(room===r){r.ready=true;r.link.send({k:'ready',rev:roomRevision})}
     return
    }
    if(m.k==='ready'&&host&&!r.ready){
     r.inGame=true;duo=true;
     if(r.road)await atlas(r.index+1);
     else await load(r.index,false,'',r.carry,r.tier);
     if(room===r){r.ready=true;r.lastSend=0}
     return
    }
    if(!r.inGame||!r.ready)return;
    if(r.road&&driving){
     if(host&&m.k==='wheel'&&Number.isFinite(m.x)&&Number.isFinite(m.z)){
      r.remote=[Math.max(-1,Math.min(1,m.x)),Math.max(-1,Math.min(1,m.z))];r.stamp=performance.now()
     }
     if(!host){
      if(m.k==='drive'&&!screen)driving.sync(m.pose);
      if(m.k==='door'&&Number.isInteger(m.id)&&routes[m.id-1]&&tiers.includes(m.tier)){driving.sync(m.pose);driving.draw(0);arrive(m.id,m.tier)}
      if(m.k==='roadBack')returnRoad()
     }
     return
    }
    if(!sim)return;
    if(!host&&m.k==='save'&&!sim.finished&&validCheckpoint(m.data,sim.route)){
     saveCheckpoint(m.data);history.resume=m.data;return
    }
    if(m.k==='pause'&&!screen&&!sim.finished){if(m.mission)mission(false);else pauseRoom(false);return}
    if(m.k==='resume'&&(screen==='netPause'||screen==='mission')){exitPanel();return}
    if(!host){
     if(m.k==='scene'&&!won){try{
       mirror(sim,m,sound);
       if(sim.finished&&sim.finishAge>(sim.timedOut?.45:1.72)){won=true;result()}
     }catch{disconnected('Không đọc được dữ liệu nhà trên máy chủ.')}}
     return
    }
    if(m.k==='dropOnResume'&&screen==='netPause'){grabKeys[1]=occupied(sim.players[1])?sim.players[1].gripId:null;return}
    if(screen||sim.finished)return;
    if(m.k==='walk'&&Number.isFinite(m.x)&&Number.isFinite(m.z)){
      r.remote=[Math.min(1.5,Math.max(-1.5,m.x)),Math.min(1.5,Math.max(-1.5,m.z))];r.stamp=performance.now()
    }else if(m.k==='down'&&['grab','ungrab','context','release','turn','unturn','jump'].includes(m.id))
     action(m.id,1,true,m.mode==='hold'?'hold':'toggle',!!m.cancel)
   }
   r.link=openLink({host,code,onStatus:msg=>{if(room===r)replace('#connText',msg)},onClose:disconnected,onData,
    onOpen:()=>{
     if(room!==r)return;
     document.body.classList.add('paired');
     if(host){
      r.pickTimer=setTimeout(()=>{if(!r.partner)disconnected('Chưa nhận được nhân vật của bạn chơi. Hãy tải lại cùng phiên bản trên cả hai máy.')},15000);
      r.link.send({k:'pick',rev:roomRevision})
     }
    }
   })
 }
 function pauseSound(){
   const volume=Math.round(bgm*100);
   return `<div class="pauseSound">
     <button id="pauseAudio" class="outline" aria-label="Âm thanh"></button>
     <label class="pauseMusic" for="pauseVolume">Nhạc nền <output id="pauseVolumeNow" for="pauseVolume">${volume}%</output>
       <input type="range" min="0" max="100" id="pauseVolume" aria-label="Âm lượng nhạc nền" value="${volume}">
     </label>
   </div>`
 }
 function bindPauseSound(){
   const mute=$('#pauseAudio'),volume=$('#pauseVolume');
   function sync(){
     const on=audioEnabled();
     mute.setAttribute('aria-pressed',String(on));
     mute.innerHTML=icon(on?'loud':'mute')+'<span>Âm thanh</span><b>'+(on?'Bật':'Tắt')+'</b>';
     volume.disabled=!on
   }
   sync();
   mute.onclick=()=>{toggleAudio();sync();stateMusic()};
   volume.oninput=()=>{
     bgm=volume.valueAsNumber/100;
     replace('#pauseVolumeNow',volume.value+'%');save();stateMusic()
   }
 }
 function pauseRoom(send=true){
   const r=room;if(!r)return;
   saveDuo(true);
   if(send)r.link.send({k:'pause'});
   r.remote=[0,0];
   const resume=()=>{r.link.send({k:'resume'});exitPanel()};
   modal('netPause','Tạm dừng · Phòng '+r.code,`
    <p>${r.host?'P1':'P2'} · Cả hai cùng tạm dừng. Âm thanh chỉ thay đổi trên máy này.</p>
    <button class="go" id="resume">${icon('play')}Chơi tiếp</button>
    ${pauseSound()}
    <button class="outline" id="leaveRoom">${icon('home')}Rời phòng về menu chính</button>
    <details class="netControls"><summary>Điều khiển trên máy này</summary>${controlPanel()}</details>`,resume);
   bindPauseSound();bindModes();click('#resume',resume);click('#leaveRoom',stopRoom)
 }

 function pause(){
  if(!sim||sim.finished||!scene.visible||home)return;
  if(room?.inGame){pauseRoom();return}
  saveDuo(true);
  modal('pause','Tạm dừng · Nhà '+pad(idx+1),`
   <div class="options">${button('resume','play','Chơi tiếp','go')}${button('retry','reset','Chơi lại','outline')}</div>
   ${pauseSound()}
   <div class="options">${button('help','guide','Cách chơi','outline')}${button('prefs','prefs','Cài đặt','outline')}</div>
   <div class="options">${button('toMap','map','Khu phố','outline')}${button('toMenu','home','Menu chính','outline')}</div>
   `);
   bindPauseSound();
   click('#resume',exitPanel);click('#retry',()=>load(idx,false,demo?'demo':practice?'practice':'',null,sim.route.tier||1));click('#toMap',atlas);click('#toMenu',menu);click('#help',()=>guide(pause));click('#prefs',()=>prefs(pause));
 }
 function result(){
  const flags=sim.rating(),n=flags.filter(Boolean).length,r=sim.route,tier=r.tier||1,paired=sim.players.length===2;
  if(sim.timedOut){
   startedRun=false;
   if(paired&&history.resume?.id===idx+1&&(history.resume.tier||1)===tier){clearCheckpoint();history=loadHistory()}
   const leave=room?stopRoom:menu,guest=room&&!room.host;
   modal('result','Hết giờ!',`
    <div class="sum"><b>${r.name} · Lượt ${tier} · ${time(sim.par)}</b>
    <p>Đã xếp ${sim.sent}/${sim.required.length} món lên xe. ${sim.sent===sim.required.length?'Hàng chưa nằm vững trên xe.':'Còn thiếu '+(sim.required.length-sim.sent)+' món.'}</p></div>
    ${guest?'<p>Chờ chủ phòng chọn chơi lại.</p>':'<button id="again" class="go">Thử lại lượt '+tier+'</button>'}
    <button class="outline" id="endMenu">${room?'Rời phòng':'Menu chính'}</button>`,leave);
   if(!guest)click('#again',()=>{if(room){if(room.ready)room.launch(idx,null,false,tier)}else load(idx,false,'',null,tier)});
   click('#endMenu',leave);return
  }
  const harder=!practice&&tier<3?contract(routes[idx],tier+1,paired):null;
  if(!practice&&sim.players.length===2)history=recordWin(idx+1,n,sim.jobTime);
  if(!practice){scores[idx]=win(scores[idx],tier,n,sim.jobTime);position=idx+1;save()}
  startedRun=false;
  modal('result',practice?'Đã xong lượt '+(demo?'chơi mẫu':'tập') : n===5?'Trọn vẹn năm sao!':'Đã chất đủ hàng!',`
   <div class="sum"><div class="starsEarned">${flags.map((_,i)=>'<i style="--n:'+i+'" class="'+(i<n?'earned':'')+'">★</i>').join('')}</div>
   <b>${r.name} · Lượt ${tier} · ${time(sim.jobTime)}</b><small>${practice?'Lượt này không lưu sao':tier>1?'Đã lưu thành tích lượt '+tier:idx===routes.length-1?'Hoàn thành cả khu phố!':'Đã mở nhà '+pad(idx+2)+' · '+routes[idx+1].name}</small></div>
   <div class="finishPercent">${practice?'Đã giao đủ hàng':'Huy chương '+medalAt(sim.jobTime,sim.par)+' · '+sim.sent+'/'+sim.required.length+' món'}</div>
   <div class="tally">${[...(practice?['Giao đủ hàng','Xong trong '+time(sim.par*1.65),'Mốc nhanh '+time(sim.par)]:['Đồng · '+time(sim.par),'Bạc · '+time(sim.limits.silver),'Vàng · '+time(sim.limits.gold)]),r.side?'Bình hoa sao vàng · '+sim.extras+'/'+r.side:'Bảo quản hàng nguyên vẹn',bonusText[r.bonus]].map((t,i)=>'<div class="'+(flags[i]?'ok':'')+'">'+(flags[i]?'★ ':'☆ ')+t+'</div>').join('')}</div>
   ${harder?'<button class="go" id="harder">Lượt '+(tier+1)+' · '+harder.items.length+' món · '+time(Math.ceil(harder.par*(assist?1.65:1)))+'</button>':''}
   <div class="options"><button class="outline" id="again">Chơi lại</button><button class="outline" id="endMenu">Menu chính</button></div><button class="go" id="next">${practice?'Nhận nhiệm vụ đầu':'Lên xe về khu phố'} ${icon('next')}</button>`,
   menu);
  if(harder){
    if(room&&!room.host)$('#harder').remove();
    else click('#harder',()=>{if(room){if(room.ready)room.launch(idx,null,false,tier+1)}else brief(idx,menu,tier+1)})
  }
  if(room){
    $('#again').remove();
    if(room.host){
      const next=$('#next');next.textContent='Cùng về khu phố';
      next.onclick=()=>{if(!room?.ready)return;next.disabled=true;room.launch(idx,null,true)}
    }else $('#next').remove();
    const leave=$('#endMenu');leave.textContent='Rời phòng';leave.onclick=stopRoom;
    sheet.oncancel=e=>{e.preventDefault();stopRoom()};
    const detail=$('.sum small');
    if(detail)detail.textContent='Chơi đôi · '+(room.host?'Chủ phòng':'Khách')+' · Hoàn thành!';
    return
  }
  click('#again',()=>load(idx,false,practice?'practice':'',null,sim.route.tier||1));click('#endMenu',menu);click('#next',()=>{menu();if(practice)brief(0);else atlas()})
 }
 function mission(send=true){
  if(!sim||sim.finished||home||!scene.visible||screen||transit.visible)return;
  if(room){
   saveDuo(true);room.remote=[0,0];
   if(send)room.link.send({k:'pause',mission:true})
  }
  const close=()=>{if(room)room.link.send({k:'resume'});exitPanel()};
  const r=sim.route,total=sim.required.length;
  const groups=new Map();
  for(const o of sim.required){
   if(!groups.has(o.id))groups.set(o.id,{id:o.id,total:0,sent:0,held:false});
   const g=groups.get(o.id);g.total++;
   if(o.delivered)g.sent++;else if(o.owner)g.held=true
  }
  const rows=[...groups.values()].sort((a,b)=>Number(a.sent===a.total)-Number(b.sent===b.total)).map(g=>{
   const done=g.sent===g.total;
   return '<li class="'+(done?'sent':g.held?'carried':'')+'">'+pic(g.id)+'<span>'+names[g.id]+(g.held?'<small>Đang bê</small>':'')+'</span><b>'+(done?icon('check'):'')+g.sent+'/'+g.total+'</b></li>'
  }).join('');
  modal('mission','Nhiệm vụ · Nhà '+pad(idx+1)+(r.tier>1?' · Lượt '+r.tier:''),`
   <div class="missionHeading"><strong>${r.name}</strong><b>${Math.round(100*sim.sent/total)}%</b></div>
   <div class="missionStats"><span>${icon('van')} Đã xếp ${sim.sent}/${total} món</span><span>${icon('time')} ${r.timed?'Còn '+time(Math.ceil(Math.max(0,sim.par-sim.elapsed))):time(sim.jobTime)}</span></div>
   <progress value="${sim.sent}" max="${total}" aria-label="Số món đã xếp"></progress>
   <p class="missionBrief">${r.brief}</p>
   ${sideList(r,sim)}
   <ul class="cargoRows">${rows}</ul>
   <div class="missionFooter"><button id="returnGame" class="go">${icon('play')} ${demo?'Xem tiếp':'Chơi tiếp'}</button></div>`,close);
  click('#returnGame',close)
 }
 click('#pauseGame',pause);click('#manifest',()=>mission());
 click('#goNow',chooseMode);click('#learn',practiceMenu);
 click('#settingsHome',()=>prefs());click('#crewHome',wardrobe);
 click('#wide',()=>wide=!wide);
 const active=()=>!vertical.matches&&scene.visible&&!!sim&&!screen&&!sim.finished&&!home&&!demo;
 // Resolve commands where the physics lives. Guest buttons send intent and
 // mode, so a second tap is safe even before a snapshot reaches the guest.
 function action(id,i=0,remote=false,mode=controls[id],cancel=false){
  if(!active())return;
  if(room&&!remote){
   if(!room.ready)return;
   if(!room.host){room.link.send({k:'down',id,mode,cancel});return}
   i=0
  }
  const p=sim.players[i];if(!p)return;
  if(id==='grab'){
   if(p.hold?.pending)return;
   if(mode==='hold'){
    if(!occupied(p))sim.act('grip',i);
    grabKeys[i]=occupied(p)?p.gripId:null
   }else sim.act('grip',i);
   return
  }
  if(id==='ungrab'){
   if(grabKeys[i]!=null&&p.gripId===grabKeys[i])sim.act('ungrip',i);
   grabKeys[i]=null;return
  }
  if(id==='context'){
   if(!p.hold){sim.act('slap',i);return}
   if(p.hold.pending)return;
   if(p.aim!=null){
    if(mode!=='hold')sim.act('release',i)
   }else{
    for(const v of sim.players)if(v.hold===p.hold)sim.act('unturn',v.i);
    // A tap commits the current facing immediately for a solo carrier.
    // Both carriers still arm the shared swing. Hold mode aims until keyup.
    sim.act(mode!=='hold'&&!p.hold.large&&!p.hold.mate?'throw':'aim',i)
   }
   return
  }
  if(id==='release'){
   if(p.aim!=null)sim.act(cancel?'cancel':'release',i);
   return
  }
  if(id==='turn'){
   if(p.aim==null&&p.hold&&!p.hold.pending)sim.act(mode!=='hold'&&p.turning?'unturn':'turn',i);
   return
  }
  if(id==='unturn'||id==='jump')sim.act(id,i)
 }
 function endPress(id,i=0,cancel=false){
  const end={grab:'ungrab',context:'release',turn:'unturn'}[id];
  if(end&&controls[id]==='hold')action(end,i,false,'hold',cancel)
 }

 all('[data-act]').forEach(b=>{
  const id=b.dataset.act;
  const releaseButton=cancel=>endPress(id,0,cancel);
  b.onpointerdown=e=>{
   e.preventDefault();if(pointers.has(id))return;
   pointers.set(id,e.pointerId);b.setPointerCapture(e.pointerId);action(id)
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
   if(pointers.get(id)!==e.pointerId)return;
   pointers.delete(id);releaseButton(e.type!=='pointerup')
  };
  b.onclick=e=>{if(e.detail===0&&!e.pointerType){action(id);releaseButton(false)}}
 });
 const drag=e=>{
   if(touch!==e.pointerId)return;
   const r=stick.getBoundingClientRect(),d=r.width*.35,x=(e.clientX-r.left-r.width/2)/d,z=(e.clientY-r.top-r.height/2)/d,k=Math.max(1,Math.hypot(x,z));
   stickX=x/k;stickZ=z/k;$('#nub').style.transform='translate('+stickX*d+'px,'+stickZ*d+'px)'
 };
 stick.onpointerdown=e=>{if(touch!==null)return;touch=e.pointerId;stick.setPointerCapture(touch);drag(e)};
 stick.onpointermove=drag;stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId===touch){touch=null;stickX=stickZ=0;$('#nub').style.transform=''}};
 window.addEventListener('keydown',e=>{
  if(vertical.matches||home||!scene.visible||!sim||e.ctrlKey||e.altKey||e.metaKey||screen)return;
  const code=e.code.replace('Key','');
  if(code==='Escape'){e.preventDefault();pause();return}
  if(code==='M'&&!e.repeat){e.preventDefault();mission();return}
  if(code==='V'&&!e.repeat){wide=!wide;return}
  if(demo)return;
  if(code==='R'&&!room&&!e.repeat){load(idx,false,practice?'practice':'',null,sim.route.tier||1);return}
  const row=input.find(h=>h[2]===code||(duo&&!room&&h[3]===code));
  if(row||code.startsWith('Arrow')||['W','A','S','D'].includes(code))e.preventDefault();
  if(e.repeat||buttonKeys.has(code))return;buttonKeys.add(code);if(row)action(row[0],Number(row[3]===code))
 });
 window.addEventListener('keyup',e=>{
  const k=e.code.replace('Key','');if(!buttonKeys.delete(k))return;
  const row=input.find(h=>h[2]===k||(duo&&!room&&h[3]===k));
  if(row)endPress(row[0],Number(row[3]===k))
 });
 window.addEventListener('blur',()=>{if(room?.ready&&!screen&&sim&&!sim.finished)pauseRoom();else clear()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active()&&sim.started)pause()});
 const k=x=>+buttonKeys.has(x);
 let cx=0,cz=0,size=20,angle=az,anim=0,snap=true;
 function refit(){snap=true}
 const point=new T.Vector3();
 const hud=$('#dashboard'),padButtons=$('#actlist');
 let hudBottom=0,padTop=0;
 const measureControls=()=>{hudBottom=hud.getBoundingClientRect().bottom;padTop=padButtons.getBoundingClientRect().top};
 const hudSize=new ResizeObserver(measureControls);
 for(const item of [stage,hud,padButtons])hudSize.observe(item);
 function follow(dt){
  if(!sim)return;
  anim+=dt;
  const p=sim.players[0],q=sim.players[1]||p,t=sim.truck;
  const w=stage.clientWidth,h=stage.clientHeight,aspect=w/Math.max(1,h);
  if(!w||!h)return;
  let x=(p.x+q.x)/2,z=(p.z+q.z)/2;
  const teamDist=Math.hypot(p.x-q.x,p.z-q.z);
  let view=Math.max(13.8,Math.min(21,23/aspect),teamDist*.9+8,(teamDist+8)/aspect,11.7/aspect);
  let a=az,ofs=0;
  const near=x>1.95;
  if(near||p.hold||q.hold||sim.pieces.some(o=>o.target)){
   x+=near?2.45:1.65;z+=near?(t.z-z)*.16:0;
   if(near)view=Math.max(view,Math.min(21,17.5/aspect))
  }
  if(aspect<.85){ofs=.037}
  x=T.MathUtils.clamp(x,-8.7,9);z=T.MathUtils.clamp(z,-6.5,6.5);
  if(sim.finished){x=t.x-3.25;z=t.z;view=Math.max(11,13/aspect)}
  if(wide){view=Math.max(24,34/aspect);x=z=0}
  if(home){
   a=.29+.047*Math.sin(anim*.23);
   view=aspect>.98?Math.max(22,37/aspect):Math.max(29,28/aspect);
   x=aspect>.98?-5.2:0;z=aspect>.98?1.1:3;ofs=aspect>.98?0:.04
  }
  const k=snap?1:1-Math.exp(-dt*(home?2.45:4.35));snap=false;
  cx+=(x-cx)*k;cz+=(z-cz)*k;size+=(view-size)*k;angle+=(a-angle)*k;
  const elevation=home?.704:.815;
  camera.position.set(cx+42*Math.sin(angle)*Math.cos(elevation),.6+42*Math.sin(elevation),cz+42*Math.cos(angle)*Math.cos(elevation));
  camera.lookAt(cx,.6,cz);camera.left=-size*aspect/2;camera.right=-camera.left;
  camera.top=size*(.5-ofs);camera.bottom=camera.top-size;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  if(!home){
   point.set(t.x,1,t.z).project(camera);const beacon=$('#vanBeacon');
   beacon.hidden=Math.abs(point.x)<.97&&Math.abs(point.y)<.94;
   beacon.style.left=T.MathUtils.clamp((point.x*.5+.5)*w,40,w-43)+'px';
   const rightSide=point.x>1-560/w;
   const top=rightSide?hudBottom+23:55;
   const bottom=joystick.hidden?h-94:(padTop||h-145)-23;
   beacon.style.top=T.MathUtils.clamp((.5-point.y*.5)*h,Math.min(top,bottom),bottom)+'px';
   if(!joystick.hidden&&rightSide&&bottom<top)beacon.style.left=(w-176)+'px';
  }
 }
 function draw(dt){
  if(driving){
   if(!screen&&!vertical.matches){
    const peer=room?.host&&performance.now()-room.stamp<350?room.remote:null;
    driving.draw(dt,peer)
   }
   return
  }
  if(!current||!scene.visible||screen||vertical.matches)return;
  if(home){if(!startedRun&&!sim.finished)current.draw(dt,[],true);follow(dt);return}
  const x=k('ArrowRight')-k('ArrowLeft'),z=k('ArrowDown')-k('ArrowUp');
  const duo=sim.players.length>1;
  const u=[world(k('D')-k('A')+stickX+(duo&&!room?0:x),k('S')-k('W')+stickZ+(duo&&!room?0:z)),world(x,z)];
  const now=performance.now(),guest=!!room&&!room.host;
  if(room?.ready&&room.host)u[1]=now-room.stamp>510?[0,0]:room.remote;
  if(guest&&room.ready&&(now-room.lastSend>100||u[0][0]!==room.xx||u[0][1]!==room.zz)){
   room.lastSend=now;room.xx=u[0][0];room.zz=u[0][1];room.link.send({k:'walk',x:room.xx,z:room.zz})
  }
  if(!duo)u.length=1;
  if(!guest&&!demo)for(const p of sim.players)if(p.aim!=null&&p.hold&&!p.hold.large&&!p.hold.mate&&Math.hypot(...u[p.i])>.09)p.aim=Math.atan2(...u[p.i]);
  if(sim.route.timed&&!guest&&(!room||room.ready)&&!sim.finished)sim.started=true;
  if(demo){
    bank+=dt;
    while(bank+1e-8>=1/30){
     const [dx,dz,a,dx2,dz2,b]=tape[tick++]||[0,0,'',0,0,''];
     if(a)sim.act(a,0);if(b)sim.act(b,1);
     current.draw(1/30,[[dx,dz],[dx2,dz2]]);bank-=1/30;
     if(tick>tape.length+60&&!sim.finished){
       const restart=()=>load(0,false,'demo');
       const play=()=>load(0,false,'practice');
       modal('brief','Đến lượt hai bạn!',`
        <p>Thử ôm và kéo nhau, cùng nắm một chiếc ghế rồi lấy đà ném sofa. Khi mũi tên sáng, chỉ cần một người nhả nút Ném.</p>
        <p>Bê đồ qua hết dốc rồi mới đặt xuống sàn gỗ. Nếu thả trên dốc, đồ có thể trượt ngược ra sân.</p>
        <button class="go" id="playAfterDemo">Tự tập chơi</button>
        <div class="options"><button class="outline" id="replayDemo">Xem lại</button><button class="outline" id="homeAfterDemo">Menu chính</button></div>`,()=>{startedRun=false;menu()});
       click('#replayDemo',restart);click('#playAfterDemo',play);
       click('#homeAfterDemo',()=>{startedRun=false;menu()});return
     }
    }
  }else current.draw(dt,u,false,guest);
  saveDuo();
  if(room?.host&&room.ready&&(now-room.lastSend>31||sim.finished)){
   room.lastSend=now;room.link.send(snapshot(sim,room.sounds))
  }
  follow(dt);
  if(sim.finished&&!joystick.hidden)syncTouch();
  if(sim.finished&&sim.finishAge>(sim.timedOut?.45:1.72)&&!won){won=true;result();return}
  const me=guest?1:0,p=sim.players[me],h=p.hold,candidate=sim.handTarget(me),hit=candidate?.human?null:candidate,f=sim.sceneryNear(p),partner=sim.players[1-me];
  const left=Math.ceil(Math.max(0,sim.par-sim.elapsed));
  replace('#countGoods',sim.sent+' / '+sim.required.length);replace('#timer',time(sim.route.timed?left:sim.jobTime));
  const done=sim.sent/sim.required.length;
  replace('#pct',Math.round(done*100)+'%');replace('#par',sim.route.timed?(sim.timedOut?'Hết giờ':medalAt(sim.jobTime,sim.par)):'Tập');
  $('#jobFill').style.transform='scaleX('+done+')';
  $('#timeFill').style.left=Math.min(99.5,sim.jobTime/sim.par*100)+'%';
  $('#timer').classList.toggle('late',sim.route.timed&&left<=30);
  const viewToggle=$('#wide');
  if(viewToggle.getAttribute('aria-pressed')!==String(wide)||!viewToggle.dataset.ready){
   viewToggle.dataset.ready='1';
   const label=wide?'Theo nhân vật':'Toàn cảnh';
   viewToggle.setAttribute('aria-label',label);
   viewToggle.title=label+' (V)';viewToggle.setAttribute('aria-pressed',String(wide));
   viewToggle.querySelector('svg').outerHTML=icon(wide?'exit':'view')
  }
  const ready=h&&sim.canPlace(me);
  const aiming=p.aim!=null&&!!h;
  $('[data-act=context]').disabled=!!(p.reaching||p.hug);
  replace('[data-act=grab] span',p.hug||p.reaching?'Buông':h?ready?'Đặt nhẹ':held('grab')?'Đang bê':'Đặt':hit?.owner?'Cùng bê':candidate?.human?'Ôm':'Nắm');
  replace('[data-act=context] span',h?aiming?(held('context')?'Nhả':'Ném!'):h.id==='fragile'?'Dễ vỡ':'Ném':'Vả');
  replace('[data-act=turn] span',p.turning?(held('turn')?'Đang xoay':'Dừng'):'Xoay');
  $('[data-act=turn]').disabled=!h||aiming||!!sim.swing&&sim.swing.piece===h;
  const turning=sim.players.find(v=>v.turning&&v.hold);
  for(const [id,on] of [['grab',occupied(p)],['context',aiming],['turn',!!p.turning&&!!h]]){
    const b=$('[data-act='+id+']');
    if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',String(on))
  }
  showSwing();
  const thrower=sim.players.find(v=>!otherDevice(v.i)&&v.hold&&!v.hold.large&&!v.hold.mate&&v.aim!=null);
  const aligned=thrower&&thrower.hold.id!=='fragile'&&sim.trajectory(thrower)?.atTruck;
  const gentle=sim.players.find(v=>!otherDevice(v.i)&&v.hold&&sim.canPlace(v.i));
  const nearby=sim.players.find(v=>!otherDevice(v.i)&&v.hold&&sim.inRange(v.i));
  let hint=sim.timedOut?'Hết giờ!':sim.finished?'Đủ hàng, lên đường thôi!':h?.plug?.state==='taut'?'Dây căng! Giữ hướng kéo…':sim.ttl>0?sim.toast:
    h?.optional?(gentle?'Đặt nhẹ bình hoa · '+finishKey(gentle.i,'grab'):'Bình hoa thưởng · Đặt nhẹ, đừng ném'):
    thrower?(aligned?'Đúng hướng xe':'Ngắm bằng '+(touchControls.matches?'cần ảo':'phím đi'))+' · '+finishKey(thrower.i,'context')+' để ném':
    gentle?'Đã lên sàn gỗ · '+finishKey(gentle.i,'grab')+' để đặt nhẹ':
    h?.id==='bed'?'Cùng đưa giường qua cửa rộng lên sàn gỗ của xe':h?.plug?.state==='connected'?'Kéo để giật dây ra':
    nearby?beginVerb('context')+keyName(nearby.i,'context')+(held('context')?' để ngắm':' để ném ngay')+' hoặc bê lên sàn gỗ':
    h?'Đưa '+names[h.id].toLowerCase()+' ra xe bên phải':hit?.optional?'Nắm bình hoa thưởng · '+sim.extras+'/3':hit?'Nắm '+names[hit.id].toLowerCase()+(hit.large?' · Mỗi người một đầu':''):sim.retrievable(me)?'Nắm món trên cùng để xếp lại':
    f?.id==='glass'?(f.broken?'Nhảy qua bệ cửa · Ném hàng qua cửa':'Vả để đập kính · Nhảy để lao qua'):f?.breakable?'Dùng Vả để phá vật cản':sim.devices.some(d=>d.type==='gate'&&d.pressed)?'Đứng trên nút để mở cửa · Ném đồ qua':duo?'Tìm món có sao xanh lá hoặc tím':'Tìm món có sao xanh lá';
  const heavy=sim.players.find(v=>v.hold?.large||v.hold?.mate)?.hold;
  if(heavy&&!heavy.mate){
   const holder=heavy.owner.i,other=1-holder;
   hint=room&&me===other?'Đến đầu tím còn trống · '+beginVerb('grab')+keyName(me,'grab'):
    heavy.owner.straining?'Quá nặng! Một mình chỉ nhích được '+Math.round(SOLO_NUDGE*100)+' cm · P'+(other+1)+' nắm đầu tím còn lại':
    'P'+(holder+1)+' · '+beginVerb('turn')+keyName(holder,'turn')+' để xoay · P'+(other+1)+' nắm đầu kia bằng '+keyName(other,'grab')
  }else if(heavy?.mate&&!sim.finished){
   if(sim.swing)hint='Chỉ cần một người '+(held('context')?'nhả':'bấm lại')+' nút Ném khi mũi tên sáng';
   else if(gentle)hint='Đã lên sàn gỗ · '+stopVerb('grab')+keyName(me,'grab')+' để đặt nhẹ';
   else if(heavy.large&&heavy.owner.walking&&heavy.mate.walking)hint='Cùng khiêng · '+Math.round(carryRate(heavy)*100)+'% tốc độ chạy · '+beginVerb('context')+(touchControls.matches?'Ném':room?'F':'F và P')+' lấy đà';
   else hint='Đi cùng hướng để bê, khác hướng để xoay · '+beginVerb('context')+(touchControls.matches?'Ném':room?'F':'F và P')+' lấy đà'
  }
  const fragile=sim.players.find(m=>!otherDevice(m.i)&&m.hold?.id==='fragile');
  if(fragile){
    const o=fragile.hold,ready=sim.canPlace(fragile.i);
    hint='Bình gốm · '+(o.strikes||0)+'/3 va chạm · '+(ready?finishKey(fragile.i,'grab')+' để đặt nhẹ':'Bê hẳn lên sàn gỗ, đừng ném!');
  }
  const atRamp=sim.players.find(v=>v.hold&&!otherDevice(v.i)&&v.hold.x<sim.truck.rear+v.hold.hx&&sim.ground(v.hold.x,v.hold.z)>0);
  if(atRamp&&!sim.swing&&!thrower&&!gentle&&sim.ttl<=0)hint='Dốc trơn · Bê qua hết dốc rồi đặt lên sàn gỗ';
  if(turning&&!sim.swing&&!otherDevice(turning.i))hint='Đang xoay · '+finishKey(turning.i,'turn')+' để giữ góc';
  const hugging=p.hug?p:sim.players.find(v=>v.hug),reaching=p.reaching?p:sim.players.find(v=>v.reaching);
  if(hugging)hint=otherDevice(hugging.i)?'P'+(hugging.i+1)+' đang ôm bạn · Di chuyển để kéo nhau':'P'+(hugging.i+1)+' đang ôm P'+(2-hugging.i)+' · Đi để kéo bạn · '+finishKey(hugging.i,'grab')+' để buông';
  else if(reaching&&!sim.swing&&(!h||!otherDevice(reaching.i)))hint='P'+(reaching.i+1)+' đang giơ tay · Đến gần đồ'+(duo?' hoặc đồng đội':'')+' để nắm';
  else if(candidate?.human&&!sim.swing)hint=beginVerb('grab')+keyName(me,'grab')+' để ôm và kéo đồng đội';
  if(demo){
   const chair=sim.players.find(v=>v.hold?.id==='chair'&&v.hold?.mate);
   if(chair&&!sim.swing)hint='Cùng nắm ghế · Kéo ngược hướng để giằng co';
   else if(hugging)hint='Ôm đồng đội · Đổi hướng để kéo nhau';
   hint='Chơi mẫu   /   '+hint
  }
  replace('#tips',hint);
  const bar=$('#manifestBar');
  for(const [i,o] of sim.required.entries()){
   const style=o.delivered?'loaded':o.owner?'held':'';
   if(bar.children[i].className!==style)bar.children[i].className=style
  }
 }
 return {start,draw,refit,get covered(){return opening?.covered||transit.visible}}
}
