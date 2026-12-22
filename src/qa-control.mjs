// node qa-control.mjs [Overpacked.html path or URL] [keyboard|touch]
// A fresh Chromium profile per input type. Test the shipped UI without
// hooking into the game, reading internal state or altering saved data.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const address=process.argv[2]||new URL('../../outputs/Overpacked.html',import.meta.url).href;
const url=/^(https?|file):/i.test(address)?address:pathToFileURL(address).href;
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium',
 '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f=>f&&existsSync(f));
const browser=await chromium.launch({executablePath,headless:true,args:['--enable-unsafe-swiftshader']});
const selectors=['#modeGrab','#modeThrow','#modeTurn'];
const toggle=['toggle','toggle','toggle'],mixed=['toggle','hold','hold'],hold=['hold','hold','hold'];
const keys={grab:'e',turn:'q',context:'f'};
let step;

async function run(kind){
 const phone=kind==='touch';
 const ctx=await browser.newContext({viewport:phone?{width:844,height:390}:{width:1100,height:685},
  deviceScaleFactor:1,isMobile:phone,hasTouch:phone});
 const page=await ctx.newPage(),errors=[];
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
 const press=sel=>phone?page.tap(sel):page.click(sel);
 const modeValues=()=>Promise.all(selectors.map(s=>page.inputValue(s)));
 async function settings(expected,next=expected,home=false){
  await press(home?'#settingsHome':'#prefs');
  assert.deepEqual(await modeValues(),expected,'Unexpected saved control modes');
  for(const [i,s] of selectors.entries()){
   assert.deepEqual((await page.locator(s+' option').evaluateAll(os=>os.map(o=>o.value))).sort(),['hold','toggle']);
   if(next[i]!==expected[i])await page.selectOption(s,next[i]);
  }
  assert.deepEqual(await modeValues(),next);
  await press('#backPref');
 }
 const session=phone?await ctx.newCDPSession(page):null,fingers=new Map();
 const button=a=>'[data-act='+a+']';
 async function down(a){
  if(!phone)return page.keyboard.down(keys[a]);
  const rect=await page.locator(button(a)).boundingBox();
  assert.ok(rect,'Hidden touch control '+a);
  fingers.set(a,{x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:Object.keys(keys).indexOf(a)+1});
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...fingers.values()]});
 }
 async function up(a){
  if(!phone)return page.keyboard.up(keys[a]);
  const point=fingers.get(a);fingers.delete(a);
  // Lift just the second finger while the grab button stays held.
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:fingers.size?[point]:[]});
 }
 const tap=a=>phone?page.tap(button(a)):page.keyboard.press(keys[a]);
 async function check(grab=false,turn=false,context=false){
  const wanted=[grab,turn,context].map(String);
  await page.waitForFunction(values=>['grab','turn','context'].every((k,i)=>
   document.querySelector('[data-act='+k+']')?.getAttribute('aria-pressed')===values[i]),wanted);
  // A momentary true before keyup would otherwise be enough to pass a toggle.
  await page.waitForTimeout(160);
  const actual=await Promise.all(['grab','turn','context'].map(k=>page.getAttribute(button(k),'aria-pressed')));
  assert.deepEqual(actual,wanted,'Control changed unexpectedly after input');
 }
 async function practice(){
  await press('#learn');await press('#train');
  await page.locator('#pauseGame').waitFor();await page.locator('#tips').waitFor();
  await check()
 }
 async function home(){
  await page.locator('#skipIntro:visible, #goNow:visible').first().waitFor();
  if(await page.isVisible('#skipIntro'))await press('#skipIntro');
  await page.locator('#loadArea').waitFor({state:'hidden'});
  await page.locator('#goNow').waitFor();
 }
 async function campaign(){
  await press('#goNow');await press('#soloBtn');
  await page.locator('#district').waitFor();
  await page.locator('#pins button[data-house="1"]').waitFor();
  assert(!await page.isVisible('#depart'));
  if(phone){
   await page.locator('#driveStick').waitFor();
   await press('#pins button[data-house="1"]');
  }else await page.keyboard.down('w');
  try{await page.locator('#depart').waitFor()}finally{if(!phone)await page.keyboard.up('w')}
  assert.match(await page.textContent('#sheet h2'),/Nhà 01/);
  await press('#depart');await page.locator('#pauseGame').waitFor();
  await page.locator('#tips').waitFor();
  assert.match(await page.textContent('#countGoods'),/0\s*\/\s*6/);
  await check();
 }
 try{
  step='home defaults';await page.goto(url,{waitUntil:'domcontentloaded'});
  await home();await settings(toggle,toggle,true);
  step='drive to first house';await campaign();
  step='grab toggle';await tap('grab');await check(true);await tap('grab');await check();
  await tap('grab');await check(true);
  step='turn toggle';await tap('turn');await check(true,true);await tap('turn');await check(true);
  step='instant throw on keydown';await down('context');await check();await up('context');await check();
  console.log(kind,'default E / Q toggles and instant F throw OK');

  // Keep E latched so each hold can be tested independently with one finger.
  step='change independent controls from pause';await press('#pauseGame');await settings(toggle,mixed);
  await press('#retry');await page.locator('#tripIntro').waitFor({state:'hidden'});await page.locator('#loadArea').waitFor({state:'hidden'});await page.locator('#resume').waitFor({state:'hidden'});await check();
  step='grab still toggles';await tap('grab');await check(true);
  step='turn hold';await down('turn');await check(true,true);await up('turn');await check(true);
  step='throw hold';await down('context');await check(true,false,true);await up('context');await check();
  console.log(kind,'independent Q / F holds and releases OK');

  step='save all holds';await press('#pauseGame');await settings(mixed,hold);
  await page.reload({waitUntil:'domcontentloaded'});await home();
  step='preference persistence';await settings(hold,hold,true);await practice();
  step='grab hold';await down('grab');await check(true);await up('grab');await check();
  step='simultaneous '+kind+' holds';await down('grab');await check(true);
  await down('turn');await check(true,true);await up('turn');await check(true);
  await down('context');await check(true,false,true);await up('context');await check();
  await up('grab');await check();
  assert.deepEqual(errors,[]);console.log(kind,'saved settings, E hold/release and simultaneous inputs OK');
 }catch(e){
  const state=await page.locator('[data-act]').evaluateAll(bs=>bs.map(b=>[b.dataset.act,b.getAttribute('aria-pressed')])).catch(()=>null);
  console.error(kind,step,JSON.stringify({state,errors}).slice(0,340),e.message.slice(0,270));
  process.exitCode=1;
 }finally{await ctx.close()}
}
try{
 for(const kind of process.argv[3]?[process.argv[3]]:['keyboard','touch']){
  assert.ok(['touch','keyboard'].includes(kind));await run(kind)
 }
}finally{await browser.close()}
