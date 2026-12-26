(function(){
'use strict';

/* ═════════ الإعدادات ═════════ */
const API = 'https://script.google.com/macros/s/AKfycbwaxZse5QDajIF0X3Mj17AH9LW2s6biAgMLUjXppx-Kiuml34_fhf5WLfNG7QrcIN5i/exec';
const STORE_URL = 'https://benloulououssama33-cpu.github.io/Lamsa/';
const POLL_MS = 60000;
const STATUS = {
  New:'جديد', Confirmed:'مؤكد', Shipped:'تم الشحن', Delivered:'تم التسليم', Returned:'مرتجع', Cancelled:'ملغى'
};
const STATUS_KEYS = Object.keys(STATUS);
const COUNTED = ['Confirmed','Shipped','Delivered'];      // تُحسب كمبيعات مؤكدة

/* ═════════ أدوات ═════════ */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v==null?'':v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => (Math.round(Number(n)||0)).toLocaleString('en-US');
const money = n => fmt(n) + ' دج';
const lsGet = k => { try { return localStorage.getItem(k); } catch(e){ return null; } };
const lsSet = (k,v) => { try { v==null ? localStorage.removeItem(k) : localStorage.setItem(k,v); } catch(e){} };
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/.test(u||'') ? u : '';
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(()=>fn(...a), ms); }; };

function toast(msg, type='ok'){
  const el = document.createElement('div');
  el.className = 'toast ' + type; el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(()=>el.remove(), type==='err' ? 5000 : 3000);
}

function normPhoneWa(p){
  let d = String(p||'').replace(/\D/g,'');
  if(d.startsWith('00')) d = d.slice(2);
  if(d.startsWith('0')) d = '213' + d.slice(1);
  return d;
}
function dayKey(d){ return String(d||'').slice(0,10); }
function parseDate(s){ const d = new Date(String(s||'').replace(' ','T')); return isNaN(d) ? null : d; }
function ago(s){
  const d = parseDate(s); if(!d) return s||'';
  const today = new Date(); const k = dayKey(s);
  const iso = x => x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  const hm = String(s).slice(11,16);
  if(k===iso(today)) return 'اليوم ' + hm;
  const y = new Date(today); y.setDate(y.getDate()-1);
  if(k===iso(y)) return 'أمس ' + hm;
  return k.slice(8,10)+'/'+k.slice(5,7)+' '+hm;
}

/* ═════════ الحالة ═════════ */
const S = {
  token: lsGet('lamsa_adm_token'),
  orders: [], products: [],
  tab: 'orders',
  of: { status:'all', type:'all', q:'' },
  pf: { f:'all', q:'', c:'all' },
  cats: [{id:'A',name:'كامل'},{id:'B',name:'اليد'},{id:'C',name:'أطفال'},{id:'D',name:'أصابع'},{id:'F',name:'الأرجل'},{id:'H',name:'تاتو'},{id:'J',name:'خلخال'},{id:'M',name:'تاتو وخلخال'},{id:'N',name:'اليد'}],
  range: '7',
  loaded: { orders:false, products:false },
  knownIds: null,
  sheetOpen: false,
  syncedAt: null
};

/* ═════════ الاتصال بالخادم ═════════ */
async function api(action, payload){
  const ctl = new AbortController();
  const timer = setTimeout(()=>ctl.abort(), 45000);
  try{
    const res = await fetch(API, {
      method:'POST',
      headers:{'Content-Type':'text/plain;charset=utf-8'},
      body: JSON.stringify(Object.assign({ action, token:S.token }, payload||{})),
      signal: ctl.signal
    });
    const data = await res.json();
    if(data && data.auth===false){ doLogout(true); throw new Error(data.message || 'انتهت الجلسة'); }
    if(!data || !data.success) throw new Error((data && data.message) || 'فشل الطلب');
    return data;
  }catch(e){
    if(e.name==='AbortError') throw new Error('انتهت مهلة الاتصال');
    if(e instanceof TypeError) throw new Error('تعذر الاتصال بالإنترنت');
    throw e;
  }finally{ clearTimeout(timer); }
}

/* ═════════ الدخول والخروج ═════════ */
function showLogin(){ $('#app').classList.add('hidden'); $('#login').classList.remove('hidden'); $('#pass').value=''; }
function showApp(){ $('#login').classList.add('hidden'); $('#app').classList.remove('hidden'); switchTab(S.tab); }

$('#loginForm').addEventListener('submit', async e=>{
  e.preventDefault();
  const btn = $('#loginBtn'), err = $('#loginErr');
  err.textContent=''; btn.disabled=true; btn.textContent='جارٍ التحقق…';
  try{
    const res = await fetch(API, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
      body: JSON.stringify({ action:'adminLogin', password: $('#pass').value }) });
    const data = await res.json();
    if(data && data.success && data.token){
      S.token = data.token; lsSet('lamsa_adm_token', S.token);
      S.loaded = { orders:false, products:false }; S.knownIds = null;
      showApp();
    } else {
      err.textContent = (data && data.message) || 'كلمة السر غير صحيحة';
    }
  }catch(ex){
    err.textContent = 'تعذر الاتصال بالخادم، تحققي من الإنترنت';
  }finally{ btn.disabled=false; btn.textContent='دخول'; }
});

