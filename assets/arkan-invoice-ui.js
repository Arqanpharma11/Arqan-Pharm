/* Presentation-only invoice enhancement. */
(function(){
'use strict';
const list=document.getElementById('pharm-tracking-orders-list');
if(!list)return;
const selector='button[onclick^="printSavedOrderInvoice("]';
function enhance(){
list.querySelectorAll(selector).forEach(function(b){
if(b.dataset.arkanInvoiceVisible==='1')return;
b.dataset.arkanInvoiceVisible='1';
b.textContent='عرض وتحميل الفاتورة';
b.setAttribute('aria-label','عرض وتحميل فاتورة الطلب');
b.style.cssText+=';display:inline-flex!important;align-items:center;justify-content:center;min-height:44px;padding:10px 16px;background:#087443;color:#fff;font-size:14px;font-weight:800;border-radius:12px;visibility:visible;opacity:1;white-space:normal;';
if(b.parentElement)b.parentElement.style.flexWrap='wrap';
});
}
enhance();
new MutationObserver(enhance).observe(list,{childList:true});
window.ArqanInvoiceUI={afterOrder:function(id){
if(typeof switchPharmPortalTab!=='function')return;
switchPharmPortalTab('tracking');
enhance();
const target=Array.from(list.querySelectorAll(selector)).find(function(b){return b.getAttribute('onclick')==='printSavedOrderInvoice('+String(id)+')';});
if(target){target.scrollIntoView({block:'center',behavior:'auto'});target.focus({preventScroll:true});}
}};
})();
