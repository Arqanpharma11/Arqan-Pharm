/* Current cart invoice preview. No order creation, network calls or cart mutation. */
(function(){
'use strict';
window.ArqanPreviewCartInvoice=function(){
  const summary=calculateOrderSummary();
  const user=currentSession?.user;
  if(currentSession?.role!=='pharm' && currentSession?.role!=='pharmacist') {
    if(!user || document.getElementById('pharmacist-portal-view').classList.contains('hidden'))return;
  }
  if(!summary.lines.length){showToast('أضف الأصناف إلى السلة أولاً.','error');return;}
  openInvoiceSheetWithData({invNum:'معاينة غير معتمدة',invDate:new Date().toLocaleString('ar-EG'),pharmName:user?.pharmName,docName:user?.docName,address:user?.address,phone:user?.phone,payLabel:PAYMENT_LABELS[pharmPaymentMode],deliverySlot:getFormattedDeliverySlot(),lines:summary.lines,itemsCount:summary.itemsCount,totalPublic:summary.totalPublic,pharmProfit:summary.pharmProfit,totalClient:summary.totalClient});
};
window.ArqanSendPreviewInvoice=function(action){
  if(action!=='admin'&&action!=='whatsapp')return;
  const controls=document.getElementById('arkan-cart-invoice-send');
  const portal=document.getElementById('pharmacist-portal-view');
  if(!controls||controls.hidden||!portal||portal.classList.contains('hidden')||!currentSession?.user)return;
  closeInvoicePrintModal();
  if(action==='admin')completeOrderAndSendToAdmin();
  else sendOrderDirectlyToWhatsApp();
};
})();