function doLogout(expired){
  if(!expired && S.token){ fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'logout',token:S.token})}).catch(()=>{}); }
  S.token = null; lsSet('lamsa_adm_token', null);
  S.orders = []; S.products = []; S.loaded = { orders:false, products:false };
  closeSheet(); showLogin();
  if(expired) toast('انتهت الجلسة، سجّلي الدخول من جديد','warn');
}
$('#logoutBtn').addEventListener('click', ()=>{ if(confirm('تسجيل الخروج؟')) doLogout(false); });

/* ═════════ التبويبات ═════════ */
function switchTab(tab){
  S.tab = tab;
  $$('.tab').forEach(t=>t.classList.toggle('on', t.dataset.tab===tab));
  $('#fab').classList.toggle('hidden', tab!=='products' && tab!=='invoices');
  $('#fab').lastChild.textContent = tab==='invoices' ? 'فاتورة جديدة' : 'منتج جديد';
  $('#subtitle').textContent = { orders:'إدارة الطلبات', stats:'الإحصائيات', products:'المنتجات والمخزون', invoices:'الفواتير' }[tab];
  $('#view').scrollTop = 0;
  if(tab==='orders') renderOrdersShell();
  if(tab==='stats') renderStats();
  if(tab==='products') renderProductsShell();
  if(tab==='invoices' && window.LA && LA.renderInvoices) LA.renderInvoices();
}
$('#tabs').addEventListener('click', e=>{ const b = e.target.closest('.tab'); if(b) switchTab(b.dataset.tab); });

async function refresh(silent){
  const btn = $('#refreshBtn'); btn.classList.add('spin');
  try{
    const jobs = [loadOrders(silent)];
    if(S.tab==='products' || S.loaded.products) jobs.push(loadProducts());
    await Promise.all(jobs);
    S.syncedAt = new Date();
    if(S.tab==='orders') renderOrdersList(); else switchTab(S.tab);
  }catch(e){ if(!silent) toast(e.message,'err'); }
  finally{ btn.classList.remove('spin'); }
}
$('#refreshBtn').addEventListener('click', ()=>refresh(false));

/* ═════════ تنبيه: الخادم قديم ═════════ */
const NEED_V = 3;
function checkServer(data){ $('#srvWarn').classList.toggle('hidden', !!(data && data.v >= NEED_V)); }

/* ═════════ الطلبات ═════════ */
async function loadOrders(silent){
  const data = await api('listOrders');
  checkServer(data);
  const fresh = data.orders || [];
  if(S.knownIds){
    const added = fresh.filter(o => !S.knownIds.has(o.type+':'+o.id) && o.status==='New');
    if(added.length){
      toast('🔔 ' + (added.length===1 ? 'طلب جديد من ' + added[0].name : added.length + ' طلبات جديدة'), 'warn');
      try{ navigator.vibrate && navigator.vibrate([120,60,120]); }catch(e){}
    }
  }
  S.knownIds = new Set(fresh.map(o=>o.type+':'+o.id));
  S.orders = fresh; S.loaded.orders = true;
  updateNewDot();
}
function updateNewDot(){
  const n = S.orders.filter(o=>o.status==='New').length;
  const d = $('#newDot'); d.textContent = n; d.classList.toggle('hidden', !n);
  document.title = (n ? '('+n+') ' : '') + 'LAMSA | إدارة الطلبات';
}

function renderOrdersShell(){
  $('#view').innerHTML = `
    <div class="search"><input id="oq" type="search" placeholder="ابحثي: اسم، هاتف، رقم الطلب، ولاية…" value="${esc(S.of.q)}"></div>
    <div class="chips" id="ochips"></div>
    <div class="seg" id="otype">
      <button data-t="all">الكل</button><button data-t="retail">تجزئة</button><button data-t="wholesale">جملة</button>
    </div>
    <div class="sync" id="osync"></div>
    <div id="olist"></div>`;
  $('#oq').addEventListener('input', debounce(e=>{ S.of.q = e.target.value.trim().toLowerCase(); renderOrdersList(); }, 180));
  $('#otype').addEventListener('click', e=>{ const b=e.target.closest('button'); if(!b) return; S.of.type=b.dataset.t; renderOrdersList(); });
  $('#ochips').addEventListener('click', e=>{ const b=e.target.closest('.chip'); if(!b) return; S.of.status=b.dataset.s; renderOrdersList(); });
  if(!S.loaded.orders){
    $('#olist').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    renderOrdersChips();
    loadOrders(true).then(()=>{ S.syncedAt=new Date(); if(S.tab==='orders') renderOrdersList(); }).catch(e=>{
      if(S.tab==='orders') $('#olist').innerHTML = `<div class="empty">${esc(e.message)}<br><br><button class="btn btn--dark" id="retry">إعادة المحاولة</button></div>`;
      const r = $('#retry'); if(r) r.onclick = ()=>renderOrdersShell();
    });
  } else renderOrdersList();
}

