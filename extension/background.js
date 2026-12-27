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
  throw Error('Unknown operation');
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  handle(msg,sender).then(value=>reply({value}),error=>reply({error:error.message}));
  return true;
});

// Remove the retired sign-in data on upgrade. Keep local preferences and the player name.
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.remove(['member','session','sessionExpiry','votes','community']);
  await chrome.storage.session.remove('pending');
});
