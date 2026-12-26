importScripts('common.js');
const {origin} = Overtime;
const memo = new Map();
async function request(url, options={}) {
  const response = await fetch(url,{...options, credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
  const data = await response.json();
  if (!response.ok) throw Object.assign(Error(data.error || 'Request failed'),{status:response.status});
  return data;
}
async function cached(key,load) {
  const hit = memo.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  if (memo.size>350) memo.clear();
  const value = load().catch(e=>{ memo.delete(key);throw e; });
  memo.set(key,{value,expires:Date.now()+300000});
  return value;
}
async function handle(msg,sender) {
  if (sender.id !== chrome.runtime.id) throw Error('Unknown source');
  if (msg.type==='faceit' && /^7656\d{13}$/.test(msg.id)) {
    return cached(msg.id,async()=>{
      const results=await request('https://www.faceit.com/api/users/v1/users?game=cs2&gameId='+msg.id);
      const p=results.payload?.find(x=>x.games?.cs2?.game_id===msg.id);
      if(!p) return null;
      const game=p.games.cs2;
      const level=Number(game.skill_level),elo=Number(game.faceit_elo);
      if(!p.nickname || !Number.isInteger(level) || level<1 || level>10 || !Number.isFinite(elo) || elo<=0)return null;
      return {nickname:p.nickname,level,elo,region:game.region};
    });
  }
  if (msg.type==='styles') return cached('styles',()=>request(origin+'/styles'));
  if(msg.type==='connect' && sender.url?.split('?')[0]===origin+'/verified' && sender.frameId===0){
    const {pending}=await chrome.storage.session.get('pending');
    if(!pending || pending.expires<Date.now() || pending.challenge!==msg.challenge ||
       !/^[a-f0-9-]{36}$/.test(msg.ticket))throw Error('Start verification in Overtime.');
    const {key,name}=await request(origin+'/connect',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ticket:msg.ticket,proof:pending.proof})});
    if(!name || !/^[a-f0-9-]{72}$/.test(key))throw Error('Please verify again.');
    await chrome.storage.local.set({member:name,name,session:key,sessionExpiry:Date.now()+2592000000,votes:[]});
    await chrome.storage.session.remove('pending');
    return {name};
  }
  if (!sender.url?.startsWith(chrome.runtime.getURL(''))) throw Error('Open the extension settings.');
  if(msg.type==='verify'){
    const proof=crypto.randomUUID()+crypto.randomUUID();
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(proof));
    const challenge=[...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
    await chrome.storage.session.set({pending:{challenge,proof,expires:Date.now()+600000}});
    await chrome.tabs.create({url:origin+'/login?'+new URLSearchParams({player:msg.name,challenge})});
    return true;
  }
  if (msg.type==='read' && /^\/(board|replies\/\d+)$/.test(msg.route)) return request(origin+msg.route);
  if (msg.type==='write' && ['/me','/remove','/style','/vote','/idea','/reply'].includes(msg.route)) {
    const token=(await chrome.storage.local.get('session')).session;
    if(!token || !/^[a-f0-9-]{72}$/.test(token)) throw Error('Connect Steam first.');
    let data;
    try {
      data=await request(origin+msg.route,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(msg.body||{})});
    } catch (err) {
      if(err.status===401 && (await chrome.storage.local.get('session')).session===token){
        await chrome.storage.local.remove(['member','session','sessionExpiry','votes']);
      }
      throw err;
    }
    if (msg.route==='/style'||msg.route==='/remove') memo.delete('styles');
    return data;
  }
  throw Error('Unknown operation');
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  handle(msg,sender).then(value=>reply({value}),error=>reply({error:error.message}));
  return true;
});