function orderMatches(o){
  if(S.of.type!=='all' && o.type!==S.of.type) return false;
  if(S.of.status!=='all' && o.status!==S.of.status) return false;
  if(S.of.q){
    const hay = [o.id,o.name,o.phone,o.wilaya,o.commune,o.productsText].join(' ').toLowerCase();
    if(!hay.includes(S.of.q)) return false;
  }
  return true;
}
function renderOrdersChips(){
  const base = S.orders.filter(o => (S.of.type==='all'||o.type===S.of.type));
  const count = k => k==='all' ? base.length : base.filter(o=>o.status===k).length;
  $('#ochips').innerHTML = ['all'].concat(STATUS_KEYS).map(k =>
    `<button class="chip ${S.of.status===k?'on':''}" data-s="${k}">${k==='all'?'الكل':STATUS[k]}<b>${count(k)}</b></button>`).join('');
}
function renderOrdersList(){
  if(S.tab!=='orders' || !$('#olist')) return;
  renderOrdersChips();
  $$('#otype button').forEach(b=>b.classList.toggle('on', b.dataset.t===S.of.type));
  $('#osync').textContent = S.syncedAt ? 'آخر تحديث: ' + S.syncedAt.toTimeString().slice(0,5) + ' · ' + S.orders.length + ' طلب' : '';
  const list = S.orders.filter(orderMatches);
  if(!list.length){
    $('#olist').innerHTML = `<div class="empty">${S.orders.length ? 'لا توجد طلبات مطابقة' : 'لا توجد طلبات بعد'}</div>`;
    return;
  }
  $('#olist').innerHTML = list.slice(0,300).map(o => `
    <article class="card order ${o.status==='New'?'new':''}" data-k="${esc(o.type+':'+o.id)}">
      <div class="row"><span class="name">${esc(o.name)}</span><span class="badge st-${esc(o.status)}">${esc(STATUS[o.status]||o.status)}</span></div>
      <div class="meta">${esc(o.id)} · ${esc(ago(o.date))} · ${o.type==='wholesale'?'جملة':'تجزئة'}</div>
      <div class="meta">${esc(o.wilaya)}${o.commune?' - '+esc(o.commune):''}</div>
      <div class="items">${esc(itemsText(o))}</div>
      <div class="row"><b class="total">${money(o.total)}</b><span class="meta">${o.qty} قطعة</span></div>
    </article>`).join('') + (list.length>300 ? `<div class="sync">يُعرض أحدث 300 طلب، استعملي البحث للمزيد</div>` : '');
}
$('#view').addEventListener('click', e=>{
  const c = e.target.closest('.order');
  if(c){ const o = S.orders.find(x => x.type+':'+x.id === c.dataset.k); if(o) openOrder(o); }
});

