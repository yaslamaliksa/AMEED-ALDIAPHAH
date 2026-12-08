'use strict';
const invoiceEncoding = new TextEncoder();
const invoicePdfCache = new Map();

function orderQr(url) {
 const code=qrcode(0,'M');
 code.addData(url);
 code.make();
 return code;
}
function paintInvoiceQr(context,url,x,y,size) {
 const code=orderQr(url);
 const count=code.getModuleCount();
 const moduleSize=size/(count+8);
 context.save();
 context.fillStyle='#fff';
 context.fillRect(x,y,size,size);
 context.fillStyle='#191318';
 for(let row=0;row<count;row++){
  for(let column=0;column<count;column++){
   if(code.isDark(row,column)) context.fillRect(x+(column+4)*moduleSize,y+(row+4)*moduleSize,moduleSize+.1,moduleSize+.1);
  }
 }
 context.restore();
}
function makeReceiptImage(order,handoffUrl,logo) {
 const canvas=document.createElement('canvas');
 canvas.width=720;
 canvas.height=710;
 const context=canvas.getContext('2d');
 context.fillStyle='#fff7ed';
 context.fillRect(0,0,720,710);
 context.fillStyle='#590e24';
 context.fillRect(0,0,720,156);
 if(logo?.complete&&logo.naturalWidth) context.drawImage(logo,37,34,120,82);
 context.direction='rtl';
 context.textAlign='center';
 context.fillStyle='#fff';
 context.font='700 41px Alexandria, Tahoma, sans-serif';
 context.fillText('عميد الضيافة',452,77);
 context.font='500 23px Alexandria, Tahoma, sans-serif';
 context.fillText(order.delivery?'إيصال طلب التوصيل':'إيصال الطلب المحلي',452,119);
 context.fillStyle='#361425';
 context.font='700 30px Alexandria, Tahoma, sans-serif';
 context.fillText((order.delivery?'توصيل داخل تبوك':'الطاولة '+number(order.table))+' · '+money(order.subtotal+order.fee),360,220);
 context.direction='ltr';
 context.font='600 27px Arial, sans-serif';
 context.fillText((order.delivery?'REC-':'AMD-')+order.id,360,264);
 paintInvoiceQr(context,handoffUrl,205,285,310);
 context.direction='rtl';
 context.font='600 24px Alexandria, Tahoma, sans-serif';
 context.fillText(order.delivery?'امسح الرمز لتتبع طلب التوصيل':'امسح الرمز عند تسليم الطلب للطاولة',360,635);
 context.font='400 18px Alexandria, Tahoma, sans-serif';
 context.fillText(order.pay==='cash'?'إيصال معاينة · الدفع عند الاستلام':'إيصال معاينة · دفع تجريبي',360,674);
 return new Promise((resolve,reject)=>{
  canvas.toBlob(blob=>blob?resolve(new File([blob],'Ameed-Receipt-'+order.id+'.png',{type:'image/png'})):reject(new Error('Receipt image creation failed')),'image/png');
 });
}
function makeInvoicePdf(order,statusUrl,handoffUrl) {
 if (!invoicePdfCache.has(order.id)) {
  invoicePdfCache.set(order.id,buildInvoicePdf(order,statusUrl,handoffUrl).catch(error=>{
   invoicePdfCache.delete(order.id);
   throw error;
  }));
 }
 return invoicePdfCache.get(order.id);
}

