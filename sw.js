const CACHE='fittrack-v2-phase4-1-programs-1-sets3-1-phase6-1-release-2.0.0';
const MEDIA_CACHE='fittrack-exercise-media-v1';
const FILES=['./','./index.html','./style.css','./app.js','./data.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const MAX_MEDIA_BYTES=4*1024*1024,MAX_MEDIA_ENTRIES=20;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fittrack-')&&k!==CACHE&&k!==MEDIA_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Media is optional and never part of mandatory installation. This route is ready
// for reviewed local assets, loaded only on user request.
async function optionalMedia(request){
  try{
    const cache=await caches.open(MEDIA_CACHE),hit=await cache.match(request);if(hit)return hit;
    const response=await fetch(request),bytes=Number(response.headers.get('content-length'));
    if(response.ok&&response.status===200&&bytes>0&&bytes<=MAX_MEDIA_BYTES){
      try{await cache.put(request,response.clone());const keys=await cache.keys();for(const old of keys.slice(0,Math.max(0,keys.length-MAX_MEDIA_ENTRIES)))await cache.delete(old)}catch{}
    }
    return response;
  }catch{return fetch(request).catch(()=>Response.error())}
}
async function mediaRange(request){
 try{
  const cached=await caches.match(request);
  if(cached&&cached.status===200){
   const body=await cached.arrayBuffer(),size=body.byteLength,match=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range'));
   if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
   const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2])),end=match[1]?(match[2]?Math.min(Number(match[2]),size-1):size-1):size-1;
   if(start>=size||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
   return new Response(body.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('content-type')||'video/mp4','Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${size}`,'Accept-Ranges':'bytes'}});
  }
 }catch{}
 return fetch(request).catch(()=>Response.error());
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);if(url.origin!==self.location.origin)return;
  const mediaRoot=new URL('./assets/exercises/',self.location.href).pathname;
  if(url.pathname.startsWith(mediaRoot)){
    // Range responses must not be cached as complete video files.
    e.respondWith(e.request.headers.has('range')?mediaRange(e.request):optionalMedia(e.request));return;
  }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{
    if(res.ok){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{}))}
    return res;
  }).catch(()=>e.request.mode==='navigate'?caches.match('./index.html'):Response.error())));
});