// فئة المنتج من بادئة كوده (A-01 → كامل)
function itemCatLabel(code){
  const m = /^([A-Za-z])-/.exec(String(code||'')); if(!m) return '';
  const c = S.cats.find(x=>x.id===m[1].toUpperCase()); return c ? c.name : '';
}
function itemTag(i){ const l = itemCatLabel(i.code); return i.code ? i.code + (l ? ' · ' + l : '') : ''; }
function itemsText(o){
  return (o.items && o.items.length)
    ? o.items.map(i => i.name + (i.code ? ' [' + itemTag(i) + ']' : '') + ' ×' + i.qty).join('، ')
    : o.productsText;
}
function orderMessage(o){
  return `السلام عليكم ${o.name} 🌸\nمعكِ متجر لمسة بخصوص طلبكِ رقم ${o.id}:\n${itemsText(o)}\nالمجموع: ${fmt(o.total)} دج (الدفع عند الاستلام)\nهل نؤكد الطلب؟`;
}
function openOrder(o){
  const itemsHtml = (o.items && o.items.length)
    ? o.items.map(i=>`<div class="line"><span>${esc(i.name)} × ${esc(i.qty)}${itemTag(i)?`<small style="display:block;color:var(--ink-3);font-size:12px;margin-top:2px">${esc(itemTag(i))}</small>`:''}</span><b>${money((i.price||0)*(i.qty||0))}</b></div>`).join('')
    : `<div class="line"><span>${esc(o.productsText)}</span></div>`;
  const wa = normPhoneWa(o.phone);
  openSheet(`
    <div class="row"><h2>${esc(o.name)}</h2><span class="badge st-${esc(o.status)}">${esc(STATUS[o.status]||o.status)}</span></div>
    <div class="meta">${esc(o.id)} · ${esc(o.date)} · ${o.type==='wholesale'?'جملة':'تجزئة'}</div>
    <div class="actions">
      <a class="btn btn--dark" href="tel:${esc(o.phone)}">📞 اتصال</a>
      <a class="btn btn--gold" target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}?text=${encodeURIComponent(orderMessage(o))}">💬 واتساب</a>
      <button class="btn btn--line" id="copyAddr">📋 نسخ</button>
    </div>
    <dl class="kv">
      <dt>الهاتف</dt><dd dir="ltr" style="text-align:right">${esc(o.phone)}</dd>
      <dt>الولاية</dt><dd>${esc(o.wilaya)}</dd>
      <dt>البلدية</dt><dd>${esc(o.commune)}</dd>
      <dt>العنوان</dt><dd>${esc(o.address)||'—'}</dd>
      <dt>ملاحظات</dt><dd>${esc(o.notes)||'—'}</dd>
    </dl>
    <div class="lines">${itemsHtml}<div class="line sum"><span>المجموع (${o.qty} قطعة)</span><span>${money(o.total)}</span></div></div>
    <div class="sec-title">تغيير الحالة</div>
    <div class="stgrid" id="stgrid">${STATUS_KEYS.map(k=>`<button class="stbtn st-${k} ${o.status===k?'on':''}" data-s="${k}">${STATUS[k]}</button>`).join('')}</div>
    <p class="meta" style="margin-top:10px">${o.stockApplied ? '✔ تم خصم المخزون لهذا الطلب' : 'المخزون يُخصم تلقائياً عند التأكيد، ويُرجَع عند الإلغاء أو الإرجاع.'}</p>
    <div class="actions" style="margin-top:14px">
      <button class="btn btn--dark" id="mkInvoice">🧾 إنشاء فاتورة</button>
      <button class="btn btn--danger" id="delOrder">🗑 حذف الطلب</button>
    </div>
  `);
  $('#mkInvoice').onclick = ()=>{ hideSheetNow(); switchTab('invoices'); setTimeout(()=>LA.openInvoiceForm({ type:'customer', party:o.name, phone:o.phone,
    address:[o.wilaya,o.commune,o.address].filter(Boolean).join(' - '), orderRef:o.id,
    items:(o.items&&o.items.length?o.items:[]).map(i=>({code:i.code||'', name:i.name, qty:i.qty, price:i.price})) }), 60); };
  $('#delOrder').onclick = async ()=>{
    const msg = 'حذف الطلب ' + o.id + ' نهائياً؟' + (o.stockApplied ? '\nسيُرجَع المخزون الذي خُصم له.' : '') + '\nلا يمكن التراجع.';
    if(!confirm(msg)) return;
    const b = $('#delOrder'); b.disabled = true; b.textContent = 'جارٍ الحذف…';
    try{
      const r = await api('deleteOrder', { type:o.type, id:o.id });
      S.orders = S.orders.filter(x=>!(x.type===o.type && x.id===o.id));
      if(S.knownIds) S.knownIds.delete(o.type+':'+o.id);
      S.loaded.products = false;
      updateNewDot(); renderOrdersList();
      toast('تم حذف الطلب' + (r.stockRestored ? ' وإرجاع المخزون' : ''));
      closeSheet();
    }catch(ex){ toast(ex.message,'err'); b.disabled=false; b.textContent='🗑 حذف الطلب'; }
  };
  $('#copyAddr').onclick = ()=>{
    const txt = [o.name, o.phone, o.wilaya + ' - ' + o.commune, o.address].filter(Boolean).join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(()=>toast('تم نسخ بيانات الزبونة'), ()=>toast('تعذر النسخ','err'));
  };
  $('#stgrid').onclick = async e=>{
    const b = e.target.closest('.stbtn'); if(!b || b.dataset.s===o.status) return;
    const st = b.dataset.s;
    if((st==='Cancelled'||st==='Returned') && !confirm('تأكيد تغيير الحالة إلى "'+STATUS[st]+'"؟')) return;
    $$('#stgrid .stbtn').forEach(x=>x.disabled=true);
    try{
      const r = await api('updateStatus', { type:o.type, id:o.id, status:st });
      o.status = st; o.stockApplied = r.stockApplied;
      S.loaded.products = false;       // المخزون تغيّر
      updateNewDot(); renderOrdersList();
      toast('تم تحديث الحالة: ' + STATUS[st]);
      if(r.shortages && r.shortages.length) toast('⚠ مخزون سالب: ' + r.shortages.join('، '), 'warn');
      if(r.stockSkipped) toast('طلب قديم بدون أكواد منتجات: لم يُعدَّل المخزون', 'warn');
      closeSheet();
    }catch(ex){ toast(ex.message,'err'); $$('#stgrid .stbtn').forEach(x=>x.disabled=false); }
  };
}

