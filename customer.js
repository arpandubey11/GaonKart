const LINKS=()=>`<p class="mut" style="text-align:center">${[["contact","Contact us"],["about","About"],["privacy","Privacy"],["terms","Terms"],["refund","Refunds"],["delivery","Delivery"]].map(([k,l])=>`<a href="info.html#${k}">${l}</a>`).join(" · ")}</p>`;
let method='cod',villages=null,cat=null,mine=[],catFilter='',custFcm='',otpRes=null,otpBusy=false;
let village=store.get('gk_village',null),cart=store.get('gk_cart',{shop:null,items:{}});
const me=store.get('gk_me',{});Object.assign(form,{name:me.name||'',phone:me.phone||'',addr:me.addr||''});
const tokens=()=>store.get('gk_orders',[]);
const shopOf=id=>cat&&cat.shops.find(s=>s.id===id);
const saveCart=()=>store.set('gk_cart',cart);
const isVerified=()=>{const m=store.get('gk_me',{});return !!(m.verified&&m.phone&&m.phone===val('phone'))};
const lines=()=>{const s=shopOf(cart.shop);return s?Object.entries(cart.items).map(([id,q])=>({it:s.items.find(i=>i.id==id),q})).filter(x=>x.it):[]};
const route=()=>location.hash.slice(2).split('/');

function stepper(s,i){
  if(!i.in_stock)return '<span class="mut">Out of stock</span>';
  if(!s.online)return '<span class="mut">Shop offline</span>';
  const q=cart.shop===s.id&&cart.items[i.id];
  return q?`<div class="step">${btn('−','less',s.id+':'+i.id)}<span>${q}</span>${btn('+','more',s.id+':'+i.id)}</div>`:btn('ADD','more',s.id+':'+i.id,'add');
}
const product=(s,i,showShop)=>`<div class="prod">${pic(i.photo,CATS[i.category]||'📦',i.in_stock&&s.online?'':'off',i.mrp>i.price?`<span class="badge">${Math.round((1-i.price/i.mrp)*100)}% OFF</span>`:'')}
<b>${esc(i.name)}</b><span class="mut">${esc(i.unit)}${showShop?' · '+esc(s.name):''}</span><div class="row" style="margin-top:auto"><span><b>₹${i.price}</b>${i.mrp>i.price?` <s class="mut">₹${i.mrp}</s>`:''}</span>${stepper(s,i)}</div></div>`;
const nav=on=>`<nav>${[['home','🏠','Home'],['orders','🧾','Orders'],['account','👤','Account']].map(([r,i,l])=>`<a href="#/${r}" class="${on===r?'on':''}"><b>${i}</b>${l}</a>`).join('')}</nav>`;
const bar=()=>{const l=lines(),n=l.reduce((t,x)=>t+x.q,0);return n?`<a class="cartbar" href="#/cart"><span>${n} item${n>1?'s':''} · ₹${l.reduce((t,x)=>t+x.q*x.it.price,0)}</span><span>View cart →</span></a>`:''};
const head=(title,sub,back)=>`<div class="top"><div class="row" style="justify-content:flex-start">${back?`<a href="${back}" aria-label="Back" style="font-size:24px">←</a>`:''}<div><h1>${title}</h1>${sub?`<small>${sub}</small>`:''}</div></div></div>`;
const active=o=>!['Delivered','Rejected','Cancelled'].includes(o.status);

function phoneVerifyBox(){
  const ver=isVerified();
  if(ver)return `<div class="row" style="margin-bottom:10px"><span class="tag g">✓ Mobile Verified (${esc(val('phone'))})</span>${btn('Change','change_phone')}</div>`;
  return `${inp('phone','10-digit mobile number','tel','maxlength="10"')}
  ${otpRes?`<div class="row" style="margin-bottom:10px">${inp('otp','Enter 6-digit OTP','tel','maxlength="6"')}${btn(otpBusy?'Checking…':'Verify OTP','verify_otp','','p')}</div>`:
  `<div style="margin-bottom:10px">${btn(otpBusy?'Sending OTP…':'Send OTP to verify number','send_otp','','w')}</div>`}`;
}

