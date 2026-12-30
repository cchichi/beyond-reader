// Device-only storage. The reading key is non-exportable and independent of the book salt.
const deviceDB=new Promise((resolve,reject)=>{
 const req=indexedDB.open('beyond-reader-v1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('device')
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
})
async function device(name,value){
 const db=await deviceDB
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('device',value===undefined?'readonly':'readwrite')
  const store=tx.objectStore('device')
  const req=value===undefined?store.get(name):value===null?store.delete(name):store.put(value,name)
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
async function sealLocal(text){
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(text))
 return {key,iv,data}
}
async function readLocal({key,iv,data}){
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},key,data))
}
async function localNotes(){
 const db=await deviceDB
 const entries=await new Promise((resolve,reject)=>{
  const tx=db.transaction('device','readonly')
  const req=tx.objectStore('device').getAll(IDBKeyRange.bound('note:','note;'))
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 return Promise.all(entries.map(async entry=>JSON.parse(await readLocal(entry))))
}

const releaseStamp=new URL(document.currentScript.src).search
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js'+releaseStamp)
const form=document.querySelector('form'),msg=document.querySelector('#msg')
let rememberNowOnDevice
const pass=form.querySelector('input'),remember=document.querySelector('#remember')
form.onsubmit=event=>{event.preventDefault();openBook()}
async function openBook(stored){
 if(form.querySelector('button').disabled)return
 form.querySelector('button').disabled=true
 msg.textContent='正在打开…'
 try{
 const response=await fetch('./volume.bin'+releaseStamp)
 if(!response.ok)throw Error('download')
 const bytes=new Uint8Array(await response.arrayBuffer())
 const seed=stored||await crypto.subtle.importKey('raw',new TextEncoder().encode(form.querySelector('input').value.trim()),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:bytes.slice(0,16)},seed,{name:'AES-GCM',length:256},false,['decrypt'])
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(16,28)},key,bytes.slice(28))
 const {body,book,photos,rain,cover,app:appCode}=JSON.parse(new TextDecoder().decode(plain))
 const coverURL=URL.createObjectURL(new Blob([Uint8Array.from(atob(cover),x=>x.charCodeAt(0))],{type:'image/jpeg'}))
 // Decode long clips in bounded pieces, including on older mobile browsers.
 const chunks=[]
 for(let i=0;i<rain.length;i+=262144){
  const part=atob(rain.slice(i,i+262144)),buf=new Uint8Array(part.length)
  for(let j=0;j<part.length;j++)buf[j]=part.charCodeAt(j)
  chunks.push(buf)
 }
 const videoURL=URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}))
 const urls=photos.map(data=>URL.createObjectURL(new Blob([Uint8Array.from(atob(data),x=>x.charCodeAt(0))],{type:'image/jpeg'})))
 rememberNowOnDevice=()=>device('reading',seed)
 if(!stored&&remember.checked){
  try{await device('reading',seed)}catch{alert('此浏览器无法保存口令，本次仍可阅读。')}
 }
 form.reset()
 document.body.innerHTML=body
 const style=document.createElement('style')
 style.textContent='.hero{background-image:linear-gradient(90deg,var(--paper) 2%,transparent 65%),linear-gradient(0deg,var(--paper),transparent 18%),url('+urls[0]+')}@media(max-width:760px){.hero{background-image:linear-gradient(0deg,var(--paper) 34%,transparent 58%),url('+urls[0]+')}}'
 document.head.append(style)
 const content=document.createElement('script')
 content.textContent=book.replace(/(\d+)\.jpg/g,(name,i)=>urls[i]||name)+';const urls='+JSON.stringify(urls)+';const rainURL='+JSON.stringify(videoURL)+';const rainCover='+JSON.stringify(coverURL)
 document.body.append(content)
 const app=document.createElement('script');app.textContent=appCode;document.body.append(app)
 }catch(err){
 if(stored&&err.name==='OperationError')await device('reading',null).catch(()=>{})
 msg.textContent=stored&&err.name==='OperationError'?'请重新输入阅读口令':err.name==='OperationError'?'口令有误或文件已损坏':'下载失败，请联网后重试'
 form.querySelector('button').disabled=false
 }
}

device('reading').then(seed=>{if(seed&&!pass.value&&form.isConnected)openBook(seed)}).catch(()=>{})