/* ═════════ الإحصائيات ═════════ */
function parseLegacyItems(text){
  return String(text||'').split(', ').map(s=>{ const m=/^(.*) x(\d+)$/.exec(s.trim()); return m ? {name:m[1], qty:+m[2]} : null; }).filter(Boolean);
}
function renderStats(){
  const v = $('#view');
  if(!S.loaded.orders){
    v.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';
    loadOrders(true).then(()=>{ S.syncedAt=new Date(); if(S.tab==='stats') renderStats(); }).catch(e=>{ v.innerHTML = `<div class="empty">${esc(e.message)}</div>`; });
    return;
  }
  const days = S.range==='all' ? null : parseInt(S.range,10);
  const now = new Date(); now.setHours(0,0,0,0);
  const from = days ? new Date(now.getTime() - (days-1)*86400000) : null;
  const inRange = S.orders.filter(o => { if(!from) return true; const d=parseDate(o.date); return d && d >= from; });
  const sold = inRange.filter(o=>COUNTED.includes(o.status));
  const pending = inRange.filter(o=>o.status==='New');
  const bad = inRange.filter(o=>o.status==='Cancelled'||o.status==='Returned');
  const rev = sold.reduce((s,o)=>s+o.total,0);
  const decided = sold.length + bad.length;

  // الأعمدة اليومية
  const span = days ? Math.min(days,30) : 14;
  const buckets = [];
  for(let i=span-1;i>=0;i--){
    const d = new Date(now.getTime() - i*86400000);
    const k = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    buckets.push({ k, label:String(d.getDate()), v:0, n:0 });
  }
  const bmap = Object.fromEntries(buckets.map(b=>[b.k,b]));
  S.orders.forEach(o=>{ const b = bmap[dayKey(o.date)]; if(b && COUNTED.includes(o.status)){ b.v += o.total; b.n++; } });
  const maxV = Math.max(1, ...buckets.map(b=>b.v));

  // أكثر المنتجات والولايات
  const prod = {}, wil = {};
  inRange.filter(o=>o.status!=='Cancelled' && o.status!=='Returned').forEach(o=>{
    const its = (o.items && o.items.length) ? o.items : parseLegacyItems(o.productsText);
    its.forEach(i=>{ const k=(i.code?i.code+' · ':'')+(i.name||i.code); prod[k]=(prod[k]||0)+(+i.qty||0); });
    wil[o.wilaya] = (wil[o.wilaya]||0) + 1;
  });
  const top = obj => Object.entries(obj).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const hbars = (arr, unit) => arr.length ? arr.map(([k,n])=>`
      <div class="hbar"><div class="row"><span>${esc(k)}</span><b>${n} ${unit}</b></div><div class="track"><i style="width:${Math.round(n/arr[0][1]*100)}%"></i></div></div>`).join('')
    : '<div class="meta">لا توجد بيانات</div>';
  const stCount = STATUS_KEYS.map(k=>[STATUS[k], inRange.filter(o=>o.status===k).length]).filter(x=>x[1]);

  v.innerHTML = `
    <div class="chips" id="rchips">${[['1','اليوم'],['7','7 أيام'],['30','30 يوماً'],['all','الكل']].map(([k,l])=>`<button class="chip ${S.range===k?'on':''}" data-r="${k}">${l}</button>`).join('')}</div>
    <div class="kpis">
      <div class="kpi gold"><small>المبيعات المؤكدة</small><b>${money(rev)}</b></div>
      <div class="kpi"><small>عدد الطلبات</small><b>${inRange.length}</b></div>
      <div class="kpi"><small>بانتظار التأكيد</small><b>${pending.length}</b><small>${money(pending.reduce((s,o)=>s+o.total,0))}</small></div>
      <div class="kpi"><small>متوسط الطلب</small><b>${money(sold.length ? rev/sold.length : 0)}</b></div>
      <div class="kpi"><small>مؤكد / مُسلَّم</small><b>${sold.length}</b></div>
      <div class="kpi"><small>إلغاء + مرتجع</small><b>${bad.length}</b><small>${decided ? Math.round(bad.length/decided*100) : 0}% من المحسومة</small></div>
    </div>
    <div class="card"><h3>المبيعات المؤكدة يومياً (آخر ${span} يوماً)</h3>
      <div class="bars">${buckets.map(b=>`<div class="bar" title="${esc(b.k)}: ${fmt(b.v)} دج"><i class="${b.v?'':'zero'}" style="height:${b.v?Math.max(4,Math.round(b.v/maxV*100)):2}%"></i></div>`).join('')}</div>
      <div class="bar-labels">${buckets.map((b,i)=>`<span>${(span<=14 || i%2===0) ? b.label : ''}</span>`).join('')}</div>
    </div>
    <div class="card"><h3>حسب الحالة</h3>${hbars(stCount,'طلب')}</div>
    <div class="card"><h3>أكثر المنتجات طلباً</h3>${hbars(top(prod),'قطعة')}</div>
    <div class="card"><h3>أكثر الولايات</h3>${hbars(top(wil),'طلب')}</div>
    <div class="sync">المبيعات المؤكدة = الحالات: مؤكد، تم الشحن، تم التسليم</div>`;
  $('#rchips').onclick = e=>{ const b=e.target.closest('.chip'); if(b){ S.range=b.dataset.r; renderStats(); } };
}

