// Start lan.mjs next to the bundled game, then run with Node and playwright-core.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium} from 'playwright-core';

const address=process.argv[2]||'http://127.0.0.1:8787/Overpacked.html?lan=1';
const url=new URL(address);
assert.ok(url.searchParams.has('lan'),'This test requires a LAN game URL');
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
 .find(file=>file&&existsSync(file));
const browser=await chromium.launch({executablePath,headless:true,args:[
 '--enable-unsafe-swiftshader','--disable-background-timer-throttling',
 '--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'
]});
const faults=[],pages=[];
let phase='boot';
async function player(i){
 const ctx=await browser.newContext({viewport:{width:1080,height:680},deviceScaleFactor:1});
 const p=await ctx.newPage();pages.push(p);p.setDefaultTimeout(22000);
 const issue=m=>faults.push('P'+i+' '+String(m).slice(0,150));
 p.on('pageerror',e=>issue(e.message));
 p.on('console',m=>{if(m.type()==='error'&&!m.location().url?.endsWith('favicon.ico'))issue(m.text())});
 p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))issue(r.status()+' '+r.url())});
 p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==url.origin)issue('Unexpected LAN request '+r.url())});
 await p.goto(url.href,{waitUntil:'domcontentloaded'});
 await p.locator('#skipIntro:visible, #goNow:visible').first().waitFor();
 if(await p.isVisible('#skipIntro'))await p.click('#skipIntro');
 await p.click('#goNow');await p.locator('#roomHome').waitFor();
 await p.locator('#loadArea').waitFor({state:'hidden'});
 return p
}
const hud=p=>p.evaluate(()=>{
 const text=s=>document.querySelector(s)?.textContent.trim();
 return {name:text('#headName'),count:text('#countGoods'),timer:text('#timer'),
  action:text('[data-act=grab] span'),hint:text('#tips')?.slice(0,100),
  modal:text('dialog[open]')?.slice(0,120)}
});
const waitHeld=(p,value)=>p.waitForFunction(v=>{
 const label=document.querySelector('[data-act=grab] span')?.textContent.trim();
 return !!label&&label.startsWith('Đặt')===v
},value);
const pauseBoth=async(p,q)=>{
 await p.locator('#pauseGame').click();
 await Promise.all([p,q].map(page=>page.locator('#resume').waitFor()));
 const before=await Promise.all([p,q].map(page=>page.textContent('#timer')));
 await p.waitForTimeout(1150);
 assert.deepEqual(await Promise.all([p,q].map(page=>page.textContent('#timer'))),before,'Clock advanced while paused');
 await p.locator('#resume').click();
 await Promise.all([p,q].map(page=>page.locator('#resume').waitFor({state:'hidden'})))
};
try{
 const [host,guest]=await Promise.all([player(1),player(2)]);
 phase='create LAN room';
 await host.click('#roomHome');await host.selectOption('#selectHouse','-2');await host.click('#createRoom');
 await host.waitForFunction(()=>/^[A-Z0-9]{6}$/.test(document.querySelector('#roomCode')?.textContent.trim()||''));
 const code=(await host.textContent('#roomCode')).trim();
 phase='join LAN room';
 await guest.click('#roomHome');await guest.fill('#joinCode',code);await guest.click('#joinRoom');
 phase='shared drive to house 01';
 await Promise.all([host,guest].map(p=>p.locator('#district').waitFor()));
 await host.locator('#pins button[data-house="1"]').waitFor();
 await host.keyboard.down('w');
 try{await host.locator('#depart').waitFor()}finally{await host.keyboard.up('w')}
 await guest.locator('#sheet[open] h2').waitFor();
 for(const p of [host,guest])assert.match(await p.textContent('#sheet h2'),/Nhà 01/);
 assert(!await guest.isVisible('#depart'),'Only the host can start the house');
 await host.click('#depart');
 phase='load a shared house';
 await Promise.all([host,guest].map(async(p,i)=>{
  await p.locator('#pauseGame').waitFor();
  await p.waitForFunction(n=>{
   const name=document.querySelector('#headName')?.textContent||'';
   const count=document.querySelector('#countGoods')?.textContent||'';
   return name.includes('P'+n)&&/0\s*\/\s*7/.test(count)
  },i+1)
 }));
 const initial=await Promise.all([host,guest].map(hud));
 console.log('Connected',initial.map(h=>h.name+' '+h.count));
 phase='host lifts and drops the first box';
 await host.keyboard.press('e');await waitHeld(host,true);
 // P2 can hug the carrier at spawn. A second tap releases the hug.
 await guest.keyboard.press('e');await guest.waitForFunction(()=>document.querySelector('[data-act=grab]').getAttribute('aria-pressed')==='true');
 await guest.keyboard.press('e');await guest.waitForFunction(()=>document.querySelector('[data-act=grab]').getAttribute('aria-pressed')==='false');
 await waitHeld(host,true);
 await host.keyboard.press('e');await waitHeld(host,false);
 phase='guest picks up the released box';
 // Walk towards the parcel. At the end of a hug the teammate is nearer.
 await guest.waitForTimeout(550);
 if((await hud(guest)).action==='Ôm'){
   await guest.keyboard.down('d');
   await guest.waitForFunction(()=>document.querySelector('[data-act=grab] span').textContent==='Nắm');
   await guest.keyboard.up('d')
 }
 await guest.keyboard.press('e');await waitHeld(guest,true);
 await waitHeld(host,false);
 await guest.keyboard.press('q');
 await guest.keyboard.press('e');await waitHeld(guest,false);
 await guest.keyboard.down('d');await guest.waitForTimeout(360);await guest.keyboard.up('d');
 await guest.keyboard.press('Space');
 await Promise.all([host,guest].map((p,i)=>p.waitForFunction(old=>{
  const value=document.querySelector('#timer')?.textContent.trim();
  return !!value&&value!==old
 },initial[i].timer)));
 console.log('Verified two-way pickup ownership and active clocks');
 phase='host pauses and resumes';await pauseBoth(host,guest);
 phase='guest pauses and resumes';await pauseBoth(guest,host);
 console.log('Verified synchronized pause and resume');
 phase='leave room';
 await guest.click('#pauseGame');await guest.locator('#leaveRoom').click();
 await guest.locator('#resume').waitFor({state:'hidden'});
 await host.locator('#resume').waitFor({state:'hidden'});
 assert.deepEqual(faults,[]);
 console.log('LAN gameplay passed in two Chromium contexts')
}catch(error){
 console.error(phase,String(error.stack||error).slice(0,300));
 for(const page of pages)if(!page.isClosed())console.error(await hud(page).catch(()=>null));
 if(faults.length)console.error(faults.slice(0,4));
 process.exitCode=1
}finally{await browser.close()}
