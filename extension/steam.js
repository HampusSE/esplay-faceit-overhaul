(() => {
  const {send,el} = Overtime;
  async function render() {
    document.getElementById('overtime-faceit')?.remove();
    if (!(await chrome.storage.local.get('steam')).steam) return;
    const id=location.pathname.match(/^\/profiles\/(7656\d{13})/)?.[1] ||
      document.querySelector('[data-steamid]')?.getAttribute('data-steamid') ||
      [...document.querySelectorAll('script:not([src])')].map(n=>n.textContent.match(/g_rgProfileData\s*=\s*\{[^;]*?"steamid"\s*:\s*"(7656\d{13})"/)?.[1]).find(Boolean);
    const slot=document.querySelector('.profile_rightcol, .profile_header_summary');
    if (!slot || !id) return;
    const f=await send({type:'faceit',id}).catch(()=>null);
    if(!f || document.getElementById('overtime-faceit'))return;
    const card=el('a');
    card.id='overtime-faceit';
    card.href='https://www.faceit.com/en/players/'+encodeURIComponent(f.nickname);
    card.style.cssText='display:grid;gap:6px;padding:14px;background:#101010;border-left:3px solid #f50;border-radius:4px;color:#ddd;margin:0 0 12px;font:14px/1.35 Arial,sans-serif;';
    const label=el('strong','','FACEIT   /   CS2');
    label.style.color='#ff681f';
    card.append(label,el('b','',f.nickname),el('span','',['Level '+f.level, f.elo+' Elo', f.region].filter(Boolean).join(' · ')));
    slot.prepend(card);
  }
  chrome.storage.onChanged.addListener(ch=>{if(ch.steam)render()});
  render();
})();