/* ═════════ المنتجات والمخزون ═════════ */
async function loadProducts(){
  const data = await api('listProducts');
  checkServer(data);
  S.products = data.products || []; S.loaded.products = true;
  if(Array.isArray(data.categories) && data.categories.length) S.cats = data.categories;
}
const catLabel = id => (S.cats.find(c=>c.id===id)||{}).name || '';
function renderProductsShell(){
  $('#view').innerHTML = `
    <div class="search"><input id="pq" type="search" placeholder="ابحثي عن منتج بالاسم أو الكود…" value="${esc(S.pf.q)}"></div>
    <div class="chips" id="pchips"></div>
    <div class="chips" id="cchips"></div>
    <div class="sync" id="psync"></div>
    <div id="plist"></div>`;
  $('#pq').addEventListener('input', debounce(e=>{ S.pf.q = e.target.value.trim().toLowerCase(); renderProductsList(); }, 150));
  $('#pchips').addEventListener('click', e=>{ const b=e.target.closest('.chip'); if(b){ S.pf.f=b.dataset.f; renderProductsList(); } });
  $('#cchips').addEventListener('click', e=>{ const b=e.target.closest('.chip'); if(b){ S.pf.c=b.dataset.c; renderProductsList(); } });
  if(!S.loaded.products){
    $('#plist').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    loadProducts().then(()=>{ if(S.tab==='products') renderProductsList(); }).catch(e=>{
      if(S.tab==='products') $('#plist').innerHTML = `<div class="empty">${esc(e.message)}<br><br><button class="btn btn--dark" id="retryP">إعادة المحاولة</button></div>`;
      const r = $('#retryP'); if(r) r.onclick = ()=>renderProductsShell();
    });
  } else renderProductsList();
}
function pMatch(p){
  if(S.pf.q && !(p.name+' '+p.code).toLowerCase().includes(S.pf.q)) return false;
  if(S.pf.c!=='all' && p.cat!==S.pf.c) return false;
  if(S.pf.f==='out') return p.stock<=0;
  if(S.pf.f==='low') return p.stock>0 && p.stock<=5;
  if(S.pf.f==='off') return !p.active;
  return true;
}
function renderProductsList(){
  if(S.tab!=='products' || !$('#plist')) return;
  const cnt = f => S.products.filter(p=>f==='out'?p.stock<=0 : f==='low'?(p.stock>0&&p.stock<=5) : f==='off'?!p.active : true).length;
  $('#pchips').innerHTML = [['all','الكل'],['out','نفدت'],['low','منخفضة'],['off','مخفية']].map(([k,l])=>`<button class="chip ${S.pf.f===k?'on':''}" data-f="${k}">${l}<b>${cnt(k)}</b></button>`).join('');
  const ccount = id => S.products.filter(p=>p.cat===id).length;
  $('#cchips').innerHTML = [['all','كل الفئات',S.products.length]].concat(S.cats.map(c=>[c.id, c.id+' · '+c.name, ccount(c.id)]))
    .map(([k,l,n])=>`<button class="chip ${S.pf.c===k?'on':''}" data-c="${k}">${esc(l)}<b>${n}</b></button>`).join('');
  $('#psync').textContent = S.products.length + ' منتج · اضغطي على المنتج للتعديل، واستعملي + / − لتعديل المخزون';
  const list = S.products.filter(pMatch);
  if(!list.length){ $('#plist').innerHTML = `<div class="empty">${S.products.length?'لا توجد منتجات مطابقة':'لا توجد منتجات في ورقة Products بعد.<br>اضغطي «منتج جديد» للإضافة.'}</div>`; return; }
  $('#plist').innerHTML = list.map(p => {
    const img = safeUrl(p.image);
    return `<div class="prow ${p.active?'':'off'}" data-code="${esc(p.code)}">
      <div class="thumb">${img ? `<img loading="lazy" src="${esc(img)}" alt="">` : 'بدون صورة'}</div>
      <div class="pinfo" data-edit="1"><b>${esc(p.name)}</b><small>${esc(p.code)} · ${esc(catLabel(p.cat))} · ${fmt(p.price)} / جملة ${fmt(p.ws)}${p.active?'':' · مخفي'}</small></div>
      <button class="addstock" data-act="add" aria-label="إدخال مخزون جديد" title="إدخال مخزون جديد">📥</button>
      <div class="stepper"><button data-act="inc" aria-label="زيادة">+</button><input type="number" inputmode="numeric" value="${p.stock}" class="${p.stock<=0?'out':p.stock<=5?'low':''}" aria-label="المخزون"><button data-act="dec" aria-label="نقصان">−</button></div>
    </div>`;
  }).join('');
}

const saveStock = debounce(async (code, row)=>{
  const p = S.products.find(x=>x.code===code); if(!p) return;
  const target = p.stock;
  row.classList.add('saving');
  try{ await api('setStock', { code, stock:target }); }
  catch(e){ toast(e.message,'err'); loadProducts().then(()=>renderProductsList()).catch(()=>{}); }
  finally{ row.classList.remove('saving'); }
}, 600);

