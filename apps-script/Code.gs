/**
 * LAMSA - Google Apps Script (Orders + Admin API)
 *
 * الإعداد (مرة واحدة):
 *   1) Project Settings → Script Properties → ADMIN_PASS = كلمة سر المدير (لا تكتبها في أي ملف)
 *   2) شغّل الدالة authorize() مرة من المحرر ووافق على الصلاحيات (الشيت + Drive لرفع الصور)
 *   3) Deploy → Manage deployments → ✏️ → Version: New version → Deploy
 *
 * الأوراق (Sheets) المستعملة:
 *   Retail / Wholesale : الطلبات   (تُنشأ أعمدة Items و StockApplied تلقائياً)
 *   Stock              : Code | Stock
 *   Products           : Code | Name | Price | Wholesale | OldPrice | Category | Badge | Image | Applied | Active
 */

const SPREADSHEET_ID = '1xJa1fWn_yLN4TIEOsWuSVrDJqokzRZYCkx9RKqrTQ4w';
const SHEET_RETAIL = 'Retail';
const SHEET_WHOLESALE = 'Wholesale';
const SHEET_STOCK = 'Stock';
const SHEET_PRODUCTS = 'Products';
const TIMEZONE = 'Africa/Algiers';

const HEADERS = ['Order ID','Date','Customer Name','Phone','Wilaya','Commune','Address','Products','Quantity','Total Price','Status','Notes','Items','StockApplied'];
const COL = { ID:1, DATE:2, NAME:3, PHONE:4, WILAYA:5, COMMUNE:6, ADDRESS:7, PRODUCTS:8, QTY:9, TOTAL:10, STATUS:11, NOTES:12, ITEMS:13, APPLIED:14 };
// الفئات (الحرف = بادئة كود المنتج). يمكن إضافة فئة جديدة هنا فقط.
const CATEGORIES = [
  { id:'A', name:'كامل' }, { id:'B', name:'اليد' }, { id:'C', name:'أطفال' },
  { id:'D', name:'أصابع' }, { id:'F', name:'الأرجل' }, { id:'H', name:'تاتو' },
  { id:'J', name:'خلخال' }, { id:'M', name:'تاتو وخلخال' }, { id:'N', name:'اليد' }
];
const PRODUCT_HEADERS = ['Code','Name','Price','Wholesale','OldPrice','Category','Badge','Image','Applied','Active','Image3'];
const SHEET_INVOICES = 'Invoices';
const SHEET_STOCKLOG = 'StockLog';
const INVOICE_HEADERS = ['Invoice ID','Date','Type','Party','Phone','Address','Items','Total','Discount','Notes','StockApplied','OrderRef'];
const STOCKLOG_HEADERS = ['Date','Code','Change','Before','After','Source'];
const API_VERSION = 3;   // يزيد عند إضافة ميزات؛ التطبيق يحذّر إن كان الخادم أقدم
const STOCK_HEADERS = ['Code','Stock'];

const STATUSES = ['New','Confirmed','Shipped','Delivered','Returned','Cancelled'];
const STOCK_STATUSES = ['Confirmed','Shipped','Delivered'];   // الحالات التي يُخصم فيها المخزون

const MAX_ITEMS = 100;
const MAX_QTY = 1000;
const MAX_TEXT = 500;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const LOGIN_MAX_FAILS = 5;
const LOGIN_BLOCK_SECONDS = 900;
const TOKEN_DAYS = 30;                 // مدة الجلسة على الهاتف
const MAX_TOKENS = 10;                 // أقصى عدد أجهزة/جلسات نشطة

/* ═════════════ نقاط الدخول ═════════════ */

function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action === 'stock') return getStock();
  if (action === 'products') return publicProducts();
  return json({ success:true, message:'LAMSA order API is running' });
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    if (data.action === 'adminLogin') return adminLogin(data.password);
    if (data.action) return adminApi(data);

    return createOrder(data);
  } catch (err) {
    return json({ success:false, message:'Server error: ' + err.message });
  }
}

/* ═════════════ إنشاء طلب (من المتجر) ═════════════ */

