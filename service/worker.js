import reactions from './reactions.js';
import home, { sitemap } from './home.js';

const html = body => new Response(body,{headers:{
  'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'
}});
const page = (heading,body) => html(`<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><title>Overtime for Esplay</title>
<style>body{background:#0b0b0b;color:#ddd;font:16px/1.6 system-ui;margin:8vh auto;padding:24px;max-width:680px}h1,h2{color:white;line-height:1.16}h1{font-size:38px;letter-spacing:-1.6px}h2{font-size:20px;margin-top:32px}a,b{color:#ff671e}code{user-select:all;word-break:break-all;background:#222;padding:12px;display:block}</style>
<style>html{min-height:100%;background:radial-gradient(ellipse at top right,#411b0c,transparent 58%),#090909}body{border:1px solid #34312f;border-radius:14px;padding:clamp(22px,6vw,54px);box-shadow:0 40px 90px #0005;background:linear-gradient(125deg,#191919,#111)}body>b{font-size:13px;font-weight:900;letter-spacing:1.6px}h1{font-size:clamp(31px,6vw,46px);margin:20px 0}p{color:#c1c1c1}body>p:last-child{padding-top:18px;border-top:1px solid #333;margin:36px 0 0;font-size:13px}a{font-weight:650;text-underline-offset:3px}body:before{content:'';display:block;width:52px;height:4px;background:#ff5b00;margin-bottom:24px;transform:skew(-22deg)}@media(max-width:780px){body{margin:16px}}</style>
<b>OVERTIME &nbsp; / &nbsp; ESPLAY</b><h1>${heading}</h1>${body}<p><a href="/privacy">Privacy</a> · <a href="https://github.com/HampusSE">HampusSE</a></p></html>`);
const privacy = `<p>Overtime for Esplay 1.1.0 · 27 December 2026</p>
<h2>Match data</h2><p>The extension requests public profiles and match results directly from Esplay. If you enable FACEIT ratings or Steam profile cards, a Steam ID is sent to FACEIT to find the corresponding public CS2 profile. Overtime does not receive your passwords or authentication cookies.</p>
<h2>On this device</h2><p>Preferences, the Esplay username used for encounters, panel sizes, local styles and recent GIF links stay in your browser. Removing the extension removes its local storage. This version does not sign you in to a separate account, publish styles or post messages.</p>
<h2>Optional images</h2><p>GIF previews load directly from their hosts, which receive normal web requests including your IP address. This site serves the bundled GIF choices and this policy. No analytics or advertising scripts are used.</p>
<p>For privacy questions or requests concerning an earlier preview, contact <a href="https://github.com/HampusSE">Hampus Seeberg</a>.</p>`;

export default {
  fetch(request) {
    const {pathname}=new URL(request.url);
    if (pathname === '/sitemap.xml' && ['GET', 'HEAD'].includes(request.method)) return sitemap(request.method);
    if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}});
    if(pathname==='/privacy')return page('Privacy policy',privacy);
    if(pathname==='/')return html(home);
    const gif=/^\/gif\/([0-7])\.gif$/.exec(pathname);
    if(!gif)return new Response(null,{status:404});
    const bytes=Uint8Array.from(atob(reactions[gif[1]]),c=>c.charCodeAt(0));
    return new Response(bytes,{headers:{
      'Content-Type':'image/gif',
      'Cache-Control':'public,max-age=604800,immutable',
      'X-Content-Type-Options':'nosniff'
    }});
  }
};
