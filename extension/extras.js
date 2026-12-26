(() => {
  const {origin,el,send,defaults,translator}=Overtime;
  const version=chrome.runtime.getManifest().version;
  const qs=(s,n=document)=>n?.querySelector(s);
  const all=(s,n=document)=>[...n.querySelectorAll(s)];
  const saved=new Set(),styles=new Map();
  let prefs,t,language,timer,picker,detected='',lastMenu='',styleGeneration=0;
  const changed=(node,name,value)=>{if(node && node.dataset[name]!==value)node.dataset[name]=value};
  const getLang=()=>{
    const title=qs('.root-topbar a[href="/tournaments"]')?.textContent.toLowerCase().trim()||'';
    const rank=qs('.root-topbar a[href="/ranking"]')?.textContent.toLowerCase().trim()||'';
    if(title.includes('turnau'))return 'fi';
    if(title.includes('turneringer'))return /nyheder|klip\b/.test(qs('.root-topbar').textContent.toLowerCase())?'da':'no';
    if(title.includes('turneringar')||rank==='rankning')return 'sv';
    return title?'en':'';
  };
  function validGif(href) {
    try {
      const u=new URL(href);
      return u.protocol==='https:' && !u.username && !u.password && !u.port && href.length<=400 &&
        (u.origin===origin && /^\/gif\/[0-7]\.gif$/.test(u.pathname) ||
        /^(media\d*\.giphy\.com|i\.giphy\.com|media\d*\.tenor\.com|i\.imgur\.com)$/.test(u.hostname) && /\.gif$/i.test(u.pathname));
    }catch{return false}
  }
  function preview(url){
    const pic=el('img','hs-gif-inline');
    pic.alt='GIF';pic.loading='lazy';pic.referrerPolicy='no-referrer';
    pic.onerror=()=>{pic.hidden=true};
    pic.src=url;
    return pic;
  }
  function dismiss(){picker?.remove();picker=null}
  function gifMenu(input,button) {
    dismiss();
    const box=picker=el('div','hs-panel hs-gif');
    box.dataset.foUi='';
    const close=el('button','hs-x','×');close.onclick=dismiss;
    const rect=button.getBoundingClientRect();
    box.style.left=Math.max(8,Math.min(innerWidth-358,rect.right-330))+'px';
    box.style.top=Math.max(8,rect.top-330)+'px';
    const form=el('form'), field=el('input'),submit=el('button','',t(36));
    field.placeholder='https://media.giphy.com/…/giphy.gif';
    field.type='url';field.required=true;field.maxLength=400;
    form.append(field,submit);
    const gallery=el('div','hs-gallery');
    box.append(close,el('b','',t(35)),form,el('p','','GIPHY · Tenor · Imgur  /  .gif'),gallery);
    const insert=url=>{
      const next=[input.value.trim(),url].filter(Boolean).join(' ');
      if(input.maxLength>0 && next.length>input.maxLength){
        field.setCustomValidity(String(next.length)+' / '+input.maxLength);field.reportValidity();return;
      }
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,next);
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.focus();dismiss();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const url=field.value.trim();
      if(!validGif(url)){field.setCustomValidity('GIPHY / Tenor / Imgur · .gif');field.reportValidity();return}
      chrome.storage.local.set({gifLinks:[url,...prefs.gifLinks.filter(u=>u!==url)].slice(0,8)});
      insert(url);
    };
    field.oninput=()=>field.setCustomValidity('');
    for(const url of [...prefs.gifLinks,...Array.from({length:8},(_,i)=>origin+'/gif/'+i+'.gif')].filter(validGif)){
      const choice=el('button');
      choice.type='button';choice.append(preview(url));
      choice.onclick=()=>insert(url);gallery.append(choice);
    }
    document.body.append(box);
  }
  function chats(){
    for(const input of all('form textarea[placeholder],textarea.min-h-9[placeholder]')){
      const wrap=input.parentElement;
      if(!input.matches('.min-h-9') && !qs('button[aria-label]',wrap))continue;
      if(!qs(':scope > button.absolute',wrap) && !wrap.closest('form.flex.bg-gray-850'))continue;
      if(qs('.hs-gif-add',wrap))continue;
      const btn=el('button','hs-gif-add','GIF');
      btn.type='button';btn.title=t(35);btn.dataset.foUi='';
      btn.onclick=e=>{e.preventDefault();e.stopPropagation();gifMenu(input,btn)};
      input.classList.add('hs-compose');
      wrap.append(btn);
    }
    for(const a of all('a[href*=".gif"]')){
      if(!validGif(a.href)||a.closest('[data-fo-ui]')||qs('img:not(.hs-gif-inline)',a))continue;
      const old=qs('.hs-gif-inline',a);
      if(old?.src===a.href)continue;
      old?.remove();a.append(preview(a.href));
    }
  }
  function decorate(){
    for (const n of saved) {
      if(!n.isConnected){saved.delete(n);continue}
      const name=n.dataset.hsOwner;
      if(!styles.has(name) || n.matches('a,h1') && n.textContent.trim().toLowerCase()!==name)clearStyle(n);
    }
    if(!styles.size)return;
    for(const n of all('a[href^="/u/"], .root-outlet h1, [class*="chat"] [data-username]')){
      const name=n.textContent.trim().toLowerCase();
      const style=styles.get(name);
      if(!style) continue;
      changed(n,'hsEffect',style.effect);changed(n,'hsOwner',name);saved.add(n);
      const cover=n.matches('h1') && location.pathname.startsWith('/u/') ?
        qs('.root-outlet>.isolate>.pointer-events-none.absolute:has(>img)') :
        n.closest('.hs-anchor,.group.bg-center,.group.bg-cover') || n.closest('.flex.items-center.gap-x-1\\.5');
      if(!cover)continue;
      if(n.matches('h1'))cover.classList.add('hs-cover');
      changed(cover,'hsBanner',style.banner);changed(cover,'hsOwner',name);saved.add(cover);
    }
  }
  function clearStyle(n){
    delete n.dataset.hsEffect;delete n.dataset.hsOwner;delete n.dataset.hsBanner;
    n.classList.remove('hs-cover');saved.delete(n);
  }
  async function loadStyles(){
    const generation=++styleGeneration;
    styles.clear();saved.forEach(clearStyle);
    if(!prefs.cosmetics)return;
    if(prefs.community) {
      const list=await send({type:'styles'}).catch(()=>[]);
      if(generation!==styleGeneration)return;
      for(const row of list)styles.set(row.name.toLowerCase(),row);
    }
    if(prefs.name)styles.set(prefs.name.toLowerCase(),{banner:prefs.banner,effect:prefs.effect});
    decorate();
  }
  function notices(){
    const bell=qs('.root-topbar .relative.inline-flex.shrink-0>button[aria-label][aria-haspopup],.root-topbar .relative.inline-flex.shrink-0>button[aria-label][data-state]');
    if(!bell)return;
    if(!prefs.notices || prefs.seen===version){
      bell.classList.remove('hs-bell');qs('.hs-changes')?.remove();return;
    }
    bell.classList.add('hs-bell');
    const pop=qs('[role="dialog"][class*="w-[416px]"],[data-radix-popper-content-wrapper] [class*="w-[416px]"]');
    if(!pop || bell.dataset.state!=='open'||qs('.hs-changes',pop))return;
    const note=el('div','hs-changes');
    note.append(el('b','','Overtime · '+version),el('p','',[t(1),t(2),t(9),t(10),t(12)].join(' · ')));
    const close=el('button','',t(37));close.onclick=()=>chrome.storage.local.set({seen:version});
    note.append(close);pop.prepend(note);
  }
  function refresh(){
    timer=0;if(!prefs)return;
    const lang=getLang();
    if(lang && lang!==detected){
      detected=lang;
      if(prefs.siteLanguage!==lang)chrome.storage.local.set({siteLanguage:lang});
    }
    language=prefs.lang==='auto'?(lang||prefs.siteLanguage):prefs.lang;
    t=translator(language);
    // The current player's menu contains a direct link to their own public profile.
    const own=qs('[role="menu"] a[href^="/u/"], [role="menuitem"][href^="/u/"]');
    if(own && !prefs.name && !lastMenu){
      try{lastMenu=decodeURIComponent(own.pathname.split('/')[2])}catch{}
      if(lastMenu)chrome.storage.local.set({name:lastMenu});
    }
    if(prefs.gifs) chats();
    if(prefs.cosmetics)decorate();
    notices();
  }
  function schedule(){if(!timer)timer=setTimeout(refresh,240)}
  function apply(){
    const h=document.documentElement;
    if(/^#[\da-f]{6}$/i.test(prefs.accent)) {
      h.style.setProperty('--hs-accent',prefs.accent);h.dataset.hsAccent='';
    }else{h.style.removeProperty('--hs-accent');delete h.dataset.hsAccent}
    if(!prefs.gifs) {
      dismiss();
      all('.hs-gif-add,.hs-gif-inline').forEach(n=>n.remove());
      all('.hs-compose').forEach(n=>n.classList.remove('hs-compose'));
    }
    loadStyles();schedule();
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
  document.addEventListener('pointerdown',e=>{if(picker && !picker.contains(e.target) && !e.target.closest('.hs-gif-add'))dismiss()});
  new MutationObserver(schedule).observe(document,{childList:true,subtree:true});
  chrome.storage.onChanged.addListener(ch=>{
    if(!prefs)return;
    let update=false;
    for(const k of Object.keys(prefs)) if(ch[k]){prefs[k]=ch[k].newValue??defaults[k];update=true}
    if(update)apply();
  });
  chrome.storage.local.get({...defaults,siteLanguage:'en',seen:''}).then(data=>{prefs=data;apply()});
})();