function createOrder(data) {
  const orderType = String(data.orderType || '').trim().toLowerCase();
  if (orderType !== 'retail' && orderType !== 'wholesale') {
    return json({ success:false, message:'نوع الطلب غير صحيح' });
  }

  const name = clean(data.customerName || data.name);
  const phone = clean(data.phone);
  const wilaya = clean(data.wilaya);
  const commune = clean(data.commune);
  if (!name || !phone || !wilaya || !commune) {
    return json({ success:false, message:'بيانات الزبون ناقصة' });
  }
  if (!/^[0-9+\s]{8,16}$/.test(phone)) {
    return json({ success:false, message:'رقم الهاتف غير صحيح' });
  }

  const rawItems = Array.isArray(data.items) ? data.items : (Array.isArray(data.products) ? data.products : []);
  if (!rawItems.length || rawItems.length > MAX_ITEMS) {
    return json({ success:false, message:'السلة فارغة أو غير صالحة' });
  }
  const items = [];
  for (const i of rawItems) {
    const q = Number(i.qty) || 1;
    if (q < 1 || q > MAX_QTY) return json({ success:false, message:'كمية غير صالحة' });
    items.push({ code: clean(i.code).slice(0, 30), name: clean(i.name || 'Item').slice(0, 120), qty: q, price: Number(i.price) || 0 });
  }

  // نُلحق فئة كل منتج بالطلب (من ورقة المنتجات، وإلا من بادئة الكود)
  let catByCode = {};
  try { (loadProducts(true) || []).forEach(function (pr) { catByCode[pr.code] = pr.cat; }); } catch (e) { catByCode = {}; }
  items.forEach(function (i) { if (i.code) i.cat = catByCode[i.code] || normCat('', i.code); });

  const productsText = items.map(i => i.name + (i.code ? ' [' + i.code + ']' : '') + ' x' + i.qty).join(', ');
  const totalQty = items.reduce((s, i) => s + i.qty, 0);
  const total = Number(data.totalPrice || data.total) || 0;
  const address = [data.district, data.address].filter(Boolean).map(clean).join(' - ');

  const sheet = getOrCreateSheet(orderType === 'retail' ? SHEET_RETAIL : SHEET_WHOLESALE, HEADERS);
  ensureHeaders(sheet);
  const orderId = generateOrderId(orderType === 'retail' ? 'RET' : 'WHS');

  sheet.appendRow([
    orderId,
    Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'),
    protect(name), phone, protect(wilaya), protect(commune),
    protect(address), protect(productsText), totalQty, total, 'New', protect(clean(data.notes)),
    JSON.stringify(items), ''
  ]);
  // الهاتف كنص حتى لا يضيع الصفر في البداية
  sheet.getRange(sheet.getLastRow(), COL.PHONE).setNumberFormat('@').setValue(phone);

  notifyNewOrder({ id:orderId, type:orderType, name:name, phone:phone, wilaya:wilaya, commune:commune,
                   products:productsText, items:items, total:total });

  return json({ success:true, orderId:orderId, orderNumber:orderId, message:'Order saved' });
}

/* ═════════════ إشعارات الطلبات الجديدة ═════════════
   تيليجرام: خصائص السكربت TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID (يقبل عدة أرقام بفاصلة)
   بريد:     خاصية NOTIFY_EMAIL
   أي فشل في الإشعار لا يمنع حفظ الطلب. */

function notifyNewOrder(o) {
  const props = PropertiesService.getScriptProperties();
  const text = '🛍 طلب جديد ' + (o.type === 'wholesale' ? '(جملة)' : '(تجزئة)') + '\n' +
    '#' + o.id + '\n' +
    '👤 ' + o.name + '\n' +
    '📞 ' + o.phone + '\n' +
    '📍 ' + o.wilaya + ' - ' + o.commune + '\n' +
    '📦 ' + (o.items && o.items.length ? o.items.map(function (i) {
      const cat = i.code ? CATEGORIES.filter(function (c) { return c.id === (i.cat || normCat('', i.code)); })[0] : null;
      return '• ' + i.name + (i.code ? ' [' + i.code + (cat ? ' · ' + cat.name : '') + ']' : '') + ' ×' + i.qty;
    }).join('\n') : o.products) + '\n' +
    '💰 ' + o.total + ' دج';

  const token = props.getProperty('TELEGRAM_BOT_TOKEN');
  const chat = props.getProperty('TELEGRAM_CHAT_ID');
  if (token && chat) {
    // عدة أرقام مفصولة بفاصلة: 111,222
    String(chat).split(',').map(function (c) { return c.trim(); }).filter(Boolean).forEach(function (id) {
      try {
        UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
          method: 'post', muteHttpExceptions: true,
          payload: { chat_id: id, text: text }
        });
      } catch (err) { console.error('telegram: ' + err.message); }
    });
  }

  const email = props.getProperty('NOTIFY_EMAIL');
  if (email) {
    try { MailApp.sendEmail(email, 'طلب جديد #' + o.id + ' - لمسة', text); }
    catch (err) { console.error('mail: ' + err.message); }
  }
}

