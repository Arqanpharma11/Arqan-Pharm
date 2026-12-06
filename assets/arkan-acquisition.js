/* Acquisition improvements: isolated from catalog, images and order persistence. */
(function(){
'use strict';
const gateway=document.getElementById('portal-gateway-view'),form=document.getElementById('pharm-register-form'),hero=document.querySelector('.arqan-hero-actions');
if(!gateway||!form||!hero)return;
const css=document.createElement('style');
css.textContent='#arqan-acquisition{margin:14px 0 0;display:flex;flex-wrap:wrap;gap:9px;align-items:center}#arqan-acquisition button,#arqan-acquisition a,#arqan-demo button,#arqan-register-next,#arqan-register-back{padding:11px 16px;border:1px solid #d6bb7d;border-radius:12px;font-weight:800;cursor:pointer;background:#fff;color:#123b2d;text-decoration:none;font:800 14px system-ui,sans-serif}#arqan-first-offer{margin:12px 0;padding:10px 13px;border-radius:12px;background:#fff4d5;color:#123b2d;font-weight:800;line-height:1.65}#arqan-demo{width:min(540px,92vw);max-height:85vh;overflow:auto;border:1px solid #c6aa67;border-radius:20px;background:#f7faf7;color:#123b2d;padding:20px;direction:rtl}#arqan-demo::backdrop{background:#123b2d99}#arqan-demo .demo-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-bottom:1px solid #d7e6dc}#arqan-demo input{width:100%;padding:12px;border:1px solid #7da08d;border-radius:10px;background:white;color:#123b2d}#arqan-register-stage{font-weight:800;color:#123b2d;margin:0 0 8px}#arqan-register-status{color:#8c391f;font-weight:700;font-size:13px}#arqan-funnel-panel{grid-column:1/-1;background:white;border:1px solid #c7ded2;border-radius:14px;padding:14px;color:#123b2d}#arqan-funnel-panel button{padding:8px 12px;border:1px solid #123b2d;border-radius:8px;background:#fff;color:#123b2d;font-weight:bold}#arqan-funnel-panel dl{display:grid;grid-template-columns:1fr auto;gap:8px;margin:12px 0}';
document.head.append(css);
const make=(tag,txt)=>{const el=document.createElement(tag);if(txt)el.textContent=txt;return el;};
const events=['visit','demo','register_start','register_submit','register_success','whatsapp','order_attempt'];
const sent=new Set(),inFlight=new Set();let storage;
try{storage=sessionStorage}catch(_){}
function mark(stage){
 if(!events.includes(stage)||sent.has(stage)||inFlight.has(stage))return;
 try{if(storage?.getItem('arqan-funnel-v1-'+stage)==='1'){sent.add(stage);return;}}catch(_){}
 inFlight.add(stage);
 Promise.resolve(window.arkanPlatformReady).then(async()=>{
  if(typeof firestoreDB==='undefined'||!firestoreDB||typeof firebase==='undefined')throw Error('offline');
  await firestoreDB.collection('acquisitionEvents').add({stage,at:firebase.firestore.FieldValue.serverTimestamp()});
  sent.add(stage);try{storage?.setItem('arqan-funnel-v1-'+stage,'1')}catch(_){}
 }).catch(()=>{}).finally(()=>inFlight.delete(stage));
}
window.ArqanAcquisitionEvent=mark;
const offer=make('p','للصيدليات داخل القاهرة: الحد الأدنى لأول طلب مؤهل 5,000 جنيه بدلًا من 10,000 جنيه. الطلبات التالية 10,000 جنيه.');
offer.id='arqan-first-offer';hero.before(offer);
const links=make('div');links.id='arqan-acquisition';
const demoBtn=make('button','جرّب المنصة قبل التسجيل');demoBtn.type='button';
const whats=make('a','تواصل مع المبيعات عبر واتساب');whats.href='https://wa.me/201025658832';whats.target='_blank';whats.rel='noopener noreferrer';whats.addEventListener('click',()=>mark('whatsapp'));
links.append(demoBtn,whats);hero.after(links);
const demo=make('dialog');demo.id='arqan-demo';demo.setAttribute('aria-labelledby','arqan-demo-title');
demo.innerHTML='<h2 id="arqan-demo-title" style="font-size:20px;font-weight:900">جرّب طريقة استخدام أركان فارم</h2><p style="margin:10px 0">معاينة تعليمية ببيانات افتراضية فقط؛ لا تعرض أدوية أو أسعارًا أو مخزونًا حقيقيًا.</p><input id="arqan-demo-search" placeholder="ابحث عن صنف تجريبي" aria-label="بحث تجريبي"><div id="arqan-demo-rows"></div><p id="arqan-demo-count" style="padding:10px 0;font-weight:800"></p><button type="button" id="arqan-demo-register">سجل صيدليتك</button> <button type="button" id="arqan-demo-close">إغلاق</button>';
document.body.append(demo);
const samples=['صنف تجريبي A','صنف تجريبي B','صنف تجريبي C'];let count=0;
function demoRows(){const q=demo.querySelector('input').value.trim().toLowerCase(),host=demo.querySelector('#arqan-demo-rows');host.replaceChildren();for(const name of samples.filter(n=>n.toLowerCase().includes(q))){const row=make('div');row.className='demo-row';const add=make('button','إضافة تجريبية');add.type='button';add.addEventListener('click',()=>{count++;demo.querySelector('#arqan-demo-count').textContent='عدد الأصناف في السلة التجريبية: '+count;});row.append(make('span',name),add);host.append(row);}demo.querySelector('#arqan-demo-count').textContent='عدد الأصناف في السلة التجريبية: '+count;}
demo.querySelector('input').addEventListener('input',demoRows);
demoBtn.addEventListener('click',()=>{mark('demo');count=0;demo.querySelector('input').value='';demoRows();if(!demo.open)demo.showModal();});
demo.querySelector('#arqan-demo-close').addEventListener('click',()=>demo.close());
demo.querySelector('#arqan-demo-register').addEventListener('click',()=>{demo.close();window.switchPharmAuthTab('register');document.getElementById('arqan-public-auth')?.scrollIntoView({block:'start'});mark('register_start');});
const ids=['reg-pharm-name','reg-phone','reg-doc-name','reg-address','reg-password'];
const inputs=ids.map(id=>document.getElementById(id));
if(inputs.every(Boolean)){
 const [name,phone,doctor,address,password]=inputs;
 name.autocomplete='organization';phone.autocomplete='tel-national';phone.inputMode='tel';doctor.autocomplete='name';address.autocomplete='street-address';password.autocomplete='new-password';
 // Preserve every required field and existing form submission; show short, clear form guidance.
 const stage=make('p','إنشاء حساب صيدلية — املأ بياناتك الخمس لفتح الكتالوج.');stage.id='arqan-register-stage';form.prepend(stage);
 const status=make('p');status.id='arqan-register-status';status.setAttribute('role','status');form.append(status);
 form.addEventListener('focusin',()=>mark('register_start'));
 // The existing document-level submit dispatcher stops propagation before the form listener.
 const registerHandler=window.handlePharmacistRegister;
 if(typeof registerHandler==='function')window.handlePharmacistRegister=function(e){
   mark('register_submit');return registerHandler.call(this,e);
 };
}
const admin=document.getElementById('adm-sec-crm');
if(admin){
 const panel=make('section');panel.id='arqan-funnel-panel';
 panel.innerHTML='<h3 style="font-weight:900">متابعة الزيارات والتحويلات — آخر 7 أيام</h3><p style="font-size:12px">عدادات أحداث مجهولة لكل جلسة متصفح، وليست عدد أشخاص فريدين. لا تشمل الزوار قبل تفعيل القياس.</p><button type="button">تحديث الإحصائيات</button><p role="status" style="margin-top:8px"></p><dl></dl>';
 admin.prepend(panel);
 const labels={visit:'زيارات',demo:'فتح المعاينة',register_start:'بدء التسجيل',register_submit:'محاولة التسجيل',register_success:'تسجيل مؤكد',whatsapp:'ضغط واتساب',order_attempt:'محاولة طلب'};
 async function refresh(){
  const status=panel.querySelector('[role=status]'),list=panel.querySelector('dl');list.replaceChildren();status.textContent='جاري القراءة…';
  try{
   if(typeof firestoreDB==='undefined'||!firestoreDB||firebase.auth().currentUser?.uid!==ADMIN_UID)throw Error('unavailable');
   const snap=await firestoreDB.collection('acquisitionEvents').where('at','>=',new Date(Date.now()-7*86400000)).limit(5000).get({source:'server'});
   const counts=Object.fromEntries(events.map(e=>[e,0]));snap.forEach(d=>{const e=d.data().stage;if(e in counts)counts[e]++;});
   for(const e of events)list.append(make('dt',labels[e]),make('dd',String(counts[e])));
   status.textContent=snap.size===5000?'عرض أول 5,000 حدث فقط؛ النتائج جزئية.':'تم تحديث البيانات من السحابة.';
  }catch(err){const code=String(err?.code||err?.message||'unknown');
   status.textContent=code.includes('permission-denied')?'Firebase رفض القراءة: انشر قاعدة acquisitionEvents من لوحة Firebase Rules.':code.includes('unavailable')?'اتصال Firebase أو جلسة الإدارة غير جاهزة. أعد المحاولة.':'تعذر تحديث الإحصائيات ('+code+').';
 }
 }
 let busy=false;
 async function update(){if(busy)return;busy=true;try{await refresh();}finally{busy=false;}}
 panel.querySelector('button').addEventListener('click',update);
 const portal=document.getElementById('admin-portal-view');
 const visible=()=>portal&&!portal.classList.contains('hidden')&&!admin.classList.contains('hidden');
 const observer=new MutationObserver(()=>{if(visible())update();});
 observer.observe(admin,{attributes:true,attributeFilter:['class']});
 if(portal)observer.observe(portal,{attributes:true,attributeFilter:['class']});
 if(visible())update();
}
function visit(){if(!gateway.classList.contains('hidden'))mark('visit');}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',visit,{once:true});else visit();
})();
