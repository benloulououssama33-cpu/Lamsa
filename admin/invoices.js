/* الفواتير: فاتورة زبون (بإسم لمسة) وفاتورة توريد سلعة. تعتمد على الواجهة المشتركة LA من admin.js */
(function(){
'use strict';
const { $, $$, esc, fmt, money, toast, api, S, openSheet, closeSheet, hideSheetNow, catLabel } = window.LA;

S.invoices = [];
let ifilter = 'all';
const TYPE_LABEL = { customer:'فاتورة زبون', supply:'فاتورة توريد' };

/* ───── القائمة ───── */
LA.renderInvoices = function(){
  $('#view').innerHTML = `
    <div class="kpis" id="ikpis"></div>
    <div class="chips" id="ichips"></div>
    <div id="ilist"></div>`;
  $('#ichips').addEventListener('click', e=>{ const b=e.target.closest('.chip'); if(b){ ifilter=b.dataset.f; drawList(); } });
  $('#ilist').addEventListener('click', e=>{ const c=e.target.closest('.invcard'); if(c){ const inv=S.invoices.find(x=>x.id===c.dataset.id); if(inv) openInvoice(inv); } });
  if(S.loaded.invoices){ drawList(); return; }
  $('#ilist').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';
  loadInvoices().then(drawList).catch(e=>{
    if(S.tab==='invoices') $('#ilist').innerHTML = `<div class="empty">${esc(e.message)}<br><br><button class="btn btn--dark" id="retryI">إعادة المحاولة</button></div>`;
    const r = $('#retryI'); if(r) r.onclick = ()=>LA.renderInvoices();
  });
};
async function loadInvoices(){
  const d = await api('listInvoices');
  S.invoices = d.invoices || []; S.loaded.invoices = true;
}
function drawList(){
  if(S.tab!=='invoices' || !$('#ilist')) return;
  const cust = S.invoices.filter(i=>i.type==='customer'), sup = S.invoices.filter(i=>i.type==='supply');
  const sum = a => a.reduce((s,i)=>s+i.total,0);
  $('#ikpis').innerHTML = `
    <div class="kpi"><small>مبيعات (فواتير الزبائن)</small><b>${money(sum(cust))}</b></div>
    <div class="kpi"><small>مشتريات (التوريد)</small><b>${money(sum(sup))}</b></div>`;
  $('#ichips').innerHTML = [['all','الكل',S.invoices.length],['customer','زبائن',cust.length],['supply','توريد',sup.length]]
    .map(([k,l,n])=>`<button class="chip ${ifilter===k?'on':''}" data-f="${k}">${l}<b>${n}</b></button>`).join('');
  const list = S.invoices.filter(i=>ifilter==='all' || i.type===ifilter);
  if(!list.length){ $('#ilist').innerHTML = `<div class="empty">لا توجد فواتير بعد.<br>اضغطي «فاتورة جديدة» لإنشاء أول فاتورة.</div>`; return; }
  $('#ilist').innerHTML = list.map(i=>`
    <article class="card invcard" data-id="${esc(i.id)}">
      <div class="row"><span class="name">${esc(i.party || (i.type==='supply'?'توريد سلعة':'—'))}</span><span class="badge ${i.type==='supply'?'tb-sup':'tb-cus'}">${TYPE_LABEL[i.type]}</span></div>
      <div class="meta">${esc(i.id)} · ${esc(i.date)}</div>
      <div class="row"><b class="total">${money(i.total)}</b><span class="meta">${i.items.reduce((s,x)=>s+x.qty,0)} قطعة</span></div>
    </article>`).join('');
}

/* ───── ملخص حسب الفئة ───── */
function catSummary(items){
  const m = {};
  items.forEach(i=>{
    const k = i.cat || (/^([A-Za-z])-/.exec(i.code||'')||[])[1] || '—';
    const o = m[k] || (m[k] = { id:k, qty:0, value:0 });
    o.qty += i.qty; o.value += i.qty * i.price;
  });
  return Object.values(m).sort((a,b)=>a.id<b.id?-1:1);
}

/* ───── المستند (للعرض والطباعة) ───── */
function invoiceHtml(inv){
  const rows = inv.items.map((i,k)=>`<tr><td>${k+1}</td><td>${esc(i.name)}<small>${esc(i.code||'')}${i.cat?' · '+esc(catLabel(i.cat)||i.cat):''}</small></td><td>${esc(i.qty)}</td><td>${fmt(i.price)}</td><td>${fmt(i.qty*i.price)}</td></tr>`).join('');
  const cs = catSummary(inv.items);
  return `<div class="idoc">
    <div class="idoc__head"><img src="logo.jpg" alt=""><div><b>LAMSA لمسة</b><small>رشمات الحناء</small></div>
      <div class="idoc__title">${TYPE_LABEL[inv.type]}<small>${esc(inv.id)}</small></div></div>
    <div class="idoc__meta"><div><small>${inv.type==='supply'?'المورد':'الزبون'}</small><b>${esc(inv.party||'—')}</b>${inv.phone?`<span dir="ltr">${esc(inv.phone)}</span>`:''}${inv.address?`<span>${esc(inv.address)}</span>`:''}</div>
      <div><small>التاريخ</small><b><span dir="ltr">${esc(inv.date)}</span></b>${inv.orderRef?`<span>الطلب: <span dir="ltr">${esc(inv.orderRef)}</span></span>`:''}</div></div>
    <table class="idoc__tbl"><thead><tr><th>#</th><th>المنتج</th><th>الكمية</th><th>${inv.type==='supply'?'سعر الشراء':'السعر'}</th><th>المجموع</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="idoc__tot">
      <div><span>المجموع الجزئي</span><span>${money(inv.subtotal)}</span></div>
      ${inv.discount?`<div><span>خصم</span><span>− ${money(inv.discount)}</span></div>`:''}
      <div class="grand"><span>الإجمالي</span><span>${money(inv.total)}</span></div>
    </div>
    ${cs.length>1||inv.type==='supply'?`<div class="idoc__cats"><b>حسب الفئة</b>${cs.map(c=>`<div><span>${esc(c.id)} · ${esc(catLabel(c.id)||'')}</span><span>${c.qty} قطعة · ${money(c.value)}</span></div>`).join('')}</div>`:''}
    ${inv.notes?`<p class="idoc__note">ملاحظات: ${esc(inv.notes)}</p>`:''}
    ${inv.type==='customer'?'<p class="idoc__thanks">شكراً لثقتكم في لمسة 🌸</p>':''}
  </div>`;
}
function invoiceText(inv){
  const l = [TYPE_LABEL[inv.type] + ' ' + inv.id, 'LAMSA لمسة', inv.date, (inv.type==='supply'?'المورد: ':'الزبون: ') + (inv.party||'—'), ''];
  inv.items.forEach((i,k)=>l.push((k+1)+'. '+i.name+(i.code?' ['+i.code+']':'')+' × '+i.qty+' × '+fmt(i.price)+' = '+fmt(i.qty*i.price)));
  if(inv.discount) l.push('', 'خصم: ' + fmt(inv.discount));
  l.push('', 'الإجمالي: ' + money(inv.total));
  return l.join('\n');
}
function openInvoice(inv){
  openSheet(`${invoiceHtml(inv)}
    <div class="actions" style="margin-top:12px">
      <button class="btn btn--dark" id="invPrint">🖨 طباعة</button>
      <button class="btn btn--gold" id="invShare">📤 مشاركة</button>
      <button class="btn btn--danger" id="invDel">🗑 حذف</button>
    </div>
    <p class="meta" style="margin-top:8px">${inv.stockApplied ? (inv.type==='supply'?'✔ أُضيفت الكميات إلى المخزون':'✔ خُصمت الكميات من المخزون') : ''}</p>`);
  $('#invPrint').onclick = ()=>{
    const pa = $('#printArea'); pa.innerHTML = invoiceHtml(inv); pa.classList.remove('hidden');
    document.body.classList.add('printing');
    const done = ()=>{ document.body.classList.remove('printing'); pa.classList.add('hidden'); pa.innerHTML=''; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    try{ window.print(); }catch(e){ done(); toast('الطباعة غير متاحة هنا، استعملي المشاركة','warn'); }
  };
  $('#invShare').onclick = async ()=>{
    const text = invoiceText(inv);
    try{
      if(navigator.share){ await navigator.share({ title: TYPE_LABEL[inv.type] + ' ' + inv.id, text }); return; }
      await navigator.clipboard.writeText(text); toast('تم نسخ الفاتورة كنص');
    }catch(e){ if(e && e.name==='AbortError') return; try{ await navigator.clipboard.writeText(text); toast('تم نسخ الفاتورة كنص'); }catch(_){ toast('تعذرت المشاركة','err'); } }
  };
  $('#invDel').onclick = async ()=>{
    const msg = 'حذف الفاتورة ' + inv.id + '؟' + (inv.stockApplied ? '\n' + (inv.type==='supply' ? 'ستُخصم الكميات التي أضافتها من المخزون.' : 'ستُرجَع الكميات إلى المخزون.') : '') + '\nلا يمكن التراجع.';
    if(!confirm(msg)) return;
    const b = $('#invDel'); b.disabled = true; b.textContent = 'جارٍ الحذف…';
    try{
      await api('deleteInvoice', { id: inv.id });
      S.invoices = S.invoices.filter(x=>x.id!==inv.id); S.loaded.products = false;
      toast('تم حذف الفاتورة'); closeSheet(); drawList();
    }catch(ex){ toast(ex.message,'err'); b.disabled=false; b.textContent='🗑 حذف'; }
  };
}

/* ───── نموذج إنشاء فاتورة ───── */
LA.openInvoiceForm = async function(pre){
  if(!S.loaded.products){ try{ await LA.loadProducts(); }catch(e){ toast('تعذر تحميل المنتجات: ' + e.message,'err'); return; } }
  const f = Object.assign({ type:'customer', party:'', phone:'', address:'', notes:'', discount:0, orderRef:'', deductStock:true, lines:[] }, pre||{});
  f.lines = (pre && pre.items && pre.items.length ? pre.items : []).map(i=>({ mode: i.code?'existing':'free', code:i.code||'', name:i.name||'', qty:i.qty||1, price:i.price||0 }));
  if(!f.lines.length) f.lines.push(blank(f.type));
  if(f.orderRef) f.deductStock = false;

  function blank(type){ return { mode:'existing', code:'', name:'', qty:1, price:0, category:'D', sell:450, ws:320 }; }
  const prodOptions = ()=>{
    const groups = S.cats.map(c=>{
      const ps = S.products.filter(p=>p.cat===c.id); if(!ps.length) return '';
      return `<optgroup label="${esc(c.id+' · '+c.name)}">${ps.map(p=>`<option value="${esc(p.code)}">${esc(p.code)} · ${esc(p.name)} (مخزون ${p.stock})</option>`).join('')}</optgroup>`;
    }).join('');
    return '<option value="">— اختاري منتجاً —</option>' + groups;
  };
  const catOptions = sel => S.cats.map(c=>`<option value="${esc(c.id)}" ${c.id===sel?'selected':''}>${esc(c.id+' · '+c.name)}</option>`).join('');

  function lineHtml(l, i){
    const supply = f.type==='supply';
    const second = supply ? ['new','منتج جديد'] : ['free','نص حر'];
    const m1 = `<div class="seg seg--sm"><button type="button" data-mode="existing" class="${l.mode==='existing'?'on':''}">منتج موجود</button><button type="button" data-mode="${second[0]}" class="${l.mode!=='existing'?'on':''}">${second[1]}</button></div>`;
    let body = '';
    if(l.mode==='existing') body = `<div class="fg"><select data-k="code">${prodOptions().replace(`value="${esc(l.code)}"`,`value="${esc(l.code)}" selected`)}</select></div>`;
    else if(l.mode==='new') body = `<div class="fg"><input type="text" data-k="name" placeholder="اسم المنتج الجديد" value="${esc(l.name)}" maxlength="120"></div>
      <div class="fg"><label>الفئة</label><select data-k="category">${catOptions(l.category)}</select><div class="hint">سيُنشأ المنتج تلقائياً في هذه الفئة ويظهر في المتجر</div></div>
      <div class="g2"><div class="fg"><label>سعر البيع (تجزئة)</label><input type="number" inputmode="numeric" data-k="sell" min="0" value="${esc(l.sell)}"></div>
      <div class="fg"><label>سعر الجملة</label><input type="number" inputmode="numeric" data-k="ws" min="0" value="${esc(l.ws)}"></div></div>`;
    else body = `<div class="fg"><input type="text" data-k="name" placeholder="وصف المنتج" value="${esc(l.name)}" maxlength="120"></div>`;
    return `<div class="iline" data-i="${i}"><div class="iline__top"><span class="iline__n">${i+1}</span>${m1}<button type="button" class="x" data-del aria-label="حذف السطر">✕</button></div>
      ${body}
      <div class="g2"><div class="fg"><label>الكمية</label><input type="number" inputmode="numeric" data-k="qty" min="1" value="${esc(l.qty)}"></div>
      <div class="fg"><label>${supply?'سعر الشراء للوحدة':'سعر الوحدة'} (دج)</label><input type="number" inputmode="numeric" data-k="price" min="0" value="${esc(l.price)}"></div></div>
      <div class="iline__sum" data-sum>= ${money((+l.qty||0)*(+l.price||0))}</div></div>`;
  }

  function draw(){
    const supply = f.type==='supply';
    openSheet(`
      <h2>فاتورة جديدة</h2>
      <div class="seg" id="itype"><button type="button" data-t="customer" class="${!supply?'on':''}">🧾 فاتورة زبون</button><button type="button" data-t="supply" class="${supply?'on':''}">📥 فاتورة توريد سلعة</button></div>
      <p class="meta" style="margin:8px 0 12px">${supply ? 'تضيف الكميات تلقائياً إلى المخزون، وأي منتج جديد يُنشأ في فئته ويظهر في المتجر.' : 'فاتورة بإسم لمسة تُسلَّم للزبون.'}</p>
      <form id="iform" autocomplete="off">
        <div class="fg"><label>${supply?'اسم المورد (اختياري)':'اسم الزبون *'}</label><input type="text" id="iparty" maxlength="120" value="${esc(f.party)}"></div>
        ${supply?'':`<div class="g2"><div class="fg"><label>الهاتف</label><input type="text" id="iphone" inputmode="tel" maxlength="20" value="${esc(f.phone)}"></div>
          <div class="fg"><label>العنوان</label><input type="text" id="iaddr" maxlength="200" value="${esc(f.address)}"></div></div>`}
        <div class="sec-title">المنتجات</div>
        <div id="ilines">${f.lines.map(lineHtml).join('')}</div>
        <button type="button" class="btn btn--line btn--block" id="iadd">＋ إضافة سطر</button>
        <div class="g2" style="margin-top:12px"><div class="fg"><label>خصم (دج)</label><input type="number" inputmode="numeric" id="idisc" min="0" value="${esc(f.discount)}"></div>
          <div class="fg"><label>ملاحظات</label><input type="text" id="inotes" maxlength="300" value="${esc(f.notes)}"></div></div>
        ${supply?'':(f.orderRef ? `<p class="meta">مرتبطة بالطلب ${esc(f.orderRef)} — المخزون يُخصم مع الطلب لا مع الفاتورة.</p>`
          : `<label class="switch"><span>خصم الكميات من المخزون</span><input type="checkbox" id="ideduct" ${f.deductStock?'checked':''}></label>`)}
        <div class="itot" id="itot"></div>
        <button class="btn btn--gold btn--block" id="isave" type="submit">حفظ الفاتورة</button>
      </form>`);
    totals(); bind();
  }
  const subtotal = ()=>f.lines.reduce((s,l)=>s+(+l.qty||0)*(+l.price||0),0);
  function totals(){
    const sub = subtotal(), d = Math.max(0, +f.discount||0), tot = Math.max(0, sub-d);
    let h = `<div><span>المجموع الجزئي</span><b>${money(sub)}</b></div>${d?`<div><span>خصم</span><b>− ${money(d)}</b></div>`:''}<div class="grand"><span>الإجمالي</span><b>${money(tot)}</b></div>`;
    if(f.type==='supply'){
      const items = f.lines.map(l=>{ const p=S.products.find(x=>x.code===l.code); return { cat: l.mode==='new' ? l.category : (p&&p.cat)||'', code:l.code, qty:+l.qty||0, price:+l.price||0 }; }).filter(i=>i.qty);
      const cs = catSummary(items);
      if(cs.length) h += `<div class="idoc__cats" style="margin-top:8px"><b>حسب الفئة</b>${cs.map(c=>`<div><span>${esc(c.id)} · ${esc(catLabel(c.id)||'')}</span><span>${c.qty} قطعة · ${money(c.value)}</span></div>`).join('')}</div>`;
    }
    $('#itot').innerHTML = h;
  }
  function bind(){
    $('#itype').onclick = e=>{ const b=e.target.closest('[data-t]'); if(!b || b.dataset.t===f.type) return; sync(); f.type=b.dataset.t; f.lines.forEach(l=>{ if(f.type==='customer' && l.mode==='new') l.mode='existing'; if(f.type==='supply' && l.mode==='free') l.mode='existing'; }); draw(); };
    $('#iadd').onclick = ()=>{ sync(); f.lines.push(blank(f.type)); draw(); setTimeout(()=>{ const ls=$$('.iline'); const last=ls[ls.length-1]; if(last) last.scrollIntoView({block:'center'}); },30); };
    $('#ilines').addEventListener('click', e=>{
      const row = e.target.closest('.iline'); if(!row) return; const i = +row.dataset.i;
      if(e.target.closest('[data-del]')){ sync(); if(f.lines.length>1){ f.lines.splice(i,1); draw(); } else toast('يجب أن تبقى سطر واحد على الأقل','warn'); return; }
      const m = e.target.closest('[data-mode]'); if(m){ sync(); f.lines[i].mode = m.dataset.mode; draw(); }
    });
    const onInput = e=>{
      const el = e.target, k = el.dataset.k, row = el.closest('.iline');
      if(row && k){
        const l = f.lines[+row.dataset.i]; l[k] = el.value;
        if(k==='code'){
          const p = S.products.find(x=>x.code===el.value);
          if(p){ l.name = p.name; if(f.type==='customer'){ l.price = p.price; const pr = $('[data-k=price]', row); if(pr) pr.value = p.price; } }
        }
        const sm = $('[data-sum]', row); if(sm) sm.textContent = '= ' + money((+l.qty||0)*(+l.price||0));
      }
      if(el.id==='idisc') f.discount = el.value;
      totals();
    };
    $('#iform').addEventListener('input', onInput); $('#iform').addEventListener('change', onInput);
    $('#iform').addEventListener('submit', submit);
  }
  function sync(){
    f.party = ($('#iparty')||{}).value || ''; f.phone = ($('#iphone')||{}).value || ''; f.address = ($('#iaddr')||{}).value || '';
    f.notes = ($('#inotes')||{}).value || ''; f.discount = ($('#idisc')||{}).value || 0;
    const d = $('#ideduct'); if(d) f.deductStock = d.checked;
  }
  async function submit(e){
    e.preventDefault(); sync();
    const supply = f.type==='supply';
    const items = [];
    for(let i=0;i<f.lines.length;i++){
      const l = f.lines[i], q = Math.round(+l.qty), pr = +l.price;
      if(!(q>=1)){ toast('الكمية غير صالحة في السطر ' + (i+1),'err'); return; }
      if(isNaN(pr) || pr<0){ toast('السعر غير صالح في السطر ' + (i+1),'err'); return; }
      if(l.mode==='existing'){ if(!l.code){ toast('اختاري منتجاً في السطر ' + (i+1),'err'); return; } items.push({ code:l.code, qty:q, price:pr }); }
      else if(l.mode==='new'){ if(!String(l.name).trim()){ toast('اكتبي اسم المنتج الجديد في السطر ' + (i+1),'err'); return; } items.push({ name:l.name, category:l.category, qty:q, price:pr, sellPrice:+l.sell||pr, wsPrice:+l.ws||pr }); }
      else { if(!String(l.name).trim()){ toast('اكتبي وصف المنتج في السطر ' + (i+1),'err'); return; } items.push({ name:l.name, qty:q, price:pr }); }
    }
    if(!supply && !f.party.trim()){ toast('اسم الزبون مطلوب','err'); return; }
    const b = $('#isave'); b.disabled = true; b.textContent = 'جارٍ الحفظ…';
    try{
      const r = await api('saveInvoice', { invoice:{ type:f.type, party:f.party, phone:f.phone, address:f.address, notes:f.notes,
        discount:+f.discount||0, orderRef:f.orderRef, deductStock:!!f.deductStock, items } });
      S.invoices.unshift(r.invoice); S.loaded.products = false;
      toast(supply ? 'تم حفظ فاتورة التوريد وتحديث المخزون' : 'تم حفظ الفاتورة');
      hideSheetNow(); openInvoice(r.invoice); drawList();
    }catch(ex){ toast(ex.message,'err'); b.disabled=false; b.textContent='حفظ الفاتورة'; }
  }
  draw();
};
})();