// للتجربة من المحرر بعد ضبط الخصائص: يرسل إشعاراً تجريبياً
function testNotification() {
  notifyNewOrder({ id:'TEST-0001', type:'retail', name:'تجربة', phone:'0550000000',
                   wilaya:'الجزائر', commune:'الجزائر الوسطى', products:'منتج تجريبي x1', total:1000 });
  return 'sent';
}

/* ═════════════ نقاط عامة (بدون دخول) ═════════════ */

function getStock() {
  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_STOCK);
    if (!sheet) return json({ success:false, message:'Stock sheet not found' });
    return json({ success:true, stock: stockMap(sheet) });
  } catch (err) {
    return json({ success:false, message:'Server error: ' + err.message });
  }
}

function publicProducts() {
  try {
    const list = loadProducts(false);
    if (list === null) return json({ success:false, message:'Products sheet not found' });
    return json({ success:true, v:API_VERSION, products: list, categories: CATEGORIES });
  } catch (err) {
    return json({ success:false, message:'Server error: ' + err.message });
  }
}

/* ═════════════ دخول المدير ═════════════ */

function adminLogin(password) {
  const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_PASS');
  if (!expected) {
    return json({ success:false, message:'لم يتم ضبط كلمة سر المدير بعد' });
  }

  const cache = CacheService.getScriptCache();
  const failKey = 'ADMIN_FAILS';
  const fails = parseInt(cache.get(failKey), 10) || 0;
  if (fails >= LOGIN_MAX_FAILS) {
    return json({ success:false, message:'محاولات كثيرة، حاولي بعد 15 دقيقة' });
  }

  if (String(password || '') === expected) {
    cache.remove(failKey);
    return json({ success:true, token:issueToken() });
  }

  cache.put(failKey, String(fails + 1), LOGIN_BLOCK_SECONDS);
  return json({ success:false, message:'كلمة السر غير صحيحة' });
}

/* الجلسات تُحفظ في Script Properties (تبقى 30 يوماً) وتبطل إذا تغيّرت كلمة السر */
function passTag() {
  const p = PropertiesService.getScriptProperties().getProperty('ADMIN_PASS') || '';
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, p)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('').slice(0, 12);
}

function loadTokens() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('ADMIN_TOKENS') || '{}'); }
  catch (e) { return {}; }
}

function issueToken() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const now = Date.now();
    const map = loadTokens();
    Object.keys(map).forEach(function (k) { if (!map[k] || map[k].exp < now) delete map[k]; });
    Object.keys(map).sort(function (a, b) { return map[b].exp - map[a].exp; })
      .slice(MAX_TOKENS - 1).forEach(function (k) { delete map[k]; });
    const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    map[token] = { exp: now + TOKEN_DAYS * 86400000, tag: passTag() };
    PropertiesService.getScriptProperties().setProperty('ADMIN_TOKENS', JSON.stringify(map));
    return token;
  } finally { lock.releaseLock(); }
}

function validToken(token) {
  if (!token) return false;
  const e = loadTokens()[String(token)];
  return !!e && e.exp > Date.now() && e.tag === passTag();
}

function revokeToken(token) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const map = loadTokens();
    delete map[String(token)];
    PropertiesService.getScriptProperties().setProperty('ADMIN_TOKENS', JSON.stringify(map));
  } finally { lock.releaseLock(); }
}

/* ═════════════ واجهة المدير (تحتاج token) ═════════════ */

function adminApi(d) {
  if (!validToken(d.token)) {
    return json({ success:false, auth:false, message:'انتهت الجلسة، سجّلي الدخول من جديد' });
  }
  try {
    switch (d.action) {
      case 'listOrders':    return json({ success:true, v:API_VERSION, orders: listOrders() });
      case 'deleteOrder':   return deleteOrder(d);
      case 'addStock':      return addStock(d);
      case 'saveInvoice':   return saveInvoice(d.invoice || {});
      case 'listInvoices':  return json({ success:true, invoices: listInvoices() });
      case 'deleteInvoice': return deleteInvoice(d);
      case 'updateStatus':  return updateStatus(d);
      case 'listProducts':  return json({ success:true, v:API_VERSION, products: loadProducts(true) || [], categories: CATEGORIES });
      case 'saveProduct':   return saveProduct(d.product || {});
      case 'setStock':      return setStock(d);
      case 'uploadImage':   return uploadImage(d);
      case 'logout':
        revokeToken(d.token);
        return json({ success:true });
      default:
        return json({ success:false, message:'إجراء غير معروف' });
    }
  } catch (err) {
    return json({ success:false, message:'Server error: ' + err.message });
  }
}