function home(){
  const q=val('q').toLowerCase();
  const all=cat.shops.flatMap(s=>s.items.map(i=>({s,i})));
  const found=all.filter(({i})=>(!catFilter||i.category===catFilter)&&(!q||i.name.toLowerCase().includes(q)));
  const popular=found.filter(x=>x.s.online&&x.i.in_stock).slice(0,8);
  const cats=Object.keys(CATS).filter(c=>all.some(x=>x.i.category===c));
  const running=mine.find(active);
  return `<div class="top"><div class="row"><div data-a="village" style="cursor:pointer"><small>Delivering to</small><h1>📍 ${esc(village.name)} ▾</h1></div><h1>GaonKart</h1></div>${inp('q','Search “atta”, “milk”, “potato”…','search','class="search"')}</div><div class="pad">
  ${running?`<a class="card row" href="#/order/${running.no}"><span>🛵 Order #${running.no}<br><span class="mut">${esc(running.shop_name)}</span></span>${tag(running.status)}</a>`:''}
  ${cats.length?`<div class="chips">${[['','All','🛍️'],...cats.map(c=>[c,c,CATS[c]])].map(([v,l,e])=>`<button class="chip ${catFilter===v?'on':''}" data-a="cat" data-v="${v}"><i>${e}</i>${l}</button>`).join('')}</div>`:''}
  ${q||catFilter?`<h2>${found.length} item${found.length===1?'':'s'}</h2><div class="grid">${found.map(x=>product(x.s,x.i,true)).join('')}</div>`:
   `<h2>Shops near you</h2>${cat.shops.map(s=>`<a class="card" href="#/shop/${s.id}">${pic(s.photo,'🏪','banner '+(s.online?'':'off'))}<div class="row" style="margin-top:8px"><div class="grow"><b>${esc(s.name)}</b><div class="mut">${esc(s.address)}</div></div><span>${s.rating?'⭐ '+s.rating+' ':''}<span class="tag ${s.online?'g':'r'}">${s.online?'Online':'Offline'}</span></span></div></a>`).join('')||'<div class="card mut">No shop in this village yet. Shops are joining soon.</div>'}
   ${popular.length?`<h2>Popular items</h2><div class="grid">${popular.map(x=>product(x.s,x.i,true)).join('')}</div>`:''}`}
  ${LINKS()}</div>${bar()}${nav('home')}`;
}
function shopPage(id){
  const s=shopOf(id);if(!s)return head('Shop not found','','#/home');
  return head(esc(s.name),esc(s.address),'#/home')+`<div class="pad">${pic(s.photo,'🏪','banner '+(s.online?'':'off'))}${s.online?'':'<p class="tag r">This shop is offline now</p>'}
  ${Object.keys(CATS).map(c=>{const l=s.items.filter(i=>i.category===c);return l.length?`<h2>${c}</h2><div class="grid">${l.map(i=>product(s,i)).join('')}</div>`:''}).join('')||'<div class="card mut">No items added yet.</div>'}</div>${bar()}${nav('home')}`;
}
function cartPage(){
  const l=lines(),s=shopOf(cart.shop);
  if(!l.length)return head('Your cart','','#/home')+'<div class="pad"><div class="card">Your cart is empty. <a href="#/home"><b>Browse shops →</b></a></div></div>';
  const sub=l.reduce((t,x)=>t+x.q*x.it.price,0);
  const ver=isVerified();
  return head('Checkout',esc(s.name),'#/shop/'+s.id)+`<div class="pad"><div class="card">${l.map(({it,q})=>`<div class="row" style="margin-bottom:8px">${pic(it.photo,CATS[it.category]||'📦','sm')}<div class="grow">${esc(it.name)}<div class="mut">${esc(it.unit)} · ₹${it.price}</div>${it.in_stock?'':'<span class="tag r">Out of stock, remove it</span>'}</div>${it.in_stock&&s.online?stepper(s,it):btn('Remove','drop',it.id,'d')}</div>`).join('')}</div>
  <div class="card"><div class="row"><span>Items total</span><span>₹${sub}</span></div><div class="row"><span>Delivery charge</span><span>₹${cat.fee}</span></div><div class="row"><b>To pay</b><b>₹${sub+cat.fee}</b></div></div>
  <h2>Payment</h2><div class="row">${btn('💵 Cash on delivery','paym','cod','grow '+(method==='cod'?'p':''))}${btn('📱 Pay Online','paym','online','grow '+(method==='online'?'p':''))}</div>
  <h2>Delivery details · ${esc(village.name)}</h2>${inp('name','Name / नाम')}${phoneVerifyBox()}${inp('addr','House, street and landmark / पता')}${inp('note','Note for shop (optional)')}
  ${!s.online?'<div class="card tag r">Shop is offline. Try again later.</div>':!ver?'<div class="card mut">Please verify your mobile number with OTP above to place your order.</div>':btn(`Place order · ₹${sub+cat.fee}`,'place','','p w')}</div>`;
}
function ordersPage(){
  return head('Your orders')+`<div class="pad">${mine.map(o=>`<a class="card" href="#/order/${o.no}"><div class="row"><b>${esc(o.shop_name)}</b>${tag(o.status)}</div><div class="mut">#${o.no} · ${o.items.map(i=>esc(i.name)+' × '+i.q).join(', ')}</div><b>₹${o.total}</b></a>`).join('')||'<div class="card mut">No orders yet.</div>'}</div>${bar()}${nav('orders')}`;
}
function orderPage(no){
  const o=mine.find(x=>x.no==no);if(!o)return head('Order','','#/orders')+'<div class="skel"></div>';
  const steps=[['New',o.status==='Awaiting payment'?'Waiting for payment':'Order placed'],['Accepted','Shop accepted'],['Packed','Packed'],['Out for delivery','Out for delivery'],['Delivered','Delivered']];
  const stopped=o.status==='Rejected'||o.status==='Cancelled';
  return head('Order #'+o.no,esc(o.shop_name),'#/orders')+`<div class="pad">
  ${stopped?`<div class="card"><h2 style="margin-top:0">${o.status==='Rejected'?'Shop declined your order':'Order cancelled'}</h2>${o.reason?`<p>Reason: <b>${esc(o.reason)}</b></p>`:''}${tel(o.shop_phone,'Call shop')}</div>`:
  `<div class="card">${steps.map(([k,l])=>`<div class="line ${o.times[k]?'done':''}"><span class="dot"></span><div class="grow">${l}</div><span class="mut">${when(o.times[k])}</span></div>`).join('')}</div>`}
  ${o.paid&&o.paid_via==='online'?`<div class="card tag g">Paid online ✓${stopped?'. Refund will be given by GaonKart':''}</div>`:!o.paid&&!stopped&&o.pay_method==='online'?btn('Pay ₹'+o.total+' now','paynow',o.no,'p w')+'<p class="mut">The shop gets your order after payment.</p>':''}
  ${active(o)?`<div class="card row"><div><b>Delivery PIN</b><div class="mut">Tell the rider only after you get your items</div></div><span class="pin">${o.pin}</span></div>`:''}
  ${o.rider_name?`<div class="card row"><span>🛵 ${esc(o.rider_name)}</span>${tel(o.rider_phone,'Call rider')}</div>`:''}
  ${o.status==='Delivered'?`<div class="card">${o.rating?'You rated '+'⭐'.repeat(o.rating):'<b>Rate this order</b><div class="row">'+[1,2,3,4,5].map(n=>btn(n+'⭐','rate',o.no+':'+n)).join('')+'</div>'}</div>`:''}
  <div class="card">${o.items.map(i=>`<div class="row" style="margin-bottom:8px">${pic(i.photo,'📦','sm')}<div class="grow">${esc(i.name)}<div class="mut">${esc(i.unit)} × ${i.q}</div></div><b>₹${i.price*i.q}</b></div>`).join('')}<div class="row"><span class="mut">Delivery ₹${o.fee}</span><b>Total ₹${o.total}</b></div><div class="mut">${esc(o.address)}, ${esc(o.village_name)}</div></div>
  ${['New','Awaiting payment'].includes(o.status)?btn('Cancel order','cancel',o.no,'d w'):btn('Order again','again',o.no,'w')}</div>${nav('orders')}`;
}
function accountPage(){
  return head('Account')+`<div class="pad"><div class="card row"><span>📍 ${esc(village.name)}</span>${btn('Change village','village')}</div>
  <h2>Saved details</h2>${inp('name','Name')}${phoneVerifyBox()}${inp('addr','Address')}${btn('Save','saveme','','p w')}${LINKS()}</div>${bar()}${nav('account')}`;
}
function render(){
  if(!village||!cat)return;
  const [p,a]=route();
  draw(p==='shop'?shopPage(a):p==='cart'?cartPage():p==='orders'?ordersPage():p==='order'?orderPage(a):p==='account'?accountPage():home());
}
async function payNow(no){
  const x=tokens().find(t=>t.no==no);if(!x)return;
  say('Opening payment…');
  const base=location.protocol.startsWith('http')&&!location.hostname.includes('localhost')?location.href.split('#')[0]:'https://gaonkart.netlify.app/';
  const d=await pay({token:x.token,back:base+'#/order/'+no});
  if(d.paid){await load();return say('Payment received ✓')}location.href=d.url;
}
setInterval(()=>{if(document.hidden)return;for(const o of mine)if(o.pay_method==='online'&&!o.paid&&o.cf_link&&active(o)){const x=tokens().find(t=>t.no===o.no);if(x)pay({token:x.token}).then(d=>d.paid&&load()).catch(()=>{})}},10000);
function km(a,b){const r=Math.PI/180,x=(b.lng-a.lng)*r*Math.cos((a.lat+b.lat)*r/2),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*6371}
function villageSheet(list){
  const q=val('vq').toLowerCase();
  return (list||villages).filter(v=>v.name.toLowerCase().includes(q)).map(v=>`<button class="w" style="margin-bottom:8px;text-align:left" data-a="pickv" data-v="${v.id}">📍 ${esc(v.name)}${v.km!=null?` <span class="mut">${v.km.toFixed(1)} km</span>`:''}</button>`).join('')||'<p class="mut">No village found. We will reach you soon.</p>';
}
async function chooseVillage(){
  villages=await rpc('village_list');form.vq='';
  sheet(`<h2 style="margin-top:0">Select your nearest store location</h2>${btn('🎯 Use my current location','gps','','p w')}<p></p>${inp('vq','Search village name','search')}<div id="vlist">${villageSheet()}</div>${LINKS()}`);
  if(!village)$('sheet').dataset.lock=1;else delete $('sheet').dataset.lock;
}
async function load(){
  try{
    if(village){cat=await rpc('catalog',{p_village:village.id});if(cat.fee==null){village=null;cat=null;await chooseVillage();return}}
    const t=tokens();mine=t.length?await rpc('track',{p_tokens:t.map(x=>x.token)}):[];render();
  }catch(e){say(e.message)}
}
document.addEventListener('input',e=>{if(e.target.id==='q')render();if(e.target.id==='vq')$('vlist').innerHTML=villageSheet()});
function add(sid,id,d){
  if(cart.shop!==sid)cart={shop:sid,items:{}};
  cart.items[id]=Math.min(20,(cart.items[id]||0)+d);if(cart.items[id]<1)delete cart.items[id];saveCart();render();
}
onTap(async(a,v)=>{
  if(a==='village')return chooseVillage();
  if(a==='pickv'){const n=villages.find(x=>x.id==v);if(village&&village.id!==n.id){cart={shop:null,items:{}};saveCart()}village=n;store.set('gk_village',n);closeSheet();cat=null;location.hash='#/home';return load()}
  if(a==='gps'){
    const p=await new Promise((ok,no)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(ok,()=>no(new Error('Location not allowed. Choose from the list')),{timeout:10000}):no(new Error('Choose from the list')));
    const me={lat:p.coords.latitude,lng:p.coords.longitude};
    const near=villages.filter(x=>x.lat!=null).map(x=>({...x,km:km(me,x)})).sort((x,y)=>x.km-y.km);
    if(!near.length)return say('Choose your village from the list');
    $('vlist').innerHTML=villageSheet(near.slice(0,5));return;
  }
  if(a==='cat'){catFilter=v;return render()}
  if(a==='more'||a==='less'){const [sid,id]=v.split(':');
    if(cart.shop&&cart.shop!==sid&&lines().length)return sheet(`<h2 style="margin-top:0">Replace cart?</h2><p>Your cart has items from another shop. One order comes from one shop.</p>${btn('Start new cart','replace',v,'p w')}`);
    return add(sid,id,a==='more'?1:-1)}
  if(a==='replace'){const [sid,id]=v.split(':');closeSheet();cart={shop:null,items:{}};return add(sid,id,1)}
  if(a==='drop'){delete cart.items[v];saveCart();return render()}
  if(a==='change_phone'){const m=store.get('gk_me',{});m.verified=false;store.set('gk_me',m);otpRes=null;form.otp='';return render()}
  if(a==='send_otp'){
    const ph=val('phone').trim();
    if(!/^[6-9][0-9]{9}$/.test(ph))return say('Enter a valid 10-digit mobile number');
    if(!window.firebase||!firebase.auth)return say('OTP service loading, try again');
    otpBusy=true;render();
    try{
      if(!window._gkRecaptcha)window._gkRecaptcha=new firebase.auth.RecaptchaVerifier('recaptcha-container',{size:'invisible'});
      otpRes=await firebase.auth().signInWithPhoneNumber('+91'+ph,window._gkRecaptcha);
      say('OTP sent to +91 '+ph);
    }catch(err){say(err.message||'Could not send OTP')}
    otpBusy=false;return render();
  }
  if(a==='verify_otp'){
    if(!otpRes)return say('Send OTP first');
    const code=val('otp').trim();
    if(!/^\d{6}$/.test(code))return say('Enter the 6-digit OTP');
    otpBusy=true;render();
    try{
      await otpRes.confirm(code);
      const m=store.get('gk_me',{});
      store.set('gk_me',{...m,name:val('name'),phone:val('phone').trim(),addr:val('addr'),verified:true});
      otpRes=null;form.otp='';
      say('Mobile number verified ✓');
    }catch(err){say('Wrong OTP. Please try again')}
    otpBusy=false;return render();
  }
  if(a==='saveme'){
    const m=store.get('gk_me',{});
    const ph=val('phone').trim();
    store.set('gk_me',{name:val('name'),phone:ph,addr:val('addr'),verified:!!(m.verified&&m.phone===ph)});
    return say('Saved');
  }
  if(a==='place'){
    if(!isVerified())return say('Please verify your mobile number with OTP first');
    const r=await rpc(method==='online'?'place_online':'place_order',{p_village:village.id,p_shop:cart.shop,p_items:lines().map(x=>({id:x.it.id,q:x.q})),p_name:val('name'),p_phone:val('phone').trim(),p_address:val('addr'),p_note:val('note'),p_fcm_token:custFcm});
    const m=store.get('gk_me',{});
    store.set('gk_me',{...m,name:val('name'),phone:val('phone').trim(),addr:val('addr'),verified:true});
    store.set('gk_orders',[r,...tokens()].slice(0,20));
    cart={shop:null,items:{}};saveCart();form.note='';await load();location.hash='#/order/'+r.no;if(method==='online')return payNow(r.no);say('Order placed! 🎉');return}
  if(a==='paym'){method=v;return render()}
  if(a==='paynow')return payNow(+v);
  if(a==='cancel'){const x=tokens().find(t=>t.no==v);if(x)await rpc('cancel_order',{p_token:x.token});return load()}
  if(a==='rate'){const [no,n]=v.split(':'),x=tokens().find(t=>t.no==no);if(x)await rpc('rate_order',{p_token:x.token,p_stars:+n});return load()}
  if(a==='again'){const o=mine.find(x=>x.no==v),s=shopOf(o.shop);if(!s)return say('This shop does not deliver to the selected village');
    cart={shop:s.id,items:{}};for(const i of o.items)if(s.items.some(x=>x.id===i.id&&x.in_stock))cart.items[i.id]=i.q;saveCart();location.hash='#/cart';return}
});
window.addEventListener('hashchange',()=>{closeSheet();render();scrollTo(0,0)});
(async()=>{if(!village)await chooseVillage().catch(e=>say(e.message));await load()})();
let n=0;setInterval(()=>{if(document.hidden||!village)return;n++;if(mine.some(active)||n%3===0)load()},8000);

(async()=>{
  if(!window.Capacitor||!window.Capacitor.isNativePlatform())return;
  try{
    const {PushNotifications}=window.Capacitor.Plugins;
    let p=await PushNotifications.checkPermissions();
    if(p.receive!=='granted')p=await PushNotifications.requestPermissions();
    if(p.receive!=='granted')return;
    PushNotifications.addListener('registration',t=>{custFcm=t.value||''});
    PushNotifications.addListener('pushNotificationReceived',()=>load());
    PushNotifications.addListener('pushNotificationActionPerformed',e=>{
      const no=e.notification&&e.notification.data&&e.notification.data.order_no;
      if(no)location.hash='#/order/'+no;
      load();
    });
    await PushNotifications.register();
  }catch(e){}
})();