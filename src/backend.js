import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
const SESSION_KEY='fm:staff-session-v1';
const enc = encodeURIComponent;
let session;
try { session=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null'); } catch { session=null; }

async function request(path, {method='GET',body,staff=false,headers={}, retry=true}={}) {
  if(staff && session?.expires_at && Date.now()>session.expires_at-60_000) await refresh();
  const authorization=staff && session?.access_token ? {'Authorization':`Bearer ${session.access_token}`} : {};
  const response=await fetch(SUPABASE_URL+path,{method,headers:{'apikey':SUPABASE_KEY,...authorization,'Content-Type':'application/json',...headers},body:body===undefined?undefined:JSON.stringify(body)});
  if(response.status===401 && staff && retry && session?.refresh_token) { await refresh(); return request(path,{method,body,staff,headers,retry:false}); }
  const raw=await response.text();let value;try{value=raw?JSON.parse(raw):null}catch{value=raw}
  if(!response.ok)throw new Error(value?.message||value?.msg||value?.error_description||value?.error||`Falha na comunicação (${response.status})`);
  return value;
}
function persistSession(data){session={...data,expires_at:Date.now()+data.expires_in*1000};sessionStorage.setItem(SESSION_KEY,JSON.stringify(session));return session}
async function refresh(){if(!session?.refresh_token)throw new Error('Entre novamente na sua conta.');const data=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}});return persistSession(data)}
export const backend={
  async signIn(email,password){return persistSession(await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}));},
  async signOut(){try{await request('/auth/v1/logout',{method:'POST',staff:true})}catch{}session=null;sessionStorage.removeItem(SESSION_KEY);},
  getSession(){return session},
  async me(){if(!session)return null;try{const res=await request('/rest/v1/staff_profiles?select=*&user_id=eq.'+enc(session.user.id),{staff:true});return res[0]||null}catch{return null}},
  async list(table,query='select=*'){return request('/rest/v1/'+table+'?'+query,{staff:true})},
  async publicList(table,query='select=*'){return request('/rest/v1/'+table+'?'+query)},
  async patch(table,match,body){return request('/rest/v1/'+table+'?'+match,{method:'PATCH',body,staff:true,headers:{Prefer:'return=representation'}})},
  async insert(table,body){return request('/rest/v1/'+table,{method:'POST',body,staff:true,headers:{Prefer:'return=representation'}})},
  async rpc(name,params={},staff=false){return request('/rest/v1/rpc/'+name,{method:'POST',body:params,staff})},
  async menu(){const [cats,products,settings]=await Promise.all([this.publicList('menu_categories','select=id,label,sort_order&active=eq.true&order=sort_order.asc'),this.publicList('menu_items','select=id,category,name,description,price_cents,image_url,featured&active=eq.true&order=sort_order.asc'),this.publicList('restaurant_settings','select=service_percent,service_enabled&id=eq.1')]);return {categories:[{id:'todos',label:'Todos'},{id:'destaques',label:'Da casa'},...cats.map(c=>({id:c.id,label:c.label}))],products:products.map(p=>({id:p.id,name:p.name,description:p.description,category:p.category,priceCents:p.price_cents,image:p.image_url,featured:p.featured,tags:[]})),servicePercent:settings[0]?.service_percent ?? 10,serviceEnabled:settings[0]?.service_enabled ?? true}},
  async joinTable(qr,pin,name){return this.rpc('join_table',{p_qr:qr,p_pin:pin,p_name:name})},
  async sendOrder(token,cart,service=true,requestId=crypto.randomUUID()){return this.rpc('place_guest_order',{p_token:token,p_request:requestId,p_lines:cart.map(x=>({productId:x.productId,quantity:x.quantity,note:x.note||''})),p_service:service})},
  async bill(token){return this.rpc('guest_table_summary',{p_token:token})},
  async reserve(fields){return this.rpc('request_reservation',fields)},
  realtime(onChange){
    let ws,heartbeat,closed=false,ref=1;
    const start=()=>{
      if(closed||!session?.access_token)return;
      try{
        const url=SUPABASE_URL.replace('https://','wss://')+'/realtime/v1/websocket?apikey='+enc(SUPABASE_KEY)+'&vsn=1.0.0';
        ws=new WebSocket(url);
        ws.onopen=()=>{
          ws.send(JSON.stringify({topic:'realtime:staff',event:'phx_join',payload:{config:{postgres_changes:[{event:'*',schema:'public',table:'orders'},{event:'*',schema:'public',table:'reservations'},{event:'*',schema:'public',table:'dining_sessions'},{event:'*',schema:'public',table:'menu_items'}]},access_token:session.access_token},ref:String(ref++)}));
          heartbeat=setInterval(()=>{if(ws.readyState===1)ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(ref++)}))},25000);
        };
        ws.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.event==='postgres_changes')onChange(m.payload)}catch{}};
        ws.onclose=()=>{clearInterval(heartbeat);if(!closed)setTimeout(start,6000)};
        ws.onerror=()=>ws.close();
      }catch{}
    };
    start();return ()=>{closed=true;clearInterval(heartbeat);ws?.close()};
  }
};
