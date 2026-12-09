import {loadCatalog,identifyDiningContext,getGuest,saveGuest,simulateOrder} from './api.js';
import {backend} from './backend.js?v=6';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const BRL = cents => (Number(cents||0)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const escapeHtml = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state = {catalog:{products:[],categories:[]},category:'todos',query:'',cart:[],context:identifyDiningContext(new URLSearchParams(window.location.search)),guest:null,item:null,qty:1,fee:false,layer:null,servicePercent:10,serviceEnabled:true};
let toastHandle;
const cartStoreKey = `fm-cart:${state.context.sessionId||'browse'}`;

function notify(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastHandle);toastHandle=setTimeout(()=>el.classList.remove('visible'),4200)}
function getCart(){try{const data=JSON.parse(localStorage.getItem(cartStoreKey)||'[]');return Array.isArray(data)?data:[]}catch{return []}}
function saveCart(){try{localStorage.setItem(cartStoreKey,JSON.stringify(state.cart))}catch{}}
function quantityTotal(){return state.cart.reduce((sum,line)=>sum+line.quantity,0)}
function cartSubtotal(){return state.cart.reduce((sum,line)=>sum+line.priceCents*line.quantity,0)}
function serviceCharge(){return state.fee&&state.serviceEnabled?Math.round(cartSubtotal()*state.servicePercent/100):0}
function setBodyLock(value){document.body.classList.toggle('locked',value)}
function revealInit(){if(!('IntersectionObserver' in window)){$$('.reveal').forEach(e=>e.classList.add('in-view'));return}const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}}),{threshold:.07,rootMargin:'0px 0px -45px 0px'});$$('.reveal').forEach(e=>io.observe(e))}
function initNavigation(){const header=$('#site-header'),bar=$('#scroll-progress'),toggle=$('#menu-toggle'),mobile=$('#mobile-nav');function onScroll(){header.classList.toggle('scrolled',window.scrollY>38);const max=document.documentElement.scrollHeight-innerHeight;bar.style.width=max>0?`${Math.min(100,Math.round(100*scrollY/max))}%`:'0%'}addEventListener('scroll',onScroll,{passive:true});onScroll();toggle.addEventListener('click',()=>{const open=mobile.classList.toggle('is-open');toggle.classList.toggle('active',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');mobile.setAttribute('aria-hidden',String(!open));setBodyLock(open)});$$('#mobile-nav a').forEach(a=>a.addEventListener('click',()=>{mobile.classList.remove('is-open');toggle.classList.remove('active');toggle.setAttribute('aria-expanded','false');mobile.setAttribute('aria-hidden','true');setBodyLock(false)}))}
function renderCategories(){const node=$('#menu-categories');node.innerHTML=state.catalog.categories.map(c=>`<button type="button" class="category-btn ${c.id===state.category?'active':''}" data-category="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`).join('');node.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{state.category=b.dataset.category;renderCategories();renderMenu()}))}
function renderMenu(){const filtered=state.catalog.products.filter(p=>(state.category==='todos'||(state.category==='destaques'?p.featured:p.category===state.category))&&(!state.query||`${p.name} ${p.description} ${p.tags?.join(' ')}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(state.query)));const node=$('#menu-list');if(!filtered.length){node.innerHTML='<div class="menu-empty">Nenhum prato encontrado. Experimente outra categoria ou busca.</div>';return}node.innerHTML=filtered.map((p,i)=>`<article class="menu-item"><div class="menu-item-image"><img src="${escapeHtml(p.image)}" alt="Fotografia ilustrativa de ${escapeHtml(p.name)}" loading="lazy"></div><div class="menu-item-copy"><span class="menu-item-eyebrow">${escapeHtml(p.tags?.[0]||'DA NOSSA COZINHA')}</span><h3 class="menu-item-title">${escapeHtml(p.name)}</h3><p class="menu-item-description">${escapeHtml(p.description)}</p></div><div class="menu-item-action"><span class="menu-item-price">${BRL(p.priceCents)}</span><button class="menu-add" type="button" data-product="${escapeHtml(p.id)}" aria-label="Ver e adicionar ${escapeHtml(p.name)}">+</button></div></article>`).join('');node.querySelectorAll('[data-product]').forEach(b=>b.addEventListener('click',()=>openItem(b.dataset.product)))}
function openLayer(layer){closeLayer(false);state.layer=layer;$('#overlay').hidden=false;requestAnimationFrame(()=>$('#overlay').classList.add('show'));if(layer==='bill'){$('#bill-modal').classList.add('open');$('#bill-modal').setAttribute('aria-hidden','false');$('#bill-close').focus()}else if(layer==='cart'){$('#cart-drawer').classList.add('open');$('#cart-drawer').setAttribute('aria-hidden','false');$('#cart-close').focus()}else if(layer==='item'){$('#item-modal').classList.add('open');$('#item-modal').setAttribute('aria-hidden','false');$('#item-close').focus()}else if(layer==='welcome'){$('#welcome-modal').classList.add('open');$('#welcome-modal').setAttribute('aria-hidden','false');setTimeout(()=>$('#guest-name').focus(),160)}setBodyLock(true)}
function closeLayer(unlock=true){$('#cart-drawer').classList.remove('open');$('#cart-drawer').setAttribute('aria-hidden','true');$('#item-modal').classList.remove('open');$('#item-modal').setAttribute('aria-hidden','true');$('#welcome-modal').classList.remove('open');$('#welcome-modal').setAttribute('aria-hidden','true');$('#bill-modal').classList.remove('open');$('#bill-modal').setAttribute('aria-hidden','true');$('#overlay').classList.remove('show');$('#overlay').hidden=true;state.layer=null;if(unlock)setBodyLock(false)}
function openItem(id){const product=state.catalog.products.find(p=>p.id===id);if(!product)return;state.item=product;state.qty=1;$('#item-modal-image').innerHTML=`<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">`;$('#item-modal-title').textContent=product.name;$('#item-modal-description').textContent=product.description;$('#item-modal-category').textContent=(state.catalog.categories.find(c=>c.id===product.category)?.label||'IL MENÙ').toUpperCase();$('#item-modal-price').textContent=BRL(product.priceCents);$('#item-note').value='';updateModalQty();openLayer('item')}
function updateModalQty(){$('#item-qty').textContent=state.qty;$('#item-add-price').textContent=BRL(state.item.priceCents*state.qty)}
function addItem(){if(!state.item)return;const p=state.item,note=$('#item-note').value.trim().slice(0,160);const match=state.cart.find(i=>i.productId===p.id&&i.note===note);if(match)match.quantity+=state.qty;else state.cart.push({lineId:crypto.randomUUID?.()||String(Date.now()+Math.random()),productId:p.id,name:p.name,image:p.image,priceCents:p.priceCents,quantity:state.qty,note});saveCart();renderCart();closeLayer();notify(`${p.name} adicionado ao seu pedido ilustrativo.`)}
function renderCart(){const count=quantityTotal();$('#cart-fab').hidden=!(count||state.context.table);$('#cart-fab-count').textContent=count;$('#cart-fab-price').textContent=BRL(cartSubtotal());$('#drawer-context').innerHTML=state.context.table?`<span>MESA <strong>${escapeHtml(state.context.table)}</strong></span><span>${state.guest?`PEDIDO DE <strong>${escapeHtml(state.guest.name.toUpperCase())}</strong>`:'AGUARDANDO IDENTIFICAÇÃO'}</span>`:'<span>EXPLORAÇÃO DO CARDÁPIO</span><strong>SEM MESA VINCULADA</strong>';const list=$('#cart-lines');list.innerHTML=state.cart.length?state.cart.map(line=>`<div class="cart-item" data-line="${escapeHtml(line.lineId)}"><img src="${escapeHtml(line.image)}" alt=""><div><h4>${escapeHtml(line.name)}</h4>${line.note?`<small>${escapeHtml(line.note)}</small>`:''}<div class="cart-item-controls"><button type="button" data-change="minus" aria-label="Diminuir quantidade">−</button><strong>${line.quantity}</strong><button type="button" data-change="plus" aria-label="Aumentar quantidade">+</button></div></div><div class="cart-item-side">${BRL(line.priceCents*line.quantity)}<br><button type="button" data-change="remove">REMOVER</button></div></div>`).join(''):'<div class="cart-empty"><span style="font-size:43px">✳</span><strong>Sua mesa espera por você.</strong>Explore o cardápio e adicione os pratos que despertarem sua vontade.</div>';list.querySelectorAll('[data-change]').forEach(b=>b.addEventListener('click',()=>{const entry=state.cart.find(i=>i.lineId===b.closest('[data-line]').dataset.line);if(!entry)return;const action=b.dataset.change;if(action==='remove'||(action==='minus'&&entry.quantity===1))state.cart=state.cart.filter(i=>i.lineId!==entry.lineId);else if(action==='plus')entry.quantity=Math.min(50,entry.quantity+1);else entry.quantity--;saveCart();renderCart()}));$('#cart-totals').innerHTML=`<div><span>Subtotal</span><strong>${BRL(cartSubtotal())}</strong></div>${state.fee?`<div><span>Serviço (${state.servicePercent}%)</span><strong>${BRL(serviceCharge())}</strong></div>`:''}<div class="grand-total"><span>Total ilustrativo</span><strong>${BRL(cartSubtotal()+serviceCharge())}</strong></div>`;$('#place-order').disabled=!state.cart.length;$('#place-order').style.opacity=state.cart.length?'1':'.5';$('#place-order').firstChild.textContent=state.context.mode==='live-table'?'ENVIAR PEDIDO ':state.context.table?'SIMULAR PEDIDO ':'TESTAR MODO MESA '}
async function sendDemoOrder(){
  if(!state.cart.length)return;
  if(!state.context.table){closeLayer();notify('Para pedir, escaneie o QR Code de uma mesa em atendimento.');return}
  if(!state.guest){closeLayer();openLayer('welcome');return}
  if(state.context.mode!=='live-table'){
    const record=simulateOrder({sessionId:state.context.sessionId,table:state.context.table,guest:state.guest,lines:state.cart.map(x=>({...x})),subtotalCents:cartSubtotal(),serviceChargeCents:serviceCharge(),totalCents:cartSubtotal()+serviceCharge()});
    state.cart=[];saveCart();renderCart();closeLayer();notify(`Simulação ${record.id}: nenhum pedido foi enviado ao restaurante.`);return;
  }
  const button=$('#place-order');button.disabled=true;
  const signature=JSON.stringify(state.cart.map(x=>[x.productId,x.quantity,x.note]));let pending;try{pending=JSON.parse(sessionStorage.getItem('fm:pending-order')||'null')}catch{}const requestId=pending?.signature===signature?pending.id:crypto.randomUUID();sessionStorage.setItem('fm:pending-order',JSON.stringify({signature,id:requestId}));
  try{
    const result=await backend.sendOrder(state.guest.guest_token,state.cart,state.fee,requestId);
    sessionStorage.removeItem('fm:pending-order');state.cart=[];saveCart();renderCart();closeLayer();notify(`Pedido registrado! Número ${String(result.id).slice(0,8).toUpperCase()}. Acompanhe com a equipe.`);
  }catch(err){notify('Não foi possível enviar: '+err.message)}finally{button.disabled=false}
}
async function showBill(){if(!state.guest?.guest_token){notify('Identifique-se na mesa para consultar a conta.');return}
  try{const data=await backend.bill(state.guest.guest_token);const guests=data.guests||[];
    $('#bill-lines').innerHTML=`<div class="bill-total"><span>Total da mesa</span><strong>${BRL(data.total_cents)}</strong></div>${guests.map(g=>`<div class="bill-person"><span>${escapeHtml(g.name)}</span><strong>${BRL(g.total_cents)}</strong><small>Consumo ${BRL(g.subtotal_cents)} · Serviço ${BRL(g.service_cents)}</small></div>`).join('')}<p class="bill-tip">O pagamento é registrado pelo funcionário. Valores de serviço são facultativos e discriminados separadamente.</p>`;
    openLayer('bill');
  }catch(err){notify('Conta indisponível: '+err.message)}
}
function initDining(){
  state.guest=getGuest(state.context);state.cart=getCart();
  const table=state.context.table;
  if(table){
    $('#table-chip').hidden=false;$('#table-chip-text').textContent=`MESA ${table}${state.guest?' · '+state.guest.name:''}`;
    $('#welcome-table-number').textContent=table;
    if(state.context.mode==='live-table'){
      $('#welcome-description').textContent='O QR Code já identificou sua mesa. Como podemos chamar você? Basta seu primeiro nome para começar a pedir.';
      $('#welcome-form').querySelector('button[type="submit"]').firstChild.textContent='ENTRAR NO CARDÁPIO ';
      $('#demo-mode-link').textContent='Conheça o painel para funcionários ↗';
      $('#demo-mode-link').href='./admin.html';
      if(state.guest?.guest_token){backend.bill(state.guest.guest_token).then(()=>{ $('#bill-button').hidden=false; }).catch(()=>{sessionStorage.removeItem(`fm-guest:${state.context.sessionId}`);state.guest=null;$('#bill-button').hidden=true;openLayer('welcome')})}
    }else{ $('#welcome-description').textContent='Este é um acesso de demonstração. Seus pedidos não serão enviados ao restaurante.'; }
    if(!state.guest)setTimeout(()=>openLayer('welcome'),550)
  }
  $('#welcome-form').addEventListener('submit',async e=>{
    e.preventDefault();const name=$('#guest-name').value.trim().split(/\s+/)[0];if(!name){notify('Digite seu primeiro nome.');return}
    const button=e.currentTarget.querySelector('button[type="submit"]');button.disabled=true;
    const originalText=button.firstChild.textContent;button.firstChild.textContent='PREPARANDO SUA MESA ';
    $('#welcome-error').hidden=true;
    try{
      if(state.context.mode==='live-table'){
        state.guest=await backend.joinTable(state.context.token,name);
        sessionStorage.setItem(`fm-guest:${state.context.sessionId}`,JSON.stringify(state.guest));
        $('#bill-button').hidden=false;
      }else{state.guest=saveGuest(state.context,name)}
      $('#table-chip-text').textContent=`MESA ${table} · ${state.guest.name}`;
      renderCart();closeLayer();notify(`Benvenuto, ${name}! Sua experiência está pronta.`)
    }catch(err){$('#welcome-error').textContent=err.message;$('#welcome-error').hidden=false;notify(err.message)}finally{button.firstChild.textContent=originalText;button.disabled=false}
  });
  $('#change-guest').addEventListener('click',()=>notify(`${state.guest?.name||'Visitante'} · Mesa ${table}. A identificação fica neste navegador durante esta visita.`));
  $('#bill-button').addEventListener('click',showBill);
  $('#bill-close').addEventListener('click',()=>closeLayer());
  renderCart();
}
function initInteractions(){$('#menu-search').addEventListener('input',e=>{state.query=e.target.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');renderMenu()});$('#item-close').addEventListener('click',()=>closeLayer());$('#item-minus').addEventListener('click',()=>{state.qty=Math.max(1,state.qty-1);updateModalQty()});$('#item-plus').addEventListener('click',()=>{state.qty=Math.min(30,state.qty+1);updateModalQty()});$('#item-add').addEventListener('click',addItem);$('#cart-fab').addEventListener('click',()=>{renderCart();openLayer('cart')});$('#cart-close').addEventListener('click',()=>closeLayer());$('#fee-toggle').addEventListener('change',e=>{state.fee=e.target.checked;renderCart()});$('#place-order').addEventListener('click',sendDemoOrder);$('#overlay').addEventListener('click',()=>{if(state.layer!=='welcome')closeLayer()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.layer&&state.layer!=='welcome')closeLayer()})}
function initReservation(){
  const form=$('#reservation-form'),date=form.elements.date;const today=new Date(),tzDate=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);date.min=tzDate;
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(!form.reportValidity())return;
    const f=new FormData(form),btn=form.querySelector('button[type="submit"]');btn.disabled=true;
    try{
      await backend.reserve({p_name:String(f.get('name')).trim(),p_phone:String(f.get('phone')).trim(),p_date:f.get('date'),p_time:f.get('time'),p_party:Number.parseInt(f.get('party'),10),p_occasion:String(f.get('occasion')||''),p_notes:String(f.get('notes')||'')});
      form.reset();notify('Solicitação registrada no painel do protótipo. Não é uma reserva oficial: aguarde confirmação do responsável pelo projeto.');
    }catch(err){notify('Não foi possível registrar: '+err.message)}finally{btn.disabled=false}
  });
}
async function init(){initNavigation();revealInit();initInteractions();initReservation();initDining();$('#year').textContent=new Date().getFullYear();try{state.catalog=await backend.menu();state.servicePercent=state.catalog.servicePercent;state.serviceEnabled=state.catalog.serviceEnabled;$('#fee-toggle').parentElement.querySelector('span').textContent=`Simular taxa de serviço de ${state.servicePercent}%`;$('#fee-toggle').disabled=!state.serviceEnabled;renderCategories();renderMenu()}catch(err){try{state.catalog=await loadCatalog();renderCategories();renderMenu();notify('Cardápio de demonstração: conexão com o servidor indisponível.')}catch{$('#menu-list').innerHTML='<div class="menu-empty">Não foi possível carregar o cardápio. Atualize a página.</div>'}}
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
init();
