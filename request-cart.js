(()=>{
 'use strict';
 const catalog=[...window.ACEFORM_CATALOG,...(window.ACEFORM_APEROL_CATALOG||[])],$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const commerce=window.ACEFORM_COMMERCE;
 const key='aceform.basket.v1';let items=[],busy=false;const imageCache=new Map(),previewCache=new Map();const fast=src=>window.ACEFORM_MEDIA?.src(src)||src;
 function clean(s){const p=catalog.find(p=>p.id===s?.product);if(!p||p.id==='shorts'||!p.colors[Number(s.color)]||!['S','M','L'].includes(s.size)||!Number.isInteger(Number(s.quantity))||Number(s.quantity)<1||Number(s.quantity)>99)throw Error('Проверь выбранные вещи.');if(p.id.startsWith('aperol-')&&!['S','M','L'].includes(s[p.id==='aperol-suit'?'skirtSize':'shortsSize']))throw Error('Выбери размеры обеих частей комплекта.');return {product:p.id,color:Number(s.color),size:s.size,quantity:Number(s.quantity),mode:p.id.startsWith('aperol-')?'preorder':s.mode==='stock'?'stock':'query',...(p.id==='aperol-suit'?{skirtSize:s.size}:p.id==='aperol-dress'?{shortsSize:s.shortsSize}:{}),...(p.id==='dress'?{bundle:commerce.dressBundle(Number(s.color)),shortsSize:['S','M','L'].includes(s.shortsSize)?s.shortsSize:s.size}:{})};}
 const same=(a,b)=>['product','color','size','bundle','shortsSize','skirtSize'].every(k=>a[k]===b[k]);
 function merge(current,more,restoring=false){const next=current.map(clean);for(const raw of more){const s=clean(raw),old=next.find(x=>same(x,s)&&(!restoring||x.quantity+s.quantity<=99));if(old){if(old.quantity+s.quantity>99)throw Error('Можно добавить до 99 единиц одной вещи.');old.quantity+=s.quantity;}else{if(next.length===4)throw Error('В корзине можно собрать до четырёх разных вещей.');next.push(s);}}return next;}
 try{const saved=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(saved)&&saved.length<=4)items=merge([],saved.filter(s=>s.product!=='shorts'&&(s.product!=='dress'||Number(s.color)!==2||s.bundle==='black')),true);}catch{}
 function save(){try{localStorage.setItem(key,JSON.stringify(items));}catch{}renderBadge();}
 const rub=n=>n.toLocaleString('ru-RU')+' ₽';
 const model=s=>catalog.find(p=>p.id===s.product),name=s=>s.product.startsWith('aperol-')?model(s).name:model(s).name.split(' · ')[0];
 const sizeText=s=>s.product==='aperol-suit'?'GRAF + BUENO '+s.size:s.product==='aperol-dress'?'EVERT '+s.size+' / MARBLE '+s.shortsSize:s.size;
 const image=s=>fast(s.product==='shorts'?'assets/shorts-pair.png':model(s).colors[s.color][2]);
 const outfit=(t,s)=>fast(`assets/outfit-graf-${t}-bueno-${s}.webp`);
 function node(tag,html){const el=document.createElement(tag);el.innerHTML=html;return el;}
 const toast=node('p','');toast.id='basketStatus';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');$('.sticky').prepend(toast);
 const badge=node('button','Корзина');badge.id='basketOpen';badge.className='basket-open';badge.type='button';document.querySelector('header').append(badge);
 const dock=node('button','');dock.id='basketDock';dock.className='secondary';dock.type='button';$('.sticky').append(dock);
 const cart=node('dialog','<button class="basket-close" aria-label="Закрыть корзину">×</button><small>ТВОЙ ВЫБОР</small><h2>Корзина</h2><div id="basketItems"></div><p id="basketError" role="alert" hidden></p><div id="basketActions"></div><button type="button" class="secondary" id="basketContinue">Продолжить выбор</button>');cart.id='basketDialog';document.body.append(cart);
 const look=node('dialog','<button class="basket-close" aria-label="Закрыть образ">×</button><small>GRAF + BUENO</small><h2>Твой образ</h2><img id="outfitPhoto" alt="Топ GRAF и юбка BUENO вместе на фигуре"><p id="outfitAvailability" class="hint" role="status"></p><div id="outfitChoices"></div><p id="outfitError" role="alert" hidden></p><button type="button" class="primary" id="outfitAdd">Добавить комплект в корзину</button>');look.id='outfitDialog';document.body.append(look);
 const lookButton=node('button','Посмотреть топ с юбкой');lookButton.type='button';lookButton.className='secondary';lookButton.id='outfitOpen';$('#colors').parentElement.insertBefore(lookButton,$('#colors')); // moved below the colour controls after initialisation
 $('#colors').after(lookButton);
 const summary=node('section','');summary.className='basket-summary';$('#summary').before(summary);
 function renderBadge(){const n=items.reduce((n,s)=>n+s.quantity,0);badge.textContent=n?'Корзина · '+n:'Корзина';dock.hidden=!n;dock.textContent='Корзина · '+n+' '+(n===1?'изделие':n<5?'изделия':'изделий');}
 function say(message){toast.textContent=message;}
 function add(more){items=merge(items,more);save();say('Добавлено в корзину. Можно продолжить выбор.');window.ACEFORM_ANALYTICS?.track('basket_add',{count:items.length});document.dispatchEvent(new CustomEvent('aceform:basket-added',{detail:more.map(clean)}));}
 function openCart(){window.ACEFORM_TREE_TRANSPORT?.warm?.().catch(()=>{});renderCart();if(!cart.open)cart.showModal();}
 function renderCart(){
  $('#basketError').hidden=true;const box=$('#basketItems');box.innerHTML=items.length?items.map((s,i)=>`<article class="basket-row"><div class="basket-thumb ${s.product==='shorts'?'basket-shorts':''}" ${s.product==='shorts'?`style="--shorts-position:${s.color===0?'left':'right'}"`:''}><img src="${image(s)}" alt="${esc(name(s))}"></div><div><h3>${esc(name(s))}</h3><p>${esc(model(s).colors[s.color][0])} · ${esc(sizeText(s))}</p>${s.product==='aperol-dress'?`<p>${esc(window.ACEFORM_COMMERCE.aperolShorts(s))}</p>`:''}${s.product==='dress'?`<p>Шорты ${s.bundle==='both'?'белые + чёрные':s.bundle==='black'?'чёрные':'белые'} · ${s.shortsSize}</p><p>${rub(commerce.unitPrice(model(s),s.bundle)*s.quantity)}</p>`:''}<div class="basket-sizes">${(s.product==='aperol-suit'?[['size','Размер костюма']]:s.product==='aperol-dress'||s.product==='dress'?[['size',s.product==='dress'?'Платье':'Платье EVERT'],['shortsSize','Шорты MARBLE']]:[['size','Размер']]).map(([field,label])=>`<label>${label}<select data-size="${i}" data-field="${field}" aria-label="${esc(name(s))}: ${label}">${['S','M','L'].map(v=>`<option ${s[field]===v?'selected':''}>${v}</option>`).join('')}</select></label>`).join('')}</div><label>Количество <input data-qty="${i}" type="number" min="1" max="99" value="${s.quantity}"></label><button class="size-link" data-remove="${i}" type="button">Убрать</button></div></article>`).join(''):'<p>Добавь вещи из коллекции или собери образ из топа и юбки.</p>';
  box.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{items.splice(Number(b.dataset.remove),1);save();renderCart();});
  box.querySelectorAll('[data-qty]').forEach(input=>input.onchange=()=>{const n=Number(input.value);if(!Number.isInteger(n)||n<1||n>99){input.value=items[input.dataset.qty].quantity;return;}items[input.dataset.qty].quantity=n;save();renderCart();});
  box.querySelectorAll('[data-size]').forEach(input=>input.onchange=()=>{const i=Number(input.dataset.size);items[i]=clean({...items[i],[input.dataset.field]:input.value});save();renderCart();});
  const actions=$('#basketActions');actions.replaceChildren();if(!items.length)return;
  const snapshot=items.map(clean),picture=node('details','<summary>Посмотреть весь набор</summary><p class="hint">Готовим изображение…</p>');picture.className='basket-picture';preview(snapshot).then(p=>{if(!picture.isConnected)return;picture.querySelector('p').remove();const img=document.createElement('img');img.className='basket-look';img.alt='Весь выбранный набор';img.src='data:image/jpeg;base64,'+p.jpeg;picture.append(img);}).catch(()=>{picture.querySelector('p').textContent='Не удалось загрузить изображение. Проверь соединение.';});
  if(items.some(s=>s.product==='dress')&&window.ACEFORM_SHOP?.stockLoading())actions.append(node('p','Проверяем наличие платья. Можно продолжить выбор; оплата появится после подтверждения наличия.'));const pay=items.filter(s=>window.ACEFORM_SHOP?.canPay(s));if(pay.length===1&&items.length===1){const b=node('button','Оплатить платье из наличия');b.type='button';b.className='primary';b.onclick=async()=>{cart.close();await window.ACEFORM_SHOP.pay(pay[0]);};actions.append(b);if(items.length>1)actions.append(node('p','Платье можно оплатить отдельно. Остальные вещи останутся в корзине.'));}
  const pricing=commerce.basketPrice(items);
  const top=items.filter(s=>s.product==='top'),skirt=items.filter(s=>s.product==='skirt');
  if(top.length===1&&skirt.length===1)actions.append(node('p',window.ACEFORM_COMMERCE.outfitAvailability(top[0].color,skirt[0].color)));
  if(pricing){const prices=node('section',pricing.lines.map(l=>`<p>${esc(name(l.selection))} · ${l.selection.quantity} шт. — <strong>${rub(l.total)}</strong>${l.capsulePairs?'<br><small>Капсула «Апероль» · выгода '+rub(commerce.capsuleDiscount)+' за каждую капсулу.</small>':''}${l.paired?'<br><small>Комплект GRAF + BUENO — 12 900 ₽.</small>':''}</p>`).join('')+`<p><strong>Итого за изделия: ${rub(pricing.total)}</strong></p><p class="hint">${pricing.discount?'Выгода за комплект: '+rub(pricing.discount)+'. ':''}Доставка оплачивается отдельно. Предоплата 50% — после подтверждения заказа в Telegram.</p>`);actions.append(prices);}
  const ask=node('button',pricing?'Оформить заказ · '+rub(pricing.total):items.every(s=>s.product==='dress')?'Согласовать весь заказ':'Оформить заказ');ask.type='button';ask.className='secondary';ask.onclick=()=>{cart.close();window.ACEFORM_SHOP.request(items[0]);};actions.append(ask);actions.append(node('p','<span class="hint">Срок и доставку согласуем в Telegram. Шорты отдельно не продаются.</span>'));actions.append(picture);
 }
 let choice={top:0,skirt:0,topSize:'M',skirtSize:'M'};
 function openLook(){const selected=window.ACEFORM_SHOP?.selection(),t=items.find(s=>s.product==='top'),s=items.find(s=>s.product==='skirt');choice={top:t?.color||0,skirt:s?.color||0,topSize:t?.size||selected?.size||'M',skirtSize:s?.size||selected?.size||'M'};if(selected?.product==='top'){choice.top=selected.color;choice.topSize=selected.size;}if(selected?.product==='skirt'){choice.skirt=selected.color;choice.skirtSize=selected.size;}renderLook();look.showModal();}
 function renderLook(){
  $('#outfitPhoto').src=outfit(choice.top,choice.skirt);$('#outfitAdd').textContent='Добавить комплект · 12 900 ₽';$('#outfitAvailability').textContent=window.ACEFORM_COMMERCE.outfitAvailability(choice.top,choice.skirt);$('#outfitError').hidden=true;$('#outfitChoices').innerHTML=['top','skirt'].map(id=>{const p=catalog.find(p=>p.id===id);return `<fieldset><legend>${esc(p.name.split(' · ')[0])}</legend><label>Цвет<select data-look="${id}">${p.colors.map((c,i)=>`<option value="${i}" ${i===choice[id]?'selected':''}>${esc(c[0])}</option>`).join('')}</select></label><label>Размер<select data-look="${id}Size">${['S','M','L'].map(s=>`<option ${s===choice[id+'Size']?'selected':''}>${s}</option>`).join('')}</select></label></fieldset>`}).join('');$('#outfitChoices').querySelectorAll('[data-look]').forEach(el=>el.onchange=()=>{choice[el.dataset.look]=el.dataset.look.endsWith('Size')?el.value:Number(el.value);renderLook();});
 }
 $('#outfitAdd').onclick=()=>{try{add([{product:'top',color:choice.top,size:choice.topSize,quantity:1},{product:'skirt',color:choice.skirt,size:choice.skirtSize,quantity:1}]);look.close();}catch(e){$('#outfitError').hidden=false;$('#outfitError').textContent=e.message;}};
 badge.onclick=dock.onclick=openCart;lookButton.onclick=openLook;$('#basketContinue').onclick=()=>cart.close();[cart,look].forEach(d=>d.querySelector('.basket-close').onclick=()=>d.close());
 function loadImage(src){if(imageCache.has(src))return imageCache.get(src);const promise=new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Не удалось загрузить изображение набора. Повтори отправку.'));i.src=src;});imageCache.set(src,promise);promise.catch(()=>{if(imageCache.get(src)===promise)imageCache.delete(src);});while(imageCache.size>8)imageCache.delete(imageCache.keys().next().value);return promise;}
 async function preview(selections){const snapshot=selections.map(clean),key=JSON.stringify(snapshot);if(previewCache.has(key))return previewCache.get(key);const result=composePreview(snapshot);previewCache.set(key,result);result.catch(()=>previewCache.delete(key));while(previewCache.size>4)previewCache.delete(previewCache.keys().next().value);return result;}
 function contain(ctx,img,x,y,w,h){const scale=Math.min(w/img.width,h/img.height),iw=img.width*scale,ih=img.height*scale;ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);}
 async function composePreview(snapshot){
  const c=document.createElement('canvas');c.width=960;c.height=1200;const ctx=c.getContext('2d');ctx.fillStyle='#faf9f6';ctx.fillRect(0,0,960,1200);ctx.fillStyle='#203d32';ctx.font='32px Georgia';ctx.fillText('ACEFORM · Твой набор',36,55);
  const t=snapshot.find(s=>s.product==='top'),s=snapshot.find(s=>s.product==='skirt'),pair=t&&s,extra=snapshot.filter(i=>!pair||i!==t&&i!==s);
  const included=snapshot.filter(i=>i.product==='dress').flatMap(i=>(i.bundle==='both'?[0,1]:[i.bundle==='black'?1:0]).map(color=>({product:'shorts',color,size:i.shortsSize,quantity:i.quantity,mode:'stock'})));await Promise.all([...new Set([...(pair?[outfit(t.color,s.color)]:[]),...(pair?extra:snapshot).map(image),...included.map(image)])].map(loadImage));
  if(pair){contain(ctx,await loadImage(outfit(t.color,s.color)),20,80,extra.length?540:920,850);}
  const slots=[...(pair?extra:snapshot),...included],cols=pair?1:slots.length===1?1:2,area=pair?{x:590,y:90,w:330,h:820}:{x:25,y:90,w:910,h:800};
  for(let i=0;i<slots.length;i++){const item=slots[i],rows=Math.ceil(slots.length/cols),w=area.w/cols,h=area.h/rows,x=area.x+(i%cols)*w,y=area.y+Math.floor(i/cols)*h,img=await loadImage(image(item));if(item.product==='shorts'){ctx.drawImage(img,item.color===0?0:img.width/2,0,img.width/2,img.height,x,y,w,h-38);}else contain(ctx,img,x+8,y+8,w-16,h-44);ctx.fillStyle='#203d32';ctx.font='20px Arial';ctx.fillText(name(item),x+10,y+h-15,w-20);}
  ctx.fillStyle='#203d32';ctx.font='21px Arial';let y=950;for(const item of snapshot){ctx.fillText(`${name(item)} · ${sizeText(item)} · ${item.quantity} шт.`,36,y,890);ctx.font='17px Arial';ctx.fillText(model(item).colors[item.color][0]+(item.product==='aperol-dress'?' · '+window.ACEFORM_COMMERCE.aperolShorts(item):'')+(item.product==='dress'?' · шорты '+item.shortsSize+' / '+(item.bundle==='both'?'2 пары':'1 пара'):''),36,y+25,890);ctx.font='21px Arial';y+=58;}
  let jpeg;for(const quality of [.76,.62,.48,.35]){jpeg=c.toDataURL('image/jpeg',quality).split(',')[1];if(jpeg.length<=170000)break;}if(jpeg.length>170000)throw Error('Не удалось подготовить изображение. Повтори отправку.');return {version:1,manifest:snapshot,jpeg};
 }
 function settlePayment(id){
  try{
   const payments=JSON.parse(localStorage.getItem('aceform.basketPayments')||'{}');
   if(!payments[id])return;
   // Match a legacy one-pair receipt to the updated cart line without changing the receipt.
   const paid=clean(payments[id]);
   let remaining=paid.quantity;
   items=items.filter(item=>{
    if(remaining>0&&same(item,paid)){
     const count=Math.min(remaining,item.quantity);
     item.quantity-=count;
     remaining-=count;
    }
    return item.quantity>0;
   });
   delete payments[id];
   localStorage.setItem('aceform.basketPayments',JSON.stringify(payments));
   save();
  }catch{}
 }
 window.ACEFORM_REQUEST_CART={open(selection){if(!items.length)add([selection]);$('#summary').hidden=true;summary.innerHTML=items.map(s=>`<p><strong>${esc(name(s))}</strong><br>${esc(model(s).colors[s.color][0])} · ${esc(s.product==='dress'?'EVERT '+s.size+' / MARBLE '+s.shortsSize:sizeText(s))} · ${s.quantity} шт.${s.product==='aperol-dress'?'<br>'+esc(window.ACEFORM_COMMERCE.aperolShorts(s)):''}</p>`).join('');},add,merge,clean,value(){return items.map(clean);},clear(){items=[];save();summary.replaceChildren();},preview,openCart,stockChanged(){if(cart.open)renderCart();},registerPayment(id,selection){try{const map=JSON.parse(localStorage.getItem('aceform.basketPayments')||'{}');map[id]=clean(selection);localStorage.setItem('aceform.basketPayments',JSON.stringify(map));}catch{}},settlePayment,selectionChanged(s){lookButton.hidden=!['top','skirt'].includes(s.product);lookButton.textContent=s.product==='skirt'?'Собрать комплект с топом · 12 900 ₽':'Собрать комплект с юбкой · 12 900 ₽';},update(){renderBadge();}};
 renderBadge();
})();
