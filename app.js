'use strict';
const $ = (selector) => document.querySelector(selector);
const app = $('#app');
const dialog = $('#dialog');
const feedback = $('#feedback');
let feedbackTimer;
function showFeedback(success, message) {
 clearTimeout(feedbackTimer);
 if (feedback.matches(':popover-open')) feedback.hidePopover();
 feedback.dataset.result = success ? 'success' : 'error';
 feedback.querySelector('path').setAttribute('d', success ? 'M6 12l4 4 8-8' : 'M7 7l10 10M17 7L7 17');
 feedback.hidden = false;
 feedback.showPopover?.();
 feedback.querySelector('span').textContent = message;
 feedbackTimer = setTimeout(() => {
  if (feedback.matches(':popover-open')) feedback.hidePopover();
  feedback.hidden = true;
 }, 3500);
}
document.addEventListener('invalid', ({target}) => {
 const form = target.form;
 if (!form || !['itemForm','localOrderForm','orderForm'].includes(form.id)) return;
 if (form.querySelector(':invalid') !== target) return;
 const messages = {
  qty:'اختر كمية من ١ إلى ٢٠.',
  phone:'أدخل رقم الجوال للمتابعة.',
  table:'اختر رقم الطاولة للمتابعة.',
  pay:'اختر طريقة الدفع للمتابعة.',
  returnsPolicy:'وافق على سياسة الاسترجاع للمتابعة.'
 };
 if (messages[target.name]) showFeedback(false, messages[target.name]);
}, true);
const money = (value) => new Intl.NumberFormat('ar-SA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) + ' ر.س';
const number = (value) => new Intl.NumberFormat('ar-SA').format(value);
const center = [28.3998,36.5715];
const rate = 15;
const restaurant = '966567524846';
const menu = [
 {id:1, group:'الأطباق الرئيسية', name:'كبسة دجاج', desc:'أرز كبسة متبّل مع دجاج محمّر.', price:25, variants:[['نصف دجاجة',0],['دجاجة كاملة',21]]},
 {id:2, group:'الأطباق الرئيسية', name:'مندي لحم', desc:'لحم مطهو ببطء مع أرز المندي.', price:49, variants:[['نفر',0],['نفران',45]]},
 {id:3, group:'الأطباق الرئيسية', name:'مظبي دجاج', desc:'دجاج مشوي مع أرز مبهر.', price:27, variants:[['نصف دجاجة',0],['دجاجة كاملة',23]]},
 {id:4, group:'الإضافات', name:'سلطة خضراء', desc:'خضار طازجة مع تتبيلة ليمون.', price:8, variants:[['عادي',0],['كبير',5]]},
 {id:5, group:'الإضافات', name:'أرز عميد الضيافة', desc:'أرز متبّل يقدم ساخناً.', price:10, variants:[['عادي',0],['كبير',8]]},
 {id:6, group:'المشروبات', name:'لبن بارد', desc:'لبن مبرد يقدم مع الوجبة.', price:5, variants:[['فردي',0],['عائلي',10]]}
];
const photoCredits = [
 ['Chicken_Kabsa.jpg','Bhj028','CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/'],
 ['Mandi_Lamb_Shank,_Lepak_@_Sultan,_62_Bussorah_St,_Singapore_(02).jpg','Moheen Reeyad','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'],
 ['Home_made_Grilled_Chicken_in_charcoal.jpg','Sheena Aloner','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'],
 ['GreenSalad.jpg','Dfrg.msc','CC BY-SA 3.0','https://creativecommons.org/licenses/by-sa/3.0/'],
 ['Rice_pilaf.jpg','Daniel Sone','ملكية عامة',''],
 ['Ayran_in_a_beer_glass.jpg','E4024','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/']
];
function showCredits() {
 dialog.innerHTML='<div class="dialog-top"><h2>مصادر صور القائمة</h2><button data-action="close" aria-label="إغلاق">×</button></div><p class="hint">صور مرجعية من ويكيميديا كومنز. قُصّت وأُعيد تحجيمها للعرض. صورة الغلاف توضيحية.</p><ul class="credits">'+photoCredits.map(([file,author,license,link],index)=>'<li><strong>'+menu[index].name+'</strong><div><a href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file)+'" target="_blank" rel="noopener">'+author+'</a> · '+(link?'<a href="'+link+'" target="_blank" rel="noopener">'+license+'</a>':license)+'</div></li>').join('')+'</ul>';
 dialog.showModal();
}
const extras = [['دقوس',2],['سلطة زبادي',5]];
const statusNames = ['استُلم الطلب','قيد التجهيز','في الطريق','تم الاستلام'];
const paymentNames = {mada:'مدى',visa:'فيزا',mastercard:'ماستركارد',cash:'الدفع عند الاستلام'};
const icons = {
 local:'<path d="M3 17h18M6 16a6 6 0 0 1 12 0M12 7V5M4 20h16"/>',
 delivery:'<path d="M2 7h13v11H2zM15 11h4l3 4v3h-7M5 18v2m13-2v2M4 10h7"/>'
};
const state = {mode:null, screen:'home', group:'الكل', cart:[], pin:null, table:'', pay:'mada', invoice:null};
const draftKey = 'ameed-order-draft-v1';
let query = '';
let localStep = 'phone';
let localPhone = '';
let deliveryPhone = '';
let returnsAccepted = false;
const returnsPolicyVersion = 'preview-1';
restoreDraft();
function restoreDraft() {
 try {
  const draft = JSON.parse(sessionStorage.getItem(draftKey));
  if (!draft || !['local','delivery'].includes(draft.mode) || !Array.isArray(draft.cart) || !draft.cart.length) return;
  state.mode = draft.mode;
  state.cart = draft.cart;
  state.table = draft.table || '';
  state.pay = Object.hasOwn(paymentNames,draft.pay) && (draft.pay !== 'cash' || state.mode === 'delivery') ? draft.pay : 'mada';
  state.screen = draft.screen === 'checkout' ? 'checkout' : 'menu';
 } catch {}
}
function saveDraft() {
 try {
  if (!state.cart.length || state.invoice?.confirmed) {
   sessionStorage.removeItem(draftKey);
   return;
  }
  const {mode,cart,table,pay,screen} = state;
  sessionStorage.setItem(draftKey,JSON.stringify({mode,cart,table,pay,screen}));
 } catch {}
}
let map;
let marker;
const esc = (value) => String(value).replace(/[&<>"']/g, (letter) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[letter]));
const qr = (value) => new URLSearchParams(value);
const validPin = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) &&
 p[0]>=28.32 && p[0]<=28.48 && p[1]>=36.47 && p[1]<=36.69 && distance(p)<=12;
function distance(pin) {
 const rad = Math.PI / 180;
 const a = Math.sin((pin[0]-center[0])*rad/2)**2 + Math.cos(center[0]*rad)*Math.cos(pin[0]*rad)*Math.sin((pin[1]-center[1])*rad/2)**2;
 return Math.round(6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))*10)/10;
}
const deliveryCost = (pin) => validPin(pin) ? Math.round(distance(pin)*rate*100)/100 : 0;
const subtotal = () => state.cart.reduce((sum,item) => sum + item.unit * item.qty,0);
const icon = (type) => '<span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">'+icons[type]+'</svg></span>';
const subhead = (title, back, label) => '<div class="subhead"><button type="button" class="secondary" data-action="'+back+'">'+label+'</button><h1>'+title+'</h1></div>';
function setScreen(screen) {
 state.screen=screen;
 render();
 window.scrollTo(0,0);
}
function home() {
 return '<section class="hero"><svg class="hero-emblem" viewBox="0 0 803 546" aria-hidden="true" focusable="false"><defs><filter id="logo-engraving" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 .16  0 0 0 0 .035  0 0 0 0 .06  0 0 -3 0 1.95"/></filter></defs><image href="brand.webp" width="803" height="546" filter="url(#logo-engraving)"/></svg><div><span class="eyebrow">قائمة الطعام</span><h1>عميد <strong>الضيافة</strong></h1><p>يجملك عند ضيوفك</p></div></section><div class="intro"><h2>كيف تحب تطلب؟</h2></div><div class="choices"><button class="choice" data-action="mode" data-value="local">'+icon('local')+'<span><strong>المنيو المحلي</strong><small>اطلب لِطاولتك داخل المطعم</small></span></button><button class="choice" data-action="mode" data-value="delivery">'+icon('delivery')+'<span><strong>المنيو الخارجي</strong><small>اطلب التوصيل داخل تبوك</small></span></button></div>';
}
function normalizeSearch(text) {
 return text.toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').trim();
}
function menuResults() {
 const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
 const items = menu.filter(item=>{
  const text = normalizeSearch([item.name,item.desc,item.group,...item.variants.map(([name])=>name)].join(' '));
  return (state.group==='الكل'||state.group===item.group) && words.every(word=>text.includes(word));
 });
 if (!items.length) return '<div class="panel empty-menu"><strong>لا توجد أصناف مطابقة</strong><p class="hint">جرّب اسماً آخر أو اعرض كل الأقسام.</p><button class="secondary" data-action="clear-search">عرض كل الأصناف</button></div>';
 return items.map((item,index)=>'<article class="card dish-card" style="--entry:'+Math.min(index,5)+'"><div class="dish-image"><img src="dishes/'+item.id+'.webp" alt="'+item.name+'" width="840" height="570" loading="lazy" decoding="async"></div><div class="dish-copy"><h3>'+item.name+'</h3><p class="muted">'+item.desc+'</p></div><div class="row dish-bottom"><span class="price">من '+money(item.price)+'</span><button class="primary" data-action="item" data-value="'+item.id+'" aria-label="اختيار '+item.name+'">اختيار</button></div></article>').join('');
}
function menuScreen() {
 const groups = ['الكل',...new Set(menu.map(item => item.group))];
 return subhead(state.mode==='local'?'المنيو المحلي':'المنيو الخارجي','home','طرق الطلب')+
 '<label class="field search-field">ابحث في المنيو<input id="menuSearch" type="search" placeholder="مثلاً كبسة أو مندي" value="'+esc(query)+'"></label>'+
 '<nav class="tabs" aria-label="أقسام القائمة">'+groups.map(group=>'<button data-action="group" data-value="'+group+'" aria-pressed="'+(group===state.group)+'" class="'+(group===state.group?'primary':'secondary')+'">'+group+'</button>').join('')+'</nav>'+
 '<div class="grid" id="menuResults" aria-live="polite">'+menuResults()+'</div>';
}
function showItem(id) {
 const item = menu.find(entry=>entry.id===id);
 if (!item) return;
 dialog.innerHTML = '<form id="itemForm"><div class="dialog-top"><h2>'+item.name+'</h2><button type="button" data-action="close" aria-label="إغلاق">×</button></div><img class="dialog-dish" src="dishes/'+item.id+'.webp" alt="" width="840" height="570"><p class="muted">'+item.desc+'</p><label class="field">النوع والحجم<select name="variant">'+item.variants.map(([name,add],i)=>'<option value="'+i+'">'+name+' · '+money(item.price+add)+'</option>').join('')+'</select></label>'+(item.group==='الأطباق الرئيسية'?'<fieldset><legend>الإضافات</legend>'+extras.map(([name,price],i)=>'<label><input name="extra" type="checkbox" value="'+i+'">'+name+' '+money(price)+'</label>').join('')+'</fieldset>':'')+'<label class="field">ملاحظات الطلب <small>اختياري</small><input name="note" maxlength="100" placeholder="مثل بدون بصل"></label><label class="field">الكمية<input name="qty" type="number" min="1" max="20" value="1" required></label><button class="primary" id="addItem" type="submit"></button></form>';
 const form = $('#itemForm');
 function selection() {
  const fields = new FormData(form);
  const variant = item.variants[Number(fields.get('variant'))];
  const selected = fields.getAll('extra').map(index=>extras[Number(index)]);
  return {name:item.name, variant:variant[0], extras:selected.map(extra=>extra[0]), note:fields.get('note').trim(), qty:Number(fields.get('qty')), unit:item.price+variant[1]+selected.reduce((sum,extra)=>sum+extra[1],0)};
 }
 function refresh() {
  const line = selection();
  $('#addItem').textContent='أضف للسلة · '+money(line.unit*line.qty);
 }
 form.addEventListener('input',refresh);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  state.cart.push(selection());
  dialog.close();
  render();
  $('#cart').focus();
  showFeedback(true,'أُضيف الصنف إلى السلة.');
 });
 refresh();
 dialog.showModal();
}
function quantityControls(item,index) {
 const control = (action,label,symbol,disabled) => '<button type="button" data-action="'+action+'" data-value="'+index+'" aria-label="'+label+' '+item.name+'" '+(disabled?'disabled':'')+'>'+symbol+'</button>';
 return '<div class="quantity">'+control('less','تقليل كمية','−',item.qty===1)+'<span>'+number(item.qty)+'</span>'+control('more','زيادة كمية','+',item.qty===20)+'</div>'+
 '<button type="button" class="remove-item" data-action="remove" data-value="'+index+'" aria-label="حذف '+item.name+'">حذف</button>';
}
function summary() {
 const delivery = state.mode==='delivery';
 return '<aside class="panel"><h2>ملخص السلة</h2>'+state.cart.map((item,index)=>'<div class="row"><div><strong>'+item.name+' × '+number(item.qty)+'</strong><br><small>'+esc([item.variant,...item.extras,item.note].filter(Boolean).join(' · '))+'</small></div><div><div class="price">'+money(item.unit*item.qty)+'</div>'+quantityControls(item,index)+'</div></div>').join('')+'<div class="row"><span>الأصناف</span><b>'+money(subtotal())+'</b></div>'+(delivery?'<div class="row"><span>التوصيل</span><b id="deliveryFee">'+(state.pin?money(deliveryCost(state.pin)):'حدّد موقعك')+'</b></div>':'')+'<div class="row total"><span>الإجمالي</span><span id="total">'+money(subtotal()+(delivery?deliveryCost(state.pin):0))+'</span></div></aside>';
}
function checkout() {
 if (!state.cart.length) return subhead('السلة','menu','القائمة')+'<section class="panel">السلة فارغة. اختر صنفاً من القائمة للمتابعة.</section>';
 const delivery=state.mode==='delivery';
 if(!delivery) return localCheckout();
 const mapFields='<div id="map" class="map" aria-label="خريطة تحديد موقع التوصيل"></div><div class="actions"><button type="button" data-action="geo">استخدم موقعي</button><button type="button" data-action="sample">جرّب موقعاً في تبوك</button></div><div class="coord"><label class="field">خط العرض<input id="lat" type="number" step="any" placeholder="28.41"></label><label class="field">خط الطول<input id="lng" type="number" step="any" placeholder="36.59"></label></div><button type="button" data-action="pin">اعتماد الإحداثيات</button><p class="hint">نطاق تجريبي داخل مدينة تبوك. الرسوم ١٥ ر.س لكل كيلومتر بخط مستقيم، من نقطة مطعم افتراضية.</p><p id="locationState" role="status" class="notice"></p>';
 return subhead('إتمام طلب التوصيل','menu','القائمة')+'<div class="checkout"><section class="panel"><form id="orderForm"><h2>بيانات المستلم</h2><label class="field">رقم واتساب المستلم<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="22" required placeholder="05XXXXXXXX" value="'+esc(deliveryPhone)+'"></label><p id="deliveryPhoneError" class="error" role="status"></p><h2>موقع التوصيل</h2>'+mapFields+returnsPolicy()+'<fieldset id="deliveryPayment" '+(returnsAccepted?'':'hidden disabled')+'><legend>طريقة الدفع</legend>'+Object.entries(paymentNames).map(([key,label])=>'<label><input type="radio" name="pay" value="'+key+'" '+(state.pay===key?'checked':'')+'>'+label+'</label>').join('')+'</fieldset><p class="hint" id="paymentHint" '+(returnsAccepted?'':'hidden')+'></p><button class="primary" type="submit" id="reviewDelivery">راجع الفاتورة</button></form></section>'+summary()+'</div>';
}
function returnsPolicy() {
 return '<section class="policy-box" aria-labelledby="policyTitle"><h2 id="policyTitle">سياسة الاسترجاع</h2><details><summary>قراءة مسودة السياسة</summary><p>إذا وصل الطلب ناقصًا أو مختلفًا عما طلبت، احتفظ بمرجع الفاتورة وتواصل مع المطعم عبر <a href="https://wa.me/'+restaurant+'" target="_blank" rel="noopener">واتساب المطعم</a> لمراجعة الطلب وخيارات المعالجة.</p><p class="hint">هذه مسودة للمعاينة. يعتمد المطعم النص النهائي وشروطه قبل التشغيل.</p></details><label class="policy-check"><input type="checkbox" name="returnsPolicy" required '+(returnsAccepted?'checked':'')+'><span>قرأت سياسة الاسترجاع وأوافق عليها</span></label><p id="policyStatus" class="hint" role="status">'+(returnsAccepted?'يمكنك الآن اختيار طريقة الدفع.':'وافق على السياسة لعرض خيارات الدفع.')+'</p></section>';
}
function localCheckout() {
 const steps=[['phone','رقم العميل'],['table','الطاولة'],['pay','الدفع']];
 const current=steps.findIndex(([key])=>key===localStep);
 const progress='<ol class="checkout-steps" aria-label="خطوات إتمام الطلب">'+steps.map(([key,label],index)=>'<li '+(index===current?'aria-current="step"':index<current?'class="completed"':'')+'><span>'+number(index+1)+'</span>'+label+'</li>').join('')+'</ol>';
 const fields={
  phone:'<label class="field">رقم واتساب العميل<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="22" required placeholder="05XXXXXXXX" value="'+(localPhone?'0'+localPhone.slice(3):'')+'"></label><p class="hint">ستفتح الفاتورة في واتساب على هذا الرقم بعد الدفع.</p>',
  table:'<label class="field">رقم الطاولة<select name="table" required><option value="">اختر الطاولة</option>'+Array.from({length:15},(_,index)=>'<option value="'+(index+1)+'" '+(state.table===String(index+1)?'selected':'')+'>طاولة '+number(index+1)+'</option>').join('')+'</select></label>',
  pay:'<fieldset><legend>اختر البطاقة</legend>'+Object.entries(paymentNames).filter(([key])=>key!=='cash').map(([key,label])=>'<label><input type="radio" name="pay" value="'+key+'" required>'+label+'</label>').join('')+'</fieldset><p class="hint">محاكاة للدفع. لن تُطلب بيانات البطاقة ولن يُخصم أي مبلغ.</p>'
 };
 const buttonText={phone:'متابعة لاختيار الطاولة',table:'متابعة للدفع',pay:'تأكيد الدفع التجريبي'};
 return subhead('فاتورة الطلب المحلي','menu','القائمة')+progress+
 '<div class="checkout"><section class="panel"><form id="localOrderForm"><h2>'+steps[current][1]+'</h2>'+fields[localStep]+'<p class="error" id="localOrderError" role="status"></p><div class="actions"><button class="primary" type="submit">'+buttonText[localStep]+'</button>'+(current>0?'<button type="button" class="secondary" data-action="local-back">رجوع</button>':'')+'</div></form></section>'+summary()+'</div>';
}
function bindLocalCheckout(form) {
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(localStep==='phone'){
   const phone=customerNumber(form.elements.phone.value);
   if(!phone){
    $('#localOrderError').textContent='أدخل رقم جوال سعودي صحيحًا يبدأ بـ 05.';
    form.elements.phone.focus();
    showFeedback(false,$('#localOrderError').textContent);
    return;
   }
   localPhone=phone;
   localStep='table';
  }else if(localStep==='table'){
   state.table=form.elements.table.value;
   localStep='pay';
  }else{
   const pay=form.elements.pay.value;
   if(!localPhone||!state.table||!['mada','visa','mastercard'].includes(pay)){
    showFeedback(false,'أكمل بيانات الطلب واختر طريقة الدفع.');
    return;
   }
   state.pay=pay;
   const invoice=createInvoice(false);
   if(!saveTracking(invoice)){
    $('#localOrderError').textContent='تعذّر الحفظ داخل المتصفح. أعد المحاولة قبل إتمام الطلب.';
    showFeedback(false,$('#localOrderError').textContent);
    return;
   }
   invoice.confirmed=true;
   state.invoice=invoice;
   // This opens the customer's conversation from the checkout user gesture.
   openLocalCustomerChat(invoice);
   setScreen('invoice');
   showFeedback(true,'تم تأكيد الدفع التجريبي.');
   return;
  }
  render();
  $('#localOrderForm').querySelector('input,select')?.focus();
  showFeedback(true,localStep==='table'?'تم اعتماد رقم العميل.':'تم اعتماد الطاولة.');
 });
}
function createInvoice(delivery) {
 return {
  id:crypto.randomUUID().slice(0,8).toUpperCase(),delivery,pin:delivery?state.pin:null,
  table:delivery?'':state.table,returnsConsent:delivery?{version:returnsPolicyVersion,acceptedAt:Date.now()}:null,pay:state.pay,createdAt:Date.now(),items:[...state.cart],
  subtotal:subtotal(),fee:delivery?deliveryCost(state.pin):0,confirmed:false,
  phone:delivery?customerNumber(deliveryPhone):localPhone,deliveryCode:delivery?'':crypto.randomUUID().replaceAll('-','')
 };
}
function mountMap(pin, onPick, driver, step) {
 const el=$('#map');
 if(!el) return;
 if(!window.L) {
  el.innerHTML='<p class="notice">تعذّر تحميل الخريطة. '+(onPick?'يمكنك إدخال الإحداثيات أدناه.':'يمكنك فتح موقع الوجهة عبر رابط الخريطة أدناه.')+'</p>';
  return;
 }
 map=L.map(el,{scrollWheelZoom:false}).setView(pin??center,13);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 const colors={restaurant:'#590e24',destination:'#b36b00',driver:'#176b57'};
 L.circleMarker(center,{color:colors.restaurant,radius:8,weight:3,fillOpacity:.85}).addTo(map).bindTooltip('نقطة المطعم التجريبية');
 if(pin) marker=L.circleMarker(pin,{color:colors.destination,radius:10,weight:3,fillOpacity:.65}).addTo(map).bindTooltip('وجهة التوصيل');
 if(driver&&pin) {
  const trip=L.latLngBounds([center,pin]);
  L.polyline([center,pin],{color:'#654c54',weight:4,opacity:.62,dashArray:'7 9',interactive:false}).addTo(map);
  if(step>=2) L.polyline([center,driver],{color:colors.driver,weight:5,opacity:.85,interactive:false}).addTo(map);
  if(step===2) L.circleMarker(driver,{color:'#fff',fillColor:colors.driver,radius:10,weight:3,fillOpacity:1}).addTo(map).bindTooltip('موقع المندوب المحاكى');
  const frame=()=>map?.fitBounds(trip,{padding:[35,35],maxZoom:15});
  frame();
  $('#frameTracking')?.addEventListener('click',frame);
 }
 if(onPick) map.on('click',event=>onPick([event.latlng.lat,event.latlng.lng]));
}
function updatePin(pin, announce = true) {
 const ok=validPin(pin);
 state.pin=ok?pin:null;
 if(marker) {marker.remove();marker=null;}
 if(ok&&map) {
  marker=L.circleMarker(pin,{color:'#b36b00',radius:9,weight:3,fillOpacity:.65}).addTo(map).bindTooltip('وجهة التوصيل');
  map.panTo(pin);
 }
 if(pin.every(Number.isFinite)){
  $('#lat').value=pin[0].toFixed(5);
  $('#lng').value=pin[1].toFixed(5);
 }
 $('#locationState').textContent=ok?'داخل النطاق · المسافة التقديرية '+number(distance(pin))+' كم':'الموقع خارج نطاق المعاينة أو الإحداثيات غير مكتملة.';
 $('#locationState').classList.toggle('error',!ok);
 $('#deliveryFee').textContent=ok?money(deliveryCost(pin)):'حدّد موقعك';
 $('#total').textContent=money(subtotal()+deliveryCost(pin));
 if(announce) showFeedback(ok,ok?'تم اعتماد موقع التوصيل.':$('#locationState').textContent);
}
function bindCheckout() {
 const localForm=$('#localOrderForm');
 if(localForm){bindLocalCheckout(localForm);return;}
 const form=$('#orderForm');
 if(!form) return;
 const delivery=state.mode==='delivery';
 form.elements.phone.addEventListener('input',event=>{
  deliveryPhone=event.target.value;
  $('#deliveryPhoneError').textContent='';
 });
 if(delivery){
  mountMap(state.pin,updatePin);
  if(state.pin) updatePin(state.pin,false);
  else $('#locationState').textContent='اختر الموقع من الخريطة أو استخدم أحد الخيارات أعلاه.';
  for(const selector of ['#lat','#lng']) $(selector).addEventListener('input',()=>{
   state.pin=null;
   if(marker){marker.remove();marker=null;}
   $('#deliveryFee').textContent='حدّد موقعك';
   $('#total').textContent=money(subtotal());
   $('#locationState').textContent='اضغط اعتماد الإحداثيات بعد تعديل الموقع.';
  });
 }
 form.elements.returnsPolicy.addEventListener('change',event=>{
  returnsAccepted=event.target.checked;
  const payment=$('#deliveryPayment');
  payment.hidden=payment.disabled=!returnsAccepted;
  $('#paymentHint').hidden=!returnsAccepted;
  $('#policyStatus').textContent=returnsAccepted?'يمكنك الآن اختيار طريقة الدفع.':'وافق على السياسة لعرض خيارات الدفع.';
  if(returnsAccepted) showFeedback(true,'تم اعتماد الموافقة على سياسة الاسترجاع.');
 });
 function updatePayment(){
  state.pay=form.elements.pay.value;
  $('#paymentHint').textContent=state.pay==='cash'?'يُسجّل الدفع عند الاستلام كخيار للطلب.':'الدفع بالبطاقة في هذه المعاينة محاكاة، ولا نطلب بيانات البطاقة.';
 }
 updatePayment();
 form.addEventListener('change',()=>{
  updatePayment();
  saveDraft();
 });
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!form.elements.returnsPolicy.checked || !returnsAccepted){
   showFeedback(false,'وافق على سياسة الاسترجاع للمتابعة.');
   return;
  }
  const phone=customerNumber(form.elements.phone.value);
  if(!phone){
   $('#deliveryPhoneError').textContent='أدخل رقم جوال سعودي صحيحًا يبدأ بـ 05.';
   showFeedback(false,$('#deliveryPhoneError').textContent);
   form.elements.phone.focus();
   return;
  }
  deliveryPhone=phone;
  $('#deliveryPhoneError').textContent='';
  if(delivery&&!state.pin){
   $('#locationState').textContent='اعتمد موقعاً صالحاً داخل تبوك قبل المتابعة.';
   $('#locationState').classList.add('error');
   showFeedback(false,$('#locationState').textContent);
   return;
  }
  state.invoice=createInvoice(true);
  setScreen('invoice');
  showFeedback(true,'الفاتورة جاهزة للمراجعة.');
 });
}
const trackingKey = (id) => 'ameed-track-'+id;
function trackLink(order) {
 const url=new URL(location.href);
 url.hash='track='+order.id+'&pay='+order.pay+'&mode='+(order.delivery?'delivery':'local');
 return url.href;
}
function saveTracking(order) {
 try {localStorage.setItem(trackingKey(order.id),JSON.stringify({delivery:order.delivery,pin:order.pin,table:order.table,pay:order.pay,code:order.deliveryCode,step:0,received:false,paid:order.pay!=='cash'}));}
 catch {return false;}
 return true;
}
function handoffLink(order) {
 const url=new URL(location.href);
 url.hash=new URLSearchParams({handoff:order.id,code:order.deliveryCode}).toString();
 return url.href;
}
function settleTable(hash) {
 const id=hash.get('handoff');
 const code=hash.get('code');
 if(!/^[A-F0-9]{8}$/.test(id)||!/^[a-f0-9]{32}$/.test(code)) return message('رمز تسليم غير صالح','افتح رمز الطلب من الفاتورة.');
 const key=trackingKey(id);
 let record;
 try {record=JSON.parse(localStorage.getItem(key));}
 catch {return message('تعذّر قراءة حالة الطلب','أعد فتح الرمز من متصفح الطلب.');}
 if(!record||record.delivery!==false||record.code!==code) return message('بيانات الطلب غير متاحة','في هذه المعاينة افتح الرمز من المتصفح الذي أنشأ فيه الطلب.');
 try {
  if(!record.received) localStorage.setItem(key,JSON.stringify({...record,step:3,received:true,receivedAt:Date.now()}));
 } catch {return message('تعذّر تسجيل التسليم','أعد فتح الرمز للمحاولة مرة أخرى.');}
 if(!record.received) showFeedback(true,'تم تسليم الطلب للطاولة.');
 const status=new URL(location.href);
 status.hash=new URLSearchParams({track:id,pay:record.pay,mode:'local'}).toString();
 return '<section class="panel handoff-result"><h1>تم تسليم الطلب للطاولة</h1><p>الطاولة '+number(record.table)+' · <bdi>AMD-'+id+'</bdi></p><a class="button primary" href="'+esc(status.href)+'">عرض حالة الطلب</a></section>';
 function message(title,description){
  showFeedback(false,title);
  return '<section class="panel handoff-result"><h1>'+title+'</h1><p>'+description+'</p><a class="button secondary" href="./">القائمة</a></section>';
 }
}
function openLocalCustomerChat(order) {
 const message='مرحبًا، فاتورة عميد الضيافة للطلب AMD-'+order.id+' · طاولة '+order.table+' · '+money(order.subtotal)+'\nرابط حالة الطلب '+trackLink(order);
 window.open('https://wa.me/'+order.phone+'?text='+encodeURIComponent(message),'_blank','noopener');
}
function orderText(o) {
 const lines=o.items.map(item=>item.name+' × '+item.qty+' | '+[item.variant,...item.extras,item.note].filter(Boolean).join('، ')+' | '+money(item.unit*item.qty));
 return ['معاينة عميد الضيافة · '+(o.delivery?'طلب توصيل خارجي':'طلب محلي'),'مرجع المطعم AMD-'+o.id,...lines,o.delivery?'التوصيل '+money(o.fee)+' · '+distance(o.pin)+' كم تقديري\nالموقع https://www.openstreetmap.org/?mlat='+o.pin[0]+'&mlon='+o.pin[1]:'الطاولة '+o.table,'الإجمالي '+money(o.subtotal+o.fee),'الدفع '+paymentNames[o.pay]+(o.pay==='cash'?' · عند الاستلام':' · محاكاة')].join('\n');
}
let preparedInvoice;
function customerNumber(raw) {
 const digits=toLatinDigits(raw).replace(/[+\s()-]/g,'');
 const international=digits.replace(/^00966/,'966').replace(/^05/,'9665').replace(/^5(?=\d{8}$)/,'9665');
 return /^9665\d{8}$/.test(international)?international:'';
}
function toLatinDigits(raw) {
 return raw.replace(/[٠-٩]/g,digit=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/[۰-۹]/g,digit=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)));
}
function invoiceSharePanel(order) {
 const local=!order.delivery;
 const customer='<button type="button" class="secondary" data-pdf="customer" data-action="'+(local?'local-wa':'delivery-wa')+'" disabled>فتح واتساب '+(local?'العميل':'المستلم')+'</button>';
 const reference='<button type="button" data-pdf="receipt" data-action="download-receipt" disabled>تنزيل صورة الإيصال</button>';
 return '<section class="share-box"><h3>الفاتورة ومشاركة واتساب</h3><p class="hint">'+(local?'تُفتح محادثة العميل بعد محاكاة الدفع. نزّل الفاتورة وصورة الإيصال لإرفاقهما في واتساب، أو شاركهما من قائمة مشاركة الجهاز.':'نزّل فاتورة التوصيل وصورة الإيصال، ثم أرفقهما في واتساب المستلم أو المطعم.')+'</p><div class="actions"><button type="button" class="primary" data-pdf="download" data-action="download-pdf" disabled>تنزيل الفاتورة PDF</button>'+reference+'<button type="button" data-pdf="share" data-action="share-pdf" hidden disabled>مشاركة '+'الفاتورة والإيصال'+'</button></div><div class="actions">'+customer+'</div><div class="actions"><button type="button" class="secondary" data-pdf="restaurant" data-action="restaurant-wa" disabled>واتساب المطعم</button></div><p id="pdfStatus" class="hint" role="status">جارٍ تجهيز الفاتورة…</p></section>';

}
function bindInvoiceShare(order) {
 const notice=$('#pdfStatus');
 if(!notice) return;
 makeInvoicePdf(order,trackLink(order),order.delivery?trackLink(order):handoffLink(order)).then(({file,receipt})=>{
  if(!notice.isConnected) return;
  const files=receipt?[file,receipt]:[file];
  preparedInvoice={id:order.id,file,receipt,files};
  for(const button of app.querySelectorAll('[data-pdf]')) button.disabled=false;
  const canShare=Boolean(navigator.canShare?.({files}));
  app.querySelector('[data-pdf="share"]').hidden=!canShare;
  notice.textContent='الفاتورة جاهزة وتحتوي على رابط حالة الطلب.';
 }).catch(()=>{
  if(notice.isConnected) notice.textContent='تعذّر تجهيز ملف PDF. حدّث المعاينة وحاول مجددًا.';
 });

}
function downloadInvoice(file) {
 const url=URL.createObjectURL(file);
 const anchor=document.createElement('a');
 anchor.href=url;
 anchor.download=file.name;
 document.body.append(anchor);
 anchor.click();
 anchor.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function openInvoiceWhatsApp(phone,order) {
 if(preparedInvoice?.id!==order.id) return;
 downloadInvoice(preparedInvoice.file);
 const heading=phone===restaurant?orderText(order):'مرحبًا، هذه فاتورتك من عميد الضيافة للطلب AMD-'+order.id+' · الإجمالي '+money(order.subtotal+order.fee)+'.';
 window.open('https://wa.me/'+phone+'?text='+encodeURIComponent(heading+'\nرابط حالة الطلب '+trackLink(order)),'_blank','noopener');
 const notice=$('#pdfStatus');
 if(notice) notice.textContent='تم بدء تنزيل الفاتورة. أرفق الملف في واتساب ثم اضغط إرسال.';
}
function invoiceScreen() {
 const o=state.invoice;
 if(!o) return home();
 const label=o.pay==='cash'?'اعتماد الدفع عند الاستلام':'محاكاة الدفع بـ '+paymentNames[o.pay];
 return subhead('فاتورة '+(o.delivery?'التوصيل':'الطلب المحلي'),o.confirmed?'new':'checkout',o.confirmed?'طلب جديد':'مراجعة الطلب')+
 (o.confirmed?'<section class="panel handoff-code" aria-labelledby="handoffTitle"><div><h2 id="handoffTitle">'+(o.delivery?'رمز QR لتتبع التوصيل':'رمز QR لتسليم الطلب')+'</h2><p>'+(o.delivery?'مرجع المستلم · <bdi>REC-':'الطاولة '+number(o.table)+' · <bdi>AMD-')+o.id+'</bdi></p><p class="hint">'+(o.delivery?'يفتح الرمز صفحة حالة التوصيل وتأكيد الاستلام في المعاينة.':'امسح الرمز عند تقديم الطلب، أو افتحه مباشرة من متصفح الطلب لتجربة تسجيل التسليم.')+'</p><a class="button primary" href="'+esc(o.delivery?trackLink(o):handoffLink(o))+'">'+(o.delivery?'فتح تتبع التوصيل':'فتح رمز التسليم')+'</a><p id="handoffError" class="hint" role="status"></p></div><canvas id="handoffQr" width="260" height="260" role="img" aria-label="رمز QR لحالة الطلب"></canvas></section>':'')+
 '<div class="checkout"><section class="panel"><h2>مرجع المطعم <bdi>AMD-'+o.id+'</bdi></h2><p>'+(o.delivery?'طلب توصيل خارجي · '+number(distance(o.pin))+' كم تقديري':'طاولة '+number(o.table))+'</p><p class="notice">'+(o.confirmed?(o.pay==='cash'?'تم اختيار الدفع عند الاستلام.':'نجحت محاكاة الدفع. لم يُحصّل مبلغ.'):'طريقة الدفع · '+paymentNames[o.pay])+'</p>'+
 (o.confirmed?invoiceSharePanel(o):'<button class="primary" data-action="confirm">'+label+'</button>')+

 (o.confirmed?'<div class="panel status-panel"><h2>'+(o.delivery?'مرجع المستلم <bdi>REC-'+o.id+'</bdi>':'حالة الطلب المحلي')+'</h2><div class="actions"><a class="button secondary" href="'+esc(trackLink(o))+'">فتح رابط حالة الطلب</a><button data-action="copy">نسخ الرابط</button></div><p id="copyStatus" class="hint" role="status">بيانات حالة الطلب التجريبية محفوظة في المتصفح الذي أنشأ الطلب.</p></div>':'')+'</section><aside class="panel"><h2>تفاصيل الفاتورة</h2>'+o.items.map(item=>'<div class="row"><span>'+item.name+' × '+number(item.qty)+'<br><small>'+esc([item.variant,...item.extras,item.note].filter(Boolean).join(' · '))+'</small></span><b>'+money(item.unit*item.qty)+'</b></div>').join('')+(o.delivery?'<div class="row"><span>التوصيل</span><b>'+money(o.fee)+'</b></div>':'')+'<div class="row total"><span>الإجمالي</span><span>'+money(o.fee+o.subtotal)+'</span></div></aside></div>';
}
function trackingScreen(hash) {
 const id=hash.get('track');
 const pay=hash.get('pay');
 if(!/^[0-9A-F]{8}$/.test(id)||!Object.hasOwn(paymentNames,pay)) return '<section class="panel"><h1>رابط تتبع غير صالح</h1><a href="./">العودة للقائمة</a></section>';
 let record;
 try {record=JSON.parse(localStorage.getItem(trackingKey(id)));} catch {}
 const local=record?.delivery===false || hash.get('mode')==='local';
 if(!record||(!local&&!validPin(record.pin))) return '<section class="panel"><h1>حالة الطلب <bdi>'+(local?'AMD-':'REC-')+id+'</bdi></h1><p class="notice">بيانات هذه المعاينة محفوظة في المتصفح الذي أنشأ الطلب. افتح الرابط من ذلك المتصفح لتجربة الحالة.</p><a href="./">العودة للقائمة</a></section>';
 if(local) {
  const stage=Math.max(0,Math.min(3,Math.trunc(Number(record.step)||0)));
  const labels=['استُلم الطلب','قيد التجهيز','جاهز للتقديم','تم تسليم الطلب للطاولة'];
  app.innerHTML='<div class="subhead"><a class="button secondary" href="./">القائمة</a><h1>حالة الطلب المحلي</h1></div><section class="panel"><h2>مرجع الطلب <bdi>AMD-'+id+'</bdi></h2><ol class="track-list">'+labels.map((label,index)=>'<li '+(index===stage?'class="current" aria-current="step"':'')+'>'+label+'</li>').join('')+'</ol><p class="hint">عرض تجريبي لحالة الطلب داخل المطعم.</p>'+(stage<2?'<button id="progress" type="button">جرّب تحديث حالة الطلب</button>':'')+'</section>';
  $('#progress')?.addEventListener('click',()=>{
   try {localStorage.setItem(trackingKey(id),JSON.stringify({...record,step:stage+1}));render();showFeedback(true,'تم تحديث حالة الطلب.');}
   catch {showFeedback(false,'تعذّر حفظ تحديث المعاينة.');}
  });
  return null;
 }
 const step=Math.max(0,Math.min(3,Math.trunc(Number(record.step)||0)));
 const ratio=[0,.15,.63,1][step];
 const driver=center.map((value,index)=>value+(record.pin[index]-value)*ratio);
 app.innerHTML='<div class="subhead"><a class="button secondary" href="./">القائمة</a><h1>تتبّع التوصيل</h1></div><div class="checkout"><section class="panel"><div class="tracking-heading"><h2>خريطة التوصيل</h2><span class="tracking-badge">'+statusNames[step]+'</span></div><div id="map" class="map tracking-map" aria-label="المطعم ووجهة التوصيل ومسار المندوب التجريبي"></div><ul class="map-legend" aria-label="مفتاح الخريطة"><li><i class="restaurant"></i>المطعم</li><li><i class="destination"></i>الوجهة</li>'+(step===2?'<li><i class="driver"></i>المندوب</li>':'')+'</ul><p class="hint">المسافة التقديرية '+number(distance(record.pin))+' كم. الخط المتقطع يربط المطعم بالوجهة، وموقع المندوب محاكاة.</p><div class="actions"><button type="button" id="frameTracking" class="secondary">عرض المسار كاملًا</button><a class="button secondary" href="https://www.openstreetmap.org/?mlat='+record.pin[0]+'&mlon='+record.pin[1]+'" target="_blank" rel="noopener">فتح الوجهة على الخريطة</a></div></section><section class="panel"><h2>مرجع المستلم <bdi>REC-'+id+'</bdi></h2><ol class="track-list">'+statusNames.map((name,i)=>'<li class="'+(i===step?'current':'')+'" '+(i===step?'aria-current="step"':'')+'>'+name+'</li>').join('')+'</ol><p class="notice">'+(record.received?(record.paid?'تم تأكيد الاستلام والدفع في المعاينة.':'تم تأكيد الاستلام.'):(pay==='cash'?'الدفع عند الاستلام':'الدفع بالبطاقة · محاكاة'))+'</p>'+(step<2?'<button class="secondary" id="progress">جرّب تحديث حالة الطلب</button>':step===2?'<button class="primary" id="received">'+(pay==='cash'?'تأكيد الاستلام والدفع':'تأكيد الاستلام')+'</button>':'')+'</section></div>';
 function update(change){
  try {localStorage.setItem(trackingKey(id),JSON.stringify({...record,...change}));render();showFeedback(true,change.received?'تم تأكيد استلام الطلب.':'تم تحديث حالة الطلب.');}
  catch {showFeedback(false,'تعذّر حفظ تحديث المعاينة.');}
 }
 $('#progress')?.addEventListener('click',()=>update({step:step+1}));
 $('#received')?.addEventListener('click',()=>update({step:3,received:true,paid:true}));
 mountMap(record.pin,null,driver,step);
 return null;
}
function render() {
 saveDraft();
 if(map){map.remove();map=null;marker=null;}
 const hash=qr(location.hash.slice(1));
 const handoff=hash.has('handoff');
 const tracked=hash.has('track');
 const showCart=!handoff&&!tracked&&state.mode&&['menu','checkout'].includes(state.screen);
 $('#cart').hidden=!showCart;
 $('#city').hidden=Boolean(showCart);
 $('#count').textContent=number(state.cart.reduce((sum,line)=>sum+line.qty,0));
 if(handoff){app.innerHTML=settleTable(hash);return;}
 if(tracked){
  const output=trackingScreen(hash);
  if(output) app.innerHTML=output;
  return;
 }
 app.innerHTML=({home,menu:menuScreen,checkout,invoice:invoiceScreen})[state.screen]();
 if(state.screen==='checkout') bindCheckout();
 if(state.screen==='invoice'&&state.invoice?.confirmed){
  const canvas=$('#handoffQr');
  if(canvas){
   try {paintInvoiceQr(canvas.getContext('2d'),state.invoice.delivery?trackLink(state.invoice):handoffLink(state.invoice),0,0,canvas.width);}
   catch {
    canvas.hidden=true;
    $('#handoffError').textContent='تعذّر عرض صورة الرمز. استخدم الزر المجاور لفتح الرابط.';
   }
  }
  bindInvoiceShare(state.invoice);
 }
 if(state.screen==='menu') $('#menuSearch').addEventListener('input',event=>{
  query=event.target.value;
  $('#menuResults').innerHTML=menuResults();
 });
}
$('#cart').addEventListener('click',()=>setScreen('checkout'));
document.addEventListener('click',async event=>{
 const el=event.target.closest('[data-action]');
 if(!el) return;
 const {action,value}=el.dataset;
 switch(action){
 case 'home':case 'menu':case 'checkout':setScreen(action);break;
 case 'mode':
  state.mode=value;
  state.pay='mada';
  state.group='الكل';
  query='';
  setScreen('menu');
  break;
 case 'local-back':localStep=localStep==='pay'?'table':'phone';render();break;
 case 'group':state.group=value;render();break;
 case 'clear-search':query='';state.group='الكل';render();$('#menuSearch').focus();break;
 case 'less':case 'more':{
  const index=Number(value);
  const line=state.cart[index];
  if(!line) break;
  line.qty=Math.max(1,Math.min(20,line.qty+(action==='more'?1:-1)));
  render();
  const button=$('.quantity button[data-action="'+action+'"][data-value="'+index+'"]');
  (button.disabled ? button.parentElement.querySelector('button:not(:disabled)') : button).focus();
  break;
 }
 case 'item':showItem(Number(value));break;
 case 'close':dialog.close();break;
 case 'photo-credits':showCredits();break;
 case 'download-pdf':
  if(preparedInvoice?.id===state.invoice?.id) downloadInvoice(preparedInvoice.file);
  break;
 case 'download-receipt':
  if(preparedInvoice?.id===state.invoice?.id&&preparedInvoice.receipt) downloadInvoice(preparedInvoice.receipt);
  break;
 case 'delivery-wa':openInvoiceWhatsApp(state.invoice.phone,state.invoice);break;
 case 'local-wa':openLocalCustomerChat(state.invoice);break;
 case 'restaurant-wa':openInvoiceWhatsApp(restaurant,state.invoice);break;
 case 'share-pdf':
  if(preparedInvoice?.id!==state.invoice?.id) break;
  try {
   await navigator.share({files:preparedInvoice.files,title:'فاتورة عميد الضيافة',text:'رابط حالة الطلب '+trackLink(state.invoice)});
  } catch(error) {
   if(error.name!=='AbortError'&&$('#pdfStatus')) $('#pdfStatus').textContent='تعذّرت المشاركة المباشرة. يمكنك تنزيل الفاتورة وإرفاقها يدويًا.';
  }
  break;
 case 'remove':state.cart.splice(Number(value),1);render();break;
 case 'pin':updatePin([$('#lat').valueAsNumber,$('#lng').valueAsNumber]);break;
 case 'sample':updatePin([28.4188,36.6012]);break;
 case 'geo':{
  const target=$('#locationState');
  if(!navigator.geolocation){target.textContent='المتصفح لا يدعم تحديد الموقع.';showFeedback(false,target.textContent);break;}
  target.textContent='جارٍ تحديد موقعك…';
  navigator.geolocation.getCurrentPosition(({coords})=>{
   if(target.isConnected) updatePin([coords.latitude,coords.longitude]);
  },()=>{if(target.isConnected){target.textContent='تعذّر تحديد الموقع. اختره من الخريطة أو أدخل الإحداثيات.';showFeedback(false,target.textContent);}},{timeout:10000});
  break;
 }
 case 'confirm':
  if(!state.invoice||(state.invoice.delivery&&!state.invoice.returnsConsent)){showFeedback(false,'أكمل بيانات الطلب والموافقة المطلوبة.');break;}
  if(!saveTracking(state.invoice)){showFeedback(false,'تعذّر حفظ الطلب في هذا المتصفح.');break;}
  state.invoice.confirmed=true;
  render();
  showFeedback(true,'تم تأكيد الطلب في المعاينة.');
  break;
 case 'copy':
  try {await navigator.clipboard.writeText(trackLink(state.invoice));$('#copyStatus').textContent='تم نسخ رابط التتبع.';}
  catch {$('#copyStatus').textContent='يمكنك فتح صفحة التتبع ونسخ عنوانها.';}
  break;
 case 'new':state.cart=[];state.pin=null;state.table='';state.invoice=null;localStep='phone';localPhone='';deliveryPhone='';returnsAccepted=false;setScreen('home');break;
 }
});
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);});
window.addEventListener('storage',event=>{
 const id=qr(location.hash.slice(1)).get('track');
 if(id&&event.key===trackingKey(id)) render();
});
render();
