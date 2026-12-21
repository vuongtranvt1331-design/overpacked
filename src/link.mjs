// No peer, network request or microphone/camera permission on module load.
export const lan=typeof location!=='undefined'&&new URL(location.href).searchParams.has('lan');
const failure={
 taken:'Mã phòng đang được dùng. Hãy tạo phòng mới.',
 gone:'Không tìm thấy phòng. Kiểm tra mã và chắc chắn cả hai máy mở đúng địa chỉ LAN.',
 full:'Phòng đã đủ hai người. Hãy tạo phòng khác.',
 busy:'Máy chủ đang bận. Vui lòng thử lại sau.',
 ended:'Bạn chơi đã rời phòng.',
 waiting:'Phòng đã hết thời gian chờ. Hãy tạo mã mới.',
 unsupported:'Trình duyệt chưa hỗ trợ WebRTC. Hãy mở bằng Chrome, Edge, Firefox hoặc Safari mới.',
 lan:'Không kết nối được trong mạng LAN. Kiểm tra hai máy cùng Wi-Fi và cửa sổ Choi-LAN vẫn mở.',
 cloud:'Không liên lạc được với PeerJS. Kiểm tra Internet hoặc dùng Choi-LAN khi cùng Wi-Fi.',
 direct:'Không mở được kết nối trực tiếp. Hãy thử mạng khác hoặc dùng Choi-LAN khi cùng Wi-Fi.',
 'peer-unavailable':'Không tìm thấy chủ phòng. Kiểm tra mã và chờ máy chủ tạo xong phòng.',
 'unavailable-id':'Mã phòng đã có người dùng. Hãy tạo mã khác.'
};

