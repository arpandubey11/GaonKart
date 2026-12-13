let who=store.get('gk_partner',null),data=null,audio,ringer=null,alerted=new Set(),sel='new',photo='',qrPoll=null;
const REASONS=['Out of stock','Location not serviceable','Too far from shop','Shop is closing','Too many orders right now','Price has changed'];
const tab=()=>location.hash.slice(2)||'orders';
function ding(){try{audio=audio||new AudioContext();audio.resume();for(let i=0;i<4;i++){const o=audio.createOscillator(),g=audio.createGain();o.type='square';g.gain.value=.25;o.connect(g);g.connect(audio.destination);o.frequency.value=i%2?1320:880;const t=audio.currentTime+i*.22;o.start(t);o.stop(t+.18)}navigator.vibrate&&navigator.vibrate([400,150,400])}catch(e){}}
function ring(on){if(on&&!ringer){ding();ringer=setInterval(ding,1800)}if(!on&&ringer){clearInterval(ringer);ringer=null;navigator.vibrate&&navigator.vibrate(0)}}
function stopQrPoll(){if(qrPoll){clearInterval(qrPoll);qrPoll=null}}
let lock;async function awake(){try{if(data&&data.online&&!document.hidden)lock=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{awake();if(!document.hidden)tick()});
document.addEventListener('click',()=>{if(audio)audio.resume()});

function login(){draw(`<div class="top"><h1>GaonKart Partner</h1><small>Shop and rider login</small></div><div class="pad"><div class="card">${inp('id','Your ID (SHOP01 or RIDER01)')}${inp('pw','Password','password')}${btn('Log in','login','','p w')}<p class="mut">Ask the GaonKart admin for your ID and password.</p></div></div>`)}
const header=()=>`<div class="top"><div class="row"><div class="grow"><h1>${esc(data.name)}</h1><small>${data.role==='shop'?'Shop partner':'Delivery partner'}</small></div><button class="switch ${data.online?'on':''}" data-a="online" aria-pressed="${data.online}">${data.online?'● Online':'○ Offline'}</button></div></div>`;
const nav=list=>`<nav>${list.map(([r,i,l])=>`<a href="#/${r}" class="${tab()===r?'on':''}"><b>${i}</b>${l}</a>`).join('')}</nav>`;
const itemsOf=o=>o.items.map(i=>`<div class="row" style="margin:6px 0">${pic(i.photo,'📦','sm')}<div class="grow">${esc(i.name)} <span class="mut">${esc(i.unit)}</span></div><b>× ${i.q}</b></div>`).join('');
const stats=l=>`<div class="stats">${l.map(([v,t])=>`<div class="card"><b>${v}</b><span class="mut">${t}</span></div>`).join('')}</div>`;

function shopView(){
  const t=tab();
  if(t==='items')return `<div class="pad">${btn('+ Add new item','edit','','p w')}<p></p>${data.items.map(i=>`<div class="card row">${pic(i.photo,CATS[i.category]||'📦','sm '+(i.in_stock?'':'off'))}<div class="grow"><b>${esc(i.name)}</b><div class="mut">${esc(i.unit)} · ₹${i.price} · ${i.category}</div><div class="row wraprow">${btn(i.in_stock?'✅ In stock':'❌ Out of stock','stock',i.id,i.in_stock?'':'d')}${btn('Edit','edit',i.id)}</div></div></div>`).join('')||'<div class="card mut">Add your first item with a photo.</div>'}</div>`;
  if(t==='profile')return `<div class="pad">${pic(data.photo,'🏪','banner')}<p></p><label class="mut">Change shop photo<input type="file" accept="image/*" id="shopfile"></label>${stats([[data.today.delivered,'delivered today'],['₹'+data.today.sales,'sales today'],[data.items.length,'items']])}<p></p>${btn('Log out','logout','','d w')}</div>`;
  const groups={new:o=>o.status==='New',active:o=>['Accepted','Packed','Out for delivery'].includes(o.status),past:o=>['Delivered','Rejected','Cancelled'].includes(o.status)};
  const list=data.orders.filter(groups[sel]);
  return `<div class="pad"><div class="row">${[['new','New'],['active','Running'],['past','History']].map(([k,l])=>btn(`${l} (${data.orders.filter(groups[k]).length})`,'sel',k,'grow '+(sel===k?'p':''))).join('')}</div><p></p>
  ${data.online?'':'<div class="card tag r">You are offline. Customers cannot order from you.</div>'}
  ${list.map(o=>`<div class="card"><div class="row"><b>Order #${o.no} · ${when(o.created_at)}</b>${tag(o.status)}</div>${itemsOf(o)}${o.note?`<p class="tag">Note: ${esc(o.note)}</p>`:''}
   <div class="mut">${esc(o.cust_name)} · ${esc(o.address)}, ${esc(o.village_name)}${o.rider_name?'<br>Rider: '+esc(o.rider_name):''}${o.reason?'<br>Declined: '+esc(o.reason):''}</div><div class="row"><b>₹${o.subtotal}</b>${tel(o.phone,'Call')}</div>
   ${o.status==='New'?`<div class="row">${btn('Decline','decline',o.no,'d grow')}${btn('Accept','accept',o.no,'p grow')}</div>`:''}
   ${o.status==='Accepted'?`<div class="row">${btn('Decline','decline',o.no,'d')}${btn('Packed, call rider','pack',o.no,'p grow')}</div>`:''}</div>`).join('')||'<div class="card mut">Nothing here yet.</div>'}</div>`;
}
function riderView(){
  const t=tab();
  if(t==='earnings')return `<div class="pad">${stats([[data.today.delivered,'today'],['₹'+data.today.earned,'earned today'],['₹'+data.earned,'all time']])}<h2>Delivered (${data.delivered})</h2>${data.orders.filter(o=>o.status==='Delivered').map(o=>`<div class="card row"><span>#${o.no} · ${esc(o.village_name)}</span><b>+₹${o.fee}</b></div>`).join('')}</div>`;
  if(t==='profile')return `<div class="pad"><div class="card">${esc(data.name)}</div>${btn('Log out','logout','','d w')}</div>`;
  const map=q=>`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}" target="_blank" rel="noopener"><button type="button">🗺️ Map</button></a>`;
  const list=data.orders.filter(o=>o.status==='Out for delivery'||(o.status==='Packed'&&!o.rider));
  return `<div class="pad">${data.online?'':'<div class="card tag r">You are offline. Go online to get orders.</div>'}${list.map(o=>`<div class="card"><div class="row"><b>Order #${o.no}</b>${tag(o.status)}</div>
  <p><b>Pick up</b><br>${esc(o.shop_name)}<br><span class="mut">${esc(o.shop_address)}</span></p><div class="row wraprow">${tel(o.shop_phone,'Call shop')}</div>
  <p><b>Deliver to</b><br>${o.cust_name?esc(o.cust_name)+', ':''}${esc(o.address)}, ${esc(o.village_name)}</p>${o.status==='Out for delivery'?`<div class="row wraprow">${tel(o.phone,'Call customer')}${map(o.address+', '+o.village_name)}</div>`:''}
  <div class="row"><span>${o.paid?'<b>Paid online ✓</b>':`Collect <b>₹${o.total}</b>`}</span><span class="mut">your earning ₹${o.fee}</span></div>
  ${o.status==='Packed'?btn('Accept delivery','pick',o.no,'p w'):o.paid?btn('Mark delivered','pinsheet',o.no,'p w'):`<div class="row">${btn('💵 Collect cash','pinsheet',o.no,'p grow')}${btn('📱 Collect online','qr',o.no,'grow')}</div>`}</div>`).join('')||(data.online?'<div class="card mut">Waiting for orders…</div>':'')}</div>`;
}
function render(){
  if(!who)return login();if(!data)return;
  draw(header()+(data.role==='shop'?shopView()+nav([['orders','🔔','Orders'],['items','📦','Items'],['profile','🏪','Shop']]):riderView()+nav([['orders','🛵','Orders'],['earnings','💰','Earnings'],['profile','👤','Profile']])));
}
function alertNew(){
  const fresh=data.orders.filter(o=>data.role==='shop'?o.status==='New':o.status==='Packed'&&!o.rider);
  if(!data.online||!fresh.length){ring(false);if($('alert'))closeSheet();alerted.clear();return}
  if(fresh.some(o=>!alerted.has(o.no))){fresh.forEach(o=>alerted.add(o.no));ring(true);
    sheet(`<div id="alert" style="text-align:center"><div style="font-size:60px">🔔</div><h2>${fresh.length} new order${fresh.length>1?'s':''}!</h2>${btn('View order','seen','','p w')}</div>`)}
}
async function call(action,arg){
  const sent=who,r=await rpc('partner',{p_id:sent.id,p_pw:sent.pw,p_action:action||'get',p_arg:arg||{}});
  if(who!==sent)return;
  if(r.error){out();throw new Error(r.error)}
  if(r.role==='admin'){out();throw new Error('Admin must use the admin page')}
  data=r;if(r.msg)say(r.msg);render();alertNew();
}
function out(){who=null;data=null;alerted.clear();ring(false);stopQrPoll();closeSheet();store.set('gk_partner',null);last='';render()}
function editSheet(id){
  const i=data.items.find(x=>x.id==id)||{category:'Grocery'};photo='';
  Object.assign(form,{iname:i.name||'',iunit:i.unit||'',iprice:i.price||'',imrp:i.mrp||'',icat:i.category});
  sheet(`<h2 style="margin-top:0">${i.id?'Edit item':'Add item'}</h2><div class="row">${pic(i.photo,'📷','sm')}<label class="grow mut">Product photo<input type="file" accept="image/*" id="itemfile"></label></div>
  ${inp('iname','Item name')}${inp('iunit','Quantity, like 1 kg or 500 ml')}${inp('iprice','Selling price ₹','number')}${inp('imrp','MRP ₹ (optional)','number')}
  <select id="icat" aria-label="Category">${Object.keys(CATS).map(c=>`<option ${c===i.category?'selected':''}>${c}</option>`).join('')}</select>
  ${btn('Save item','save',i.id||'','p w')}${i.id?'<p></p>'+btn('Remove item','remove',i.id,'d w'):''}`);
}
document.addEventListener('change',async e=>{
  const f=e.target.files&&e.target.files[0];if(!f)return;
  try{
    if(e.target.id==='itemfile'){photo=await shrink(f);const p=$('sheet').querySelector('.pic');p.innerHTML=`<img alt="" src="${photo}">`}
    if(e.target.id==='shopfile'){say('Uploading…');await call('shop_photo',{image:await shrink(f)});say('Shop photo updated')}
  }catch(err){say(err.message)}
});
onTap(async(a,v)=>{
  stopQrPoll();
  if(a==='login'){audio=audio||new AudioContext();who={id:val('id').toUpperCase(),pw:val('pw')};await call();if(who){store.set('gk_partner',who);form.pw='';awake();syncPartnerPush()}return}
  if(a==='logout'){if(data&&data.online)await call('online',{on:false});return out()}
  if(a==='online'){audio=audio||new AudioContext();await call('online',{on:!data.online});say(data.online?'You are online':'You are offline');return awake()}
  if(a==='sel'){sel=v;return render()}
  if(a==='seen'){ring(false);closeSheet();sel='new';location.hash='#/orders';return render()}
  if(a==='accept'){ring(false);await call('accept',{no:+v});sel='active';return render()}
  if(a==='pack'||a==='pick'){ring(false);return call(a,{no:+v})}
  if(a==='decline')return sheet(`<h2 style="margin-top:0">Why are you declining #${v}?</h2>${REASONS.map(r=>`<button class="w" style="margin-bottom:8px" data-a="reason" data-v="${v}:${r}">${r}</button>`).join('')}${inp('other','Or write another reason')}${btn('Decline with this reason','reason',v+':','d w')}`);
  if(a==='reason'){const k=v.indexOf(':'),reason=v.slice(k+1)||val('other');if(reason.length<3)return say('Choose or write a reason');ring(false);await call('reject',{no:+v.slice(0,k),reason});form.other='';return closeSheet()}
  if(a==='edit')return editSheet(v);
  if(a==='save'){
    if(!val('iname')||!/^\d+$/.test(val('iprice'))||+val('iprice')<1)return say('Enter item name and price');
    say('Saving…');await call('save_item',{item:v||null,name:val('iname'),unit:val('iunit'),price:+val('iprice'),mrp:+val('imrp')||0,category:val('icat'),image:photo});closeSheet();return say('Item saved')}
  if(a==='stock')return call('stock',{item:+v});
  if(a==='remove'){await call('remove_item',{item:+v});return closeSheet()}
  if(a==='pinsheet'){form.pin='';return sheet(`<h2 style="margin-top:0">Delivery PIN</h2><p>${data.orders.some(o=>o.no==v&&o.paid)?'Already paid online.':'Take the cash,'} Then ask the customer for the 4-digit PIN.</p>${inp('pin','4-digit PIN','tel','maxlength="4"')}${btn('Confirm delivery','deliver',v,'p w')}`)}
  if(a==='qr'){say('Creating QR…');const d=await pay({rider:who.id,pw:who.pw,no:+v});if(d.paid){await call();return say('Already paid ✓')}
    sheet(`<div id="qrbox" style="text-align:center"><h2>Scan to pay</h2>${/^data:image\//.test(d.qr)?`<img src="${esc(d.qr)}" alt="Payment QR" style="width:240px;max-width:100%">`:''}<p class="mut">Customer can scan QR or open link to pay via UPI / Card</p><p><a href="${esc(d.url)}" target="_blank" rel="noopener"><b>Open payment link</b></a></p>${btn('Check payment','paid',v,'p w')}</div>`);
    qrPoll=setInterval(async()=>{if(!$('qrbox')){stopQrPoll();return}try{const c=await pay({rider:who.id,pw:who.pw,no:+v});if(c.paid){stopQrPoll();await call();closeSheet();say('Payment received ✓ Now mark delivered')}}catch(e){}},6000);
    return}
  if(a==='paid'){const d=await pay({rider:who.id,pw:who.pw,no:+v});if(!d.paid)return say('Not paid yet');await call();closeSheet();return say('Payment received ✓ Now mark delivered')}
  if(a==='deliver'){await call('deliver',{no:+v,pin:val('pin')});if(data.orders.some(o=>o.no==v&&o.status==='Delivered')){closeSheet();say('Delivered ✅')}return}
});
let fcmSaved='';
async function syncPartnerPush(){
  if(!who||!window.Capacitor||!window.Capacitor.isNativePlatform())return;
  try{
    const {PushNotifications}=window.Capacitor.Plugins;
    let p=await PushNotifications.checkPermissions();
    if(p.receive!=='granted')p=await PushNotifications.requestPermissions();
    if(p.receive!=='granted')return;
    if(!window._gkPushInit){
      window._gkPushInit=true;
      PushNotifications.addListener('registration',async t=>{
        if(who&&t.value&&fcmSaved!==who.id+':'+t.value){
          fcmSaved=who.id+':'+t.value;
          await call('fcm_token',{token:t.value}).catch(()=>{});
        }
      });
    }
    await PushNotifications.register();
  }catch(e){}
}

window.addEventListener('hashchange',()=>{render();scrollTo(0,0)});
function tick(){if(who)call().catch(e=>say(e.message))}
render();tick();syncPartnerPush();setInterval(tick,6000);