function applyStock(row, p, value){
  p.stock = Math.max(-999999, Math.round(Number(value)||0));
  const inp = $('input', row); inp.value = p.stock;
  inp.className = p.stock<=0 ? 'out' : p.stock<=5 ? 'low' : '';
  saveStock(p.code, row);
}
$('#view').addEventListener('click', e=>{
  const row = e.target.closest('.prow'); if(!row) return;
  const p = S.products.find(x=>x.code===row.dataset.code); if(!p) return;
  const act = e.target.closest('[data-act]');
  if(act && act.dataset.act==='add'){ openAddStock(p); return; }
  if(act){ applyStock(row, p, p.stock + (act.dataset.act==='inc' ? 1 : -1)); return; }
  if(e.target.closest('[data-edit]')) openProductForm(p);
});
$('#view').addEventListener('change', e=>{
  if(!e.target.matches('.stepper input')) return;
  const row = e.target.closest('.prow'); const p = S.products.find(x=>x.code===row.dataset.code);
  if(p) applyStock(row, p, e.target.value);
});
$('#fab').addEventListener('click', ()=>{ if(S.tab==='invoices' && window.LA) LA.openInvoiceForm(null); else openProductForm(null); });

/* ───── إدخال مخزون جديد: الكمية الواصلة تُجمع على الحالي ───── */
function openAddStock(p){
  openSheet(`
    <h2>إدخال مخزون</h2>
    <p class="meta">${esc(p.name)} · ${esc(p.code)}</p>
    <form id="asForm" autocomplete="off">
      <div class="asbox"><div><small>المخزون الحالي</small><b id="asNow">${p.stock}</b></div><div class="asplus">+</div>
        <div><small>الكمية الجديدة</small><input type="number" inputmode="numeric" id="asQty" min="1" placeholder="0" required></div>
        <div class="asplus">=</div><div><small>المخزون بعد الإضافة</small><b id="asAfter" class="gold">${p.stock}</b></div></div>
      <button class="btn btn--gold btn--block" id="asSave" type="submit">إضافة إلى المخزون</button>
    </form>`);
  const inp = $('#asQty'); setTimeout(()=>inp.focus(), 120);
  inp.addEventListener('input', ()=>{ $('#asAfter').textContent = p.stock + (Math.round(Number(inp.value))||0); });
  $('#asForm').addEventListener('submit', async e=>{
    e.preventDefault();
    const q = Math.round(Number(inp.value)); if(!q) return;
    const b = $('#asSave'); b.disabled = true; b.textContent = 'جارٍ الحفظ…';
    try{
      const r = await api('addStock', { code:p.code, qty:q });
      p.stock = r.stock; toast('أُضيف ' + q + ' قطعة · المخزون الآن ' + r.stock);
      closeSheet(); renderProductsList();
    }catch(ex){ toast(ex.message,'err'); b.disabled=false; b.textContent='إضافة إلى المخزون'; }
  });
}