/* ───── الطلبات ───── */

function listOrders() {
  const out = [];
  [[SHEET_RETAIL, 'retail'], [SHEET_WHOLESALE, 'wholesale']].forEach(function (p) {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(p[0]);
    if (!sheet || sheet.getLastRow() < 2) return;
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS.length).getValues();
    rows.forEach(function (r) {
      if (!r[COL.ID - 1]) return;
      out.push({
        type: p[1],
        id: String(r[COL.ID - 1]),
        date: fmtDate(r[COL.DATE - 1]),
        name: String(r[COL.NAME - 1]),
        phone: fixPhone(r[COL.PHONE - 1]),
        wilaya: String(r[COL.WILAYA - 1]),
        commune: String(r[COL.COMMUNE - 1]),
        address: String(r[COL.ADDRESS - 1]),
        productsText: String(r[COL.PRODUCTS - 1]),
        qty: Number(r[COL.QTY - 1]) || 0,
        total: Number(r[COL.TOTAL - 1]) || 0,
        status: String(r[COL.STATUS - 1] || 'New'),
        notes: String(r[COL.NOTES - 1] || ''),
        items: parseItems(r[COL.ITEMS - 1]),
        stockApplied: r[COL.APPLIED - 1] === 'Y'
      });
    });
  });
  out.sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
  return out.slice(0, 3000);
}

function updateStatus(d) {
  const status = String(d.status || '');
  if (STATUSES.indexOf(status) < 0) return json({ success:false, message:'حالة غير صالحة' });
  const type = d.type === 'wholesale' ? 'wholesale' : 'retail';
  const sheet = getSheet(type === 'retail' ? SHEET_RETAIL : SHEET_WHOLESALE);
  ensureHeaders(sheet);

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const last = sheet.getLastRow();
    if (last < 2) return json({ success:false, message:'الطلب غير موجود' });
    const ids = sheet.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0]); });
    const idx = ids.indexOf(String(d.id));
    if (idx < 0) return json({ success:false, message:'الطلب غير موجود' });
    const row = idx + 2;

    const items = parseItems(sheet.getRange(row, COL.ITEMS).getValue());
    let applied = sheet.getRange(row, COL.APPLIED).getValue() === 'Y';
    const wants = STOCK_STATUSES.indexOf(status) >= 0;
    let shortages = [];
    let stockSkipped = false;

    if (wants && !applied) {
      if (items.length) { shortages = adjustStock(items, -1); applied = true; }
      else { stockSkipped = true; }       // طلب قديم بدون أكواد منتجات
    } else if (!wants && applied) {
      adjustStock(items, +1);
      applied = false;
    }

    sheet.getRange(row, COL.STATUS).setValue(status);
    sheet.getRange(row, COL.APPLIED).setValue(applied ? 'Y' : '');
    return json({ success:true, status:status, stockApplied:applied, stockSkipped:stockSkipped, shortages:shortages });
  } finally {
    lock.releaseLock();
  }
}

/* ───── المخزون ───── */

function stockSheet() {
  return getOrCreateSheet(SHEET_STOCK, STOCK_HEADERS);
}

function stockMap(sheet) {
  const map = {};
  const last = sheet.getLastRow();
  if (last < 2) return map;
  sheet.getRange(2, 1, last - 1, 2).getValues().forEach(function (r) {
    const code = String(r[0] || '').trim();
    const qty = Number(r[1]);
    if (code && !isNaN(qty)) map[code] = qty;
  });
  return map;
}

