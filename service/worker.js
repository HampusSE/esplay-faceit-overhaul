// Only opt-in community features reach this Worker. No analytics, game data or chat.
import reactions from './reactions.js';
const steam = 'https://steamcommunity.com/openid/login';
const ns = 'http://specs.openid.net/auth/2.0';
const select = ns + '/identifier_select';
const json = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const error = (text,status=400) => json({error:text},status);
const page = (heading,body) => new Response(`<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><title>Overtime for Esplay</title>
<style>body{background:#0b0b0b;color:#ddd;font:16px/1.6 system-ui;margin:8vh auto;padding:24px;max-width:680px}h1,h2{color:white;line-height:1.16}h1{font-size:38px;letter-spacing:-1.6px}h2{font-size:20px;margin-top:32px}a,b{color:#ff671e}code{user-select:all;word-break:break-all;background:#222;padding:12px;display:block}</style>
<style>html{min-height:100%;background:radial-gradient(ellipse at top right,#411b0c,transparent 58%),#090909}body{border:1px solid #34312f;border-radius:14px;padding:clamp(22px,6vw,54px);box-shadow:0 40px 90px #0005;background:linear-gradient(125deg,#191919,#111)}body>b{font-size:13px;font-weight:900;letter-spacing:1.6px}h1{font-size:clamp(31px,6vw,46px);margin:20px 0}p{color:#c1c1c1}body>p:last-child{padding-top:18px;border-top:1px solid #333;margin:36px 0 0;font-size:13px}a{font-weight:650;text-underline-offset:3px}body:before{content:'';display:block;width:52px;height:4px;background:#ff5b00;margin-bottom:24px;transform:skew(-22deg)}@media(max-width:780px){body{margin:16px}}</style>
<b>OVERTIME &nbsp; / &nbsp; ESPLAY</b><h1>${heading}</h1>${body}<p><a href="/privacy">Privacy</a> · <a href="https://github.com/HampusSE">HampusSE</a></p></html>`,{headers:{
  'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'
}});
const privacy = `<p>Last updated 26 December 2026. Overtime for Esplay is an independent browser extension by HampusSE.</p>
<h2>Game information</h2><p>When you use player tools, the extension reads the current Esplay room, public player names, Steam IDs and match results. It requests public profiles and match history from Esplay. For enabled FACEIT features it requests the matching public CS2 profile from FACEIT by Steam ID. On Steam, only player profile pages are supported. These requests go directly to the respective platform, which receives normal network details including your IP address. Match statistics are calculated in the browser. They are not sent to Overtime.</p>
<h2>Preferences and chat</h2><p>Preferences, your chosen Esplay name, recent GIF links and panel sizes stay in your browser. The chat tool recognizes supported GIF links locally. Loading images contacts the image host. A link you insert is only sent when you send the message on Esplay. Overtime does not receive messages or passwords.</p>
<h2>Optional community features</h2><p>Viewing shared styles downloads the public style list. To publish styles, post or vote, you can verify your Esplay name with Steam OpenID. Our service receives the Steam identifier, checks it against your Esplay profile and stores the Esplay ID and name, a hash of the access key and an expiry time. It does not store the Steam password or Steam ID. Keys last 30 days. Browser storage holds your key until you disconnect or remove the extension.</p>
<p>Published styles, suggestions and comments are public under your Esplay name. Votes are associated with your account and displayed as totals. We store these records on Cloudflare D1 in the EU until you remove them or the service closes. Use the community settings to unpublish a style or delete your account, posts and votes. Removing the extension alone does not remove shared content. Access may be renewed by verifying again.</p>
<h2>Service operation</h2><p>Cloudflare processes service requests and limited operational diagnostics. We do not sell user data, use it for advertising or share it outside the services needed for these features. This use complies with the Chrome Web Store User Data Policy, including its Limited Use requirements.</p>
<p>For support or removal requests, contact <a href="https://github.com/HampusSE">HampusSE on GitHub</a>.</p>`;
const hash = async value => {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
};
async function login(url,db) {
  const q = url.searchParams, name = q.get('player'), challenge=q.get('challenge');
  if(!/^[a-f0-9]{64}$/.test(challenge)) return page('Verification failed','Open Community in Overtime and choose Verify with Steam.');
  if (!name || !/^[\p{L}\p{N}_. -]{1,40}$/u.test(name)) return page('Check your name','Enter your Esplay username in Overtime and try again.');
  const callback = new URL('/verified',url.origin);
  callback.searchParams.set('player',name);
  callback.searchParams.set('challenge',challenge);
  if (url.pathname === '/login') {
    const params = new URLSearchParams({'openid.ns':ns,'openid.mode':'checkid_setup','openid.identity':select,'openid.claimed_id':select,'openid.realm':url.origin+'/','openid.return_to':callback.href});
    return Response.redirect(steam+'?'+params,302);
  }
  const fail = () => page('Verification failed','Check your Esplay username and linked Steam account, then retry from Overtime.');
  const oid = key => q.get('openid.'+key);
  const identity = oid('claimed_id') || '';
  const id = /^https?:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(identity)?.[1];
  const signed = oid('signed')?.split(',') || [];
  const nonce = oid('response_nonce') || '';
  const issued = Date.parse(nonce.slice(0,20));
  if (!id || oid('identity')!==identity || oid('mode')!=='id_res' || oid('op_endpoint')!==steam ||
    oid('return_to')!==callback.href || oid('ns')!==ns || !Number.isFinite(issued) || Math.abs(Date.now()-issued)>300000 ||
    !['op_endpoint','return_to','response_nonce','assoc_handle','claimed_id','identity'].every(k=>signed.includes(k))) return fail();
  const check = new URLSearchParams([...q].filter(([key])=>key.startsWith('openid.')));
  check.set('openid.mode','check_authentication');
  const verified = await fetch(steam,{method:'POST',body:check,redirect:'error'});
  if (!verified.ok || !/^is_valid:true\s*$/m.test(await verified.text())) return fail();
  const profile = await fetch('https://esplay.com/api/profile/get?steam=1&game_id=1&username='+encodeURIComponent(name));
  if (!profile.ok) return fail();
  const player = await profile.json();
  if (!player.steamid || String(BigInt(player.steamid)+76561197960265728n)!==id || !Number.isSafeInteger(player.id)) return fail();
  const ticket = crypto.randomUUID();
  const used = await db.prepare('INSERT OR IGNORE INTO nonces(nonce,created) VALUES (?,unixepoch())').bind(await hash(nonce)).run();
  if (!used.meta.changes) return fail();
  await db.batch([
    db.prepare('DELETE FROM nonces WHERE created<unixepoch()-600'),
    db.prepare('DELETE FROM grants WHERE expires<=unixepoch()'),
    db.prepare('INSERT INTO grants(ticket,challenge,player,name,expires) VALUES (?,?,?,?,unixepoch()+120)').bind(await hash(ticket),challenge,player.id,player.username)
  ]);
  return page('Steam verified','<p id="pair" data-ticket="'+ticket+'" data-challenge="'+challenge+'">Connecting Overtime in this browser… If this page stays open without a confirmation, restart verification from the extension.</p>');
}
async function connect(request,db) {
  if(!request.headers.get('content-type')?.startsWith('application/json') || Number(request.headers.get('content-length'))>512)return error('Invalid request');
  const data=await request.json().catch(()=>null);
  if(!/^[a-f0-9-]{36}$/.test(data?.ticket) || !/^[a-f0-9-]{72}$/.test(data?.proof))return error('Invalid connection',400);
  const grant=await db.prepare('DELETE FROM grants WHERE ticket=? AND challenge=? AND expires>unixepoch() RETURNING player,name').bind(await hash(data.ticket),await hash(data.proof)).first();
  if(!grant)return error('This verification has expired. Open Overtime and try again.',401);
  const key=crypto.randomUUID()+crypto.randomUUID();
  await db.prepare('INSERT INTO members(id,name,auth,expires) VALUES (?,?,?,unixepoch()+2592000) ON CONFLICT(id) DO UPDATE SET auth=excluded.auth,expires=excluded.expires,name=excluded.name').bind(grant.player,grant.name,await hash(key)).run();
  return json({name:grant.name,key});
}
export default {
  async fetch(request,{DB:db}) {
    try {
      const url = new URL(request.url), path = url.pathname;
      if (request.method==='GET') {
        const gif = /^\/gif\/([0-7])\.gif$/.exec(path);
        if (gif) {
          const bytes = Uint8Array.from(atob(reactions[gif[1]]),c=>c.charCodeAt(0));
          return new Response(bytes,{headers:{'Content-Type':'image/gif','Cache-Control':'public,max-age=604800,immutable','X-Content-Type-Options':'nosniff'}});
        }
        if (path==='/privacy') return page('Privacy policy',privacy);
        if (path==='/') return page('Overtime for Esplay','<p>Check recent form, compare the map pool and see who you’ve played with before. Use the FACEIT-inspired desktop layout or keep Esplay’s original interface.</p><h2>Get started</h2><p>With Overtime installed, visit <a href="https://esplay.com/">Esplay</a>. Open the orange clock in your toolbar to choose a layout. In a match, click a player’s stat strip to see their recent results. Open Map comparison for both teams’ win rates and sample sizes.</p><h2>Make it yours</h2><p>Choose an accent and a banner under Style. Your choices stay local until you publish them. Only public contributions require verifying your linked account on Steam.</p><p>An independent project by HampusSE. Not affiliated with Esplay, FACEIT or Valve.</p>');
        if (path==='/login'||path==='/verified') return await login(url,db);
        if (path==='/styles') {
          const data = await db.prepare('SELECT name,banner,effect FROM members WHERE banner IS NOT NULL LIMIT 5000').all();
          return Response.json(data.results,{headers:{'Cache-Control':'public,max-age=60'}});
        }
        if (path==='/board') {
          const data = await db.prepare('SELECT i.id,m.name,i.message,i.created,(SELECT COUNT(*) FROM votes WHERE idea=i.id) votes,(SELECT COUNT(*) FROM replies WHERE idea=i.id) comments FROM ideas i JOIN members m ON m.id=i.owner ORDER BY i.id DESC LIMIT 50').all();
          return json(data.results);
        }
        if (/^\/replies\/\d+$/.test(path)) {
          return json((await db.prepare('SELECT r.id,m.name,r.message FROM replies r JOIN members m ON m.id=r.owner WHERE r.idea=? ORDER BY r.id DESC LIMIT 50').bind(Number(path.split('/')[2])).all()).results.reverse());
        }
      }
      if(request.method==='POST' && path==='/connect')return await connect(request,db);
      if (request.method!=='POST' || !['/me','/style','/remove','/idea','/reply','/vote'].includes(path)) return error('Unknown route',404);
      const token = request.headers.get('authorization') || '';
      if (!/^Bearer [a-f0-9-]{72}$/.test(token)) return error('Connect Steam first.',401);
      const user = await db.prepare('SELECT id,name,banner,effect,posted FROM members WHERE auth=? AND expires>unixepoch()').bind(await hash(token.slice(7))).first();
      if (!user) return error('Verify again to continue.',401);
      if (path==='/me') {
        const votes=await db.prepare('SELECT idea FROM votes WHERE owner=? AND idea IN (SELECT id FROM ideas ORDER BY id DESC LIMIT 50)').bind(user.id).all();
        return json({name:user.name,banner:user.banner,effect:user.effect,votes:votes.results.map(v=>v.idea)});
      }
      if (path==='/remove') {
        await db.prepare('DELETE FROM members WHERE id=?').bind(user.id).run();
        return json({ok:true});
      }
      const length = Number(request.headers.get('content-length'));
      if (!length || length>2200 || !request.headers.get('content-type')?.startsWith('application/json')) return error('Invalid request');
      const body = await request.json().catch(()=>null);
      if (!body) return error('Invalid request');
      if (path==='/style') {
        if (!['none','ember','ice','aurora','carbon'].includes(body.banner) || !['none','glow','prism','gold'].includes(body.effect)) return error('Choose a preset');
        await db.prepare('UPDATE members SET banner=?,effect=? WHERE id=?').bind(body.publish?body.banner:null,body.publish?body.effect:null,user.id).run();
        return json({ok:true});
      }
      if (path!=='/idea' && (!Number.isSafeInteger(body.idea) || !await db.prepare('SELECT 1 FROM ideas WHERE id=?').bind(body.idea).first())) return error('Idea unavailable');
      if (path==='/vote') {
        const sql = body.vote ? 'INSERT OR IGNORE INTO votes(idea,owner) VALUES(?,?)' : 'DELETE FROM votes WHERE idea=? AND owner=?';
        await db.prepare(sql).bind(body.idea,user.id).run();
        return json({ok:true});
      }
      const text = typeof body.message==='string' && body.message.trim();
      if (!text || text.length>320 || /https?:|www\.|[\x00-\x08]/i.test(text)) return error('Use plain text up to 320 characters, without links.');
      const allowed = await db.prepare('UPDATE members SET posted=unixepoch() WHERE id=? AND posted<unixepoch()-15').bind(user.id).run();
      if (!allowed.meta.changes) return error('Wait 15 seconds between posts.',429);
      const insert = path==='/idea' ? db.prepare('INSERT INTO ideas(owner,message,created) VALUES(?,?,unixepoch())').bind(user.id,text)
        : db.prepare('INSERT INTO replies(owner,message,idea,created) VALUES(?,?,?,unixepoch())').bind(user.id,text,body.idea);
      await insert.run();
      return json({ok:true});
    } catch { return error('Service unavailable. Try again later.',503); }
  }
};
