import {build} from 'esbuild';import {chromium} from 'playwright-core';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
const dir=fileURLToPath(new URL('./',import.meta.url));
const {outputFiles}=await build({stdin:{contents:`
import * as T from 'three';import {crew,makeCharacter,material,flatten} from './rig.mjs';import {pose} from './motion.mjs';import {prop,shadow,lights} from './scene.mjs';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1920,854);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
document.body.style.margin='0';document.body.appendChild(renderer.domElement);
const scene=new T.Scene(),cam=new T.OrthographicCamera(-5.65,5.65,2.866,-2.16,.02,60);
const light=lights(scene);light.shadow.mapSize.set(2048,2048);light.intensity=1.88;
cam.position.set(0,8.5,17);cam.lookAt(0,1.10,0);
const mat=new T.MeshStandardMaterial({color:0x80cfc7});const floor=new T.Mesh(new T.PlaneGeometry(42,42),mat);floor.rotation.x=-Math.PI/2;floor.position.y=-.027;scene.add(floor);floor.receiveShadow=true;
function line(x,z,w,d,c,a=0){const m=new T.Mesh(new T.BoxGeometry(w,.008,d),new T.MeshStandardMaterial({color:c}));m.position.set(x,-.02,z);m.rotation.y=a;scene.add(m);m.receiveShadow=true}
for(let j=-7;j<=7;j++){line(j*1.25,0,.012,18,0x9fd8ce);line(0,j*1.25,19,.012,0x9fd8ce)}
for(let i of [-1,1]){line(0,i*1.39,18,.049,0xe1f2d7);for(let j=-11;j<=11;j++){line(j*.39,i*1.55,.23,.10,0xfdf6ce,.34*i)}}
function add(id,x,z,a=0,s=1,y=-.018){const p=prop(id);p.position.set(x,y,z);p.rotation.y=a;p.scale.setScalar(s);scene.add(p)}
add('pallet',-3.86,-2.18,.25,1.18);add('crate',-3.43,-2.04,.21,1.18,.275);add('box',-4.13,-2.3,.1,.93,.28);add('box',-3.45,-2.02,-.12,1.07,.964);add('plant',5.17,-2.15,.7,1.12);add('radio',4.98,-1.49,-.28,.97);add('cone',-5.05,.79,.31,.97);add('box',5.048,.875,.29,1.21);add('box',4.36,1.77,.19,.87);add('cone',-3.57,1.88,.2,1.11);
const chars=[['fox','idle',.34,.4],['bunny','wave',.3,.17],['ppa','hold',.21,.12],['tbv','idle',.47,-.13],['bear','wave',.2,-.18],['bot','dance',.29,-.28]];
for(let i=0;i<6;i++){
 const [id,anim,u,ry]=chars[i],a=makeCharacter(id),x=(i-2.5)*1.69,z=i===2||i===3?.46:i===1||i===4?-.13:-.63;
 a.rig.position.set(x,0,z);a.rig.rotation.y=ry;pose(a.B,anim,u);scene.add(a.rig);const sh=shadow();sh.position.x=x;sh.position.z=z;scene.add(sh);
 if(i===2){let x1=new T.Vector3(),x2=x1.clone();a.B.Hand_L.getWorldPosition(x1);a.B.Hand_R.getWorldPosition(x2);x1.lerp(x2,.5);add('box',x1.x,x1.z+.078,ry,1,x1.y-.257)}
}
renderer.render(scene,cam);`,resolveDir:dir},bundle:true,write:false});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1920,height:854}});
 p.on('pageerror',e=>console.log(e.message.slice(0,170)));
 await p.addScriptTag({content:outputFiles[0].text});
 await p.evaluate(async logo=>{
   const title=new Image();
   title.src=logo;title.alt='Overpacked';
   title.style.cssText='position:absolute;top:15px;width:655px;left:50%;transform:translateX(-50%);filter:drop-shadow(0 5px 0 #22607142)';
   document.body.appendChild(title);await title.decode()
 },'data:image/svg+xml;base64,'+fs.readFileSync(dir+'logo.svg').toString('base64'));
 await p.screenshot({path:process.argv[2]||dir+'Overpacked-Nhan-Vat.png'});
}finally{await browser.close()}