// sign = -1 للخصم، +1 للإرجاع. تُرجع قائمة الأكواد التي أصبح مخزونها سالباً.
function adjustStock(items, sign) {
  const sheet = stockSheet();
  const last = sheet.getLastRow();
  const rows = last < 2 ? [] : sheet.getRange(2, 1, last - 1, 2).getValues();
  const pos = {};
  rows.forEach(function (r, i) { pos[String(r[0]).trim()] = i; });
  const shortages = [];

  items.forEach(function (it) {
    if (!it.code) return;
    const qty = Number(it.qty) || 0;
    if (pos[it.code] === undefined) return;          // كود غير موجود في ورقة المخزون
    const r = rows[pos[it.code]];
    r[1] = (Number(r[1]) || 0) + sign * qty;
    if (r[1] < 0 && sign < 0) shortages.push(it.code);
  });

  if (rows.length) sheet.getRange(2, 1, rows.length, 2).setValues(rows);
  return shortages;
}

function setStock(d) {
  const code = clean(d.code);
  const qty = Number(d.stock);
  if (!code || isNaN(qty)) return json({ success:false, message:'بيانات غير صالحة' });
  writeStock(code, Math.round(qty));
  return json({ success:true, code:code, stock:Math.round(qty) });
}

function writeStock(code, qty) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = stockSheet();
    const last = sheet.getLastRow();
    const codes = last < 2 ? [] : sheet.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0]).trim(); });
    const i = codes.indexOf(code);
    if (i >= 0) sheet.getRange(i + 2, 2).setValue(qty);
    else sheet.appendRow([code, qty]);
  } finally {
    lock.releaseLock();
  }
}

/* ───── حذف الطلبات ───── */

function deleteOrder(d) {
  const type = d.type === 'wholesale' ? 'wholesale' : 'retail';
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(type === 'retail' ? SHEET_RETAIL : SHEET_WHOLESALE);
  if (!sheet) return json({ success:false, message:'الطلب غير موجود' });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const last = sheet.getLastRow();
    if (last < 2) return json({ success:false, message:'الطلب غير موجود' });
    const ids = sheet.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0]); });
    const idx = ids.indexOf(String(d.id));
    if (idx < 0) return json({ success:false, message:'الطلب غير موجود' });
    const row = idx + 2;
    // إن كان المخزون قد خُصم لهذا الطلب نُرجعه قبل الحذف
    let restored = false;
    if (sheet.getRange(row, COL.APPLIED).getValue() === 'Y') {
      adjustStock(parseItems(sheet.getRange(row, COL.ITEMS).getValue()), +1);
      restored = true;
    }
    sheet.deleteRow(row);
    return json({ success:true, deleted:String(d.id), stockRestored:restored });
  } finally {
    lock.releaseLock();
  }
}

/* ───── إضافة مخزون (تُجمع على الحالي) ───── */

function logStock(code, change, before, after, source) {
  try {
    getOrCreateSheet(SHEET_STOCKLOG, STOCKLOG_HEADERS).appendRow([
      Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'), code, change, before, after, source
    ]);
  } catch (e) { /* السجل ثانوي */ }
}

// يزيد (أو ينقص إن كانت الكمية سالبة) مخزون كود معيّن ويُرجع { before, after }
function changeStock(code, delta, source) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = stockSheet();
    const last = sheet.getLastRow();
    const codes = last < 2 ? [] : sheet.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0]).trim(); });
    const i = codes.indexOf(code);
    const before = i >= 0 ? (Number(sheet.getRange(i + 2, 2).getValue()) || 0) : 0;
    const after = before + delta;
    if (i >= 0) sheet.getRange(i + 2, 2).setValue(after); else sheet.appendRow([code, after]);
    logStock(code, delta, before, after, source || 'manual');
    return { before:before, after:after };
  } finally {
    lock.releaseLock();
  }
}

function addStock(d) {
  const code = clean(d.code);
  const qty = Math.round(Number(d.qty));
  if (!code || isNaN(qty) || qty === 0 || Math.abs(qty) > 100000) return json({ success:false, message:'الكمية غير صالحة' });
  const known = (loadProducts(true) || []).some(function (p) { return p.code === code; });
  if (!known) return json({ success:false, message:'المنتج غير موجود' });
  const r = changeStock(code, qty, 'manual');
  return json({ success:true, code:code, added:qty, before:r.before, stock:r.after });
}

/* ───── الفواتير ───── */
// customer: فاتورة بإسم لمسة للزبون. supply: فاتورة توريد سلعة (تزيد المخزون وتُنشئ المنتج الجديد في فئته).

