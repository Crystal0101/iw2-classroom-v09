// Scope strictly limited to this classroom. Never intercept MP4, Range, version checks or other repositories.
const root = self.registration.scope
const namespace = 'iw2-classroom-v20'
const workerRoot = new URL('./',self.location.href).href
const safe = root===workerRoot && new URL(root).pathname==='/iw2-classroom-v09/'
const paths = new Set([root+'v20/model.js',root+'v20/whole.webp',root+'v20/tour.webp'])
async function remember(request,response){
 if(response.status!==200||response.redirected||response.type!=='basic')return
 const name=typeof request==='string'?request:request.url
 if(name===root){
  if(!response.headers.get('content-type')?.includes('text/html'))return
  const html=await response.clone().text()
  if(!html.includes('const local = 20;')||!html.includes('v20/model.js'))return
 }
 const c=await caches.open(namespace)
 await c.put(name,response)
}
self.addEventListener('install',e=>{
 if(safe)e.waitUntil(fetch(root,{cache:'force-cache',credentials:'omit'}).then(r=>remember(root,r)).catch(()=>{}))
})
self.addEventListener('activate',e=>{if(safe)e.waitUntil(self.clients.claim())})
self.addEventListener('fetch',e=>{
 const req=e.request,url=req.url
 if(!safe||req.method!=='GET'||req.headers.has('range')||req.cache==='reload'||req.cache==='no-store')return
 const home=req.mode==='navigate'&&url===root
 if(!home&&!paths.has(url))return
 let save=Promise.resolve()
 const run=(async()=>{
  const hit=await caches.match(url,{cacheName:namespace}).catch(()=>null)
  // Never retain an old entry point indefinitely. Every HTML visit also checks latest.json.
  if(hit&&(!home||Date.now()-Date.parse(hit.headers.get('date'))<86400000))return hit
  try{
   const fresh=await fetch(req)
   if(!fresh.ok&&hit&&fresh.status>=500)return hit
   save=remember(req,fresh.clone()).catch(()=>{})
   return fresh
  }catch(err){if(hit)return hit;throw err}
 })()
 e.respondWith(run)
 e.waitUntil(run.then(()=>save,()=>{}))
})