/* Pharmacist contrast and repeat orders. Historical invoices are never edited. */
(function(){
'use strict';
const portal=document.getElementById('pharmacist-portal-view');
const list=document.getElementById('pharm-tracking-orders-list');
if(!portal||!list)return;
const style=document.createElement('style');
style.id='arqan-pharm-order-contrast-v5';
style.textContent=String.raw`
@media screen{
#pharmacist-portal-view #pharm-catalog-tbody button[onclick^="addPharmCartFromInput"]{background:#124b37!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:2px solid #082d20!important;box-shadow:0 3px 0 #082d20!important;min-height:40px;font-weight:900!important}
#pharmacist-portal-view :is(#pharm-view-tab-catalog,#pharm-view-tab-tracking,#arkan-notification-settings,#pharm-shortage-btn,#pharm-clear-search,.pmode-btn,#arkan-comfort-bar button,button[onclick="ArqanPreviewCartInvoice()"],button[onclick="switchPharmPortalTab('tracking')"],a[href="./pack-guide.html"]){border:2px solid #24543d!important;box-shadow:0 2px 0 #24543d!important;font-weight:800!important}
#pharmacist-portal-view :is(#pharm-view-tab-catalog,#pharm-view-tab-tracking,#pharm-shortage-btn,.pmode-btn).bg-arkan-dark,#pharmacist-portal-view #pharm-tab-content-catalog button[onclick="ArqanPreviewCartInvoice()"],#pharmacist-portal-view button[onclick="switchPharmPortalTab('tracking')"][style]{background:#124b37!important;color:#fff!important;-webkit-text-fill-color:#fff!important}
#pharmacist-portal-view :is(#pharm-view-tab-catalog,#pharm-view-tab-tracking,#arkan-notification-settings,#pharm-shortage-btn,.pmode-btn,#pharm-clear-search,#arkan-comfort-bar button):not(.bg-arkan-dark){background:#e3eee5!important;color:#123b2d!important;-webkit-text-fill-color:#123b2d!important}
#pharmacist-portal-view #pharm-my-orders-badge,#pharmacist-portal-view #pharm-shortage-count{background:#124b37!important;color:#fff!important;-webkit-text-fill-color:#fff!important}
#pharmacist-portal-view .pmode-btn.cursor-not-allowed{border-style:dashed!important;background:#f2f5f2!important;color:#4b6355!important;-webkit-text-fill-color:#4b6355!important;box-shadow:none!important}
#pharmacist-portal-view :is(#pharm-cat-filter,#pharm-use-filter){border:2px solid #24543d!important}
#pharmacist-portal-view .arqan-reorder-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:9px 13px;border:2px solid #24543d!important;border-radius:12px;background:#e3eee5!important;color:#123b2d!important;-webkit-text-fill-color:#123b2d!important;font:800 13px/1.5 Cairo,Tajawal,system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 0 #24543d}
#pharmacist-portal-view .arqan-reorder-primary{background:#124b37!important;color:white!important;-webkit-text-fill-color:white!important}
#pharmacist-portal-view .arqan-reorder-btn:focus-visible{outline:3px solid #bfa05a;outline-offset:3px}
}
`;
document.head.appendChild(style);
const norm=value=>String(value??'').trim().replace(/\s+/g,' ').toLowerCase();
const phone=value=>String(value??'').replace(/\D/g,'');
function repeat(orderId,edit){
 const user=currentSession?.user;
 if(currentSession?.role!=='pharmacist'||!user||portal.classList.contains('hidden'))return;
 const source=orders.find(o=>String(o.id)===String(orderId)&&phone(o.phone)&&phone(o.phone)===phone(user.phone));
 if(!source||!Array.isArray(source.lines)||!source.lines.length){showToast('تعذر العثور على طلب صالح تابع لحسابك.','error');return;}
 const next={},missing=[],byName=new Map();
 for(const p of products){const k=norm(p.name);if(!byName.has(k))byName.set(k,[]);byName.get(k).push(p);}
 for(const line of source.lines){
   let matches=byName.get(norm(line.name))||[];
   if(matches.length>1&&line.englishName)matches=matches.filter(x=>norm(getEn(x))===norm(line.englishName));
   const p=matches.length===1?matches[0]:null,q=Number(line.qty);
   if(!p||!Number.isInteger(q)||q<1||q>9999||(Number(next[p.id])||0)+q>9999){missing.push(String(line.name||'صنف غير معروف'));continue;}
   next[p.id]=(Number(next[p.id])||0)+q;
 }
 if(!Object.keys(next).length){showToast('الأصناف السابقة غير قابلة للمطابقة في الكتالوج الحالي.','error');return;}
 if(missing.length){
   const info='تعذر مطابقة أو إعادة بعض الأصناف: '+missing.slice(0,10).join('، ')+(missing.length>10?' ...':'');
   if(!edit){showToast(info+' — اختر طلب مرة أخرى مع التعديل.','error');return;}
   if(!window.confirm(info+'\nهل تريد متابعة الأصناف المطابقة فقط؟'))return;
 }
 if(Object.keys(cart).some(k=>Number(cart[k])>0)&&!window.confirm('لديك أصناف في السلة الحالية. هل تريد استبدالها بأصناف الطلب السابق؟'))return;
 cart=next;persistState(KEYS.CART,cart);
 const mode=source.payMode,allowed=Object.prototype.hasOwnProperty.call(PAYMENT_LABELS,mode)&&(mode==='cash'||isCreditUnlockedForUser(user));
 pharmPaymentMode=allowed?mode:'cash';
 window.ArqanDeliveryDetails?.reset();
 const address=document.getElementById('arqan-delivery-address'),date=document.getElementById('arqan-delivery-date'),time=document.getElementById('arqan-delivery-time');
 if(address)address.value=source.address||user.address||'';
 const slot=String(source.deliverySlot||'').match(/^(\d{4}-\d{2}-\d{2})\s*-\s*الساعة\s*(\d{2}:\d{2})$/);
 if(slot&&date&&time&&new Date(slot[1]+'T'+slot[2]).getTime()>Date.now()){date.value=slot[1];time.value=slot[2];}
 switchPharmPortalTab('catalog');updatePharmPaymentUI();renderPharmacistCatalog();renderPharmacistCart();
 if(edit){
   const sidebar=document.getElementById('pharm-cart-sidebar');
   if(sidebar){sidebar.classList.remove('hidden');sidebar.scrollIntoView({behavior:'smooth',block:'start'});}
   showToast('تم تجهيز الطلب للتعديل. عدّل الأصناف والكميات، ثم حوّل السلة إلى فاتورة لتعديل العنوان وموعد التسليم.');
 }else{
   showToast('تم تجهيز الطلب مرة أخرى بالأسعار الحالية. راجع الفاتورة وحدد موعد التسليم قبل الإرسال.');
   window.ArqanPreviewCartInvoice();
 }
}
function enhance(){
 for(const b of list.querySelectorAll('button[onclick^="printSavedOrderInvoice("]')){
   if(b.dataset.arqanRepeatReady==='1')continue;
   const m=b.getAttribute('onclick').match(/^printSavedOrderInvoice\((\d+)\)$/);
   if(!m||!b.parentElement)continue;
   const parent=b.parentElement;
   parent.style.flexWrap='wrap';
   for(const edit of [false,true]){
     const btn=document.createElement('button');
     btn.type='button';btn.className='arqan-reorder-btn'+(edit?'':' arqan-reorder-primary');
     btn.textContent=edit?'✎ طلب مرة أخرى مع التعديل':'↻ طلب مرة أخرى';
     btn.addEventListener('click',()=>repeat(m[1],edit));
     parent.insertBefore(btn,b);
   }
   b.dataset.arqanRepeatReady='1';
 }
}
enhance();
new MutationObserver(enhance).observe(list,{childList:true});
})();