// The handle is returned before any asynchronous work begins. "close" is
// silent locally; only the remote end sees an onClose notification.
export function openLink({host,code,onOpen=()=>{},onData=()=>{},onStatus=()=>{},onClose=()=>{}}){
 code=String(code||'').trim().toUpperCase();
 let closed=false,ready=false,connected=false,sendText=null,channel=null;
 let pc=null,peer=null,conn=null,token=null,deadline,grace;
 const abort=new AbortController();
 const status=msg=>{if(!closed)onStatus(msg)};
 const expire=(seconds,reason)=>{
  clearTimeout(deadline);
  deadline=setTimeout(()=>finish(reason),seconds*1000)
 };
 const bye=()=>finish();
 function finish(reason){
  if(closed)return;
  closed=true;clearTimeout(deadline);clearTimeout(grace);
  globalThis.removeEventListener?.('pagehide',bye);abort.abort();
  if(connected)try{sendText('!bye')}catch{}
  if(lan&&token)post('bye').catch(()=>{});
  try{conn?.close()}catch{}
  try{peer?.destroy()}catch{}
  try{channel?.close()}catch{}
  try{pc?.close()}catch{}
  if(reason)onClose(failure[reason]||failure.direct)
 }
 function send(obj){
  if(!ready||closed||channel?.bufferedAmount>524288)return false;
  try{sendText(JSON.stringify(obj));return true}catch{return false}
 }
 function opened(){
  if(closed||connected)return;
  connected=true;
  expire(10,'direct');
  if(!host)sendText('!hello')
 }
 function receive(text){
  if(closed||typeof text!=='string')return;
  if(text==='!bye'){finish('ended');return}
  if(text==='!full'){finish('full');return}
  if(!ready){
   if(host?text!=='!hello':text!=='!ready')return;
   if(host)sendText('!ready');
   clearTimeout(deadline);ready=true;
   status('Đã kết nối trực tiếp.');onOpen();return
  }
  let msg;try{msg=JSON.parse(text)}catch{return}
  if(msg&&typeof msg==='object')onData(msg)
 }
 function monitor(connection){
  pc=connection;
  if(!pc)return;
  const changed=()=>{
   if(closed)return;
   clearTimeout(grace);
   const state=pc.connectionState||pc.iceConnectionState;
   if(state==='disconnected')grace=setTimeout(()=>finish('ended'),5000);
   if(state==='closed'||state==='failed')finish(ready?'ended':'direct')
  };
  pc.addEventListener('connectionstatechange',changed);
  pc.addEventListener('iceconnectionstatechange',changed)
 }
 async function post(op,description){
  const leaving=op==='bye';
  const r=await fetch('/lan',{method:'POST',cache:'no-store',keepalive:leaving,
   signal:leaving?undefined:abort.signal,headers:{'Content-Type':'application/json'},
   body:JSON.stringify({op,code,token,description})});
  const payload=await r.json();
  if(!r.ok)throw Error(payload.error||'lan');
  return payload
 }
 async function waitForDescription(){
  while(!closed){
   const v=await post('wait');
   if(v.description)return v.description
  }
 }
 async function describe(){
  await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer());
  if(pc.iceGatheringState!=='complete'&&!closed)await new Promise(resolve=>{
   const done=()=>{
    clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);
    abort.signal.removeEventListener('abort',done);resolve()
   };
   const check=()=>{if(pc.iceGatheringState==='complete')done()};
   const timer=setTimeout(done,3500);
   pc.addEventListener('icegatheringstatechange',check);
   abort.signal.addEventListener('abort',done,{once:true});check()
  });
  if(!closed)await post('signal',pc.localDescription)
 }
 function nativeChannel(dc){
  if(closed||channel){dc.close();return}
  channel=dc;sendText=text=>dc.send(text);
  dc.onmessage=e=>receive(e.data);dc.onopen=opened;
  dc.onclose=()=>finish('ended');dc.onerror=()=>finish(ready?'ended':'direct');
  if(dc.readyState==='open')opened()
 }
 async function local(){
  status('Đang kết nối với máy chủ LAN…');
  token=(await post(host?'host':'join')).token;
  if(closed){post('bye').catch(()=>{});return}
  monitor(new RTCPeerConnection({iceServers:[]}));
  if(host){
   nativeChannel(pc.createDataChannel('overpacked',{ordered:true}));
   status('Phòng LAN đã mở. Đang chờ người thứ hai…');expire(180,'waiting');
   await describe();
   const answer=await waitForDescription();if(closed)return;
   expire(22,'direct');status('Đang kết nối hai máy…');
   await pc.setRemoteDescription(answer)
  }else{
   status('Đang vào phòng LAN…');
   pc.ondatachannel=e=>nativeChannel(e.channel);
   const offer=await waitForDescription();if(closed)return;
   await pc.setRemoteDescription(offer);
   await describe()
  }
 }
 function cloudChannel(dc){
  if(closed){dc.close();return}
  if(conn){
   dc.on('error',()=>{});
   dc.on('open',()=>{dc.send('!full');setTimeout(()=>dc.close(),300)});
   return
  }
  conn=dc;expire(25,'direct');status('Đang mở đường truyền trực tiếp…');
  sendText=text=>dc.send(text);
  dc.on('open',()=>{channel=dc.dataChannel;monitor(dc.peerConnection);opened()});
  dc.on('data',receive);dc.on('close',()=>finish('ended'));
  dc.on('error',()=>finish(ready?'ended':'direct'))
 }
 async function online(){
  status('Đang kết nối PeerJS qua Internet…');
  const {Peer}=await import('peerjs');if(closed)return;
  const id='overpacked-coop-'+code;
  // STUN discovers routes. There is no TURN relay for game state.
  const options={secure:true,debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}};
  peer=host?new Peer(id,options):new Peer(options);
  peer.on('error',e=>{
   if(!ready&&!closed)finish(failure[e.type]?e.type:'cloud')
  });
  peer.on('disconnected',()=>{if(!ready&&!closed)finish('cloud')});
  peer.on('connection',dc=>{if(host)cloudChannel(dc);else dc.close()});
  peer.on('open',()=>{
   if(closed)return;
   if(host){status('Phòng đã mở. Đang chờ người thứ hai…');expire(180,'waiting')}
   else cloudChannel(peer.connect(id,{serialization:'raw',reliable:true,label:'overpacked'}))
  })
 }
 Promise.resolve().then(async()=>{
  if(closed)return;
  if(!/^[A-Z0-9]{6}$/.test(code)){finish('gone');return}
  if(typeof RTCPeerConnection==='undefined'){finish('unsupported');return}
  globalThis.addEventListener?.('pagehide',bye);
  expire(25,lan?'lan':'cloud');
  try{await (lan?local():online())}
  catch(e){if(!closed)finish(failure[e.message]?e.message:lan?'lan':'cloud')}
 });
 return {send,close:bye}
}