/* ───── نموذج المنتج ───── */
function openProductForm(p){
  const isNew = !p;
  const d = p || { code:'', cat:(S.pf.c!=='all'?S.pf.c:'D'), name:'', price:450, ws:320, old:'', badge:'', image:'', applied:'', image3:'', active:true, stock:20 };
  openSheet(`
    <h2>${isNew ? 'إضافة منتج جديد' : 'تعديل المنتج'}</h2>
    <p class="meta" style="margin-bottom:12px">${isNew ? 'الكود يُولَّد تلقائياً' : 'الكود: ' + esc(d.code)}</p>
    <form id="pform" autocomplete="off">
      <div class="fg"><label>الفئة *</label><select name="category">${S.cats.map(c=>`<option value="${esc(c.id)}" ${c.id===d.cat?'selected':''}>${esc(c.id)} · ${esc(c.name)}</option>`).join('')}</select><div class="hint">${isNew?'يبدأ كود المنتج بحرف الفئة':'تغيير الفئة ينقل المنتج لفئته الجديدة ويبقى الكود كما هو'}</div></div>
      <div class="fg"><label>اسم المنتج *</label><input type="text" name="name" required maxlength="120" value="${esc(d.name)}"></div>
      <div class="g2">
        <div class="fg"><label>سعر التجزئة (دج) *</label><input type="number" inputmode="numeric" name="price" required min="0" value="${esc(d.price)}"></div>
        <div class="fg"><label>سعر الجملة (دج) *</label><input type="number" inputmode="numeric" name="ws" required min="0" value="${esc(d.ws)}"></div>
      </div>
      <div class="g2">
        <div class="fg"><label>السعر القديم (اختياري)</label><input type="number" inputmode="numeric" name="old" min="0" value="${d.old==null?'':esc(d.old)}"><div class="hint">يظهر مشطوباً للتخفيض</div></div>
        <div class="fg"><label>المخزون</label><input type="number" inputmode="numeric" name="stock" value="${esc(d.stock)}"></div>
      </div>
      <div class="fg"><label>شارة (اختياري)</label><input type="text" name="badge" maxlength="20" placeholder="مثال: جديد" value="${esc(d.badge||'')}"></div>
      ${imgField('image','الصورة الرئيسية (الستيكر)', d.image)}
      ${imgField('applied','الصورة الثانية (مثلاً على اليد)', d.applied)}
      ${imgField('image3','الصورة الثالثة (اختياري)', d.image3)}
      <label class="switch"><span>المنتج ظاهر في المتجر</span><input type="checkbox" name="active" ${d.active?'checked':''}></label>
      <button class="btn btn--gold btn--block" id="psave" type="submit">${isNew ? 'إضافة المنتج' : 'حفظ التعديلات'}</button>
    </form>`);
  const form = $('#pform');
  $$('[data-pick]', form).forEach(btn=>{
    btn.onclick = ()=>$('input[type=file]', btn.closest('.fg')).click();
  });
  $$('input[type=file]', form).forEach(fi=>{
    fi.onchange = async ()=>{
      const f = fi.files[0]; if(!f) return;
      const fg = fi.closest('.fg'), name = fg.dataset.f, btn = $('[data-pick]', fg);
      btn.disabled = true; btn.textContent = 'جارٍ الرفع…';
      try{
        const { b64 } = await shrinkImage(f, 1200);
        const r = await api('uploadImage', { mime:'image/jpeg', data:b64 });
        form.elements[name].value = r.url; previewImg(fg, r.url);
        toast('تم رفع الصورة');
      }catch(e){ toast(e.message || 'تعذر رفع الصورة','err'); }
      finally{ btn.disabled=false; btn.textContent='📷 رفع صورة'; fi.value=''; }
    };
  });
  $$('input[type=url]', form).forEach(u=>u.addEventListener('input', ()=>previewImg(u.closest('.fg'), u.value)));
  form.addEventListener('submit', async e=>{
    e.preventDefault();
    const f = form.elements, btn = $('#psave');
    const body = {
      code: d.code, category: f.category.value, name:f.name.value, price:f.price.value, ws:f.ws.value, old:f.old.value,
      badge:f.badge.value, image:f.image.value.trim(), applied:f.applied.value.trim(), image3:f.image3.value.trim(),
      stock:f.stock.value, active:f.active.checked
    };
    btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
    try{
      const r = await api('saveProduct', { product: body });
      const i = S.products.findIndex(x=>x.code===r.product.code);
      if(i>=0) S.products[i] = r.product; else S.products.push(r.product);
      toast(isNew ? 'تمت إضافة المنتج ' + r.product.code : 'تم حفظ التعديلات');
      closeSheet(); renderProductsList();
    }catch(ex){ toast(ex.message,'err'); btn.disabled=false; btn.textContent = isNew ? 'إضافة المنتج' : 'حفظ التعديلات'; }
  });
}
function imgField(name, label, url){
  const u = safeUrl(url);
  return `<div class="fg" data-f="${name}"><label>${label}</label>
    <div class="imgbox"><div class="thumb">${u?`<img src="${esc(u)}" alt="">`:'—'}</div>
      <div class="col"><button type="button" class="btn btn--line" data-pick="1">📷 رفع صورة</button>
      <input type="url" name="${name}" placeholder="أو الصقي رابط الصورة https://…" value="${esc(url||'')}"></div></div>
    <input type="file" accept="image/*" class="hidden"></div>`;
}
function previewImg(fg, url){
  const t = $('.thumb', fg), u = safeUrl(url);
  t.innerHTML = u ? `<img src="${esc(u)}" alt="">` : '—';
}
function shrinkImage(file, maxSide){
  return new Promise((resolve, reject)=>{
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = ()=>{
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
      const g = c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(url);
      resolve({ b64: c.toDataURL('image/jpeg', .85).split(',')[1] });
    };
    img.onerror = ()=>{ URL.revokeObjectURL(url); reject(new Error('تعذر قراءة الصورة')); };
    img.src = url;
  });
}

/* ═════════ Sheet (نافذة سفلية) ═════════ */
function openSheet(html){
  $('#sheet').innerHTML = '<div class="sheet__grip"></div>' + html;
  $('#sheetWrap').classList.remove('hidden');
  $('#sheet').scrollTop = 0;
  if(!S.sheetOpen){ S.sheetOpen = true; try{ history.pushState({sheet:1},''); }catch(e){} }
}
function hideSheet(){ S.sheetOpen = false; $('#sheetWrap').classList.add('hidden'); $('#sheet').innerHTML=''; }
function hideSheetNow(){ if(S.sheetOpen) hideSheet(); }
function closeSheet(){
  if(!S.sheetOpen) return;
  try{ history.back(); }catch(e){ hideSheet(); }
}
window.addEventListener('popstate', ()=>{ if(S.sheetOpen) hideSheet(); });
$('#sheetWrap').addEventListener('click', e=>{ if(e.target.id==='sheetWrap') closeSheet(); });

/* ═════════ واجهة مشتركة مع invoices.js ═════════ */
window.LA = { $, $$, esc, fmt, money, toast, api, S, openSheet, closeSheet, hideSheetNow, safeUrl, catLabel, switchTab, shrinkImage, loadProducts };

/* ═════════ تشغيل ═════════ */
setInterval(()=>{ if(S.token && !document.hidden && S.tab==='orders' && !S.sheetOpen) refresh(true); }, POLL_MS);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden && S.token && !S.sheetOpen) refresh(true); });

if('serviceWorker' in navigator && !window.Capacitor && /^https?:$/.test(location.protocol)){
  window.addEventListener('load', ()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
if(S.token) showApp(); else showLogin();

})();
