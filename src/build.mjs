import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('./',import.meta.url)),req=createRequire(import.meta.url);
const dir=path.dirname(req.resolve('@fontsource/be-vietnam-pro/700.css'));
const css=[400,600,700,800].map(w=>fs.readFileSync(path.join(dir,w+'.css'),'utf8').split('/*').filter(x=>x.includes('-latin-')||x.includes('-vietnamese-')).filter(x=>!x.includes('-latin-ext-')).map(x=>('/*'+x).replace(/src: url\(([^)]+\.woff2)\)[^;]*;/,'src: url(data:font/woff2;base64,'+fs.readFileSync(path.join(dir,'files','be-vietnam-pro-'+(x.includes('-vietnamese-')?'vietnamese':'latin')+'-'+w+'-normal.woff2')).toString('base64')+') format("woff2");')).join('\n')).join('\n');
const r=await build({entryPoints:[root+'main.mjs'],loader:{'.png':'dataurl'},write:false,bundle:true,minify:true,target:'es2020',legalComments:'inline',charset:'utf8'});
const license=['three','fflate','lucide','@fontsource/be-vietnam-pro','peerjs','@msgpack/msgpack','eventemitter3','peerjs-js-binarypack','sdp','webrtc-adapter'].map(p=>{let d=path.dirname(req.resolve(p==='@fontsource/be-vietnam-pro'?p+'/700.css':p));const notice=p==='webrtc-adapter'?'LICENSE.md':'LICENSE';while(!fs.existsSync(path.join(d,notice))&&path.dirname(d)!==d)d=path.dirname(d);return p+'\n'+fs.readFileSync(path.join(d,notice),'utf8')}).join('\n');
const template=fs.readFileSync(root+'app.html','utf8')
 .replace('%%TRIP%%',()=> 'data:audio/mpeg;base64,'+fs.readFileSync(root+'trip.mp3').toString('base64'))
 .replace('%%ENGINE%%',()=> 'data:audio/mpeg;base64,'+fs.readFileSync(root+'ignition.mp3').toString('base64'))
 .replace('%%ICON%%',()=> 'data:image/svg+xml;base64,'+fs.readFileSync(root+'icon.svg').toString('base64'));
const studioCSS=fs.readFileSync(root+'studio-credit.css','utf8').replace('%%PIXEL%%',()=> 'data:font/woff2;base64,'+fs.readFileSync(root+'studio-credit.woff2').toString('base64'));
const studioLicense=fs.readFileSync(root+'StudioPixel-OFL.txt','utf8');
const html=template.replace('%%LOGO%%',()=> 'data:image/svg+xml;base64,'+fs.readFileSync(root+'logo.svg').toString('base64')).replace('%%CAMPAIGN%%',()=>fs.readFileSync(root+'campaign.css','utf8')+'\n'+fs.readFileSync(root+'town.css','utf8')+'\n'+studioCSS).replace('%%FONTS%%',()=>css).replace('</body>',()=>'<script type="text/plain" id="notices">'+license+'\nStudio Credit Pixel — Present subset\n'+studioLicense+'</script></body>');
// Only the orientation prompt and page metadata are sent on first portrait
// load. The stylesheet, fonts, artwork, sounds and app arrive together later.
const split=html.indexOf('<link rel="icon"'),headEnd=html.indexOf('</head>');
const bodyStart=html.indexOf('>',html.indexOf('<body '))+1;
const body=html.slice(bodyStart,html.indexOf('</body>'));
const skin=html.slice(split,headEnd);
if(split<0||headEnd<split||bodyStart<=0||body.includes('%%'))throw Error('Invalid shell template');
const boot=html.slice(0,split)+fs.readFileSync(root+'boot.html','utf8');
const source='document.getElementById("boot")?.remove();document.body.dataset.mode="yard";'+
 'document.head.insertAdjacentHTML("beforeend",'+JSON.stringify(skin)+');'+
 'document.body.insertAdjacentHTML("beforeend",'+JSON.stringify(body)+');\n'+r.outputFiles[0].text;
