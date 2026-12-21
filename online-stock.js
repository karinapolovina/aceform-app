// Only confirmed online stock belongs here. A missing count is different from a sold-out size.
window.ACEFORM_ONLINE_STOCK=(()=>{
 const products=[...window.ACEFORM_CATALOG,...window.ACEFORM_APEROL_CATALOG];
 const names={'aperol-dress':'EVERT Апероль','aperol-suit':'GRAF + BUENO Апероль'};
 const commerce=window.ACEFORM_COMMERCE;
 const sizes=['S','M','L'];
 let items=[],included='',state='loading';
 const label=id=>names[id]||products.find(p=>p.id===id)?.stockName;
 function count(product,color,size){
  const n=items.find(v=>v.product===product&&v.color===color&&v.size===size)?.quantity;
  return Number.isSafeInteger(n)&&n>=0?n:null;
 }
 function quantity(id,index,size){
  if(state!=='ready'||!sizes.includes(size))return null;
  const color=products.find(p=>p.id===id)?.colors[index]?.[0];
  const n=count(label(id),color,size);
  if(id!=='dress'||!n)return n;
  const bundle=commerce.dressBundle(index);
  if(!['either','black','white'].includes(included))return null;
  // The dress SKU includes the first pair of MARBLE. Only a second pair uses loose stock.
  if(bundle==='both'){
   const extra=(included==='white'?['Чёрный']:included==='black'?['Белый']:['Чёрный','Белый']).map(c=>count('Шорты',c,size));
   if(extra.includes(null)&&extra.reduce((sum,v)=>sum+(v??0),0)<n)return null;
  }
  return commerce.bundleLimit(bundle,size,items,included,n);
 }
 const hasData=(id,index)=>sizes.some(s=>quantity(id,index,s)!==null);
 function status(id,index,size,shortsSize,requested=1){
  if(state==='loading')return 'Проверяем наличие…';
  if(state!=='ready')return 'Наличие уточним при заказе.';
  if(!hasData(id,index))return ['top','skirt','aperol-suit'].includes(id)?'Под заказ · срок уточним':'Наличие уточним при заказе.';
  if(id.endsWith('dress')&&size&&shortsSize&&size!==shortsSize)return 'Для разных размеров платья и шорт наличие уточним.';
  if(!size){
   const available=sizes.filter(s=>quantity(id,index,s)>0);
   if(available.length)return 'В наличии онлайн · '+available.map(s=>s+' — '+quantity(id,index,s)+' шт.').join(' · ');
   if(sizes.every(s=>quantity(id,index,s)===0))return 'Нет в наличии';
   return 'Наличие уточним при заказе.';
  }
  const n=quantity(id,index,size);
  if(n===null)return 'Наличие размера '+size+' уточним.';
  if(n===0)return 'Нет в наличии · срок уточним при заказе';
  return 'В наличии онлайн · '+n+' шт.'+(requested>n?' Срок для остальных уточним.':'');
 }
 function show(el,text){
  if(el.textContent!==text)el.textContent=text;
  el.dataset.available=String(text.startsWith('В наличии онлайн'));
 }
 function formCounts(form){
  const capsule=!form.dataset.product;
  const f=form.elements;
  const stock=form.querySelector('.online-stock');
  const paint=(id,index,select,shorts)=>{
   const known=hasData(id,index);
   for(const option of select.options){
    const size=option.value;
    if(!size)continue;
    const n=quantity(id,index,size);
    const text=!known?size:size+' · '+(n===null?'Уточним':n===0?'Нет в наличии':n+' шт.');
    if(text!==option.textContent)option.textContent=text;
   }
   return status(id,index,select.value,shorts);
  };
  if(capsule){
   const dress=paint('aperol-dress',Number(f.dressColor.value),f.dressSize,f.shortsSize.value);
   const suit=paint('aperol-suit',Number(f.suitColor.value),f.topSize);
   show(stock,'Платье · '+dress+'\nТоп и юбка · '+suit);
  }else show(stock,paint(form.dataset.product,Number(form.dataset.color),f.size,f.shortsSize?.value));
 }
 // The storefront moves these five forms in and out of the document as colors change.
 const forms=new Set();
 function bindForm(form){
  forms.add(form);
  const stock=document.createElement('div');
  stock.className='online-stock';stock.setAttribute('role','status');
  form.querySelector('.aperol-sizes').after(stock);
  form.addEventListener('change',()=>formCounts(form));
  formCounts(form);
 }
 function refresh(rows,checkout,feed,selection){
  state=feed;items=rows;included=checkout.includedShorts;
  const {product:id,color:index,size,shortsSize,sizeChosen}=selection;
  const current=id==='dress'&&!sizeChosen?'':size;
  const known=hasData(id,index);
  const el=document.getElementById('stockBadge');
  show(el,known&&!current&&id==='dress'?'Остатки онлайн для комплектов одного размера':status(id,index,current,shortsSize));
  const buttons=document.querySelectorAll('#sizes button');
  buttons.forEach((b,i)=>{
   const n=quantity(id,index,sizes[i]);
   if(!known)return;
   const note=document.createElement('small');
   note.textContent=n===null?'Уточним':n===0?'Нет в наличии':n+' шт.';
   b.append(note);
   b.setAttribute('aria-label',sizes[i]+', '+note.textContent);
  });
  forms.forEach(formCounts);
 }
 return {status,bindForm,refresh,quantity,validName:name=>products.some(p=>label(p.id)===name)};
})();
