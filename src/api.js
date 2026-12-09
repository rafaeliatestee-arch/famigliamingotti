/**
 * Limite de integração com o backend.
 * Fase 1: catálogo JSON local e simulação de pedidos neste navegador.
 * Fase 2: substituir estas funções por Edge Functions/API autenticada,
 * mantendo IDs/contratos e validação de mesa exclusivamente no servidor.
 */
const DEMO_KEY = 'famiglia-demo-orders-v1';

export async function loadCatalog() {
  const res = await fetch('./data-menu.json', {cache:'no-cache'});
  if (!res.ok) throw new Error('Não foi possível carregar o cardápio.');
  return res.json();
}

export function identifyDiningContext(params) {
  const mesa = params.get('mesa') || '';
  const token = params.get('token') || '';
  const cleanTable = /^\d{1,3}$/.test(mesa)?mesa.padStart(2,'0'):null;
  if(cleanTable && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token))
    return {mode:'live-table', table:cleanTable, token,sessionId:`qr:${token}`,editable:true};
  const demo=cleanTable && token===`demo-m${cleanTable}`;
  return demo?{mode:'demo-table',table:cleanTable,token,sessionId:`session-demo-${mesa}`,editable:true}
    : {mode:'browse',table:null,token:null,sessionId:null,editable:false};
}

export function getGuest(context) {
  if (!context.token) return null;
  try {
    const saved=JSON.parse(sessionStorage.getItem(`fm-guest:${context.sessionId}`)||'null');
    return saved?.name ? saved : null;
  } catch { return null; }
}

export function saveGuest(context,name) {
  if (!context.sessionId) throw new Error('Mesa não identificada');
  const guest={id:`guest-${crypto.randomUUID?.()||Date.now()}`,name:name.trim().slice(0,30), sessionId:context.sessionId};
  sessionStorage.setItem(`fm-guest:${context.sessionId}`,JSON.stringify(guest));
  return guest;
}

export function getLocalOrders() {
  try{return JSON.parse(localStorage.getItem(DEMO_KEY)||'[]');}catch{return [];}
}

export function simulateOrder(order) {
  // Fase de protótipo: NUNCA envia ao restaurante nem cobra pagamentos.
  const record={...order,id:`DEMO-${Date.now().toString(36).toUpperCase()}`,createdAt:new Date().toISOString(),status:'apenas-simulacao',mock:true};
  localStorage.setItem(DEMO_KEY,JSON.stringify([record,...getLocalOrders()].slice(0,20)));
  return record;
}

export const futureApiContracts = Object.freeze({
  listPublicMenu:'GET /api/menu',
  getActiveDiningSession:'POST /api/table-sessions/resolve (QR token + prova de sessão vigente)',
  joinDiningSession:'POST /api/table-sessions/:sessionId/guests',
  createOrder:'POST /api/table-sessions/:sessionId/orders (idempotency-key)',
  getMyOrders:'GET /api/table-sessions/:sessionId/guests/:guestId/orders',
  requestReservation:'POST /api/reservations',
  callWaiter:'POST /api/table-sessions/:sessionId/service-requests',
  getBill:'GET /api/table-sessions/:sessionId/bill',
  requestBillSplit:'POST /api/table-sessions/:sessionId/bill/split'
});
