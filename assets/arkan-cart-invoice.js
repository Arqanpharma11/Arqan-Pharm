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
