// Local static host + rendezvous only. Game traffic always stays on WebRTC.
// Run next to Overpacked.html with Node.js 18+. No npm packages required.
import {createServer} from 'node:http';
import {createReadStream,existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {networkInterfaces} from 'node:os';

const port=8787;
const pathFor=name=>fileURLToPath(new URL('./'+name,import.meta.url));
const files=new Map([
 ['Overpacked.html','text/html; charset=utf-8'],
 ['manifest.webmanifest','application/manifest+json; charset=utf-8'],
 ...['icon-192','icon-512','apple-touch-icon','icon-maskable'].map(name=>['assets/'+name+'.png','image/png']),
 ['assets/overpacked.js','text/javascript; charset=utf-8'],
 ['assets/district.js','text/javascript; charset=utf-8'],
 ['assets/tour.js','text/javascript; charset=utf-8'],
 ['assets/monkeys.m4a','audio/mp4'],
 ...Array.from({length:10},(_,i)=>['levels/'+String(i+1).padStart(2,'0')+'.js','text/javascript; charset=utf-8'])
]);
const rooms=new Map();
const key=()=>randomBytes(18).toString('hex');
function reply(res,status,obj={}){
 if(res.writableEnded||res.destroyed)return;
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
 res.end(JSON.stringify(obj))
}
function remove(code){
 const r=rooms.get(code);if(!r)return;
 rooms.delete(code);
 for(const res of r.wait.values())reply(res,410,{error:'gone'})
}
setInterval(()=>{
 const now=Date.now();
 for(const [code,r] of rooms)if(r.expires<=now)remove(code)
},10000).unref();

// Each side may submit exactly one local description and receive the other
// side's description. No endpoint accepts arbitrary gameplay messages.
async function rendezvous(req,res){
 if(req.headers.origin!=='http://'+req.headers.host||
    !req.headers['content-type']?.startsWith('application/json'))return reply(res,403);
 let size=0;const chunks=[];
 for await(const chunk of req){
  size+=chunk.length;if(size>65536)return reply(res,413);
  chunks.push(chunk)
 }
 const {code,op,token,description}=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 if(typeof code!=='string'||!/^[A-Z0-9]{6}$/.test(code))return reply(res,400);
 const r=rooms.get(code);
 if(op==='host'){
  if(r)return reply(res,409,{error:'taken'});
  if(rooms.size>=48)return reply(res,503,{error:'busy'});
  const host=key();
  rooms.set(code,{host,guest:null,offer:null,answer:null,wait:new Map(),expires:Date.now()+240000});
  return reply(res,200,{token:host})
 }
 // Both peers can announce departure. A previous departure or timeout may
 // already have removed the room by the time the second request arrives.
 if(!r&&op==='bye')return reply(res,200);
 if(!r)return reply(res,404,{error:'gone'});
 if(op==='join'){
  if(r.guest)return reply(res,409,{error:'full'});
  r.guest=key();r.expires=Date.now()+60000;
  return reply(res,200,{token:r.guest})
 }
 if(!token||(token!==r.host&&token!==r.guest))return reply(res,403);
 if(op==='bye'){remove(code);return reply(res,200)}
 const host=token===r.host,own=host?'offer':'answer',remote=host?'answer':'offer';
 if(op==='signal'){
  if(r[own]||description?.type!==own||typeof description.sdp!=='string'||!description.sdp.startsWith('v=0'))return reply(res,400);
  r[own]={type:own,sdp:description.sdp};
  const pending=r.wait.get(own);if(pending)reply(pending,200,{description:r[own]});
  return reply(res,200)
 }
 if(op!=='wait')return reply(res,400);
 if(r[remote])return reply(res,200,{description:r[remote]});
 if(r.wait.has(remote))return reply(res,409,{error:'busy'});
 r.wait.set(remote,res);
 const timeout=setTimeout(()=>reply(res,200),12000);
 res.once('close',()=>{clearTimeout(timeout);if(r.wait.get(remote)===res)r.wait.delete(remote)})
}
function serve(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 const path=req.url.split('?')[0];
 if(req.method==='POST'&&path==='/lan'){
  rendezvous(req,res).catch(()=>reply(res,400));return
 }
 if(req.method!=='GET'&&req.method!=='HEAD')return reply(res,405);
 if(path==='/'){
  res.writeHead(302,{Location:'/Overpacked.html?lan=1'});res.end();return
 }
 const name=path.slice(1),mime=files.get(name);
 if(path[0]!=='/'||!mime)return reply(res,404);
 const file=pathFor(name),info=statSync(file,{throwIfNoEntry:false});
 if(!info?.isFile())return reply(res,404);
 const headers={'Content-Type':mime,'Cache-Control':'no-cache','Accept-Ranges':'bytes'};
 let start=0,end=info.size-1,status=200;
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
 if(range){
  start=Number(range[1]);if(range[2])end=Math.min(end,Number(range[2]));
  if(start>end)return reply(res,416);
  status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+info.size
 }
 headers['Content-Length']=end-start+1;
 res.writeHead(status,headers);
 if(req.method==='HEAD'){res.end();return}
 const stream=createReadStream(file,{start,end});
 stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
}
if(!existsSync(pathFor('Overpacked.html'))){
 console.error('Hãy giải nén toàn bộ trò chơi và đặt lan.mjs cùng thư mục với Overpacked.html.');
 process.exitCode=1
}else{
 const server=createServer(serve);
 server.on('error',e=>{
  console.error(e.code==='EADDRINUSE'?'Cổng 8787 đang được sử dụng. Hãy đóng cửa sổ LAN cũ rồi thử lại.':'Không thể mở máy chủ LAN.');
  process.exitCode=1
 });
 server.listen(port,'0.0.0.0',()=>{
  const url=ip=>'http://'+ip+':'+port+'/Overpacked.html?lan=1';
  console.log('\nOVERPACKED · Chơi cùng mạng Wi-Fi');
  console.log('Máy này mở '+url('127.0.0.1'));
  for(const addresses of Object.values(networkInterfaces()))for(const a of addresses||[])
   if(!a.internal&&a.family==='IPv4')console.log('Máy thứ hai mở '+url(a.address));
  console.log('Một máy tạo phòng, máy còn lại nhập mã 6 ký tự.');
  console.log('Chỉ dùng trong mạng tin cậy. Giữ cửa sổ này mở khi chơi. Nhấn Ctrl+C để dừng.\n')
 })
}