function saveInvoice(inv) {
  const type = inv.type === 'supply' ? 'supply' : 'customer';
  const rawItems = Array.isArray(inv.items) ? inv.items : [];
  if (!rawItems.length || rawItems.length > MAX_ITEMS) return json({ success:false, message:'أضيفي منتجاً واحداً على الأقل' });
  const party = clean(inv.party).slice(0, 120);
  if (type === 'customer' && !party) return json({ success:false, message:'اسم الزبون مطلوب' });

  const items = [];
  for (let k = 0; k < rawItems.length; k++) {
    const it = rawItems[k];
    const qty = Math.round(Number(it.qty));
    const price = Number(it.price);
    if (isNaN(qty) || qty < 1 || qty > MAX_QTY * 100) return json({ success:false, message:'كمية غير صالحة في السطر ' + (k + 1) });
    if (isNaN(price) || price < 0) return json({ success:false, message:'سعر غير صالح في السطر ' + (k + 1) });

    let code = clean(it.code).slice(0, 30);
    let name = clean(it.name).slice(0, 120);
    let cat = '';
    if (type === 'supply' && !code) {
      // منتج جديد: يُنشأ تلقائياً في الفئة المختارة
      if (!name) return json({ success:false, message:'اسم المنتج الجديد مطلوب في السطر ' + (k + 1) });
      const r = upsertProduct({
        name: name, category: it.category, price: Number(it.sellPrice) || price, ws: Number(it.wsPrice) || price,
        stock: 0, image: it.image || '', active: true
      });
      if (!r.success) return json({ success:false, message:r.message });
      code = r.product.code; name = r.product.name; cat = r.product.cat;
    } else if (code) {
      const found = (loadProducts(true) || []).filter(function (x) { return x.code === code; })[0];
      if (type === 'supply' && !found) return json({ success:false, message:'المنتج ' + code + ' غير موجود' });
      if (found) { cat = found.cat; if (!name) name = found.name; }
    }
    if (!name) return json({ success:false, message:'اسم المنتج مطلوب في السطر ' + (k + 1) });
    items.push({ code:code, name:name, cat:cat || (code ? normCat('', code) : ''), qty:qty, price:price });
  }

  const subtotal = items.reduce(function (s, i) { return s + i.qty * i.price; }, 0);
  const discount = Math.max(0, Number(inv.discount) || 0);
  const total = Math.max(0, subtotal - discount);

  const invoiceId = generateOrderId(type === 'supply' ? 'SUP' : 'INV');
  let applied = '';
  if (type === 'supply') {
    items.forEach(function (i) { changeStock(i.code, i.qty, invoiceId); });
    applied = 'Y';
  } else if (inv.deductStock === true && !inv.orderRef) {
    const withCode = items.filter(function (i) { return i.code; });
    if (withCode.length) { adjustStock(withCode, -1); applied = 'Y'; }
  }

  getOrCreateSheet(SHEET_INVOICES, INVOICE_HEADERS).appendRow([
    invoiceId, Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'), type,
    protect(party), clean(inv.phone).slice(0, 20), protect(clean(inv.address).slice(0, 200)),
    JSON.stringify(items), total, discount, protect(clean(inv.notes).slice(0, 300)), applied, clean(inv.orderRef).slice(0, 40)
  ]);
  return json({ success:true, invoice: invoiceFromRow([invoiceId, Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'), type, party, clean(inv.phone), clean(inv.address), JSON.stringify(items), total, discount, clean(inv.notes), applied, clean(inv.orderRef)]) });
}

function invoiceFromRow(r) {
  const items = parseItems(r[6]);
  return {
    id: String(r[0]), date: fmtDate(r[1]), type: String(r[2]), party: String(r[3] || ''),
    phone: String(r[4] || ''), address: String(r[5] || ''), items: items,
    subtotal: items.reduce(function (s, i) { return s + (Number(i.qty) || 0) * (Number(i.price) || 0); }, 0),
    total: Number(r[7]) || 0, discount: Number(r[8]) || 0, notes: String(r[9] || ''),
    stockApplied: r[10] === 'Y', orderRef: String(r[11] || '')
  };
}

function listInvoices() {
  const sh = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_INVOICES);
  if (!sh || sh.getLastRow() < 2) return [];
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, INVOICE_HEADERS.length).getValues();
  const out = rows.filter(function (r) { return r[0]; }).map(invoiceFromRow);
  out.sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
  return out.slice(0, 500);
}

function deleteInvoice(d) {
  const sh = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_INVOICES);
  if (!sh || sh.getLastRow() < 2) return json({ success:false, message:'الفاتورة غير موجودة' });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); });
    const idx = ids.indexOf(String(d.id));
    if (idx < 0) return json({ success:false, message:'الفاتورة غير موجودة' });
    const row = sh.getRange(idx + 2, 1, 1, INVOICE_HEADERS.length).getValues()[0];
    const inv = invoiceFromRow(row);
    let reversed = false;
    if (inv.stockApplied) {
      inv.items.forEach(function (i) {
        if (!i.code) return;
        changeStock(i.code, inv.type === 'supply' ? -i.qty : +i.qty, 'حذف ' + inv.id);
      });
      reversed = true;
    }
    sh.deleteRow(idx + 2);
    return json({ success:true, deleted:inv.id, stockReversed:reversed });
  } finally {
    lock.releaseLock();
  }
}

