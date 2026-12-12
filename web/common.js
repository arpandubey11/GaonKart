async function rpc(fn,args){
  let r;try{r=await fetch(SB+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(args||{})})}
  catch(e){throw new Error('No internet. Try again')}
  const t=await r.text(),d=t?JSON.parse(t):null;
  if(!r.ok)throw new Error((d&&d.message)||'Something went wrong');
  return d;
}
const $=id=>document.getElementById(id);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const form={};
document.addEventListener('input',e=>{if(e.target.id&&e.target.type!=='file'&&e.target.type!=='checkbox')form[e.target.id]=e.target.value});
const val=id=>String(form[id]??'').trim();
const inp=(id,ph,type,extra)=>`<input id="${id}" placeholder="${ph}" aria-label="${ph}" type="${type||'text'}" value="${esc(form[id])}" ${extra||''}>`;
const btn=(label,act,arg,cls)=>`<button class="${cls||''}" data-a="${act}" data-v="${esc(arg??'')}">${label}</button>`;
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const CATS={Grocery:'🛒',Vegetables:'🥦',Fruits:'🍎',Dairy:'🥛',Snacks:'🍪',Drinks:'🥤',Household:'🧽','Personal care':'🧴',Other:'📦'};
const tel=(n,l)=>n?`<a href="tel:${esc(n)}"><button type="button">📞 ${l||esc(n)}</button></a>`:'';
const when=t=>t?new Date(t).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}):'';
const tag=s=>`<span class="tag ${s==='Delivered'?'g':s==='Rejected'||s==='Cancelled'?'r':''}">${s==='Rejected'?'Declined':s}</span>`;

/* photos: fetched once, then kept on the phone */
const imgs={};
async function hydrate(){
  const els=[...document.querySelectorAll('img[data-img]:not([src])')];if(!els.length)return;
  let need=[...new Set(els.map(e=>e.dataset.img))].filter(i=>!imgs[i]),cache;
  try{cache=await caches.open('gk-img');for(const i of need){const r=await cache.match('/_img/'+i);if(r)imgs[i]=await r.text()}}catch(e){}
  need=need.filter(i=>!imgs[i]);
  try{for(let k=0;k<need.length;k+=20){const d=await rpc('get_images',{p_ids:need.slice(k,k+20).map(Number)});for(const i in d){imgs[i]=d[i];cache&&cache.put('/_img/'+i,new Response(d[i])).catch(()=>{})}}}catch(e){}
  els.forEach(e=>{if(imgs[e.dataset.img])e.src=imgs[e.dataset.img]});
}
const pic=(id,emoji,cls,inner)=>`<div class="pic ${cls||''}">${emoji}${id?`<img alt="" data-img="${id}">`:''}${inner||''}</div>`;
function shrink(file){return new Promise((ok,no)=>{
  const im=new Image(),u=URL.createObjectURL(file);
  im.onload=()=>{let size=600,q=.75,out;do{const k=Math.min(1,size/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,im.width*k|0);c.height=Math.max(1,im.height*k|0);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);size*=.8;q-=.07}while(out.length>90000&&size>200);
    URL.revokeObjectURL(u);ok(out)};
  im.onerror=()=>no(new Error('Could not read this photo'));im.src=u;
})}

let toastT;function say(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,3500)}
let last='';function draw(html){
  if(html===last)return;last=html;const a=document.activeElement,id=a&&a.id,pos=id&&a.selectionStart,chips=document.querySelector('.chips')?.scrollLeft;
  $('app').innerHTML=html;if(chips&&document.querySelector('.chips'))document.querySelector('.chips').scrollLeft=chips;
  if(id&&$(id)){$(id).focus();try{$(id).setSelectionRange(pos,pos)}catch(e){}}hydrate();
}
function sheet(html){const s=$('sheet');s.innerHTML=`<div>${html}</div>`;s.hidden=false;hydrate()}
const closeSheet=()=>{$('sheet').hidden=true;$('sheet').innerHTML=''};
function onTap(fn){let busy=false;document.addEventListener('click',async e=>{
  if(e.target.id==='sheet'&&!e.target.dataset.lock)return closeSheet();
  const b=e.target.closest('[data-a]');if(!b||busy)return;e.preventDefault();busy=true;
  try{await fn(b.dataset.a,b.dataset.v,b)}catch(err){say(err.message)}busy=false;
})}
const BASE=document.currentScript.src;
if('serviceWorker' in navigator)navigator.serviceWorker.register(new URL('sw.js',BASE)).catch(()=>{});
async function pay(body){
  let r;try{r=await fetch(SB+'/functions/v1/pay',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)})}catch(e){throw new Error('No internet. Try again')}
  const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.message||'Online payment is not ready. Pay cash');return d;
}
