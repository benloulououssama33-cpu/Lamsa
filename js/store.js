    (function(){
        'use strict';

        /* ── حماية الصور ── */
        document.addEventListener('contextmenu', function(e){
            if(e.target.tagName === 'IMG'){ e.preventDefault(); return false; }
        }, true);
        document.addEventListener('dragstart', function(e){
            if(e.target.tagName === 'IMG'){ e.preventDefault(); return false; }
        }, true);
        document.addEventListener('selectstart', function(e){
            if(e.target.tagName === 'IMG'){ e.preventDefault(); return false; }
        }, true);


        /*  CONFIG  */
        const WA_NUM = '213656198526';
        const WS_MIN = 18000;
        const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwaxZse5QDajIF0X3Mj17AH9LW2s6biAgMLUjXppx-Kiuml34_fhf5WLfNG7QrcIN5i/exec';
        const MAX_RETRIES = 2;
        const RETRY_DELAY_MS = 1200;

        /*  DATA — لكل منتج صورتان: image (الستيكر) + applied (على اليد)  */
        const products = [
            {id:1, code:'D-01', name:'الرمز F-02', price:450, ws:320, old:550, cat:'vinyl', badge:'جديد', stock:25, image:'https://i.postimg.cc/Tw0bRcqv/Whats-App-Image-2026-07-26-at-9-01-52-AM.jpg', applied:'https://i.postimg.cc/MT5BWYbn/Whats-App-Image-2026-07-26-at-9-36-11-AM.jpg'},
            {id:2, code:'D-02', name:'رشمّة الزهرة المتفتحة', price:480, ws:340, old:null, cat:'vinyl', badge:null, stock:0, image:'', applied:''},
            {id:3, code:'D-03', name:'رشمّة فينيل رقم 03', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:4, code:'D-04', name:'رشمّة فينيل رقم 04', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:5, code:'D-05', name:'رشمّة فينيل رقم 05', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:6, code:'D-06', name:'رشمّة فينيل رقم 06', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:7, code:'D-07', name:'رشمّة فينيل رقم 07', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:8, code:'D-08', name:'رشمّة فينيل رقم 08', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:9, code:'D-09', name:'رشمّة فينيل رقم 09', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:10, code:'D-10', name:'رشمّة فينيل رقم 10', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:11, code:'D-11', name:'رشمّة فينيل رقم 11', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:12, code:'D-12', name:'رشمّة فينيل رقم 12', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:13, code:'D-13', name:'رشمّة فينيل رقم 13', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:14, code:'D-14', name:'رشمّة فينيل رقم 14', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:15, code:'D-15', name:'رشمّة فينيل رقم 15', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:16, code:'D-16', name:'رشمّة فينيل رقم 16', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:17, code:'D-17', name:'رشمّة فينيل رقم 17', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:18, code:'D-18', name:'رشمّة فينيل رقم 18', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:19, code:'D-19', name:'رشمّة فينيل رقم 19', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:20, code:'D-20', name:'رشمّة فينيل رقم 20', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:21, code:'D-21', name:'رشمّة فينيل رقم 21', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:22, code:'D-22', name:'رشمّة فينيل رقم 22', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:23, code:'D-23', name:'رشمّة فينيل رقم 23', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:24, code:'D-24', name:'رشمّة فينيل رقم 24', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:25, code:'D-25', name:'رشمّة فينيل رقم 25', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:26, code:'D-26', name:'رشمّة فينيل رقم 26', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:27, code:'D-27', name:'رشمّة فينيل رقم 27', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:28, code:'D-28', name:'رشمّة فينيل رقم 28', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:29, code:'D-29', name:'رشمّة فينيل رقم 29', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:30, code:'D-30', name:'رشمّة فينيل رقم 30', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:31, code:'D-31', name:'رشمّة فينيل رقم 31', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:32, code:'D-32', name:'رشمّة فينيل رقم 32', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:33, code:'D-33', name:'رشمّة فينيل رقم 33', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:34, code:'D-34', name:'رشمّة فينيل رقم 34', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:35, code:'D-35', name:'رشمّة فينيل رقم 35', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:36, code:'D-36', name:'رشمّة فينيل رقم 36', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:37, code:'D-37', name:'رشمّة فينيل رقم 37', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:38, code:'D-38', name:'رشمّة فينيل رقم 38', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:39, code:'D-39', name:'رشمّة فينيل رقم 39', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:40, code:'D-40', name:'رشمّة فينيل رقم 40', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:41, code:'D-41', name:'رشمّة فينيل رقم 41', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:42, code:'D-42', name:'رشمّة فينيل رقم 42', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:43, code:'D-43', name:'رشمّة فينيل رقم 43', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:44, code:'D-44', name:'رشمّة فينيل رقم 44', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:45, code:'D-45', name:'رشمّة فينيل رقم 45', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''},
            {id:46, code:'D-46', name:'رشمّة فينيل رقم 46', price:450, ws:320, old:null, cat:'vinyl', badge:null, stock:20, image:'', applied:''}
        ];

        const testimonials = [
            {name:'أمينة ب.', city:'الجزائر', txt:'جودة رائعة والتصاميم فاخرة جداً! الرشمة ثبتت لأيام وبقيت أنيقة. أنصح بها بشدة.', init:'أ'},
            {name:'سارة م.', city:'وهران', txt:'التوصيل كان سريع والتغليف فاخر. أحسست أنني أتسوق من علامة عالمية. شكراً لمسة!', init:'س'},
            {name:'هدى ك.', city:'قسنطينة', txt:'أطلب بالجملة لمحلي والأسعار ممتازة والجودة ثابتة. تعامل راقي ومحترف.', init:'ه'},
            {name:'نور ل.', city:'سطيف', txt:'التطبيق سهل جداً والنتيجة احترافية كأنها مرسومة باليد. تصاميمهم لا تُقاوم.', init:'ن'}
        ];

        const faqs = [
            {q:'هل المواد آمنة على البشرة؟', a:'نعم، تُستخدم خامات أصلية مختارة بعناية وخالية من المواد الضارة.'},
            {q:'هل يمكن طلب تصاميم خاصة؟', a:'لا يمكن ذلك للأسف، لا يمكن طلب تصاميم شخصية إلا إذا كان الطلب أكثر من 50 حبة جملة.'},
            {q:'ما هو الحد الأدنى لطلبات الجملة؟', a:'عند الطلب بالجملة يجب أن تتجاوز أدنى طلب بسعر الجملة 18000 دج.'},
            {q:'هل هناك شيء مميز لأصحاب الطلب الكبير؟', a:'نعم، يوجد الاختيار بين تخفيض السعر أو إعطاء رشمات مجانية من اختيارنا.'}
        ];

        const DEFAULT_CATS = [
            {id:'A',name:'كامل'},{id:'B',name:'اليد'},{id:'C',name:'أطفال'},{id:'D',name:'أصابع'},
            {id:'F',name:'الأرجل'},{id:'H',name:'تاتو'},{id:'J',name:'خلخال'},{id:'M',name:'تاتو وخلخال'},{id:'N',name:'اليد'}
        ];
        let categories = DEFAULT_CATS.slice();
        const catName = id => (categories.find(c=>c.id===id)||{}).name || '';
        // الفئة حرف من بادئة الكود؛ القيم القديمة (vinyl/فارغ) تُشتق من الكود
        const normCat = (v, code) => {
            const x = String(v||'').trim().toUpperCase();
            if(categories.some(c=>c.id===x)) return x;
            const m = /^([A-Za-z])-/.exec(String(code||''));
            return m && categories.some(c=>c.id===m[1].toUpperCase()) ? m[1].toUpperCase() : 'D';
        };
        products.forEach(p=>{ p.cat = normCat(p.cat, p.code); });

        /*  STATE  */
        let cart = [];
        let wing = 'retail';
        let cat = 'all';
        let submitting = false;

        /*  DOM  */
        const $ = s => document.querySelector(s);
        const $$ = s => document.querySelectorAll(s);
        const D = {
            header:$('#header'), burger:$('#burger'), mnav:$('#mnav'),
            cartBtn:$('#cartBtn'), badge:$('#cartBadge'),
            cartOv:$('#cartOverlay'), drawer:$('#cartDrawer'), cartClose:$('#cartClose'),
            cartBody:$('#cartBody'), cartEmpty:$('#cartEmpty'), cartFoot:$('#cartFoot'),
            cartTotal:$('#cartTotal'), wsNote:$('#wsNote'), checkoutBtn:$('#checkoutBtn'),
            pgrid:$('#pgrid'), pSub:$('#productsSub'), toasts:$('#toasts'),
            coWrap:$('#checkoutWrap'), coClose:$('#checkoutClose'), coForm:$('#coForm'),
            coSummary:$('#coSummary'), submitBtn:$('#submitBtn'),
            successWrap:$('#successWrap'), successTitle:$('#successTitle'), oidTxt:$('#oidTxt'), successBack:$('#successBack'), successWa:$('#successWa'),
            errPop:$('#errPop'), errTxt:$('#errTxt'), errClose:$('#errClose'),
            tmonGrid:$('#tmonGrid'), faqList:$('#faqList')
        };

        /*  ICONS  */
        const I = {
            cart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
            plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
            minus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
            trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
            check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m22 4-10 10.01-3-3"/></svg>',
            alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>',
            pkg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>',
            hand:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>',
            star:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 17.8 5.9 20.4l1.4-6.8L2.2 9l6.9-.7z"/></svg>',
            stock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
        };

        /*  PLACEHOLDERS  */
        function phSticker(code){
            return `<div class="gallery__ph"><svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="60" cy="60" r="46"/><circle cx="60" cy="60" r="32"/><circle cx="60" cy="60" r="18"/><path d="M60 14 Q72 38 60 60 Q48 38 60 14Z"/><path d="M106 60 Q82 72 60 60 Q82 48 106 60Z"/><path d="M60 106 Q48 82 60 60 Q72 82 60 106Z"/><path d="M14 60 Q38 48 60 60 Q38 72 14 60Z"/><circle cx="60" cy="60" r="5" fill="currentColor"/></svg><span>${code}</span></div>`;
        }
        function phApplied(code){
            return `<div class="gallery__ph gallery__ph--applied"><svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M78 30v-6a4 4 0 0 0-8 0M70 28v-8a4 4 0 0 0-8 0v4M62 30v-6a4 4 0 0 0-8 0v22"/><path d="M78 26a4 4 0 0 1 8 0v22a20 20 0 0 1-20 20h-4c-6 0-9-2-13-6l-7-7a4 4 0 0 1 6-6l4 4"/><path d="M64 50 q4 8 0 16 M58 56 q3 6 0 12" stroke-width="1"/></svg><span>على اليد</span></div>`;
        }
        function imgList(p){
            return [[p.image,'الستيكر'],[p.applied,'على اليد'],[p.image3,'صورة إضافية']].filter(x=>x[0]);
        }
        function mediaHTML(p, which){
            const url = which==='applied' ? p.applied : p.image;
            return url ? `<img src="${url}" alt="${p.name} - ${which==='applied'?'على اليد':'الستيكر'}" loading="lazy">`
                       : (which==='applied' ? phApplied(p.code) : phSticker(p.code));
        }

        /*  HELPERS  */
        const price = p => wing==='wholesale' ? p.ws : p.price;
        const cartTotal = () => cart.reduce((s,i)=>s+i.price*i.qty,0);
        const cartCount = () => cart.reduce((s,i)=>s+i.qty,0);
        const isOut = p => !p.stock || p.stock<=0;

        /*  FAVORITES (محفوظة في الجهاز)  */
        let favs = [];
        try{ favs = JSON.parse(localStorage.getItem('lamsa_favs')||'[]').filter(x=>typeof x==='string'); }catch(e){ favs=[]; }
        const isFav = code => favs.includes(code);
        function saveFavs(){ try{ localStorage.setItem('lamsa_favs', JSON.stringify(favs)); }catch(e){} }
        function toggleFav(code){
            favs = isFav(code) ? favs.filter(c=>c!==code) : favs.concat(code);
            saveFavs();
            document.querySelectorAll(`[data-fav="${code}"]`).forEach(b=>{ b.classList.toggle('on', isFav(code)); b.setAttribute('aria-pressed', isFav(code)); });
            if(cat==='fav') renderProducts(); else renderCats();
        }
        const HEART = '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>';

        let query = '';

        /*  CATEGORY BAR + TILES + NEW ARRIVALS  */
        function renderCats(){
            const box = $('#cats'); if(!box) return;
            const present = categories.filter(c=>products.some(p=>p.cat===c.id));
            const favCount = products.filter(p=>isFav(p.code)).length;
            if(cat==='fav' && !favCount) cat='all';
            if(cat!=='all' && cat!=='fav' && !present.some(c=>c.id===cat)) cat='all';
            const pill = (id,label,n)=>`<button type="button" class="cat-pill ${cat===id?'on':''}" role="tab" aria-selected="${cat===id}" data-cat="${id}">${label}<span class="cat-pill__n">${n}</span></button>`;
            if(present.length<2 && !favCount){ box.hidden = true; box.innerHTML=''; }
            else {
                box.hidden = false;
                box.innerHTML = pill('all','الكل',products.length) + present.map(c=>pill(c.id,c.name,products.filter(p=>p.cat===c.id).length)).join('')
                    + (favCount ? pill('fav','♥ المفضلة',favCount) : '');
            }
            // بلاط الفئات
            const tw = $('#cattilesWrap');
            if(tw){
                tw.hidden = present.length<2;
                $('#cattiles').innerHTML = present.map(c=>{
                    const list = products.filter(p=>p.cat===c.id);
                    const withImg = list.find(p=>p.image);
                    return `<button type="button" class="cattile" data-tile="${c.id}" aria-label="${c.name}">
                        ${withImg ? `<img loading="lazy" src="${withImg.image}" alt="">` : `<span class="cattile__ph">${c.id}</span>`}
                        <span class="cattile__lab">${c.name}<small>${list.length} تصميم</small></span></button>`;
                }).join('');
            }
            // وصل حديثاً: آخر المنتجات التي لها صور
            const nw = $('#newWrap');
            if(nw){
                const fresh = products.filter(p=>p.image).slice(-8).reverse();
                nw.hidden = fresh.length<4;
                if(fresh.length>=4){ $('#newrow').innerHTML = fresh.map(p=>cardHTML(p)).join(''); bindCards($('#newrow')); }
            }
            const gt = $('#gridTitle');
            if(gt) gt.textContent = cat==='fav' ? 'المفضلة' : cat==='all' ? 'كل المنتجات' : catName(cat);
        }

        /*  CARD  */
        function cardHTML(p){
            const pr = price(p);
            const old = wing==='wholesale' ? p.price : p.old;
            const out = isOut(p);
            let badge='';
            if(out) badge=`<span class="gallery__badge gallery__badge--out">نفدت الكمية</span>`;
            else if(p.badge==='hot') badge=`<span class="gallery__badge gallery__badge--hot">الأكثر طلباً</span>`;
            else if(p.badge) badge=`<span class="gallery__badge gallery__badge--new">${p.badge}</span>`;
            if(wing==='wholesale' && !out) badge=`<span class="gallery__badge">سعر جملة</span>`+badge;
            return `<article class="pcard" data-id="${p.id}">
                <div class="gallery" data-open="${p.id}" role="button" tabindex="0" aria-label="عرض ${p.name}">
                    ${badge}
                    <button type="button" class="fav ${isFav(p.code)?'on':''}" data-fav="${p.code}" aria-pressed="${isFav(p.code)}" aria-label="المفضلة">${HEART}</button>
                    <div class="gallery__slide on">${mediaHTML(p,'image')}</div>
                </div>
                <div class="pcard__body">
                    <span class="pcard__cat">${catName(p.cat)}</span>
                    <h3 class="pcard__name" data-open="${p.id}">${p.name}</h3>
                    <span class="pcard__admin-stock ${p.stock<=5?'pcard__admin-stock--low':''}">المخزون: ${p.stock||0} قطعة</span>
                    <div class="pcard__price">${old?`<del>${old} دج</del>`:''}<b>${pr} دج</b></div>
                    <button class="pcard__add" data-id="${p.id}" ${out?'disabled':''} aria-label="${out?'غير متوفر':'أضيفي للسلة: '+p.name}">${I.cart}${out?'نفدت الكمية':'أضيفي'}</button>
                </div>
            </article>`;
        }
        function bindCards(root){
            root.querySelectorAll('.pcard__add:not([disabled])').forEach(b=>b.addEventListener('click',addToCart));
        }


        /*  RENDER PRODUCTS  */
        function renderProducts(){
            renderCats();
            const q = query.trim().toLowerCase();
            const list = products.filter(p=>
                (cat==='all' || (cat==='fav' ? isFav(p.code) : p.cat===cat)) &&
                (!q || (p.name+' '+p.code).toLowerCase().includes(q)));
            D.pgrid.innerHTML = list.length ? list.map(cardHTML).join('')
                : `<div class="empty-grid">${q?'لا توجد نتائج مطابقة لبحثك':'لا توجد منتجات في هذه الفئة بعد'}</div>`;
            bindCards(D.pgrid);
        }

        /*  PRODUCT SHEET  */
        let sheetP = null, sheetQty = 1;
        function openProduct(id){
            const p = products.find(x=>x.id===+id); if(!p) return;
            sheetP = p; sheetQty = 1; renderSheet();
            const sh = $('#psheet'); sh.classList.add('on'); sh.setAttribute('aria-hidden','false'); lock(true);
            const x = sh.querySelector('.psheet__x'); if(x) x.focus({preventScroll:true});
        }
        function closeProduct(){
            const sh = $('#psheet'); sh.classList.remove('on'); sh.setAttribute('aria-hidden','true'); sheetP=null;
            if(!D.drawer.classList.contains('on')) lock(false);
        }
        function renderSheet(){
            const p = sheetP; if(!p) return;
            const pr = price(p), old = wing==='wholesale' ? p.price : p.old, out = isOut(p);
            const hint = out ? '<p class="ps__hint ps__hint--out">غير متوفر حالياً</p>'
                       : p.stock<=5 ? `<p class="ps__hint">بقيت ${p.stock} قطع فقط</p>` : '';
            $('#psBody').innerHTML = `<div class="ps">
                <div>
                    <div class="ps__main" data-zoom="0">
                        ${(()=>{ const L=imgList(p); const slides=[['image',0],['applied',1],['image3',2]];
                            if(!L.length) return `<div class="gallery__slide on" data-slide="0">${mediaHTML(p,'image')}</div>`;
                            return L.map((x,i)=>`<div class="gallery__slide ${i?'':'on'}" data-slide="${i}"><img src="${x[0]}" alt="${p.name} - ${x[1]}" loading="${i?'lazy':'eager'}"></div>`).join(''); })()}
                        ${imgList(p).length?'<span class="ps__zoomhint">اضغطي للتكبير 🔍</span>':''}
                    </div>
                    ${imgList(p).length>1?`<div class="ps__thumbs">${imgList(p).map((x,i)=>`<button type="button" class="ps__thumb ${i?'':'on'}" data-pg="${i}" aria-label="${x[1]}"><img src="${x[0]}" alt="" loading="lazy"></button>`).join('')}</div>`:''}
                </div>
                <div class="ps__info">
                    <h2>${p.name}</h2>
                    <div class="ps__code">${p.code} · ${catName(p.cat)}</div>
                    <div class="ps__price">${old?`<del>${old} دج</del>`:''}${pr} دج</div>
                    ${hint}
                    ${out?'':`<div class="ps__qtyrow"><b>الكمية</b><div class="ps__qty">
                        <button type="button" data-q="-1" aria-label="إنقاص">${I.minus}</button><span id="psQty">${sheetQty}</span>
                        <button type="button" data-q="1" aria-label="زيادة">${I.plus}</button></div></div>`}
                    <button type="button" class="pcard__add ps__add" id="psAdd" ${out?'disabled':''}>${I.cart}${out?'نفدت الكمية':'أضيفي للسلة'}</button>
                    <button type="button" class="fav" style="position:static;margin-top:12px;width:auto;border-radius:24px;padding:0 16px;gap:8px;border:1.5px solid var(--line-soft);background:transparent" data-fav="${p.code}" aria-pressed="${isFav(p.code)}">${HEART}<span style="font-size:13px;font-weight:700;color:var(--obsidian)">المفضلة</span></button>
                    <div class="ps__details"><b>تفاصيل المنتج</b><br>الفئة: ${catName(p.cat)}<br>الكود: ${p.code}<br>${wing==='wholesale'?'السعر المعروض سعر الجملة.':'يمكنك الطلب بالتجزئة أو بالجملة من أعلى الصفحة.'}</div>
                </div>
            </div>`;
        }


        /*  LIGHTBOX: عارض صور بملء الشاشة (سحب/أسهم/تكبير بالنقر المزدوج) */
        function openLightbox(urls, start){
            let i=start||0, z=1, tx=0, ty=0, sx=0, sy=0, drag=false, moved=false;
            const el=document.createElement('div'); el.className='lbx'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true');
            el.innerHTML=`<button class="lbx__x" aria-label="إغلاق">✕</button>
                ${urls.length>1?'<button class="lbx__nav lbx__nav--p" aria-label="السابقة">›</button><button class="lbx__nav lbx__nav--n" aria-label="التالية">‹</button><div class="lbx__dots"></div>':''}
                <div class="lbx__stage"><img class="lbx__img" alt="" draggable="false"></div>`;
            document.body.appendChild(el);
            const img=el.querySelector('.lbx__img'), stage=el.querySelector('.lbx__stage'), dots=el.querySelector('.lbx__dots');
            const apply=()=>{ img.style.transform=`translate(${tx}px,${ty}px) scale(${z})`; el.classList.toggle('zoomed',z>1); };
            function show(n){ i=(n+urls.length)%urls.length; z=1;tx=0;ty=0; img.classList.remove('on'); img.src=urls[i]; apply(); img.onload=()=>img.classList.add('on'); if(img.complete) img.classList.add('on');
                if(dots) dots.innerHTML=urls.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join(''); }
            function close(){ document.removeEventListener('keydown',key); el.classList.add('out'); setTimeout(()=>el.remove(),180); }
            function key(e){ if(e.key==='Escape') close(); else if(e.key==='ArrowLeft') show(i+1); else if(e.key==='ArrowRight') show(i-1); }
            document.addEventListener('keydown',key);
            el.querySelector('.lbx__x').onclick=close;
            const bp=el.querySelector('.lbx__nav--p'), bn=el.querySelector('.lbx__nav--n');
            if(bp) bp.onclick=()=>show(i-1); if(bn) bn.onclick=()=>show(i+1);
            stage.addEventListener('click',e=>{ if(moved){moved=false;return;} if(z!==1) return; const r=img.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) close(); });
            stage.addEventListener('dblclick',()=>{ z = z>1?1:2.5; tx=0;ty=0; apply(); });
            stage.addEventListener('wheel',e=>{ e.preventDefault(); z=Math.min(5,Math.max(1,z*(e.deltaY<0?1.15:0.87))); if(z===1){tx=0;ty=0;} apply(); },{passive:false});
            let pinch=0, pz=1;
            stage.addEventListener('pointerdown',e=>{ drag=true; moved=false; sx=e.clientX; sy=e.clientY; stage.setPointerCapture&&stage.setPointerCapture(e.pointerId); });
            stage.addEventListener('pointermove',e=>{ if(!drag) return; const dx=e.clientX-sx, dy=e.clientY-sy;
                if(z>1){ tx+=dx; ty+=dy; sx=e.clientX; sy=e.clientY; moved=true; apply(); } else if(Math.abs(dx)>8) moved=true; });
            stage.addEventListener('pointerup',e=>{ if(!drag) return; drag=false; const dx=e.clientX-sx;
                if(z===1 && Math.abs(dx)>50 && urls.length>1){ show(dx<0 ? i+1 : i-1); } });
            stage.addEventListener('touchstart',e=>{ if(e.touches.length===2){ pinch=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY); pz=z; } },{passive:true});
            stage.addEventListener('touchmove',e=>{ if(e.touches.length===2&&pinch){ const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY); z=Math.min(5,Math.max(1,pz*d/pinch)); if(z===1){tx=0;ty=0;} apply(); moved=true; } },{passive:true});
            stage.addEventListener('touchend',()=>{ pinch=0; },{passive:true});
            show(i);
        }

        /*  GALLERY LOGIC  */
        function bindGallery(g){
            const slides = g.querySelectorAll('.gallery__slide');
            const thumbs = g.querySelectorAll('.gthumb');
            const label = g.querySelector('[data-label]');
            const labels = ['الستيكر','على اليد'];
            function show(i){
                slides.forEach((s,idx)=>s.classList.toggle('on', idx===i));
                thumbs.forEach((t,idx)=>t.classList.toggle('on', idx===i));
                if(label) label.textContent = labels[i];
            }
            thumbs.forEach(t=>t.addEventListener('click', e=>{ e.stopPropagation(); show(+t.dataset.g); }));
            g.addEventListener('mouseenter', ()=>{ if(window.matchMedia('(hover:hover)').matches) show(1); });
            g.addEventListener('mouseleave', ()=>{ if(window.matchMedia('(hover:hover)').matches) show(0); });
        }

        /*  CART  */
        function pcardQtyAction(e){
            const wrap = e.currentTarget.closest('.pcard__qty');
            if(!wrap) return;
            const id = +wrap.dataset.id;
            const p = products.find(x=>x.id===id);
            const span = wrap.querySelector('[data-pqty]');
            let q = +span.textContent || 1;
            if(e.currentTarget.dataset.pact==='inc'){
                if(p && q>=p.stock){ toast('warning','وصلتِ للحد المتوفر'); return; }
                q++;
            } else {
                q = Math.max(1, q-1);
            }
            span.textContent = q;
        }

        function addCore(p, addQty){
            const pr = price(p);
            const ex = cart.find(i=>i.id===p.id && i.wing===wing);
            const already = ex ? ex.qty : 0;
            if(already + addQty > p.stock){ toast('warning','وصلتِ للحد المتوفر'); return false; }
            if(ex){ ex.qty += addQty; }
            else { cart.push({id:p.id, code:p.code, name:p.name, price:pr, qty:addQty, wing, stock:p.stock, image:p.image}); }
            updateCart();
            toast('success', `أُضيفت "${p.name}" (${addQty}) للسلة`);
            return true;
        }
        function addToCart(e){
            const id = +e.currentTarget.dataset.id;
            const p = products.find(x=>x.id===id);
            if(!p) return;
            addCore(p, 1);
            const btn = e.currentTarget;
            btn.style.transform='scale(.94)';
            setTimeout(()=>{ btn.style.transform=''; },180);
        }

        function updateCart(){
            const c = cartCount(), t = cartTotal();
            D.badge.textContent = c;
            D.badge.classList.toggle('show', c>0);
            const bb=$('#bnBadge'); if(bb){ bb.textContent=c; bb.classList.toggle('show', c>0); }
            if(!cart.length){
                D.cartEmpty.style.display='block'; D.cartFoot.style.display='none';
                D.cartBody.querySelectorAll('.citem').forEach(e=>e.remove());
                return;
            }
            D.cartEmpty.style.display='none'; D.cartFoot.style.display='block';
            D.cartTotal.textContent = t.toLocaleString('ar-DZ')+' دج';
            renderCart();
            wsCheck(t);
        }

        function wsCheck(t){
            const hasWs = cart.some(i=>i.wing==='wholesale');
            if(hasWs){
                D.wsNote.classList.add('show');
                if(t<WS_MIN){
                    D.wsNote.className='ws-note show warn';
                    D.wsNote.textContent=`الحد الأدنى للجملة ${WS_MIN} دج. أضيفي ${(WS_MIN-t).toLocaleString('ar-DZ')} دج أو انتقلي للتجزئة.`;
                    D.checkoutBtn.disabled=true;
                } else {
                    D.wsNote.className='ws-note show ok';
                    D.wsNote.textContent=`طلب جملة — الحد الأدنى (${WS_MIN} دج) محقق.`;
                    D.checkoutBtn.disabled=false;
                }
            } else {
                D.wsNote.className='ws-note'; D.checkoutBtn.disabled=false;
            }
        }

        function renderCart(){
            D.cartBody.querySelectorAll('.citem').forEach(e=>e.remove());
            cart.forEach((it,idx)=>{
                const el=document.createElement('div');
                el.className='citem'; el.dataset.idx=idx;
                const img = it.image ? `<img src="${it.image}" alt="${it.name}">` : I.pkg;
                el.innerHTML=`<div class="citem__img">${img}</div>
                    <div class="citem__info">
                        <div class="citem__name">${it.name}</div>
                        <div class="citem__meta">${it.wing==='wholesale'?'جملة':'تجزئة'} · ${it.price} دج</div>
                        <div class="qty">
                            <button data-a="dec" data-i="${idx}" aria-label="إنقاص">${I.minus}</button>
                            <span>${it.qty}</span>
                            <button data-a="inc" data-i="${idx}" aria-label="زيادة">${I.plus}</button>
                        </div>
                    </div>
                    <button class="citem__rm" data-a="rm" data-i="${idx}" aria-label="حذف">${I.trash}</button>`;
                D.cartBody.appendChild(el);
            });
            D.cartBody.querySelectorAll('.qty button, .citem__rm').forEach(b=>b.addEventListener('click',cartAction));
        }

        function cartAction(e){
            const b=e.currentTarget, a=b.dataset.a, i=+b.dataset.i, it=cart[i];
            if(!it) return;
            if(a==='inc'){ if(it.qty>=it.stock){toast('warning','الحد المتوفر');return;} it.qty++; }
            else if(a==='dec'){ it.qty--; if(it.qty<=0) cart.splice(i,1); }
            else { cart.splice(i,1); toast('success','حُذف المنتج'); }
            updateCart();
        }

        /*  DRAWER  */
        function openCart(){ D.cartOv.classList.add('on'); D.drawer.classList.add('on'); D.drawer.setAttribute('aria-hidden','false'); lock(true); }
        function closeCart(){ D.cartOv.classList.remove('on'); D.drawer.classList.remove('on'); D.drawer.setAttribute('aria-hidden','true'); lock(false); }

        /*  CHECKOUT  */
        function openCheckout(){
            if(!cart.length) return;
            const t=cartTotal();
            if(cart.some(i=>i.wing==='wholesale') && t<WS_MIN){ toast('error',`الحد الأدنى للجملة ${WS_MIN} دج`); return; }
            closeCart();
            coSummary();
            $$('.typebar button').forEach(b=>{ const on=b.dataset.type===wing; b.classList.toggle('on',on); b.setAttribute('aria-checked',on); });
            D.coWrap.classList.add('on'); D.coWrap.setAttribute('aria-hidden','false'); lock(true);
        }
        function closeCheckout(){ D.coWrap.classList.remove('on'); D.coWrap.setAttribute('aria-hidden','true'); lock(false); }
        function coSummary(){
            D.coSummary.innerHTML=`<div class="summary__row"><span>عدد القطع</span><span>${cartCount()}</span></div>
                <div class="summary__row"><span>نوع الطلب</span><span>${wing==='wholesale'?'جملة':'تجزئة'}</span></div>
                <div class="summary__row"><span>المجموع الكلي</span><span>${cartTotal().toLocaleString('ar-DZ')} دج</span></div>`;
        }

        /*  VALIDATION  */
        function validate(){
            let ok=true;
            const f=[
                ['cName','cNameE',v=>v.trim().length>=3],
                ['cPhone','cPhoneE',v=>/^0[5-7]\d{8}$/.test(v.replace(/\s/g,''))],
                ['cWilaya','cWilayaE',v=>v!==''],
                ['cCommune','cCommuneE',v=>v.trim().length>=2]
            ];
            f.forEach(([id,eid,fn])=>{
                const inp=document.getElementById(id), er=document.getElementById(eid), v=fn(inp.value);
                inp.classList.toggle('err',!v); er.classList.toggle('show',!v); if(!v) ok=false;
            });
            return ok;
        }

        /*  ORDER MESSAGE  */
        let lastOrderMsg = '';
        function buildOrderMessage(oid){
            const lines = cart.map(i=>`• ${i.name} × ${i.qty} = ${(i.price*i.qty).toLocaleString('en-US')} دج`).join('\n');
            return [
                `* طلب جديد — LAMSA لمسة (${oid})*`, '',
                `*نوع الطلب:* ${wing==='wholesale'?'جملة':'تجزئة'}`, '',
                '* المنتجات:*', lines, '',
                `* المجموع: ${cartTotal().toLocaleString('en-US')} دج*`, '',
                '* بيانات الزبونة:*',
                `الاسم: ${$('#cName').value.trim()}`,
                `الهاتف: ${$('#cPhone').value.replace(/\s/g,'')}`,
                `الولاية: ${$('#cWilaya').value}`,
                `البلدية: ${$('#cCommune').value.trim()}`,
                `العنوان: ${$('#cAddr').value.trim()||'—'}`,
                `ملاحظات: ${$('#cNotes').value.trim()||'—'}`,
                '', 'طريقة الدفع: عند الاستلام (COD)'
            ].join('\n');
        }

        /*  SUBMIT → Google Apps Script / Google Sheets  */
        function buildOrderPayload(){
            return {
                orderType: wing==='wholesale' ? 'wholesale' : 'retail',
                name: $('#cName').value.trim(),
                phone: $('#cPhone').value.replace(/\s/g,''),
                wilaya: $('#cWilaya').value,
                commune: $('#cCommune').value.trim(),
                district: $('#cAddr').value.trim(),
                address: $('#cAddr').value.trim(),
                products: cart.map(i=>({ code:i.code, name:i.name, qty:i.qty, price:i.price })),
                total: cartTotal(),
                notes: $('#cNotes').value.trim()
            };
        }

        function wait(ms){ return new Promise(r=>setTimeout(r,ms)); }

        async function sendOrder(payload, retriesLeft){
            if(retriesLeft===undefined) retriesLeft = MAX_RETRIES;
            try{
                // text/plain بدل application/json عمداً: Google Apps Script لا يدعم preflight (OPTIONS)
                const res = await fetch(APPS_SCRIPT_URL, {
                    method:'POST',
                    headers:{ 'Content-Type':'text/plain;charset=utf-8' },
                    body: JSON.stringify(payload)
                });
                let data = null;
                try{ data = await res.json(); }
                catch(parseErr){ data = null; }

                if(!res.ok){
                    const msg = (data && (data.message || data.error)) || 'تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.';
                    return { success:false, message:msg };
                }
                return data || { success:false, message:'تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.' };
            }catch(networkErr){
                if(retriesLeft>0){
                    await wait(RETRY_DELAY_MS);
                    return sendOrder(payload, retriesLeft-1);
                }
                return { success:false, message:'تعذر الاتصال بالخادم. تحققي من اتصالك بالإنترنت وحاولي مرة أخرى.', networkError:true };
            }
        }

        async function submit(e){
            e.preventDefault();
            if(submitting) return;
            if(!validate()) return;

            if(typeof navigator!=='undefined' && navigator.onLine===false){
                showError('لا يوجد اتصال بالإنترنت حالياً. يرجى التحقق من الشبكة والمحاولة مرة أخرى.');
                return;
            }

            submitting=true;
            D.submitBtn.classList.add('loading'); D.submitBtn.disabled=true;

            const payload = buildOrderPayload();

            try{
                const data = await sendOrder(payload);

                if(data && (data.success===true || data.status==='success' || data.ok===true)){
                    const oid = data.orderNumber || data.orderId || data.id || data.order || ('LAMSA-'+Date.now().toString(36).toUpperCase());
                    lastOrderMsg = buildOrderMessage(oid);
                    cart=[]; updateCart(); D.coForm.reset(); closeCheckout(); showSuccess(oid);
                    setTimeout(()=>{ window.location.href = window.location.origin + window.location.pathname; }, 3000);
                }else{
                    const msg = (data && data.message) || 'تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.';
                    showError(msg);
                }
            }catch(err){
                showError('حدث خطأ غير متوقع أثناء إرسال الطلب. يرجى المحاولة مرة أخرى.');
            }finally{
                submitting=false; D.submitBtn.classList.remove('loading'); D.submitBtn.disabled=false;
            }
        }

        function showSuccess(oid){ D.successTitle.textContent='تم إرسال طلبك بنجاح'; D.oidTxt.textContent=oid; D.successWrap.classList.add('on'); D.successWrap.setAttribute('aria-hidden','false'); lock(true); window.scrollTo({top:0,behavior:'smooth'}); }
        function hideSuccess(){ D.successWrap.classList.remove('on'); D.successWrap.setAttribute('aria-hidden','true'); lock(false); }
        function showError(m){ D.errTxt.textContent=m; D.errPop.classList.add('on'); D.errPop.setAttribute('aria-hidden','false'); }
        function hideError(){ D.errPop.classList.remove('on'); D.errPop.setAttribute('aria-hidden','true'); }

        /*  WINGS / CATS  */
        function setWing(b){
            wing=b.dataset.wing;
            $$('.wing').forEach(t=>{const on=t===b; t.classList.toggle('on',on); t.setAttribute('aria-selected',on);});
            D.pSub.textContent = wing==='wholesale' ? 'أسعار مخفضة للتجار — بيع بالجملة' : 'أحدث النقشات الفاخرة — بيع بالتجزئة';
            renderProducts(); updateCart();
        }
        function setCat(c){
            cat=c.dataset.cat;
            renderProducts();
            const on=$('.cat-pill.on'); if(on) on.scrollIntoView({inline:'center',block:'nearest'});
        }

        /*  TESTIMONIALS / FAQ  */
        const reviewImages = [
            "https://i.postimg.cc/nz63D93R/Whats-App-Image-2026-07-28-at-9-59-41-PM-(3).jpg",
            "https://i.postimg.cc/FR2TLkT6/Whats-App-Image-2026-07-28-at-9-59-41-PM-(2).jpg",
            "https://i.postimg.cc/90ZJtXkY/Whats-App-Image-2026-07-28-at-9-59-41-PM-(1).jpg",
            "https://i.postimg.cc/Y0Ybf2P8/Whats-App-Image-2026-07-28-at-9-59-41-PM.jpg",
            "https://i.postimg.cc/BbHMcZzm/Whats-App-Image-2026-07-28-at-9-59-40-PM-(1).jpg",
            "https://i.postimg.cc/J0ZPc7F6/Whats-App-Image-2026-07-28-at-9-59-40-PM.jpg",
            "https://i.postimg.cc/sXtThGT4/Whats-App-Image-2026-07-28-at-9-59-42-PM-(3).jpg",
            "https://i.postimg.cc/zB9xgHxn/Whats-App-Image-2026-07-28-at-9-59-42-PM-(2).jpg",
            "https://i.postimg.cc/Jn9pkHpN/Whats-App-Image-2026-07-28-at-9-59-42-PM-(1).jpg",
            "https://i.postimg.cc/SswgMYg7/Whats-App-Image-2026-07-28-at-9-59-42-PM.jpg",
            "https://i.postimg.cc/SswgMYgd/Whats-App-Image-2026-07-28-at-9-59-41-PM-(4).jpg"
        ];

        function renderTestimonials(){
            let html = '';
            for(let i=0; i<11; i++){
                const src = reviewImages[i] || '';
                const hasImg = src.trim() !== '';
                html += `<div class="tmon reveal" style="padding:0; overflow:hidden; border-radius:var(--radius-lg); background:var(--paper); border:1px solid var(--line-soft); box-shadow:var(--shadow-sm); transition:all var(--duration-slow) var(--ease-out-expo);">
                    <div style="position:relative; width:100%; height: auto; background:var(--alabaster-2); overflow:hidden;">
                        ${hasImg 
                            ? `<img src="${src}" alt="رأي عميلة ${i+1}" 
                                 style="width:100%; height:100%; object-fit:cover; display:block; user-select:none; -webkit-user-drag:none; pointer-events:none; transition:transform var(--duration-slower) var(--ease-out-expo);">`
                            : `<div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; color:var(--ink-muted); font-size:var(--text-sm); font-weight:600; flex-direction:column; gap:var(--space-2);">
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
                                <span>رأي ${i+1} — ضعي الرابط في الكود</span>
                               </div>`
                        }
                    </div>
                </div>`;
            }
            D.tmonGrid.innerHTML = html;
        }
        function renderFaq(){
            D.faqList.innerHTML = faqs.map((f,i)=>`<div class="faq__item" data-faq>
                <button class="faq__q" aria-expanded="false">${f.q}<span class="faq__q-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span></button>
                <div class="faq__a"><div class="faq__a-inner">${f.a}</div></div>
            </div>`).join('');
            D.faqList.querySelectorAll('[data-faq]').forEach(item=>{
                const q=item.querySelector('.faq__q'), a=item.querySelector('.faq__a');
                q.addEventListener('click',()=>{
                    const open=item.classList.contains('on');
                    D.faqList.querySelectorAll('[data-faq]').forEach(o=>{o.classList.remove('on'); o.querySelector('.faq__a').style.maxHeight=null; o.querySelector('.faq__q').setAttribute('aria-expanded','false');});
                    if(!open){ item.classList.add('on'); a.style.maxHeight=a.scrollHeight+'px'; q.setAttribute('aria-expanded','true'); }
                });
            });
        }

        /*  TOAST  */
        function toast(type,msg){
            const t=document.createElement('div'); t.className=`toast toast--${type}`;
            const ic={success:I.check,error:I.alert,warning:I.alert}[type]||I.alert;
            t.innerHTML=`<span class="toast__ic">${ic}</span><span>${msg}</span>`;
            D.toasts.appendChild(t);
            setTimeout(()=>{t.classList.add('out'); setTimeout(()=>t.remove(),300);},3200);
        }

        /*  MISC  */
        function lock(on){ document.body.style.overflow = on?'hidden':''; }
        function toggleMnav(){ const on=D.mnav.classList.toggle('on'); D.burger.classList.toggle('on',on); D.burger.setAttribute('aria-expanded',on); }

        /*  REVEAL  */
        function initReveal(){
            const io=new IntersectionObserver((ents)=>{
                ents.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
            },{threshold:.12, rootMargin:'0px 0px -60px 0px'});
            $$('.reveal').forEach(el=>io.observe(el));
        }

        /*  EVENTS  */
        D.cartBtn.addEventListener('click',openCart);
        D.cartClose.addEventListener('click',closeCart);
        D.cartOv.addEventListener('click',closeCart);
        D.burger.addEventListener('click',toggleMnav);
        D.checkoutBtn.addEventListener('click',openCheckout);
        D.coClose.addEventListener('click',closeCheckout);
        D.coForm.addEventListener('submit',submit);
        D.successBack.addEventListener('click',hideSuccess);
        D.successWa.addEventListener('click',()=>{ if(lastOrderMsg) window.open(`https://wa.me/${WA_NUM}?text=${encodeURIComponent(lastOrderMsg)}`,'_blank'); });
        D.errClose.addEventListener('click',hideError);
        D.coWrap.addEventListener('click',e=>{if(e.target===D.coWrap)closeCheckout();});
        D.errPop.addEventListener('click',e=>{if(e.target===D.errPop)hideError();});

        $$('.wing').forEach(b=>b.addEventListener('click',()=>setWing(b)));
        document.addEventListener('click',e=>{ const c=e.target.closest('.cat-pill'); if(c) setCat(c); });
        function goGrid(){ const el=$('#gridTitle')||D.pgrid; const y=el.getBoundingClientRect().top + window.scrollY - 76; window.scrollTo({top:y,behavior:'smooth'}); }
        document.addEventListener('click',e=>{
            const fav = e.target.closest('[data-fav]');
            if(fav){ e.preventDefault(); e.stopPropagation(); toggleFav(fav.dataset.fav); return; }
            const tile = e.target.closest('[data-tile]');
            if(tile){ cat = tile.dataset.tile; query=''; const si=$('#psearch'); if(si) si.value=''; renderProducts(); goGrid(); setTimeout(()=>{ const on=$('.cat-pill.on'); if(on) on.scrollIntoView({inline:'center',block:'nearest'}); },500); return; }
            const open = e.target.closest('[data-open]');
            if(open && !e.target.closest('.pcard__add')){ openProduct(open.dataset.open); return; }
            if(e.target.closest('#psheet [data-close]')){ closeProduct(); return; }
            const zm = e.target.closest('#psheet .ps__main');
            if(zm && sheetP){ const L=imgList(sheetP); if(L.length){ const cur=[...zm.querySelectorAll('.gallery__slide')].findIndex(x=>x.classList.contains('on')); openLightbox(L.map(x=>x[0]),Math.max(0,cur)); return; } }
            const pg = e.target.closest('#psheet [data-pg]');
            if(pg){ const i=+pg.dataset.pg; $$('#psheet .ps__main .gallery__slide').forEach((x,k)=>x.classList.toggle('on',k===i)); $$('#psheet .ps__thumb').forEach((x,k)=>x.classList.toggle('on',k===i)); return; }
            const q = e.target.closest('#psheet [data-q]');
            if(q && sheetP){ const n = sheetQty + (+q.dataset.q); if(n<1) return; if(n>sheetP.stock){ toast('warning','وصلتِ للحد المتوفر'); return; } sheetQty=n; $('#psQty').textContent=n; return; }
            if(e.target.closest('#psAdd') && sheetP){ if(addCore(sheetP, sheetQty)){ closeProduct(); } return; }
            const bn = e.target.closest('[data-bn]');
            if(bn){
                const k = bn.dataset.bn;
                if(k==='cats'){ const t=$('#cattilesWrap'); (t && !t.hidden ? t : $('#products')).scrollIntoView({behavior:'smooth',block:'start'}); }
                else if(k==='search'){ $('#products').scrollIntoView({behavior:'smooth'}); setTimeout(()=>$('#psearch').focus({preventScroll:true}),350); }
                else if(k==='fav'){ if(!favs.length){ toast('warning','لم تضيفي أي منتج للمفضلة بعد'); } else { cat='fav'; renderProducts(); goGrid(); } }
                else if(k==='cart'){ openCart(); }
            }
        });
        document.addEventListener('keydown',e=>{
            if(e.key==='Escape' && $('#psheet').classList.contains('on')) closeProduct();
            if((e.key==='Enter'||e.key===' ') && e.target.matches && e.target.matches('.gallery[data-open]')){ e.preventDefault(); openProduct(e.target.dataset.open); }
        });
        let _qt; const _si=$('#psearch');
        if(_si) _si.addEventListener('input',()=>{ clearTimeout(_qt); _qt=setTimeout(()=>{ query=_si.value; renderProducts(); },150); });
        $$('.typebar button').forEach(b=>b.addEventListener('click',()=>{
            $$('.typebar button').forEach(x=>{const on=x===b; x.classList.toggle('on',on); x.setAttribute('aria-checked',on);});
            wing=b.dataset.type; coSummary();
        }));
        D.mnav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{D.mnav.classList.remove('on');D.burger.classList.remove('on');D.burger.setAttribute('aria-expanded','false');}));

        document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ closeCart(); closeCheckout(); hideError(); D.mnav.classList.remove('on'); D.burger.classList.remove('on'); } });

        let ticking=false;
        window.addEventListener('scroll',()=>{ if(!ticking){ requestAnimationFrame(()=>{ D.header.classList.toggle('scrolled', window.scrollY>10); ticking=false; }); ticking=true; } },{passive:true});

        /*  ADMIN MODE: المدير فقط يرى المخزون  */
        /* كلمة السر لم تعد في الكود: يتم فحصها في Google Apps Script (Script Properties → ADMIN_PASS) */

        let adminOn = false;
        function applyAdmin(){ document.body.classList.toggle('is-admin', adminOn); }

        function openAdminLogin(){
            const w = document.getElementById('adminLogin');
            if(!w) return;
            w.classList.add('on');
            const inp = document.getElementById('adminPass');
            if(inp){ inp.value=''; setTimeout(()=>inp.focus(),100); }
        }
        function closeAdminLogin(){
            const w = document.getElementById('adminLogin');
            if(w) w.classList.remove('on');
        }

        function checkAdmin(){
            try{ adminOn = localStorage.getItem('lamsa_admin')==='1'; }catch(e){ adminOn = false; }
            const wantsLogin = location.hash === '#admin' || /[?&]admin(=|&|$)/.test(location.search);
            if(wantsLogin && !adminOn){ openAdminLogin(); }
            applyAdmin();
        }

        const adminLoginBtn = document.getElementById('adminLoginBtn');
        const adminPassInp = document.getElementById('adminPass');
        async function submitAdminLogin(){
            const pass = adminPassInp.value;
            if(!pass || (adminLoginBtn && adminLoginBtn.disabled)) return;
            if(adminLoginBtn) adminLoginBtn.disabled = true;
            try{
                // text/plain لتفادي preflight في Apps Script
                const res = await fetch(APPS_SCRIPT_URL, {
                    method:'POST',
                    headers:{ 'Content-Type':'text/plain;charset=utf-8' },
                    body: JSON.stringify({ action:'adminLogin', password: pass })
                });
                const data = await res.json();
                if(data && data.success){
                    adminOn = true;
                    try{ localStorage.setItem('lamsa_admin','1'); }catch(e){}
                    applyAdmin(); closeAdminLogin();
                    toast('success','تم تفعيل وضع المدير');
                    try{ history.replaceState(null,'',location.pathname); }catch(e){}
                } else {
                    toast('error', (data && data.message) || 'كلمة السر غير صحيحة');
                }
            }catch(err){
                toast('error','تعذر الاتصال بالخادم، حاولي مرة أخرى');
            }finally{
                adminPassInp.value = '';
                if(adminLoginBtn) adminLoginBtn.disabled = false;
            }
        }
        if(adminLoginBtn) adminLoginBtn.addEventListener('click',submitAdminLogin);
        if(adminPassInp) adminPassInp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); submitAdminLogin(); } });
        const adminCancel = document.getElementById('adminCancel');
        if(adminCancel) adminCancel.addEventListener('click',closeAdminLogin);
        const adminExitBtn = document.getElementById('adminExit');
        if(adminExitBtn) adminExitBtn.addEventListener('click',()=>{
            try{ localStorage.removeItem('lamsa_admin'); }catch(e){}
            adminOn = false;
            document.body.classList.remove('is-admin');
            toast('success','تم الخروج من وضع المدير');
        });
        window.addEventListener('hashchange', checkAdmin);

        /*  LIVE STOCK من الجوجل شيت (ورقة المخزون)  */
        async function loadStock(){
            try{
                const res = await fetch(APPS_SCRIPT_URL + '?action=stock&t=' + Date.now());
                const data = await res.json();
                if(data && data.success && data.stock){
                    products.forEach(p=>{
                        if(typeof data.stock[p.code] === 'number') p.stock = data.stock[p.code];
                    });
                    cart.forEach(it=>{
                        const p = products.find(x=>x.id===it.id);
                        if(p) it.stock = p.stock;
                    });
                    renderProducts(); updateCart();
                }
            }catch(e){ /* إذا فشل الجلب نبقى على الأرقام الافتراضية */ }
        }

        /*  CATALOG: المنتجات من ورقة Products (تُدار من تطبيق المدير). القائمة المدمجة أعلاه احتياطية.  */
        async function loadCatalog(){
            try{
                const res = await fetch(APPS_SCRIPT_URL + '?action=products&t=' + Date.now());
                const data = await res.json();
                if(!data || !data.success || !Array.isArray(data.products) || !data.products.length) return false;
                if(Array.isArray(data.categories) && data.categories.length) categories = data.categories;
                const next = data.products.map((p,i)=>({
                    id:i+1, code:p.code, name:p.name, price:p.price, ws:p.ws, old:p.old, cat:normCat(p.cat,p.code),
                    badge:p.badge||null, stock:p.stock, image:p.image||'', applied:p.applied||'', image3:p.image3||''
                }));
                products.length = 0;
                next.forEach(p=>products.push(p));
                // أزل من السلة ما لم يعد موجوداً، وحدّث الأسعار والمخزون
                cart = cart.filter(it=>products.some(p=>p.code===it.code));
                cart.forEach(it=>{
                    const p = products.find(x=>x.code===it.code);
                    it.id = p.id; it.stock = p.stock; it.image = p.image;
                    it.price = it.wing==='wholesale' ? p.ws : p.price;
                    if(it.qty > p.stock) it.qty = Math.max(0, p.stock);
                });
                cart = cart.filter(it=>it.qty>0);
                renderProducts(); updateCart();
                return true;
            }catch(e){ return false; }
        }

        /*  INIT  */
        function init(){
            checkAdmin();
            renderProducts(); updateCart(); renderTestimonials(); renderFaq();
            requestAnimationFrame(initReveal);
            loadCatalog().then(ok=>{ if(!ok) loadStock(); });
        }
        if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();

    })();