/* ───── المنتجات ───── */

function productsSheet(create) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName(SHEET_PRODUCTS);
  if (!sh && create) sh = getOrCreateSheet(SHEET_PRODUCTS, PRODUCT_HEADERS);
  if (sh && create && sh.getRange(1, 11).getValue() !== 'Image3') sh.getRange(1, 11).setValue('Image3').setFontWeight('bold');
  return sh;
}

// onlyActive=false → كل المنتجات (للمدير). تُرجع null إذا لم توجد الورقة.
function loadProducts(includeInactive) {
  const sh = productsSheet(includeInactive);
  if (!sh) return null;
  const last = sh.getLastRow();
  const stock = stockMap(stockSheet());
  const out = [];
  if (last < 2) return out;
  sh.getRange(2, 1, last - 1, PRODUCT_HEADERS.length).getValues().forEach(function (r) {
    const code = String(r[0] || '').trim();
    if (!code) return;
    const active = String(r[9]).toUpperCase() !== 'FALSE';
    if (!includeInactive && !active) return;
    out.push({
      code: code,
      name: String(r[1] || ''),
      price: Number(r[2]) || 0,
      ws: Number(r[3]) || 0,
      old: r[4] === '' || r[4] === null ? null : (Number(r[4]) || null),
      cat: normCat(r[5], code),
      badge: r[6] ? String(r[6]) : null,
      image: String(r[7] || ''),
      applied: String(r[8] || ''),
      image3: String(r[10] || ''),
      active: active,
      stock: stock[code] === undefined ? 0 : stock[code]
    });
  });
  return out;
}

// يحوّل قيمة الفئة إلى حرف صالح؛ القيم القديمة (vinyl أو فارغ) تُشتق من بادئة الكود
function normCat(value, code) {
  const ids = CATEGORIES.map(function (c) { return c.id; });
  const v = String(value || '').trim().toUpperCase();
  if (ids.indexOf(v) >= 0) return v;
  const m = /^([A-Za-z])-/.exec(String(code || ''));
  if (m && ids.indexOf(m[1].toUpperCase()) >= 0) return m[1].toUpperCase();
  return 'D';
}

function saveProduct(p) {
  return json(upsertProduct(p));
}

// يُنشئ المنتج أو يحدّثه. تُرجع كائناً عادياً { success, message | product }
function upsertProduct(p) {
  const name = clean(p.name);
  const price = Number(p.price);
  const ws = Number(p.ws);
  if (!name) return { success:false, message:'اسم المنتج مطلوب' };
  if (isNaN(price) || price < 0) return { success:false, message:'السعر غير صالح' };
  if (isNaN(ws) || ws < 0) return { success:false, message:'سعر الجملة غير صالح' };

  const old = p.old === '' || p.old === null || p.old === undefined ? '' : Number(p.old);
  if (old !== '' && (isNaN(old) || old < 0)) return { success:false, message:'السعر القديم غير صالح' };

  const image = cleanUrl(p.image);
  const applied = cleanUrl(p.applied);
  const image3 = cleanUrl(p.image3);
  if (image === null || applied === null || image3 === null) return { success:false, message:'رابط الصورة غير صالح' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  let code;
  try {
    const sh = productsSheet(true);
    const last = sh.getLastRow();
    const codes = last < 2 ? [] : sh.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0]).trim(); });

    code = clean(p.code);
    if (code && !/^[A-Za-z0-9_-]{1,20}$/.test(code)) return { success:false, message:'كود المنتج غير صالح' };
    // الفئة تُحفظ صراحةً في عمودها؛ تغييرها لا يغيّر الكود (حتى لا ينكسر المخزون والطلبات)
    const cat = normCat(p.category || p.cat, code);
    if (!code) code = nextCode(codes, cat);

    const row = [
      code, protect(name), price, ws, old, cat,
      protect(clean(p.badge)), image, applied, p.active === false ? 'FALSE' : 'TRUE', image3
    ];
    const i = codes.indexOf(code);
    if (i >= 0) sh.getRange(i + 2, 1, 1, PRODUCT_HEADERS.length).setValues([row]);
    else sh.appendRow(row);
  } finally {
    lock.releaseLock();
  }

  if (p.stock !== undefined && p.stock !== null && p.stock !== '' && !isNaN(Number(p.stock))) {
    writeStock(code, Math.round(Number(p.stock)));
  } else {
    // منتج جديد بدون كمية: نضمن وجود صف له في ورقة المخزون
    const sheet = stockSheet();
    if (stockMap(sheet)[code] === undefined) writeStock(code, 0);
  }
  const saved = (loadProducts(true) || []).filter(function (x) { return x.code === code; })[0];
  return { success:true, product:saved };
}

