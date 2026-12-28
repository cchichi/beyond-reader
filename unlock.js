if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
const form=document.querySelector('form'),msg=document.querySelector('#msg')
form.onsubmit=async event=>{
 event.preventDefault()
 form.querySelector('button').disabled=true
 msg.textContent='正在打开…'
 try{
 const response=await fetch('./volume.bin')
 if(!response.ok)throw Error('download')
 const bytes=new Uint8Array(await response.arrayBuffer())
 const seed=await crypto.subtle.importKey('raw',new TextEncoder().encode(form.querySelector('input').value.trim()),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:bytes.slice(0,16)},seed,{name:'AES-GCM',length:256},false,['decrypt'])
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(16,28)},key,bytes.slice(28))
 const {body,book,photos,app:appCode}=JSON.parse(new TextDecoder().decode(plain))
 const urls=photos.map(data=>URL.createObjectURL(new Blob([Uint8Array.from(atob(data),x=>x.charCodeAt(0))],{type:'image/jpeg'})))
 form.reset()
 document.body.innerHTML=body
 const style=document.createElement('style')
 style.textContent='.hero{background-image:linear-gradient(90deg,var(--paper) 2%,transparent 65%),linear-gradient(0deg,var(--paper),transparent 18%),url('+urls[0]+')}@media(max-width:760px){.hero{background-image:linear-gradient(0deg,var(--paper) 34%,transparent 58%),url('+urls[0]+')}}'
 document.head.append(style)
 const content=document.createElement('script')
 content.textContent=book.replace(/([0-3])\.jpg/g,(_,i)=>urls[i])+';const urls='+JSON.stringify(urls)
 document.body.append(content)
 const app=document.createElement('script');app.textContent=appCode;document.body.append(app)
 }catch(err){
 msg.textContent=err.name==='OperationError'?'口令有误或文件已损坏':'下载失败，请联网后重试'
 form.querySelector('button').disabled=false
 }
}
