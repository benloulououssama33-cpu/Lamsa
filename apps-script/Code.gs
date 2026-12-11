/**
 * LAMSA - Google Apps Script (Orders API)
 *
 * الإعداد المطلوب (مرة واحدة):
 *   Project Settings → Script Properties → Add:
 *     ADMIN_PASS = كلمة سر المدير (تختارها أنت، ولا تكتبها في أي ملف)
 *
 * بعد لصق الكود: Deploy → Manage deployments → Edit (✏️) → Version: New version → Deploy
 */

const SPREADSHEET_ID = '1xJa1fWn_yLN4TIEOsWuSVrDJqokzRZYCkx9RKqrTQ4w';
const SHEET_RETAIL = 'Retail';
const SHEET_WHOLESALE = 'Wholesale';
const SHEET_STOCK = 'Stock';          // ورقة المخزون: العمود A = كود المنتج (D-01)، العمود B = الكمية
const TIMEZONE = 'Africa/Algiers';
const HEADERS = ['Order ID','Date','Customer Name','Phone','Wilaya','Commune','Address','Products','Quantity','Total Price','Status','Notes'];

const MAX_ITEMS = 100;
const MAX_QTY = 1000;
const MAX_TEXT = 500;
const LOGIN_MAX_FAILS = 5;             // عدد المحاولات الخاطئة المسموحة
const LOGIN_BLOCK_SECONDS = 900;       // مدة الحظر بعد تجاوزها (15 دقيقة)

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    // تسجيل دخول المدير (الكلمة تُفحص هنا فقط)
    if (data.action === 'adminLogin') {
      return adminLogin(data.password);
    }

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

    const items = Array.isArray(data.items) ? data.items : (Array.isArray(data.products) ? data.products : []);
    if (!items.length || items.length > MAX_ITEMS) {
      return json({ success:false, message:'السلة فارغة أو غير صالحة' });
    }
    for (const i of items) {
      const q = Number(i.qty) || 1;
      if (q < 1 || q > MAX_QTY) return json({ success:false, message:'كمية غير صالحة' });
    }

    const productsText = items.map(i => clean(i.name || 'Item') + ' x' + (Number(i.qty) || 1)).join(', ');
    const totalQty = items.reduce((s, i) => s + (Number(i.qty) || 1), 0);
    const total = Number(data.totalPrice || data.total) || 0;
    const address = [data.district, data.address].filter(Boolean).map(clean).join(' - ');

    const sheet = getSheet(orderType === 'retail' ? SHEET_RETAIL : SHEET_WHOLESALE);
    ensureHeaders(sheet);
    const orderId = generateOrderId(orderType === 'retail' ? 'RET' : 'WHS');

    sheet.appendRow([
      orderId,
      Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'),
      protect(name), phone, protect(wilaya), protect(commune),
      protect(address), protect(productsText), totalQty, total, 'New', protect(clean(data.notes))
    ]);

    return json({ success:true, orderId:orderId, orderNumber:orderId, message:'Order saved' });
  } catch (err) {
    return json({ success:false, message:'Server error: ' + err.message });
  }
}

function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action === 'stock') return getStock();
  return json({ success:true, message:'LAMSA order API is running' });
}

/* ───────── المخزون ───────── */
function getStock() {
  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_STOCK);
    if (!sheet) return json({ success:false, message:'Stock sheet not found' });
    const rows = sheet.getDataRange().getValues();
    const stock = {};
    for (let r = 1; r < rows.length; r++) {
      const code = String(rows[r][0] || '').trim();
      const qty = Number(rows[r][1]);
      if (code && !isNaN(qty)) stock[code] = qty;
    }
    return json({ success:true, stock:stock });
  } catch (err) {
    return json({ success:false, message:'Server error: ' + err.message });
  }
}

/* ───────── دخول المدير ───────── */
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
    return json({ success:true });
  }

  cache.put(failKey, String(fails + 1), LOGIN_BLOCK_SECONDS);
  return json({ success:false, message:'كلمة السر غير صحيحة' });
}

/* ───────── أدوات مساعدة ───────── */
function getSheet(name) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(name);
  if (!sheet) throw new Error('Sheet "' + name + '" not found');
  return sheet;
}

function ensureHeaders(sheet) {
  if (sheet.getRange(1,1).getValue() !== HEADERS[0]) {
    sheet.getRange(1,1,1,HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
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

// تنظيف النص وتحديد طوله
function clean(v) {
  return String(v == null ? '' : v).trim().slice(0, MAX_TEXT);
}

// منع حقن الصيغ في الشيت (نص يبدأ بـ = + - @ يُعامل كصيغة)
function protect(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