function nextCode(existing, cat) {
  cat = normCat(cat, '');
  let max = 0;
  const re = new RegExp('^' + cat + '-(\\d+)$');
  const all = existing.concat(Object.keys(stockMap(stockSheet())));
  all.forEach(function (c) {
    const m = re.exec(c);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  const n = max + 1;
  return cat + '-' + (n < 10 ? '0' + n : String(n));
}

/* ───── رفع الصور إلى Drive ───── */

function uploadImage(d) {
  const mime = String(d.mime || '');
  const ext = { 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp' }[mime];
  if (!ext) return json({ success:false, message:'نوع الصورة غير مدعوم' });
  const bytes = Utilities.base64Decode(String(d.data || ''));
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
    return json({ success:false, message:'حجم الصورة غير مقبول (الحد 4MB)' });
  }
  const blob = Utilities.newBlob(bytes, mime, 'lamsa-' + Date.now() + '.' + ext);
  const file = imagesFolder().createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return json({ success:true, url:'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200' });
}

function imagesFolder() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('IMAGES_FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { /* أُنشئ مجلداً جديداً */ }
  }
  const folder = DriveApp.createFolder('LAMSA Images');
  props.setProperty('IMAGES_FOLDER_ID', folder.getId());
  return folder;
}

// شغّلها مرة واحدة من المحرر لمنح الصلاحيات (Sheets + Drive)
function authorize() {
  SpreadsheetApp.openById(SPREADSHEET_ID).getName();
  DriveApp.getRootFolder().getName();
  return 'ok';
}

/* ═════════════ أدوات مساعدة ═════════════ */

function getSheet(name) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(name);
  if (!sheet) throw new Error('Sheet "' + name + '" not found');
  return sheet;
}

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function ensureHeaders(sheet) {
  if (sheet.getRange(1, 1).getValue() !== HEADERS[0]) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  } else if (sheet.getRange(1, COL.ITEMS).getValue() !== HEADERS[COL.ITEMS - 1]) {
    sheet.getRange(1, COL.ITEMS, 1, 2).setValues([[HEADERS[COL.ITEMS - 1], HEADERS[COL.APPLIED - 1]]]).setFontWeight('bold');
  }
}

function generateOrderId(prefix) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const props = PropertiesService.getScriptProperties();
    const day = Utilities.formatDate(new Date(), TIMEZONE, 'yyyyMMdd');
    const key = prefix + '_SEQ_' + day;
    const next = (parseInt(props.getProperty(key), 10) || 0) + 1;
    props.setProperty(key, String(next));
    return prefix + '-' + day + '-' + ('000' + next).slice(-3);
  } finally { lock.releaseLock(); }
}

function parseItems(v) {
  try {
    const a = JSON.parse(String(v || '[]'));
    return Array.isArray(a) ? a : [];
  } catch (e) { return []; }
}

function fmtDate(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
  return String(v || '');
}

// الشيت قد يحوّل الهاتف لرقم فيضيع الصفر
function fixPhone(v) {
  let s = String(v === null || v === undefined ? '' : v).trim();
  if (/^[0-9]{9}$/.test(s)) s = '0' + s;
  return s;
}

function clean(v) {
  return String(v === null || v === undefined ? '' : v).trim().slice(0, MAX_TEXT);
}

// يُرجع '' أو رابط http(s) صالح، و null إذا كان غير صالح
function cleanUrl(v) {
  const s = clean(v);
  if (!s) return '';
  return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : null;
}

// منع حقن الصيغ في الشيت
function protect(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
