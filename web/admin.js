let pw=null,data=null,info=null;
const FIELDS={phone:'Contact phone',email:'Contact email',address:'Business address',hours:'Working hours',about:'About us',privacy:'Privacy policy',terms:'Terms and conditions',refund:'Refund and cancellation',delivery:'Delivery policy'};
const tab=()=>location.hash.slice(2)||'dash';
const vname=id=>(data.villages.find(v=>v.id===id)||{}).name||'';
const checks=(sel)=>`<div class="card">${data.villages.map(v=>`<label style="display:block;padding:5px 0"><input type="checkbox" class="vc" value="${v.id}" ${sel.includes(v.id)?'checked':''}>${esc(v.name)}</label>`).join('')||'<span class="mut">Add a village first.</span>'}</div>`;
const picked=()=>[...$('sheet').querySelectorAll('.vc:checked')].map(c=>+c.value);
function render(){
  if(!data)return draw(`<div class="top"><h1>GaonKart Admin</h1></div><div class="pad"><div class="card">${inp('pw','Admin password','password')}${btn('Log in','login','','p w')}</div></div>`);
  const t=tab();let body;
  if(t==='villages')body=btn('+ Add village / store location','newv','','p w')+'<p></p>'+data.villages.map(v=>`<div class="card"><div class="row"><b>📍 ${esc(v.name)}</b><span class="tag ${v.active?'g':'r'}">${v.active?'Active':'Hidden'}</span></div><div class="mut">Delivery ₹${v.fee} · ${v.lat!=null?'GPS saved':'no GPS'} · ${data.accounts.filter(a=>a.role==='shop'&&a.villages.includes(v.id)).length} shops</div><div class="row wraprow">${btn('Change charge','fee',v.id)}${btn('Save my GPS here','vgps',v.id)}${btn(v.active?'Hide':'Show','vtoggle',v.id)}</div></div>`).join('');
  else if(t==='partners')body=`<div class="row">${btn('+ Shop','new','shop','p grow')}${btn('+ Rider','new','rider','p grow')}</div><p></p>`+data.accounts.map(a=>`<div class="card"><div class="row"><b>${a.id} · ${esc(a.name)}</b><span class="tag ${!a.active?'r':a.online?'g':''}">${!a.active?'Blocked':a.online?'Online':'Offline'}</span></div><div class="mut">${esc(a.phone)}<br>${a.villages.map(vname).map(esc).join(', ')}</div><div class="row wraprow">${btn('Villages','vill',a.id)}${btn('New password','reset',a.id)}${btn(a.active?'Block':'Unblock','toggle',a.id,'d')}</div></div>`).join('');
  else if(t==='pages')body=info?Object.entries(FIELDS).map(([k,l])=>`<label class="mut">${l}<textarea id="p_${k}" rows="${['phone','email','hours'].includes(k)?1:4}">${esc(form['p_'+k]??info[k])}</textarea></label>`).join('')+btn('Save pages','savepages','','p w')+'<p><a href="../info.html" target="_blank"><b>View public pages →</b></a></p>':'<div class="card">Run pages.sql in Supabase, then log in again.</div>';
  else body=`<div class="stats"><div class="card"><b>${data.today.orders}</b><span class="mut">orders today</span></div><div class="card"><b>${data.today.delivered}</b><span class="mut">delivered</span></div><div class="card"><b>₹${data.today.sales}</b><span class="mut">sales</span></div></div><h2>Recent orders</h2>`+data.orders.map(o=>`<div class="card"><div class="row"><b>#${o.no} · ${esc(o.village_name)}</b>${tag(o.status)}</div><div class="mut">${esc(o.shop_name)} → ${esc(o.cust_name)}<br>${esc(o.address)}${o.rider_name?'<br>Rider: '+esc(o.rider_name):''}${o.reason?'<br>Declined: '+esc(o.reason):''}</div><div class="row wraprow"><b>₹${o.total}</b><span class="tag ${o.paid?'g':''}">${o.paid?(o.paid_via==='online'?(['Cancelled','Rejected'].includes(o.status)?'REFUND DUE':'Paid online'):'Cash'):(o.pay_method==='online'?'Unpaid':'COD')}</span>${tel(o.phone,'Call')}${['Delivered','Rejected','Cancelled'].includes(o.status)?'':btn('Cancel','cancel',o.no,'d')}${o.status==='Out for delivery'?btn('Change rider','release',o.no):''}</div></div>`).join('');
  draw(`<div class="top"><div class="row"><h1>GaonKart Admin</h1>${btn('Log out','logout')}</div></div><div class="pad">${body}</div><nav>${[['dash','📊','Orders'],['villages','📍','Villages'],['partners','🤝','Partners'],['pages','📄','Pages']].map(([r,i,l])=>`<a href="#/${r}" class="${t===r?'on':''}"><b>${i}</b>${l}</a>`).join('')}</nav>`);
}
async function call(action,arg){
  const r=await rpc('partner',{p_id:'ADMIN',p_pw:pw,p_action:action||'get',p_arg:arg||{}});
  if(r.error){pw=null;data=null;last='';render();throw new Error(r.error)}
  data=r;render();
  if(r.made){sheet(`<h2 style="margin-top:0">Note this now, shown only once</h2><div class="card">ID: <b class="newid">${r.made.id}</b><br>Password: <b class="newpw">${r.made.password}</b></div>${btn('I have noted it','close','','p w')}`);$('sheet').dataset.lock=1}
}
const gps=()=>new Promise(ok=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lng:p.coords.longitude}),()=>ok(null),{timeout:10000}):ok(null));
onTap(async(a,v)=>{
  if(a==='login'){pw=val('pw');await call();form.pw='';info=await rpc('site_info').catch(()=>null);render();return}
  if(a==='savepages'){const d={};for(const k in FIELDS)d[k]=form['p_'+k]??info[k];const r=await rpc('save_site',{p_pw:pw,p_data:d});if(r.error)return say(r.error);info=d;return say('Saved')}
  if(a==='logout'){pw=null;data=null;last='';return render()}
  if(a==='close'){delete $('sheet').dataset.lock;return closeSheet()}
  if(a==='newv'){form.vn='';form.vf='15';return sheet(`<h2 style="margin-top:0">Add village</h2>${inp('vn','Village name')}${inp('vf','Delivery charge ₹','number')}<label class="mut" style="display:block;margin-bottom:10px"><input type="checkbox" id="here">I am in this village now, save GPS</label>${btn('Add village','addv','','p w')}`)}
  if(a==='addv'){const p=$('here').checked?await gps():null;await call('add_village',{name:val('vn'),fee:+val('vf')||0,...p});return closeSheet()}
  if(a==='fee'){form.vf='';return sheet(`${inp('vf','New delivery charge ₹','number')}${btn('Save','savefee',v,'p w')}`)}
  if(a==='savefee'){if(!/^\d+$/.test(val('vf')))return say('Enter a number');await call('edit_village',{village:+v,fee:+val('vf')});return closeSheet()}
  if(a==='vgps'){const p=await gps();if(!p)return say('Allow location and try again');await call('edit_village',{village:+v,...p});return say('GPS saved')}
  if(a==='vtoggle')return call('edit_village',{village:+v,active:!data.villages.find(x=>x.id==v).active});
  if(a==='new'){form.an=form.ap=form.aa='';return sheet(`<h2 style="margin-top:0">Add ${v}</h2>${inp('an',v==='shop'?'Shop name':'Rider name')}${inp('ap','Mobile','tel')}${v==='shop'?inp('aa','Shop address / landmark'):''}<p><b>${v==='shop'?'Delivers to':'Works in'}</b></p>${checks([])}${btn('Create ID','create',v,'p w')}`)}
  if(a==='create')return call('add_'+v,{name:val('an'),phone:val('ap'),address:v==='shop'?val('aa'):'',villages:picked()});
  if(a==='vill')return sheet(`<h2 style="margin-top:0">Villages for ${v}</h2>${checks(data.accounts.find(x=>x.id===v).villages)}${btn('Save','savev',v,'p w')}`);
  if(a==='savev'){await call('set_villages',{id:v,villages:picked()});return closeSheet()}
  if(a==='reset')return call('reset_pw',{id:v});
  if(a==='toggle')return call('toggle',{id:v});
  if(a==='cancel'||a==='release')return call(a,{no:+v});
});
window.addEventListener('hashchange',()=>{closeSheet();render();scrollTo(0,0)});
render();setInterval(()=>{if(data&&!document.hidden)call().catch(e=>say(e.message))},10000);
