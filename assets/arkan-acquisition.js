/* Acquisition improvements: isolated from catalog, images and order persistence. */
(function(){
'use strict';
const gateway=document.getElementById('portal-gateway-view'),form=document.getElementById('pharm-register-form'),hero=document.querySelector('.arqan-hero-actions');
if(!gateway||!form||!hero)return;
const css=document.createElement('style');
css.textContent='#arqan-acquisition{margin:14px 0 0;display:flex;flex-wrap:wrap;gap:9px;align-items:center}#arqan-acquisition button,#arqan-acquisition a,#arqan-demo button,#arqan-register-next,#arqan-register-back{padding:11px 16px;border:1px solid #d6bb7d;border-radius:12px;font-weight:800;cursor:pointer;background:#fff;color:#123b2d;text-decoration:none;font:800 14px system-ui,sans-serif}#arqan-first-offer{margin:12px 0;padding:10px 13px;border-radius:12px;background:#fff4d5;color:#123b2d;font-weight:800;line-height:1.65}#arqan-demo{width:min(540px,92vw);max-height:85vh;overflow:auto;border:1px solid #c6aa67;border-radius:20px;background:#f7faf7;color:#123b2d;padding:20px;direction:rtl}#arqan-demo::backdrop{background:#123b2d99}#arqan-demo .demo-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-bottom:1px solid #d7e6dc}#arqan-demo input{width:100%;padding:12px;border:1px solid #7da08d;border-radius:10px;background:white;color:#123b2d}#arqan-register-stage{font-weight:800;color:#123b2d;margin:0 0 8px}#arqan-register-status{color:#8c391f;font-weight:700;font-size:13px}#arqan-funnel-panel{grid-column:1/-1;background:white;border:1px solid #c7ded2;border-radius:14px;padding:14px;color:#123b2d}#arqan-funnel-panel button{padding:8px 12px;border:1px solid #123b2d;border-radius:8px;background:#fff;color:#123b2d;font-weight:bold}#arqan-funnel-panel dl{display:grid;grid-template-columns:1fr auto;gap:8px;margin:12px 0}';
css.textContent += "\n/* Premium public CTAs: scoped to gateway, not admin or order forms. */\n#portal-gateway-view .arqan-hero-actions,#portal-gateway-view #arqan-acquisition{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin:15px 0 0;width:100%}\n#portal-gateway-view .arqan-hero-actions button,#portal-gateway-view #arqan-acquisition :is(button,a){position:relative;box-sizing:border-box;display:flex!important;align-items:center;justify-content:center;gap:9px;min-height:58px;min-width:0;padding:13px 12px;border-radius:16px;border:1px solid #c8ad72;color:#fff!important;background:linear-gradient(160deg,#23845b,#115338 65%,#0a3b29)!important;font-family:inherit;font-size:clamp(12px,1.3vw,15px);font-weight:900;line-height:1.5;text-align:center;text-decoration:none;box-shadow:0 4px 0 #082d20,0 11px 20px #061e2050,inset 0 1px 1px #ffffff45;transition:transform .18s ease,box-shadow .18s ease;cursor:pointer;white-space:normal}\n#portal-gateway-view .arqan-hero-actions button[data-arqan-auth=\"register\"]{background:linear-gradient(155deg,#fff2c2,#e6c57e 65%,#cfaa5c)!important;color:#123d2b!important;box-shadow:0 4px 0 #8b692f,0 11px 20px #061e2050,inset 0 1px 1px #ffffff9a}\n#portal-gateway-view #arqan-acquisition button{background:linear-gradient(155deg,#356d56,#194d39 70%,#103c2b)!important}\n#portal-gateway-view #arqan-acquisition a{background:linear-gradient(155deg,#197949,#0c5b37 70%,#09432b)!important}\n#portal-gateway-view #arqan-acquisition svg{flex:0 0 23px;width:23px;height:23px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\n#portal-gateway-view :is(.arqan-hero-actions,#arqan-acquisition) :is(button,a):hover{transform:translateY(-2px);filter:brightness(1.07)}\n#portal-gateway-view :is(.arqan-hero-actions,#arqan-acquisition) :is(button,a):active{transform:translateY(2px)}\n#portal-gateway-view :is(.arqan-hero-actions,#arqan-acquisition) :is(button,a):focus-visible,#arqan-public-auth :is(button,a):focus-visible{outline:3px solid #f2d58b;outline-offset:4px}\n#portal-gateway-view #arqan-first-offer{position:relative;isolation:isolate;display:grid;gap:10px;margin:20px 0 12px;padding:20px 19px;border-radius:20px;border:1px solid #dfc58a;background:radial-gradient(ellipse at 0 0,#b7994a33,transparent 70%),linear-gradient(145deg,#194f3b,#0b3426 75%);box-shadow:0 12px 26px #061e2059,inset 0 1px 0 #fff3;color:#fff!important;overflow:hidden}\n#arqan-first-offer .arqan-offer-kicker{font-size:12px;font-weight:900;color:#f4db9b;letter-spacing:.02em;display:flex;align-items:center;gap:8px}\n#arqan-first-offer .arqan-offer-kicker:before{content:\"\";width:8px;height:8px;border-radius:50%;background:#f4db9b;box-shadow:0 0 12px #f4db9b88}\n#arqan-first-offer .arqan-offer-title{font-size:clamp(15px,1.5vw,19px);font-weight:800;line-height:1.5;color:#fff}\n#arqan-first-offer .arqan-offer-amounts{display:flex;align-items:baseline;gap:13px;flex-wrap:wrap}\n#arqan-first-offer .arqan-offer-current{font-size:clamp(32px,4vw,49px);font-weight:900;color:#f6d889;line-height:1.1;text-shadow:0 2px 3px #0004;font-variant-numeric:tabular-nums}\n#arqan-first-offer .arqan-offer-current small{font-size:15px}\n#arqan-first-offer .arqan-offer-old{font-size:15px;color:#e2e8df;text-decoration:line-through}\n#arqan-first-offer .arqan-offer-note{color:#edf5ed!important;font-size:12px;line-height:1.65;margin:0;font-weight:600}\n#arqan-public-auth #pharm-tab-login-btn,#arqan-public-auth #pharm-login-form button[type=\"submit\"]{background:linear-gradient(155deg,#176144,#0a3c29)!important;color:#fff!important;border:1px solid #0a3324!important;box-shadow:0 3px 0 #072b1c,0 7px 14px #163c2c24!important;font-weight:900!important;min-height:46px}\n#arqan-public-auth #pharm-tab-login-btn[aria-selected=\"true\"]{outline:2px solid #c3a15b;outline-offset:1px}\n#arqan-public-auth #pharm-tab-login-btn *,#arqan-public-auth #pharm-login-form button[type=\"submit\"] *{color:inherit!important}\n@media(max-width:420px){#portal-gateway-view .arqan-hero-actions,#portal-gateway-view #arqan-acquisition{gap:10px}#portal-gateway-view .arqan-hero-actions button,#portal-gateway-view #arqan-acquisition :is(button,a){padding:10px 8px;font-size:12px;min-height:56px}#portal-gateway-view #arqan-first-offer{padding:16px}#portal-gateway-view #arqan-acquisition svg{width:19px;height:19px;flex-basis:19px}}\n@media(max-width:320px){#portal-gateway-view #arqan-acquisition{grid-template-columns:1fr}}\n@media(prefers-reduced-motion:reduce){#portal-gateway-view :is(.arqan-hero-actions,#arqan-acquisition) :is(button,a){transition:none!important;transform:none!important}}\n";
css.textContent += '#portal-gateway-view #arqan-acquisition :is(button,a),#portal-gateway-view .arqan-hero-actions button[data-arqan-auth="login"],#arqan-public-auth #pharm-tab-login-btn,#arqan-public-auth #pharm-login-form button[type="submit"]{-webkit-text-fill-color:#fff!important}#portal-gateway-view .arqan-hero-actions button[data-arqan-auth="register"]{-webkit-text-fill-color:#123d2b!important}';
css.textContent += "\n#portal-gateway-view #arqan-acquisition button{background:linear-gradient(155deg,#fff2c2,#e6c57e 65%,#cfaa5c)!important;color:#123d2b!important;-webkit-text-fill-color:#123d2b!important;box-shadow:0 4px 0 #8b692f,0 11px 20px #061e2050,inset 0 1px 1px #ffffff9a}\n#arqan-public-auth #pharm-register-form button[type=\"submit\"]{background:linear-gradient(155deg,#176144,#0a3c29)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #0a3324!important;box-shadow:0 3px 0 #072b1c,0 7px 14px #163c2c24!important;font-weight:900!important;font-size:15px!important;min-height:50px;white-space:normal}\n:is(#arqan-contact-open,button[onclick=\"openShareAndQRModal()\"],button[onclick^=\"triggerPlatformInstall(/Android\"]){display:inline-flex!important;justify-content:center;align-items:center;gap:6px;padding:10px 15px!important;min-height:42px;border-radius:13px!important;border:1px solid #c6ac75!important;background:linear-gradient(160deg,#287454,#12482f)!important;color:white!important;-webkit-text-fill-color:white!important;font-family:inherit;font-weight:800;font-size:13px;box-shadow:0 3px 0 #082d20,0 6px 13px #0b302b30,inset 0 1px 0 #ffffff45!important;transition:transform .18s ease;cursor:pointer}\n:is(#arqan-contact-open,button[onclick=\"openShareAndQRModal()\"],button[onclick^=\"triggerPlatformInstall(/Android\"]) *{color:inherit!important;-webkit-text-fill-color:inherit!important}\nbutton[onclick^=\"triggerPlatformInstall(/Android\"]{background:linear-gradient(155deg,#fff2c2,#e6c57e 65%,#cfaa5c)!important;color:#123d2b!important;-webkit-text-fill-color:#123d2b!important;box-shadow:0 3px 0 #8b692f,0 6px 13px #0b302b30!important}\n:is(#arqan-contact-open,button[onclick=\"openShareAndQRModal()\"],button[onclick^=\"triggerPlatformInstall(/Android\"]):hover{transform:translateY(-1px)}\n#arqan-demo{width:min(970px,94vw);max-height:90dvh;padding:0;border-radius:22px;background:#f5f9f6;overflow:auto;overscroll-behavior:contain;color:#123b2d;box-shadow:0 24px 70px #10271d66}\n#arqan-demo:not([open]){display:none!important}\n#arqan-demo .d-head{padding:18px 20px;background:linear-gradient(145deg,#195b40,#0b3526);color:white;display:flex;align-items:center;justify-content:space-between;gap:12px}\n#arqan-demo .d-head h2{font-weight:900;font-size:clamp(17px,2.5vw,23px);margin:0;color:white}\n#arqan-demo .d-head p{margin:4px 0 0;font-size:12px;color:#f3dba3}\n#arqan-demo .d-main{padding:16px;display:grid;gap:15px}\n#arqan-demo .d-notice{padding:10px 12px;border:1px solid #d9c58f;border-radius:12px;background:#fff4d8;font-size:12px;line-height:1.7;color:#674e1b;font-weight:700}\n#arqan-demo .d-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}\n#arqan-demo .d-steps span{padding:8px 4px;background:#e1ece5;border-radius:10px;text-align:center;font-size:12px;font-weight:800}\n#arqan-demo .d-steps span[aria-current=step]{background:#175a3d;color:white}\n#arqan-demo .d-columns{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:13px;align-items:start}\n#arqan-demo .d-card{border:1px solid #c8ddd0;border-radius:15px;background:#fff;padding:14px;min-width:0;box-shadow:0 4px 12px #1645300b}\n#arqan-demo h3{font-size:16px;font-weight:900;color:#123b2d;margin:0 0 12px}\n#arqan-demo .d-products{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}\n#arqan-demo .d-product{display:grid;gap:7px;padding:11px;border:1px solid #d7e5db;border-radius:14px;min-width:0;background:linear-gradient(#fff,#f2f8f3)}\n#arqan-demo .d-pack{height:76px;display:flex;align-items:center;justify-content:center;background:#e4efe7;border-radius:9px;perspective:300px}\n#arqan-demo .d-pack span{display:grid;place-items:center;width:52px;height:61px;background:linear-gradient(135deg,#fff,#e5e9db 72%,#a6bca8);border:1px solid #bccab9;border-top:8px solid #377b59;box-shadow:5px 5px 0 #a5b5a1,8px 9px 12px #123b2d24;border-radius:4px;font-size:12px;font-weight:900;transform:rotateY(-10deg);color:#24573e}\n#arqan-demo .d-product strong{font-size:13px;line-height:1.5}\n#arqan-demo .d-price{font-weight:900;color:#175a3d;font-size:15px}\n#arqan-demo .d-old{font-size:11px;color:#53665b;text-decoration:line-through}\n#arqan-demo button{border:1px solid #bca267;border-radius:10px;min-height:40px;padding:9px 12px;background:linear-gradient(150deg,#23714e,#10442e);color:white!important;-webkit-text-fill-color:white!important;font:800 13px system-ui,sans-serif;box-shadow:0 2px 0 #082c1c;cursor:pointer}\n#arqan-demo button.d-gold{background:linear-gradient(155deg,#fff0bd,#e1c17b);color:#123b2d!important;-webkit-text-fill-color:#123b2d!important;box-shadow:0 2px 0 #967237}\n#arqan-demo button.d-light{background:#f0f6f1;color:#123b2d!important;-webkit-text-fill-color:#123b2d!important;box-shadow:none;border-color:#bbd1c2}\n#arqan-demo button:disabled{opacity:.55;cursor:not-allowed}\n#arqan-demo .d-cartline{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px;padding:10px 0;border-bottom:1px solid #e1ebe3;font-size:13px}\n#arqan-demo .d-qty{display:flex;gap:5px;align-items:center;flex-wrap:wrap}\n#arqan-demo .d-qty button{min-height:32px;padding:4px 9px}\n@media (pointer:coarse){#arqan-demo .d-qty button{min-height:44px;min-width:44px}}\n#arqan-demo .d-totals{display:grid;gap:6px;background:#eaf3ec;padding:12px;border-radius:12px;margin:12px 0;font-size:13px}\n#arqan-demo .d-totals div{display:flex;justify-content:space-between;gap:8px}\n#arqan-demo .d-actions{display:flex;flex-wrap:wrap;gap:8px}\n#arqan-demo .d-actions button{flex:1 1 130px}\n#arqan-demo .d-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n#arqan-demo label{display:grid;gap:5px;font-size:12px;font-weight:800}\n#arqan-demo select,#arqan-demo input{width:100%;min-height:40px;padding:9px;border:1px solid #91ad9c;border-radius:10px;background:white;color:#123b2d!important;-webkit-text-fill-color:#123b2d!important;box-sizing:border-box}\n#arqan-demo .d-invoice{border:1px solid #d2e2d5;border-radius:12px;padding:14px;background:white;overflow:auto}\n#arqan-demo table{width:100%;border-collapse:collapse;font-size:12px;min-width:260px}\n#arqan-demo td,#arqan-demo th{padding:8px 4px;text-align:right;border-bottom:1px solid #e3ede5}\n#arqan-demo .d-success{padding:18px;background:#e5f3e8;border:1px solid #a5cfaf;border-radius:14px;text-align:center}\n#arqan-demo [hidden]{display:none!important}\n@media(max-width:680px){#arqan-demo .d-columns{grid-template-columns:1fr}#arqan-demo .d-main{padding:12px}#arqan-demo .d-head{padding:13px}#arqan-demo .d-fields{grid-template-columns:1fr}#arqan-demo .d-product{padding:8px}#arqan-demo .d-steps span{font-size:10px}}\n@media(prefers-reduced-motion:reduce){#arqan-demo *,#arqan-contact-open{transition:none!important}}\n";
css.textContent += `
/* Public welcome hierarchy: one primary action and clearly separate secondary actions. */
#portal-gateway-view #arqan-premium-hero{min-height:0}
#portal-gateway-view #arqan-premium-hero .arqan-hero-copy{padding:clamp(24px,4vw,56px)}
#portal-gateway-view #arqan-premium-hero h2{font-size:clamp(32px,4.4vw,60px);line-height:1.2;margin:13px 0}
#portal-gateway-view #arqan-premium-hero .arqan-hero-copy>p{font-size:clamp(14px,1.3vw,17px);line-height:1.75}
#portal-gateway-view .arqan-hero-actions{grid-template-columns:1.15fr 1fr;max-width:460px;gap:10px;margin-top:18px}
#portal-gateway-view .arqan-hero-actions button{min-height:50px;padding:9px 8px;border-radius:13px;text-wrap:balance}
#portal-gateway-view .arqan-hero-actions button[data-arqan-auth="login"]{
  background:transparent!important;border-color:#afc9bb;box-shadow:none;
}
#portal-gateway-view #arqan-acquisition{grid-template-columns:minmax(0,1fr);max-width:460px;margin-top:8px}
#portal-gateway-view #arqan-acquisition button{
  justify-content:flex-start;min-height:44px;padding:8px 4px;background:transparent!important;border-color:transparent;
  box-shadow:none;color:#fff!important;-webkit-text-fill-color:#fff!important;
}
#portal-gateway-view #arqan-acquisition button:hover{background:#ffffff14!important;transform:none}
#portal-gateway-view #arqan-acquisition svg{width:19px;height:19px;flex-basis:19px}
#portal-gateway-view .arqan-sales-link{display:inline-flex;align-items:center;gap:7px;min-height:44px;color:#d8eae0;text-decoration:underline;text-underline-offset:3px;font:700 13px/1.5 Cairo,Tajawal,system-ui,sans-serif;padding-inline:4px}
#portal-gateway-view .arqan-sales-link svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#portal-gateway-view .arqan-sales-link:focus-visible{outline:2px solid #f2d58b;outline-offset:4px}
#portal-gateway-view #arqan-first-offer{max-width:460px;padding:13px 15px;margin:10px 0 0;gap:5px;box-shadow:none;border-color:#bfa164;border-radius:13px}
#portal-gateway-view #arqan-first-offer .arqan-offer-current{font-size:clamp(27px,3vw,35px)}
#portal-gateway-view .arqan-hero-art .arqan-float{display:none}
#portal-gateway-view button[onclick="runInstallDiagnosticTest()"]{display:none!important}
@media(max-width:720px){
  #portal-gateway-view #arqan-premium-hero .arqan-hero-copy{padding:22px 18px}
  #portal-gateway-view .arqan-hero-art{display:none}
}
@media(max-width:560px){
  #portal-gateway-view #arkan-comfort-bar button{flex-direction:row;justify-content:center;min-height:44px}
  #portal-gateway-view #arkan-comfort-bar button::before{display:none}
}
@media(max-width:360px){
  #portal-gateway-view #arqan-premium-hero h2{font-size:29px}
}
`;
document.head.append(css);
const make=(tag,txt)=>{const el=document.createElement(tag);if(txt)el.textContent=txt;return el;};
// Give keyboard users a direct route past the public header tools.
const publicHeading=gateway.querySelector('#arqan-premium-hero h2'),publicHeader=document.querySelector('header');
if(publicHeading&&publicHeader){
 const jump=make('a','انتقل للمحتوى الرئيسي');
 jump.id='arqan-public-skip';
 jump.href='#arqan-premium-hero';
 publicHeading.setAttribute('tabindex','-1');
 jump.addEventListener('click',event=>{event.preventDefault();publicHeading.focus();});
 const syncPublicJump=()=>{jump.hidden=gateway.hidden||gateway.classList.contains('hidden');};
 syncPublicJump();
 new MutationObserver(syncPublicJump).observe(gateway,{attributes:true,attributeFilter:['class','hidden']});
 publicHeader.before(jump);
 css.textContent+='\n#arqan-public-skip{position:fixed;z-index:60;inset-block-start:10px;inset-inline-start:10px;padding:12px 16px;background:#123d2b;color:#fff;border-radius:10px;font-weight:800;outline:2px solid #bfa164;outline-offset:2px}#arqan-public-skip:not(:focus){clip-path:inset(50%)}#arqan-public-skip[hidden]{display:none!important}#arqan-premium-hero h2{scroll-margin-block-start:8rem}#arqan-premium-hero h2:focus-visible{outline:2px solid #f2d58b;outline-offset:4px}@media print{#arqan-public-skip{display:none!important}}';
}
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
offer.id='arqan-first-offer';
const links=make('div');links.id='arqan-acquisition';
const demoBtn=make('button','جرّب المنصة قبل التسجيل');demoBtn.type='button';
const whats=make('a','تواصل مع المبيعات عبر واتساب');whats.href='https://wa.me/201027291835';whats.target='_blank';whats.rel='noopener noreferrer';whats.addEventListener('click',()=>mark('whatsapp'));
demoBtn.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="m10 9 5 3-5 3z"/></svg>');
whats.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.4L3 20l1.3-4.5a8.5 8.5 0 1 1 16.2-4Z"/><path d="M8.5 8c.4-.5 1-.5 1.3.1l.8 1.6c.2.4-.2.8-.6 1.1.6 1.2 1.6 2.2 2.9 2.8.4-.5.7-.9 1.2-.7l1.6.8c.5.3.5.8.1 1.3-.7.8-1.6.8-2.6.4a10 10 0 0 1-5.1-5.2c-.4-1-.4-1.7.4-2.2Z"/></svg>');
links.append(demoBtn);
whats.classList.add('arqan-sales-link');
hero.after(links,whats,offer);

const publicAuth = document.getElementById('arqan-public-auth');
if (publicAuth) {
  for (const label of publicAuth.querySelectorAll('form label:not([for])')) {
    const field = label.nextElementSibling;
    if (field && field.tagName === 'INPUT' && field.id) label.htmlFor = field.id;
  }
}
const loginTab=document.getElementById('pharm-tab-login-btn'),loginForm=document.getElementById('pharm-login-form');
if(loginTab&&loginForm){const sync=()=>loginTab.setAttribute('aria-selected',String(!loginForm.classList.contains('hidden')));new MutationObserver(sync).observe(loginForm,{attributes:true,attributeFilter:['class']});sync();}
// The public sales dialog uses the same owner-approved contact; avoid duplicate cards.
const publicContact=document.getElementById('arqan-contact-dialog');
if(publicContact){const sales=publicContact.querySelector('a[href="https://wa.me/201025658832"]');if(sales){sales.href='https://wa.me/201027291835';for(const el of sales.querySelectorAll('p')){if(el.textContent.includes('محمود عربي'))el.textContent='م. مصطفى علاء الدين';if(el.textContent.includes('01025658832'))el.textContent='01027291835';}}}

const demo=make('dialog');demo.id='arqan-demo';demo.setAttribute('aria-labelledby','arqan-demo-title');
demo.innerHTML='<header class="d-head"><div><h2 id="arqan-demo-title">بوابة الصيدلي | تجربة تفاعلية</h2><p>أهلًا بك في صيدلية أركان التجريبية</p></div><button type="button" class="d-light" data-d="close" aria-label="إغلاق التجربة">✕</button></header><div class="d-main"><div class="d-notice">وضع تجريبي بالكامل: أربعة أصناف افتراضية وأسعار تعليمية، لا تتصل بالمخزن ولا تنشئ أوردرًا أو رسالة حقيقية. لا تدخل بيانات شخصية.</div><div class="d-steps" aria-label="خطوات التجربة"><span data-step="1">١. الكتالوج</span><span data-step="2">٢. السلة</span><span data-step="3">٣. الفاتورة</span><span data-step="4">٤. إرسال الطلب</span></div><div class="d-columns" data-view="shop"><section class="d-card"><h3>كتالوج الصيدلية</h3><input id="arqan-demo-search" dir="auto" enterkeyhint="search" placeholder="ابحث عن صنف تجريبي..." aria-label="بحث في الكتالوج التجريبي"><button type="button" class="d-light" data-d="clear-search" aria-label="مسح بحث الكتالوج التجريبي" aria-controls="arqan-demo-search" style="min-height:44px;min-width:44px;margin-block-start:6px" hidden>مسح البحث</button><p role="status" aria-atomic="true" data-host="product-status"></p><p class="sr-only" role="status" aria-atomic="true" data-host="cart-status"></p><div class="d-products" data-host="products"></div></section><section class="d-card" data-host="basket"><h3>سلة مشترياتك</h3><div data-host="cart"></div><div class="d-totals" data-host="totals"></div><div class="d-actions"><button type="button" class="d-light" data-d="fill">تعبئة سلة كمثال</button><button type="button" class="d-gold" data-d="invoice">تحويل السلة إلى فاتورة</button></div><p data-host="cartnote" style="font-size:12px;margin:8px 0 0;color:#674e1b"></p></section></div><section class="d-card" data-view="invoice" hidden><h3>مراجعة الفاتورة التجريبية</h3><div class="d-invoice" data-host="invoice"></div><div class="d-fields" style="margin:12px 0"><label>عنوان التوصيل (افتراضي)<select id="arqan-demo-address"><option>صيدلية تجريبية — مدينة نصر، القاهرة</option><option>صيدلية تجريبية — مصر الجديدة، القاهرة</option></select></label><label>موعد التوصيل التجريبي<select id="arqan-demo-time"><option>اليوم 4:00 مساءً</option><option>غدًا 10:00 صباحًا</option><option>غدًا 6:00 مساءً</option></select></label><label>طريقة الدفع<select id="arqan-demo-payment"><option>نقدي عند الاستلام</option></select></label></div><div class="d-actions"><button type="button" class="d-light" data-d="back">تعديل الأصناف</button><button type="button" class="d-light" data-d="download">تحميل فاتورة تجريبية</button><button type="button" data-d="simulate-wa" aria-expanded="false" aria-controls="arqan-demo-wa">معاينة إرسال واتساب</button><button type="button" class="d-gold" data-d="send">إرسال طلب تجريبي للإدارة</button></div><div id="arqan-demo-wa" data-host="wa" role="region" aria-label="معاينة رسالة واتساب التجريبية" tabindex="-1" hidden style="margin-top:12px;padding:12px;background:#e7f2e9;border-radius:12px;white-space:pre-wrap;font-size:12px"></div></section><section class="d-card d-success" data-view="success" hidden><h3>✓ تم إرسال الأوردر التجريبي بنجاح</h3><p>هذه محاكاة فقط، لم يتم إرسال أي طلب للمخزن.</p><div class="d-totals"><div><span>رقم الطلب التجريبي</span><strong>DEMO-0001</strong></div><div><span>حالة الطلب</span><strong>قيد التجهيز (محاكاة)</strong></div><div><span>موعد التسليم المختار</span><strong data-host="delivery"></strong></div></div><div class="d-actions"><button type="button" class="d-light" data-d="reset">تجربة جديدة</button><button type="button" class="d-gold" data-d="register">سجل صيدليتك وابدأ طلبًا حقيقيًا</button></div></section><div class="d-actions"><button type="button" class="d-gold" data-d="register">إنشاء حساب صيدلية حقيقي</button><button type="button" class="d-light" data-d="close">خروج من التجربة</button></div></div>';
document.body.append(demo);
const samples=[{id:1,name:'عينة عناية شخصية A',price:120,list:150},{id:2,name:'عينة عناية بالبشرة B',price:160,list:200},{id:3,name:'عينة مستلزمات صيدلية C',price:80,list:100},{id:4,name:'عينة عناية بالفم D',price:140,list:175}];
let quantities={},view='shop';
const host=k=>demo.querySelector('[data-host="'+k+'"]');
const money=n=>Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' ج.م';
const quantity=p=>quantities[p.id]||0;
function totals(){return samples.reduce((a,p)=>({count:a.count+quantity(p),list:a.list+p.list*quantity(p),net:a.net+p.price*quantity(p)}),{count:0,list:0,net:0});}
function step(n){demo.querySelectorAll('[data-step]').forEach(x=>{if(Number(x.dataset.step)===n)x.setAttribute('aria-current','step');else x.removeAttribute('aria-current');});}
function show(v,focusHeading=false){
 view=v;
 demo.querySelectorAll('[data-view]').forEach(x=>x.hidden=x.dataset.view!==v);
 step(v==='success'?4:v==='invoice'?3:totals().count?2:1);
 if(focusHeading){
  const heading=demo.querySelector('[data-view="'+v+'"] h3');
  if(heading){
   heading.tabIndex=-1;
   heading.focus({preventScroll:true});
   heading.scrollIntoView({block:'nearest'});
   const headerBottom=demo.querySelector('.d-head').getBoundingClientRect().bottom;
   const overlap=headerBottom+8-heading.getBoundingClientRect().top;
   if(overlap>0)demo.scrollTop-=overlap;
  }
 }
}
function products(){const raw=demo.querySelector('#arqan-demo-search').value;const q=raw.trim().toLowerCase();demo.querySelector('[data-d=clear-search]').hidden=!raw;const matches=samples.filter(p=>p.name.toLowerCase().includes(q));const status=host('product-status');const message=matches.length?(q?'عدد النتائج: '+matches.length:''):'لا توجد عينات مطابقة.';if(status.textContent!==message)status.textContent=message;host('products').innerHTML=matches.map(p=>'<article class="d-product"><div class="d-pack" aria-hidden="true"><span>DEMO '+p.id+'</span></div><strong id="arqan-demo-product-title-'+p.id+'">'+p.name+'</strong><span class="d-old">'+money(p.list)+'</span><span class="d-price">'+money(p.price)+'</span><button type="button" data-d="add" data-id="'+p.id+'" aria-labelledby="arqan-demo-product-add-'+p.id+' arqan-demo-product-title-'+p.id+'"><span id="arqan-demo-product-add-'+p.id+'">+ إضافة للسلة</span></button></article>').join('');}
function basket(){const t=totals();host('cart').innerHTML=samples.filter(p=>quantity(p)).map(p=>'<div class="d-cartline"><div><strong id="arqan-demo-cart-title-'+p.id+'">'+p.name+'</strong><div class="d-qty"><button type="button" class="d-light" data-d="minus" data-id="'+p.id+'" aria-label="تقليل الكمية" aria-describedby="arqan-demo-cart-title-'+p.id+'">−</button><bdi>'+quantity(p)+'</bdi><button type="button" class="d-light" data-d="add" data-id="'+p.id+'" aria-label="زيادة الكمية" aria-describedby="arqan-demo-cart-title-'+p.id+'">+</button><button type="button" class="d-light" data-d="remove" data-id="'+p.id+'" aria-describedby="arqan-demo-cart-title-'+p.id+'">حذف</button></div></div><strong>'+money(p.price*quantity(p))+'</strong></div>').join('')||'<p style="font-size:13px">السلة فارغة. أضف عينات من الكتالوج.</p>';host('totals').innerHTML='<div><span>إجمالي القطع</span><strong>'+t.count+'</strong></div><div><span>الإجمالي قبل الخصم</span><strong>'+money(t.list)+'</strong></div><div><span>التوفير التجريبي</span><strong>'+money(t.list-t.net)+'</strong></div><div><span>صافي الفاتورة</span><strong>'+money(t.net)+'</strong></div>';host('cartnote').textContent=t.net>=5000?'بلغت الحد الأدنى التجريبي لأول طلب.':'الحد الأدنى الحقيقي لأول طلب مؤهل 5,000 ج.م. التجربة متاحة بأي مبلغ.';demo.querySelector('[data-d="invoice"]').disabled=!t.count;if(view==='shop')step(t.count?2:1);}
function invoice(){const t=totals();host('invoice').innerHTML='<p style="font-weight:900;color:#175a3d">أركان فارم — فاتورة محاكاة DEMO-0001</p><p style="font-size:12px">صيدلية تجريبية • ليست فاتورة بيع</p><table><thead><tr><th>الصنف</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead><tbody>'+samples.filter(p=>quantity(p)).map(p=>'<tr><td>'+p.name+'</td><td>'+quantity(p)+'</td><td>'+money(p.price)+'</td><td>'+money(p.price*quantity(p))+'</td></tr>').join('')+'</tbody></table><p style="font-weight:900;margin-top:10px">الصافي: '+money(t.net)+'</p>';host('wa').hidden=true;demo.querySelector('[data-d="simulate-wa"]').setAttribute('aria-expanded','false');show('invoice',true);}
function message(){return ['أركان فارم — فاتورة تجريبية فقط DEMO-0001',...samples.filter(p=>quantity(p)).map(p=>p.name+' × '+quantity(p)+' = '+money(p.price*quantity(p))),'الإجمالي: '+money(totals().net),'عنوان افتراضي: '+demo.querySelector('#arqan-demo-address').value,'موعد التوصيل: '+demo.querySelector('#arqan-demo-time').value,'الدفع: '+demo.querySelector('#arqan-demo-payment').value,'محاكاة — لا ترسل للمخزن'].join('\n');}
function reset(focusHeading=false){quantities={};host('cart-status').textContent='';demo.querySelector('#arqan-demo-search').value='';products();basket();show('shop',focusHeading);}
demo.querySelector('#arqan-demo-search').addEventListener('input',products);
demoBtn.addEventListener('click',()=>{mark('demo');reset();if(!demo.open){if(typeof demo.showModal==='function')demo.showModal();else demo.setAttribute('open','');}});
function close(){if(typeof demo.close==='function')demo.close();else demo.removeAttribute('open');}
function restoreDemoCartFocus(button){
 if(button.isConnected)return;
 const controls=[...host('cart').querySelectorAll('button[data-id]')];
 const next=controls.find(x=>x.dataset.id===button.dataset.id&&x.dataset.d===button.dataset.d)||controls[0]||demo.querySelector('[data-d="fill"]');
 next?.focus({preventScroll:true});
}
demo.addEventListener('click',e=>{const b=e.target.closest('button[data-d]');if(!b)return;const id=Number(b.dataset.id),fromCatalog=host('products').contains(b),restoreCartFocus=b===document.activeElement&&host('cart').contains(b);switch(b.dataset.d){
 case 'close':close();break;
 case 'register':close();window.switchPharmAuthTab('register');document.getElementById('arqan-public-auth')?.scrollIntoView({block:'start'});mark('register_start');break;
 case 'add':{const sample=samples.find(p=>p.id===id);if(sample){const before=quantity(sample);quantities[id]=Math.min(999,before+1);basket();if(fromCatalog){const current=quantities[id].toLocaleString('ar-EG');host('cart-status').textContent=before===999?'وصلت للحد الأقصى لصنف '+sample.name+': '+current:'تمت إضافة '+sample.name+'. الكمية في السلة: '+current;}}break;}
 case 'minus':quantities[id]=Math.max(0,(quantities[id]||0)-1);basket();break;
 case 'remove':delete quantities[id];basket();break;
 case 'fill':quantities=Object.fromEntries(samples.map(p=>[p.id,10]));basket();break;
 case 'invoice':if(totals().count)invoice();break;
 case 'clear-search':{const search=demo.querySelector('#arqan-demo-search');search.value='';search.focus({preventScroll:true});products();break;}
 case 'back':show('shop',true);break;
 case 'simulate-wa':{const preview=host('wa');preview.textContent='معاينة رسالة فقط — لن يتم فتح واتساب أو إرسالها:\n\n'+message();preview.hidden=false;b.setAttribute('aria-expanded','true');preview.focus({preventScroll:true});preview.scrollIntoView({block:'nearest'});break;}
 case 'download':{const blob=new Blob(['\uFEFF'+message()],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=make('a');a.href=url;a.download='ARQAN-DEMO-INVOICE.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);break;}
 case 'send':if(totals().count){host('delivery').textContent=demo.querySelector('#arqan-demo-time').value;show('success',true);}break;
 case 'reset':reset(true);break;
}
 if(!fromCatalog&&['add','minus','remove','fill'].includes(b.dataset.d))host('cart-status').textContent='';
 if(restoreCartFocus)restoreDemoCartFocus(b);
});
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
// Clear only the admin catalog query; keep the existing search and payment preview.
const adminSearch=document.querySelector('#arqan-admin-catalog-tools #adm-search-input');
if(adminSearch){
 const clear=make('button');clear.type='button';clear.id='arqan-admin-clear-search';clear.textContent='مسح بحث الأصناف';
 clear.setAttribute('aria-controls','adm-search-input');
 clear.className='mt-2 px-3 rounded-xl border border-arkan-sand bg-white text-arkan-dark text-sm font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';
 clear.style.minHeight='44px';
 const updateClear=()=>{clear.hidden=!adminSearch.value;};
 adminSearch.after(clear);
 adminSearch.addEventListener('input',updateClear);
 clear.addEventListener('click',()=>{
  adminSearch.value='';
  adminSearch.focus({preventScroll:true});
  adminSearch.dispatchEvent(new Event('input',{bubbles:true}));
 });
 updateClear();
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