/* Invoice columns: keep numeric cells as actual table cells in preview, print and exported HTML. */
(function(){
'use strict';
const body=document.getElementById('inv-modal-tbody');
if(!body)return;
const table=body.closest('table'),sheet=document.getElementById('invoice-printable-sheet');
if(!table||!sheet)return;
const widths=[5,35,9,13,9,14,15];
const set=(el,key,value)=>el.style.setProperty(key,value,'important');
const style=document.createElement('style');
style.id='arqan-invoice-table-layout-v1';
style.textContent='@media screen and (max-width:640px){#invoice-printable-sheet table{min-width:600px!important}} @media print{@page{size:A4;margin:10mm}#invoice-print-modal:not(.hidden){position:absolute!important;inset:0 auto auto 0!important;width:100%!important;height:auto!important;max-height:none!important;overflow:visible!important;backdrop-filter:none!important}#invoice-print-modal:not(.hidden)>div{width:100%!important;max-width:none!important;overflow:visible!important;border:0!important;box-shadow:none!important;margin:0!important}#invoice-printable-sheet{padding:0!important}#invoice-printable-sheet table{min-width:0!important}#invoice-printable-sheet table tr{break-inside:avoid;page-break-inside:avoid}#invoice-printable-sheet table thead{display:table-header-group!important}#invoice-printable-sheet table tbody{display:table-row-group!important}#invoice-printable-sheet .overflow-x-auto{overflow:visible!important}}';
document.head.appendChild(style);
function fix(){
 set(table,'display','table');set(table,'width','100%');set(table,'table-layout','fixed');set(table,'border-collapse','collapse');set(table,'direction','rtl');set(table,'font-size','11px');
 if(!table.querySelector('colgroup[data-arqan-invoice-cols]')){
   const cols=document.createElement('colgroup');cols.dataset.arqanInvoiceCols='1';
   widths.forEach(w=>{const c=document.createElement('col');c.style.width=w+'%';cols.appendChild(c);});
   table.insertBefore(cols,table.firstChild);
 }
 const head=table.tHead;
 if(head)set(head,'display','table-header-group');
 set(body,'display','table-row-group');
 for(const row of table.rows){
   set(row,'display','table-row');set(row,'break-inside','avoid');set(row,'page-break-inside','avoid');
   const header=row.parentElement===head;
   Array.from(row.cells).forEach((cell,i)=>{
     set(cell,'display','table-cell');set(cell,'box-sizing','border-box');set(cell,'vertical-align','middle');
     set(cell,'padding','9px 4px');set(cell,'text-align',i===1?'right':'center');set(cell,'border-bottom','1px solid #d6e6dc');
     set(cell,'white-space',header||i===1?'normal':'nowrap');
     set(cell,'overflow-wrap',header||i===1?'anywhere':'normal');
     if(header){set(cell,'background-color','#123b2d');set(cell,'color','#fff');set(cell,'font-weight','800');set(cell,'direction','rtl');}
     else if(i!==1){set(cell,'direction','ltr');set(cell,'unicode-bidi','isolate');set(cell,'font-variant-numeric','tabular-nums');set(cell,'font-family','Arial,system-ui,sans-serif');}
     else{set(cell,'direction','rtl');}
   });
 }
}
fix();
new MutationObserver(fix).observe(body,{childList:true});
window.addEventListener('beforeprint',fix);
document.addEventListener('click',function(e){
 if(e.target.closest('button[onclick="downloadInvoiceHTMLFile()"],button[onclick="triggerNativePrint()"]'))fix();
},true);
})();


