// Original music for the moving crew. Both live playback and PCM export use
// this deterministic stereo renderer. The browser yields between bars.
export const rate=24000;
const songs={
 // G major. One symbol per swung eighth, 1=G4, 8=G5, 0=F#4.
 // A dash sustains the previous note and a dot leaves room for the band.
 menu:{tonic:67,bpm:100,swing:.59,bars:[
  [1,'1.35-6.5'],[6,'3--.2.1.'],[4,'4.34-6.5'],[5,'2--.0.2.'],
  [1,'1.35.6.8'],[6,'6.53--.1'],[2,'2.4-3.2.'],[5,'0---.023'],
  [4,'4--.6.8.'],[3,'7.5.3--.'],[2,'6.45.432'],[5,'5---.205'],
  [1,'1.35-6.5'],[6,'8-6.5.3.'],[2,'4.2.3.1.'],[5,'2--..020']
 ]},
 // F major. The second phrase answers the first, then a quieter bridge
 // introduces the same figure on plucked strings. Two pickup notes loop to F.
 play:{tonic:65,bpm:120,swing:.563,bars:[
  [1,'3.31.5-3'],[4,'6.6.4--.'],[1,'3.21-3.5'],[5,'2--..025'],
  [1,'3.31.5-3'],[4,'6.68-6.4'],[2,'2.46.543'],[5,'2--.0.2.'],
  [6,'1.3-6.5.'],[3,'3-5.7--.'],[4,'8.6-4.3.'],[1,'5--.3.1.'],
  [2,'2.42.6.4'],[6,'3--.1.3.'],[4,'4.6.8-64'],[5,'5--.2.0.'],
  [1,'3.31.5-3'],[4,'6.6.4--.'],[1,'3.21.358'],[5,'7.5-2--.'],
  [1,'3.31.5-3'],[6,'8-65.3.1'],[2,'4.2.6.43'],[5,'2--..020']
 ]}
};
const tau=2*Math.PI,scale=[0,2,4,5,7,9,11];
// Decaying partials. Tuple = frequency multiplier, level and decay seconds.
// The marimba's short upper modes decay well before the fundamental.
const modes={
 wood:[[1,.93,.235],[2.006,.087,.12],[4.017,.275,.058],[9.93,.062,.032]],
 pluck:[[1,.61,.19],[1.003,.13,.151],[2.006,.3,.093],[3.004,.22,.085],[4.012,.10,.058],[5.021,.092,.048]],
 bass:[[1,.68,.217],[2,.32,.14],[3,.15,.095],[4.01,.066,.062]],
 chime:[[1,.75,.34],[2.01,.095,.22],[2.754,.125,.105],[4.05,.054,.105]],
 rim:[[1,.53,.023],[1.679,.46,.015],[2.083,.31,.01]]
};
function note(kind,hz,len){
 const result=new Float32Array(len),partials=modes[kind];
 if(partials)for(const [ratio,level,tail] of partials){
  if(hz*ratio>rate*.46)continue;
  // A damped complex oscillator avoids trigonometric calls at sample rate.
  const phase=tau*hz*ratio/rate,damp=Math.exp(-1/(rate*tail));
  const c=Math.cos(phase)*damp,s=Math.sin(phase)*damp;
  let real=level,imag=0;
  for(let i=0;i<len;i++){
   result[i]+=imag;
   const next=real*c-imag*s;imag=imag*c+real*s;real=next
  }
 }
 const rise=rate*(kind==='bass'?.007:kind==='wood'?.003:.00165);
 const release=Math.min(len*.33,rate*(kind==='bass'?.068:.039));
 let state=42339,lp=0,hp=0,phase=0;
 for(let i=0;i<len;i++){
  const t=i/rate;
  if(kind==='kick'){
   phase+=tau/rate*(67+118*Math.exp(-t*74));
   result[i]=(.85*Math.sin(phase)+.21*Math.sin(2*phase))*Math.exp(-t*15)
  }else if(kind==='shaker'||kind==='rim'||kind==='pluck'&&t<.015){
   state=(Math.imul(state,1664525)+1013904223)>>>0;
   const white=state/2147483648-1;
   lp+=.92*(white-lp);hp+=(kind==='shaker'?.71:.27)*(white-hp);
   const amp=kind==='shaker'?2.3*t*220*Math.exp(-t*68):kind==='rim'?.73*Math.exp(-t*62):.2*Math.exp(-t*400);
   result[i]+=(lp-hp)*amp
  }
  result[i]*=Math.min(1,i/rise,(len-i-1)/release)
 }
 return result
}
function* generate(mode,left,right){
 const song=songs[mode],{tonic,bpm,bars,swing}=song,beat=60/bpm;
 const play=mode==='play',buffer=new Map(),n=left.length;
 const pitch=d=>tonic+scale[((d-1)%7+7)%7]+12*Math.floor((d-1)/7);
 const time=j=>(Math.floor(j/2)+(j%2?swing:0))*beat;
 let start;
 function voice(kind,midi,offset,seconds,gain,pan=0){
  const len=Math.round(seconds*rate),key=kind+'/'+midi+'/'+len;
  let v=buffer.get(key);
  if(!v){v=note(kind,440*2**((midi-69)/12),len);buffer.set(key,v)}
  const l=gain*Math.sqrt(1-pan),r=gain*Math.sqrt(1+pan);
  let j=(start+Math.round(offset*rate)+n)%n;
  for(let i=0;i<len;i++){
   left[j]+=l*v[i];right[j]+=r*v[i];if(++j===n)j=0
  }
 }
 for(const [bar,[root,line]] of bars.entries()){
  start=Math.round(4*beat*rate*bar);
  const bridge=bar>=8&&bar<12,fill=bar%4===3,chorus=bar>=bars.length-8;
  const chord=[root,root+2,root+4,root+(root===1?5:6)].map(d=>{
   let midi=pitch(d);while(midi>71)midi-=12;return midi
  }).sort((a,b)=>a-b);
  for(let j=0;j<8;j++){
   const at=time(j),off=j%2;
   if(/\d/.test(line[j])){
    let end=j+1;while(line[end]==='-')end++;
    const len=Math.min(.89,time(end)-at+.095),midi=pitch(Number(line[j]));
    voice(bridge?'pluck':'wood',midi,at,len,off?.091:.119,.065);
    if(bridge)voice('wood',midi,at+.018,len,.051,-.28);
    if((j===0&&chorus)||(fill&&j===6)||line[j]==='8')
     voice('chime',midi+12,at+.019,.78,.027,.43)
   }
   if(!bridge||!off)voice('shaker',60,at+.009,.13,off?.020:.011,off?-.29:.33);
   if(j===0||j===4||play&&j===7&&bar%2===0)
    voice('kick',48,at,.25,j===0?.099:j===4?.076:.05);
   if(j===2||j===6)voice('rim',77,at+.012,.13,bridge?.032:.053,.24);
   if(fill&&j===7)voice('rim',72,at,.094,.036,-.35)
  }
  // Alternating root and fifth plus a quiet approach to the next downbeat.
  const bass=pitch(root)-24;
  voice('bass',bass,0,beat*.98,.125);
  voice('bass',bass+(bass>=46?-5:7),time(4),beat*.89,.108);
  if(play||fill)voice('bass',pitch(bars[(bar+1)%bars.length][0])-24+(fill?-1:0),time(7),beat*.34,.063);
  // Strum low-to-high on the backbeat and reverse the quiet upstrokes.
  for(const j of (play?[0,2,3,6,7]:[0,2,5,6])){
   const up=j%2===1;
   for(let k=0;k<4;k++){
    const midi=chord[up?3-k:k];
    voice('pluck',midi,time(j)+k*.009+.004,beat*(up?.27:j===0?.67:.39),up?.011:j===0?.022:.03,-.38+k*.056)
   }
  }
  // A quieter answering figure on the right of the mix.
  if(bar%2===1||bridge){
   for(const [j,k] of [[1,0],[3,1],[5,2]])
    voice('wood',chord[k]+12,time(j)+.016,.26,.029,.45)
  }
  yield
 }
 // Circular, cross-channel early reflections. Each note's tail continues at
 // the start of the next loop, including the final upbeat into bar one.
 const dl=Math.round(.067*rate),dr=Math.round(.103*rate);
 const dryL=left.slice(),dryR=right.slice();
 for(let i=0;i<n;i++){
  left[i]+=.082*dryR[(i+n-dl)%n]+.039*dryL[(i+n-dr)%n];
  right[i]+=.091*dryL[(i+n-dr)%n]+.036*dryR[(i+n-dl)%n]
 }
}
function frames(mode){const song=songs[mode];return Math.round(rate*240/song.bpm*song.bars.length)}
export function renderMusic(mode){
 const left=new Float32Array(frames(mode)),right=new Float32Array(left.length);
 for(const _ of generate(mode,left,right)){}
 return [left,right]
}
let context,master,playing,requested='menu',level=0,listening=false;
const tracks=new Map();
// Optional recording. “Monkeys Spinning Monkeys” by Kevin MacLeod
// https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011
// https://creativecommons.org/licenses/by/4.0/ — full-length stereo AAC, played on loop.
let alternate=false,recording=null,failed=false,pending=false;
const wantsFile=()=>alternate&&requested==='play'&&level>0&&!failed;
function switchMusic(){
 if(!context)return;
 if(!wantsFile()){
  if(recording&&!recording.paused)recording.pause();
  master.gain.setTargetAtTime(level,context.currentTime,.047);start();return
 }
 function fallback(){
  failed=true;pending=false;
  switchMusic()
 }
 try{
  if(!recording){
   recording=new Audio('./assets/monkeys.m4a');
   recording.loop=true;
   recording.addEventListener('error',fallback,{once:true});
   recording.addEventListener('playing',()=>{
    pending=false;
    if(wantsFile())master.gain.setTargetAtTime(0,context.currentTime,.04);
    else recording.pause()
   })
  }
  recording.volume=level*.48;
  if(recording.paused&&!pending){
   pending=true;
   recording.play()?.catch(error=>{
    pending=false;
    if(error.name==='AbortError'){if(wantsFile())switchMusic();return}
    // Some mobile browsers require a fresh gesture to start HTML audio.
    if(error.name==='NotAllowedError'){
     master.gain.setTargetAtTime(level,context.currentTime,.047);start();return
    }
    fallback()
   })
  }
 }catch{fallback()}
}
export function track(value){
 const on=!!value;if(on===alternate)return;
 alternate=on;failed=false;switchMusic()
}
function start(){
 if(!context||!level||playing?.mode===requested)return;
 if(wantsFile()&&recording&&!recording.paused)return;
 const mode=requested;
 if(!tracks.has(mode)){
  const data=context.createBuffer(2,frames(mode),rate);
  tracks.set(mode,null);
  const renderer=generate(mode,data.getChannelData(0),data.getChannelData(1));
  function renderBar(){
   if(!renderer.next().done){setTimeout(renderBar,0);return}
   tracks.set(mode,data);start()
  }
  setTimeout(renderBar,0);return
 }
 const data=tracks.get(mode);if(!data)return;
 const source=context.createBufferSource(),gain=context.createGain(),at=context.currentTime;
 source.buffer=data;source.loop=true;source.connect(gain);gain.connect(master);
 gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(1,at+.27);
 source.start(at);
 if(playing){
  const old=playing;
  old.gain.gain.cancelScheduledValues(at);old.gain.gain.setTargetAtTime(0,at,.066);
  old.source.onended=()=>{old.source.disconnect();old.gain.disconnect()};
  old.source.stop(at+.4)
 }
 playing={mode,source,gain}
}
export function unlock(prime){
 if(!level&&prime!==true)return;
 try{
  if(!context){
   const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;
   context=new Audio();master=context.createGain();master.gain.value=level;master.connect(context.destination)
  }
  if(context.state!=='running')context.resume()?.catch(()=>{});
  if(!playing||wantsFile()&&recording?.paused)switchMusic()
 }catch{}
}
export function music(mode,volume=1,duck=false){
 requested=mode==='play'?'play':'menu';
 const next=Math.max(0,Math.min(1,Number(volume)||0))*(duck?.34:1);
 if(!listening&&typeof window!=='undefined'){
  listening=true;
  for(const event of ['pointerdown','keydown','touchend'])window.addEventListener(event,unlock,{capture:true,passive:true})
 }
 level=next;
 if(!context&&globalThis.navigator?.userActivation?.isActive)unlock();
 if(context)switchMusic()
}
