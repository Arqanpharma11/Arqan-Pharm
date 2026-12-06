/* Acquisition improvements: isolated from catalog, images and order persistence. */
(function(){
'use strict';
const gateway=document.getElementById('portal-gateway-view'),form=document.getElementById('pharm-register-form'),hero=document.querySelector('.arqan-hero-actions');
if(!gateway||!form||!hero)return;
const css=document.createElement('style');
css.textContent='#arqan-acquisition{margin:14px 0 0;display:flex;flex-wrap:wrap;gap:9px;align-items:center}#arqan-acquisition button,#arqan-acquisition a,#arqan-demo button,#arqan-register-next,#arqan-register-back{padding:11px 16px;border:1px solid #d6bb7d;border-radius:12px;font-weight:800;cursor:pointer;background:#fff;color:#123b2d;text-decoration:none;font:800 14px system-ui,sans-serif}#arqan-first-offer{margin:12px 0;padding:10px 13px;border-radius:12px;background:#fff4d5;color:#123b2d;font-weight:800;line-height:1.65}#arqan-demo{width:min(540px,92vw);max-height:85vh;overflow:auto;border:1px solid #c6aa67;border-radius:20px;background:#f7faf7;color:#123b2d;padding:20px;direction:rtl}#arqan-demo::backdrop{background:#123b2d99}#arqan-demo .demo-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-bottom:1px solid #d7e6dc}#arqan-demo input{width:100%;padding:12px;border:1px solid #7da08d;border-radius:10px;background:white;color:#123b2d}#arqan-register-stage{font-weight:800;color:#123b2d;margin:0 0 8px}#arqan-register-status{color:#8c391f;font-weight:700;font-size:13px}#arqan-funnel-panel{grid-column:1/-1;background:white;border:1px solid #c7ded2;border-radius:14px;padding:14px;color:#123b2d}#arqan-funnel-panel button{padding:8px 12px;border:1px solid #123b2d;border-radius:8px;background:#fff;color:#123b2d;font-weight:bold}#arqan-funnel-panel dl{display:grid;grid-template-columns:1fr auto;gap:8px;margin:12px 0}';
css.textContent += "\n/* Premium public CTAs: scoped to gateway, not admin or order forms. */\n#portal-gateway-view .arqan-hero-actions,#portal-gateway-view #arqan-acquisition{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin:15px 0 0;width:100%}\n#portal-gateway-view .arqan-hero-actions button,#portal-gateway-view #arqan-acquisition :is(button,a){position:relative;box-sizing:border-box;display:flex!important;align-items:center;justify-content:center;gap:9px;min-height:58px;min-width:0;padding:13px 12px;border-radius:16px;border:1px solid #c8ad72;color:#fff!important;background:linear-gradient(160deg,#23845b,#115338 65%,#0a3b29)!important;font-family:inherit;font-size:clamp(12px,1.3vw,15px);font-weight:900;line-height:1.5;text-align:center;text-decoration:none;box-shadow:0 4px 0 #082d20,0 11px 20px #061e2050,inset 0 1px 1px #ffffff45;transition:transform .18s ease,box-shadow .18s ease;cursor:pointer;white-space:normal}\n#portal-gateway-view .arqan-hero-actions button[data-arqan-auth=\"register\"]{background:linear-gradient(155deg,#fff2c2,#e6c57e 65%,#cfaa5c)!important;color:#123d2b!important;box-shadow:0 4px 0 #8b692f,0 11px 20px #061e2050,inset 0 1px 1px #ffffff9a}\n#portal-gateway-view #arqan-acquisition button{background:linear-gradient(155deg,#356d56,#194d39 70%,#103c2b)!important}\n#portal-gateway-view #arqan-acquisition a{background:linear-gradient(155deg,#197949,#0c5b37 70%,#09432b)!important}\n#portal-gateway-view #arqan-acquisition svg{flex:0 0 23px;width:23px;height:23px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\n#portal-gateway-view :is(.arqan-hero-actions,#arqan-acquisition) :is(button,a):hover{transform:translateY(-2px);filter:brightness(1.07)}\n#portal-gateway-view :is(.arqan-hero-actions,#arqan-acquisition) :is(button,a):active{transform:translateY(2px)}\n#portal-gateway-view :is(.arqan-hero-actions,#arqan-acquisition) :is(button,a):focus-visible,#arqan-public-auth :is(button,a):focus-visible{outline:3px solid #f2d58b;outline-offset:4px}\n#portal-gateway-view #arqan-first-offer{position:relative;isolation:isolate;display:grid;gap:10px;margin:20px 0 12px;padding:20px 19px;border-radius:20px;border:1px solid #dfc58a;background:radial-gradient(ellipse at 0 0,#b7994a33,transparent 70%),linear-gradient(145deg,#194f3b,#0b3426 75%);box-shadow:0 12px 26px #061e2059,inset 0 1px 0 #fff3;color:#fff!important;overflow:hidden}\n#arqan-first-offer .arqan-offer-kicker{font-size:12px;font-weight:900;color:#f4db9b;letter-spacing:.02em;display:flex;align-items:center;gap:8px}\n#arqan-first-offer .arqan-offer-kicker:before{content:\"\";width:8px;height:8px;border-radius:50%;background:#f4db9b;box-shadow:0 0 12px #f4db9b88}\n#arqan-first-offer .arqan-offer-title{font-size:clamp(15px,1.5vw,19px);font-weight:800;line-height:1.5;color:#fff}\n#arqan-first-offer .arqan-offer-amounts{display:flex;align-items:baseline;gap:13px;flex-wrap:wrap}\n#arqan-first-offer .arqan-offer-current{font-size:clamp(32px,4vw,49px);font-weight:900;color:#f6d889;line-height:1.1;text-shadow:0 2px 3px #0004;font-variant-numeric:tabular-nums}\n#arqan-first-offer .arqan-offer-current small{font-size:15px}\n#arqan-first-offer .arqan-offer-old{font-size:15px;color:#e2e8df;text-decoration:line-through}\n#arqan-first-offer .arqan-offer-note{color:#edf5ed!important;font-size:12px;line-height:1.65;margin:0;font-weight:600}\n#arqan-public-auth #pharm-tab-login-btn,#arqan-public-auth #pharm-login-form button[type=\"submit\"]{background:linear-gradient(155deg,#176144,#0a3c29)!important;color:#fff!important;border:1px solid #0a3324!important;box-shadow:0 3px 0 #072b1c,0 7px 14px #163c2c24!important;font-weight:900!important;min-height:46px}\n#arqan-public-auth #pharm-tab-login-btn[aria-selected=\"true\"]{outline:2px solid #c3a15b;outline-offset:1px}\n#arqan-public-auth #pharm-tab-login-btn *,#arqan-public-auth #pharm-login-form button[type=\"submit\"] *{color:inherit!important}\n@media(max-width:420px){#portal-gateway-view .arqan-hero-actions,#portal-gateway-view #arqan-acquisition{gap:10px}#portal-gateway-view .arqan-hero-actions button,#portal-gateway-view #arqan-acquisition :is(button,a){padding:10px 8px;font-size:12px;min-height:56px}#portal-gateway-view #arqan-first-offer{padding:16px}#portal-gateway-view #arqan-acquisition svg{width:19px;height:19px;flex-basis:19px}}\n@media(max-width:320px){#portal-gateway-view #arqan-acquisition{grid-template-columns:1fr}}\n@media(prefers-reduced-motion:reduce){#portal-gateway-view :is(.arqan-hero-actions,#arqan-acquisition) :is(button,a){transition:none!important;transform:none!important}}\n";
css.textContent += '#portal-gateway-view #arqan-acquisition :is(button,a),#portal-gateway-view .arqan-hero-actions button[data-arqan-auth="login"],#arqan-public-auth #pharm-tab-login-btn,#arqan-public-auth #pharm-login-form button[type="submit"]{-webkit-text-fill-color:#fff!important}#portal-gateway-view .arqan-hero-actions button[data-arqan-auth="register"]{-webkit-text-fill-color:#123d2b!important}';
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
const offer=make('section');
offer.setAttribute('aria-label','عرض ترحيبي لأول طلب مؤهل');
offer.innerHTML='<span class="arqan-offer-kicker">عرض ترحيبي للصيدليات داخل القاهرة</span><strong class="arqan-offer-title">الحد الأدنى لأول طلب مؤهل</strong><div class="arqan-offer-amounts"><strong class="arqan-offer-current"><bdi>5,000</bdi> <small>ج.م</small></strong><span class="arqan-offer-old"><bdi>10,000</bdi> ج.م</span></div><p class="arqan-offer-note">ابدأ بحد أدنى أقل بنسبة 50% لأول طلب مؤهل فقط. الطلبات التالية: 10,000 ج.م.</p>';
offer.id='arqan-first-offer';hero.before(offer);
const links=make('div');links.id='arqan-acquisition';
const demoBtn=make('button','جرّب المنصة قبل التسجيل');demoBtn.type='button';
const whats=make('a','تواصل مع المبيعات عبر واتساب');whats.href='https://wa.me/201027291835';whats.target='_blank';whats.rel='noopener noreferrer';whats.addEventListener('click',()=>mark('whatsapp'));
demoBtn.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="m10 9 5 3-5 3z"/></svg>');
whats.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.4L3 20l1.3-4.5a8.5 8.5 0 1 1 16.2-4Z"/><path d="M8.5 8c.4-.5 1-.5 1.3.1l.8 1.6c.2.4-.2.8-.6 1.1.6 1.2 1.6 2.2 2.9 2.8.4-.5.7-.9 1.2-.7l1.6.8c.5.3.5.8.1 1.3-.7.8-1.6.8-2.6.4a10 10 0 0 1-5.1-5.2c-.4-1-.4-1.7.4-2.2Z"/></svg>');
links.append(demoBtn,whats);hero.after(links);
const loginTab=document.getElementById('pharm-tab-login-btn'),loginForm=document.getElementById('pharm-login-form');
if(loginTab&&loginForm){const sync=()=>loginTab.setAttribute('aria-selected',String(!loginForm.classList.contains('hidden')));new MutationObserver(sync).observe(loginForm,{attributes:true,attributeFilter:['class']});sync();}
// The public sales dialog uses the same owner-approved contact; avoid duplicate cards.
const publicContact=document.getElementById('arqan-contact-dialog');
if(publicContact){const sales=publicContact.querySelector('a[href="https://wa.me/201025658832"]');if(sales){sales.href='https://wa.me/201027291835';for(const el of sales.querySelectorAll('p')){if(el.textContent.includes('محمود عربي'))el.textContent='م. مصطفى علاء الدين';if(el.textContent.includes('01025658832'))el.textContent='01027291835';}}}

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