/* Performance v48: reduce redundant search work, defer optional image indexes off the gateway. */
(function(){
'use strict';
const portal=document.getElementById('pharmacist-portal-view');
const admin=document.getElementById('admin-portal-view');
const input=document.getElementById('pharm-search-input');
const catalog=document.getElementById('pharm-tab-content-catalog');
if(!portal||!admin||!input||!catalog)return;
const visible=n=>!n.classList.contains('hidden');
let searchTimer=0,composition=false;
const originalMatch=window.productMatches;
if(typeof originalMatch==='function'){
 let lastRaw=null,prepared=null;
 window.productMatches=function(p,rawQuery){
   if(rawQuery!==lastRaw||!prepared){
     const q=normAr(rawQuery).trim();
     const tokens=tokenizeName(q).filter(t=>!/^(دواء|دوا|ادويه|ادوية|علاج|علاجات|ادوييه)$/.test(t)).map(t=>({t,d:/^\d/.test(t),k:keyOfTok(t)}));
     prepared={q,tokens};lastRaw=rawQuery;
   }
   const {q,tokens}=prepared;
   if(!q)return true;
   const c=getSearchIdx(p);
   if(c.ar.includes(q)||c.en.includes(q)||!tokens.length)return true;
   return tokens.every(({t,d,k})=>c.ar.includes(t)||c.en.includes(t)||(d?c.toks.some(x=>x.d&&x.t.startsWith(t)):k.length>=2&&c.toks.some(x=>!x.d&&x.k.startsWith(k))));
 };
}
const originalRender=window.renderPharmacistCatalog;
const originalImageSearch=window.getGoogleProductImageUrl;
let dirty=false;
if(typeof originalRender==='function'){
 window.renderPharmacistCatalog=function(){
   if(!visible(portal)||!visible(catalog)){dirty=true;return;}
   dirty=false;
   // Avoid scanning the entire catalog once per displayed product to build an image-search URL.
   const lookup=new Map(products.map(p=>[String(p.id),p]));
   if(typeof originalImageSearch==='function'){
     window.getGoogleProductImageUrl=function(id){
       const item=lookup.get(String(id));
       if(!item)return 'https://www.google.com/imghp';
       const terms=[item.name,getEn(item),item.cat].map(v=>String(v||'').trim()).filter(Boolean);
       return 'https://www.google.com/search?tbm=isch&q='+encodeURIComponent([...new Set(terms)].join(' '));
     };
   }
   try{return originalRender.apply(this,arguments);}
   finally{if(typeof originalImageSearch==='function')window.getGoogleProductImageUrl=originalImageSearch;}
 };
 const refreshIfNeeded=()=>{if(dirty&&visible(portal)&&visible(catalog))window.renderPharmacistCatalog();};
 const routeObserver=new MutationObserver(refreshIfNeeded);
 routeObserver.observe(portal,{attributes:true,attributeFilter:['class']});
 routeObserver.observe(catalog,{attributes:true,attributeFilter:['class']});
 function searchSoon(){
   clearTimeout(searchTimer);
   if(composition)return;
   searchTimer=setTimeout(()=>{if(visible(portal)&&visible(catalog)){pharmCurrentPage=1;window.renderPharmacistCatalog();}},160);
 }
 // Capture the search field's inline input handler, not other form inputs or buttons.
 input.addEventListener('input',e=>{e.stopImmediatePropagation();searchSoon();},true);
 input.addEventListener('compositionstart',()=>{composition=true;clearTimeout(searchTimer);});
 input.addEventListener('compositionend',()=>{composition=false;searchSoon();});
}
/* Start image indexes as soon as the catalog is initialized, not after entering the portal.
   Coalesce the original delayed startup calls with the early requests. */
function warmImageIndex(name){
 const original=window[name];
 if(typeof original!=='function')return;
 let running=null,completed=false;
 window[name]=function(){
   if(completed||running)return running;
   running=Promise.resolve().then(()=>original()).then(result=>{completed=true;return result;}).catch(e=>console.warn('Image index:',e)).finally(()=>{running=null;});
   return running;
 };
}
warmImageIndex('loadArkanQuickImageCandidates');
warmImageIndex('loadArkanAutoPublishedImages');
function warmImagesAfterInit(){
 const ready=window.arkanPlatformReady;
 if(!ready||typeof ready.then!=='function')return;
 ready.then(()=>{window.loadArkanQuickImageCandidates();window.loadArkanAutoPublishedImages();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',warmImagesAfterInit,{once:true});
else warmImagesAfterInit();
const style=document.createElement('style');
style.id='arqan-performance-v48';
style.textContent='@media screen{#pharmacist-portal-view .shortage-pill{animation:none!important}#pharmacist-portal-view #pharm-catalog-tbody tr,#pharmacist-portal-view #pharm-catalog-tbody button{transition:none!important}#pharmacist-portal-view #pharm-catalog-tbody img{filter:none!important}#invoice-print-modal,#order-review-modal,#product-image-modal{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}.arkan-tap-glow{display:none!important}#arkan-reading-progress{will-change:auto!important}@media(max-width:760px){#pharmacist-portal-view #pharm-catalog-tbody button{box-shadow:none!important}#pharmacist-portal-view #pharm-cart-sidebar>.bg-white{box-shadow:0 2px 8px #123b2d14!important}}}';
document.head.appendChild(style);
})();


/* Local photo copies: exact source URL match only; never change catalog identity or verification. */
(function(){
'use strict';
const base=window.getArkanCatalogImage;
if(typeof base!=='function')return;
let mirrors=Object.create(null);
window.getArkanCatalogImage=function(item){
 const url=base(item);
 const rec=mirrors[String(item.id)];
 return rec&&rec.url===url&&/^assets\/catalog-photo-cache\/\d+-[a-f0-9]{16}\.webp$/.test(rec.path)?rec.path:url;
};
const oldError=window.arkanHandlePackError;
window.arkanHandlePackError=function(img,id){
 const rec=mirrors[String(id)];
 if(rec&&img.getAttribute('src')===rec.path){
   img.src=rec.url;return;
 }
 return oldError(img,id);
};
const origAuto=window.loadArkanAutoPublishedImages;
if(typeof origAuto==='function'){
 let pending=null;
 window.loadArkanAutoPublishedImages=function(){
   if(pending)return pending;
   pending=(async()=>{
     try{
       const r=await fetch('./data/arkan-auto-photo-browse.json',{cache:'default'});
       if(!r.ok)throw Error('compact index unavailable');
       const data=await r.json();
       if(!data||!data.byId||data.schema!==1)throw Error('invalid index');
       const byId=new Map(products.map(p=>[String(p.id),p]));
       for(const [id,rec] of Object.entries(data.byId)){
         const product=byId.get(id);
         if(!product||!rec||!['auto_published_strict_unverified_pack','candidate_preview'].includes(rec.status)||rec.catalogName!==product.name||!/^https:\/\//.test(rec.url||''))continue;
         if(PROD_IMG_VERIFIED[id]===true&&PROD_IMAGES[id])continue;
         ARKAN_AUTO_PUBLISHED_PACKS[id]=rec;
       }
       if(currentSession?.role==='pharmacist')requestAnimationFrame(()=>window.renderPharmacistCatalog());
     }catch(e){await origAuto();}
   })();
   return pending;
 };
}
async function loadMirrors(){
 try{
   const r=await fetch('./data/arkan-local-photo-cache.json',{cache:'default'});
   if(!r.ok)return;
   const data=await r.json();
   if(data.schema!==1||!data.byId)return;
   mirrors=data.byId;
   if(currentSession?.role==='pharmacist')requestAnimationFrame(()=>window.renderPharmacistCatalog());
 }catch(e){console.warn('Local photo cache unavailable',e);}
}
loadMirrors();
})();
