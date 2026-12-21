// Resolved by build.mjs for this release. Only game assets enter this cache.
// Do not cache room codes, signalling messages or third-party responses.
const root = new URL(self.registration.scope);
const prefix = 'overpacked:' + root.pathname + ':';
const revision = 'dc3835b34ee4', bundle = '599edf69adaf';
const cacheName = prefix + revision;
const files = ["manifest.webmanifest","assets/district.js","assets/apple-touch-icon.png","assets/icon-192.png","assets/icon-512.png","assets/icon-maskable.png","assets/tour.js","assets/monkeys.mp3","levels/01.js","levels/02.js","levels/03.js","levels/04.js","levels/05.js","levels/06.js","levels/07.js","levels/08.js","levels/09.js","levels/10.js"];
const script = 'assets/overpacked.js?v=' + bundle;
const at = file => new URL(file,root).href;
const listed = new Set(files.map(at));
const page = at('./');
const audio = at('assets/monkeys.mp3');
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  // Warm a complete, matched set before replacing any installed release.
  const paths = [page,at(script),...listed];
  await Promise.all(paths.map(async url => {
    const src = new URL(url);
    src.searchParams.set('build',revision);
    const response = await fetch(src,{cache:'reload',credentials:'omit'});
    if (!response.ok || response.status!==200) throw new Error('Offline cache incomplete '+src.pathname);
    if (url===page && !(await response.clone().text()).includes(script))
      throw new Error('Page and build differ');
    await cache.put(url,response);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys())
    if (name.startsWith(prefix) && name!==cacheName) await caches.delete(name);
  await self.clients.claim();
})()));

// Safari frequently probes the first two bytes before it requests audio.
async function serveAudio(response,range) {
  const data=await response.arrayBuffer(),n=data.byteLength;
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  const start=match?.[1]?Number(match[1]):Math.max(0,n-Number(match?.[2]));
  const end=match?.[1]&&match[2]?Math.min(n-1,Number(match[2])):n-1;
  if(!match||start>end||start>=n) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(data.slice(start,end+1),{status:206,headers:{
    'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),
    'Content-Range':'bytes '+start+'-'+end+'/'+n,'Accept-Ranges':'bytes'
  }});
}
self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='GET')return;
  const url=new URL(r.url);
  if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname)||url.searchParams.has('lan'))return;
  const clean=url.origin+url.pathname;
  const home=r.mode==='navigate' && [page,at('index.html'),at('Overpacked.html')].includes(clean);
  const js=clean===at('assets/overpacked.js');
  const key=home?page:js?at(script):clean;
  if(!home&&!js&&!listed.has(clean))return;
  event.respondWith((async()=>{
    // Refresh the entry page online, keep the last full release offline.
    if(home||js&&url.searchParams.has('v')&&url.searchParams.get('v')!==bundle){
      try{const fresh=await fetch(r);if(fresh.ok)return fresh}catch{}
    }
    const cache=await caches.open(cacheName);
    const hit=await cache.match(key);
    if(!hit)return fetch(r);
    const range=r.headers.get('Range');
    return key===audio&&range?serveAudio(hit,range):hit;
  })());
});