async function buildInvoicePdf(order,statusUrl,handoffUrl) {
 await document.fonts?.load('600 30px Alexandria').catch(()=>{});
 const logo = document.querySelector('.brand img');
 const pageWidth=595, pageHeight=842;
 const linesPerPage=11;
 const pageCount=Math.ceil(order.items.length/linesPerPage);
 const pages=[];
 for(let page=0;page<pageCount;page++) {
  const canvas=document.createElement('canvas');
  canvas.width=1190;
  canvas.height=1684;
  const context=canvas.getContext('2d');
  context.scale(2,2);
  const fill=(color,x,y,w,h)=>{
   context.fillStyle=color;
   context.fillRect(x,y,w,h);
  };
  const text=(value,x,y,{size=12,color='#32151d',weight=500,rtl=true,limit=500}={})=>{
   context.direction=rtl?'rtl':'ltr';
   context.textAlign=rtl?'right':'left';
   context.font=weight+' '+size+'px Alexandria, Tahoma, Arial, sans-serif';
   context.fillStyle=color;
   let shortened=value;
   while(context.measureText(shortened).width>limit&&shortened.length>1) shortened=shortened.slice(0,-2)+'…';
   context.fillText(shortened,x,y);
  };
  fill('#fffdfa',0,0,pageWidth,pageHeight);
  fill('#560e23',0,0,pageWidth,116);
  fill('#f0a135',0,116,pageWidth,4);
  if(logo?.complete&&logo.naturalWidth) context.drawImage(logo,42,30,86,59);
  text('عميد الضيافة',551,53,{size:28,color:'#ffffff',weight:700});
  text(order.delivery?'فاتورة طلب توصيل خارجي':'فاتورة طلب محلي',551,83,{size:13,color:'#ffd08c'});
  text('مرجع المطعم',551,155,{weight:700});
  text('AMD-'+order.id,43,155,{rtl:false,weight:700});
  text(order.delivery?'توصيل داخل تبوك':'طاولة '+number(order.table),551,178);
  text(paymentNames[order.pay]+(order.pay==='cash'?'':' · دفع تجريبي'),551,199);
  text(new Intl.DateTimeFormat('ar-SA',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Riyadh',calendar:'gregory'}).format(new Date(order.createdAt??Date.now())),43,199,{rtl:false,size:10});
  fill('#f6e4d9',42,220,511,28);
  text('الصنف والكمية',539,239,{weight:700});
  text('المبلغ',128,239,{weight:700});
  const slice=order.items.slice(page*linesPerPage,(page+1)*linesPerPage);
  slice.forEach((item,index)=>{
   const top=248+index*36;
   if(index%2===0) fill('#fff4e9',42,top,511,36);
   text(item.name+' × '+number(item.qty),539,top+14,{weight:700,limit:350});
   text([item.variant,...item.extras,item.note].filter(Boolean).join(' · '),539,top+29,{size:9,color:'#6c5850',limit:350});
   text(money(item.unit*item.qty),128,top+21,{size:11});
  });
  let end=248+slice.length*36;
  if(page===pageCount-1) {
   if(order.delivery){
    text('رسوم التوصيل',539,end+19);
    text(money(order.fee),128,end+19);
    end+=25;
   }
   fill('#560e23',42,end+5,511,33);
   text('الإجمالي',539,end+27,{color:'#ffffff',weight:700});
   text(money(order.subtotal+order.fee),128,end+27,{color:'#ffffff',weight:700});
  }
  if(handoffUrl){
   paintInvoiceQr(context,handoffUrl,42,706,101);
   text(order.delivery?'رمز تتبع طلب التوصيل':'رمز تسليم الطلب للطاولة',293,703,{size:10,weight:700});
  }
  fill('#f9e8cb',handoffUrl?153:42,722,handoffUrl?400:511,36);
  text('فتح رابط حالة الطلب',539,745,{color:'#560e23',weight:700});
  text((order.delivery?'REC-':'AMD-')+order.id,handoffUrl?165:56,745,{rtl:false,weight:700});
  text('فاتورة معاينة · '+number(page+1)+' / '+number(pageCount),551,798,{size:10,color:'#6c5850'});
  const jpeg=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Invoice render failed')),'image/jpeg',.91));
  pages.push(new Uint8Array(await jpeg.arrayBuffer()));
 }
 // Each page is a JPEG for faithful Arabic shaping, with a standard PDF URI annotation.
 const chunks=[];
 const offsets=[0];
 let length=0;
 const write=(value)=>{
  const bytes=typeof value==='string'?invoiceEncoding.encode(value):value;
  chunks.push(bytes);
  length+=bytes.length;
 };
 const object=(id,content,stream)=>{
  offsets[id]=length;
  write(id+' 0 obj\n'+content);
  if(stream){write('\nstream\n');write(stream);write('\nendstream');}
  write('\nendobj\n');
 };
 const link=statusUrl.replace(/[\\()]/g,'\\$&');
 write('%PDF-1.4\n');
 object(1,'<< /Type /Catalog /Pages 2 0 R >>');
 object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,index)=>(3+index*4)+' 0 R').join(' ')+'] >>');
 pages.forEach((jpeg,index)=>{
  const id=3+index*4;
  const paint=invoiceEncoding.encode('q 595 0 0 842 0 0 cm /Photo Do Q');
  object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Photo '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R /Annots ['+(id+3)+' 0 R] >>');
  object(id+1,'<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>',jpeg);
  object(id+2,'<< /Length '+paint.length+' >>',paint);
  object(id+3,'<< /Type /Annot /Subtype /Link /Rect ['+(handoffUrl?153:42)+' 84 553 120] /Border [0 0 0] /A << /S /URI /URI ('+link+') >> >>');
 });
 const xref=length;
 write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(const offset of offsets.slice(1)) write(String(offset).padStart(10,'0')+' 00000 n \n');
 write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 const file=new File(chunks,'Ameed-'+order.id+'.pdf',{type:'application/pdf'});
 return {file,receipt:handoffUrl?await makeReceiptImage(order,handoffUrl,logo):null};
}