// The same compressed release opens from file: without a server or fetch.
const bytes=gzipSync(source,{level:9});
if(gunzipSync(bytes).toString('utf8')!==source)throw Error('Incomplete bundle');
const loader=await build({stdin:{resolveDir:root,contents:`
 import {gunzipSync} from 'fflate';
 const raw=atob("${bytes.toString('base64')}");
 const data=new Uint8Array(raw.length);
 for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(i);
 const script=document.createElement('script');
 script.textContent=new TextDecoder().decode(gunzipSync(data));
 document.head.append(script);
 script.remove();
 document.currentScript?.remove();
`},write:false,bundle:true,minify:true,target:'es2020'});
const game=loader.outputFiles[0].text;
const output=path.resolve(process.argv[2]||root+'Overpacked.html');const folder=path.dirname(output);
fs.mkdirSync(path.join(folder,'assets'),{recursive:true});
fs.mkdirSync(path.join(folder,'levels'),{recursive:true});
const map=await build({entryPoints:[root+'district.mjs'],write:false,bundle:true,minify:true,target:'es2020',charset:'utf8'});
fs.writeFileSync(path.join(folder,'assets','district.js'),map.outputFiles[0].text);
fs.writeFileSync(path.join(folder,'assets','overpacked.js'),game);
fs.copyFileSync(root+'tour.js',path.join(folder,'assets','tour.js'));
const musicSrc=[root+'monkeys.m4a',path.resolve(root,'../assets/monkeys.m4a')].find(p=>fs.existsSync(p));
if(!musicSrc)throw Error('Missing stereo AAC recording');
const musicDest=path.join(folder,'assets','monkeys.m4a');
if(path.resolve(musicSrc)!==path.resolve(musicDest))fs.copyFileSync(musicSrc,musicDest);
for(const entry of JSON.parse(fs.readFileSync(root+'index-levels.json','utf8'))){
 const file=String(entry.id).padStart(2,'0')+'.js';
 const dst=path.join(folder,'levels',file);
 if(path.resolve(dst)!==path.resolve(root+'levels/'+file))fs.copyFileSync(root+'levels/'+file,dst);
}
const hash=data=>createHash('sha256').update(data).digest('hex').slice(0,12);
const bundle=hash(game);
const page=boot.replace('./assets/overpacked.js"','./assets/overpacked.js?v='+bundle+'"');
fs.writeFileSync(output,page);
for(const file of ['apple-touch-icon','icon-192','icon-512','icon-maskable'])
 fs.copyFileSync(root+'pwa/'+file+'.png',path.join(folder,'assets',file+'.png'));
fs.copyFileSync(root+'pwa/manifest.webmanifest',path.join(folder,'manifest.webmanifest'));
const files=['manifest.webmanifest','assets/district.js',...['apple-touch-icon','icon-192','icon-512','icon-maskable'].map(name=>'assets/'+name+'.png'),
 'assets/tour.js','assets/monkeys.m4a',...Array.from({length:10},(_,i)=>'levels/'+String(i+1).padStart(2,'0')+'.js')];
const sw=fs.readFileSync(root+'pwa/service-worker.js','utf8');
const revision=hash([hash(page),hash(sw),...files.map(file=>hash(fs.readFileSync(path.join(folder,file))))].join('.'));
fs.writeFileSync(path.join(folder,'sw.js'),sw.replace('__REVISION__',revision).replace('__BUNDLE__',bundle).replace('[/*__ASSETS__*/]',JSON.stringify(files)));
console.log(output,Buffer.byteLength(page),Buffer.byteLength(game))

for(const name of ['lan.mjs','Choi-LAN.cmd']){
 const src=path.join(root,name),dst=path.join(folder,name);
 if(src!==dst)fs.copyFileSync(src,dst)
}
