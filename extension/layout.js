// Esplay • FACEIT Overhaul. The site owns navigation, data, forms and game actions.
(() => {
  'use strict';
  const html = document.documentElement;
  const face = new FontFace('FOInter','url("'+chrome.runtime.getURL('assets/inter.woff2')+'")',{weight:'100 900',display:'swap'});
  document.fonts.add(face);
  face.load().catch(()=>document.fonts.delete(face));
  const wide = matchMedia('(min-width: 1040px)');
  const $ = (selector, root = document) => root?.querySelector(selector);
  const all = (selector, root = document) => [...(root?.querySelectorAll(selector) || [])];
  const clean = node => node?.textContent.trim() || '';
  const setText = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
  const path = () => location.pathname.replace(/\/+$/, '') || '/';
  const create = (tag, cls, label) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (label) node.textContent = label;
    return node;
  };
  const svgPaths = {
    matchmaking:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M2 12h5m10 0h5M12 2v5m0 10v5M10 12h4',
    ladders:'M6 3v18M18 3v18M6 6h12M6 12h12M6 18h12',
    tournaments:'M6 3h12v5a6 6 0 0 1-12 0V3m6 11v6M7 21h10M6 5H2v1q0 6 6 6m10-7h4v1q0 6-6 6',
    '#gathers':'M2 20v-1a6 6 0 0 1 12 0v1M8 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8m8 5h6m-3-3v6',
    jump:'M3 5h18M3 12h10M3 19h8m5-4 4 4-4 4m-3-4h7',
    friends:'M2 19v-2a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M16 4a3.5 3.5 0 0 1 0 6.5M18 13a4 4 0 0 1 4 4v2',
    ranking:'M3 3v17h18M6 14l5-6 4 4 6-7',
    levels:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6M9 12h6M12 9v6',
    medals:'M8 11 3 2h6l4 7m0-4 2-3h6l-5 9M18 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-6-2v4',
    drops:'m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
    news:'M5 19V4h16v15a2 2 0 0 1-2 2H5c-2 0-3-1-3-3v-8M9 9h8M9 13h8M9 17h4',
    clips:'M3 5h18v14H3zM10 9l5 3-5 3z',
    shop:'M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4',
    spaces:'M2 19v-2a4 4 0 0 1 8 0v2H2zm12 0v-2a4 4 0 0 1 8 0v2h-8zM8 10V7a4 4 0 0 1 8 0v3H8z',
    events:'M8 6q-6 6 0 12M5 3q-9 9 0 18M16 6q6 6 0 12m3-15q9 9 0 18M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
    chevron:'m9 6 6 6-6 6', close:'M5 5l14 14M5 19 19 5',
    shield:'m12 2 9 4-1 8q-2 5-8 8-6-3-8-8L3 6zM9 12l2 2 4-4'
  };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const line = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('class','fo-icon');
    line.setAttribute('d',svgPaths[name]);
    svg.append(line);
    return svg;
  }

  let enabled = false, nav, home, main, header, social, events, toolbar, drawerClose;
  let labels = new Map(), route = '', navKey = '', dashboardKey = '', drawer = '', pending = '';
  let timer = 0, swedish = false, socialTrigger;
  const local = (sv,en) => swedish ? sv : en;
  const observer = new MutationObserver(records => {
    if (records.some(r => !r.target.parentElement?.closest('[data-fo-ui]') &&
        !r.target.closest?.('[data-fo-ui]'))) schedule();
  });
  const marked = new Set();
  function mark(node, name) {
    if (!node) return;
    if (node.dataset.foRole !== name) node.dataset.foRole = name;
    marked.add(node);
  }
  function own(node) { node.dataset.foUi = ''; return node; }
  function clearHome() {
    home?.remove();
    home = null;
    dashboardKey = '';
    for (const n of marked) if (['hero','feed','gathers','stories'].includes(n.dataset.foRole)) {
      delete n.dataset.foRole;
      marked.delete(n);
    }
  }
  function closeLayout() {
    $('#fo-jump')?.remove();
    clearHome();
    nav?.remove();
    drawerClose?.remove();
    nav = drawerClose = null;
    navKey = drawer = pending = '';
    for (const n of marked) delete n.dataset.foRole;
    marked.clear();
    for (const attr of ['foShell','foDrawer','foAuth','foPage']) delete html.dataset[attr];
  }
  function toggleDrawer(next, button) {
    drawer = next === drawer ? '' : next;
    if (button) socialTrigger = button;
    html.dataset.foDrawer = drawer;
    for (const btn of all('[data-drawer]',nav)) btn.setAttribute('aria-expanded',String(btn.dataset.drawer === drawer));
    if (drawer) {
      drawerClose.setAttribute('aria-label',local('Stäng','Close'));
      drawerClose.focus({preventScroll:true});
    }
  }
  function dismiss() {
    if (!drawer) return;
    toggleDrawer('');
    socialTrigger?.focus({preventScroll:true});
  }
  document.addEventListener('keydown', e => {
    if (nav && e.key==='Escape' && e.target.closest?.('[data-fo-role=search]')){
      e.preventDefault();
      e.target.blur();
      requestAnimationFrame(()=> $('[data-fo-role=search] button')?.focus({preventScroll:true}));
      return;
    }
    if (drawer && e.key === 'Escape' && !$('[role="dialog"],[role="menu"]')) dismiss();
  });
  document.addEventListener('focusin', e=>{
    if(drawer && e.target.matches('[data-fo-role=search] input'))toggleDrawer('');
  });
  document.addEventListener('pointerdown', e => {
    if (!drawer || nav.contains(e.target) || drawerClose.contains(e.target) ||
        (drawer === 'friends' ? social : events)?.contains(e.target)) return;
    if (e.target.closest('.root-outlet,.root-topbar')) toggleDrawer('');
  },true);

  function nativeLink(target) {
    return all('a[href]',header).find(a => a.pathname === target);
  }
  function link(target, cls, label) {
    const a = create('a', cls, label);
    a.href = target;
    a.addEventListener('click', e => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
      const to = a.pathname;
      const dest = nativeLink(to);
      const gathers = a.hash === '#gathers';
      if (!dest && !gathers) return;
      if (gathers && path() !== '/' && !dest) return;
      e.preventDefault();
      if (drawer) toggleDrawer('');
      pending = gathers ? 'gathers' : '';
      if (path() !== to || (!gathers && (location.hash || location.search))) dest?.click();
      else if (!gathers) main?.parentElement?.scrollTo(0,0);
      schedule();
    });
    return a;
  }
  function row(target, name, subtitle) {
    const item = link(target,'fo-item');
    const key = target.slice(1);
    if (svgPaths[key]) item.append(icon(key));
    const text = create('span','fo-label',name || labels.get(target));
    if (subtitle) text.append(create('small','',subtitle));
    item.append(text);
    return item;
  }
  function drawerButton(name,title) {
    const btn = create('button','fo-item fo-trigger');
    btn.type = 'button';
    btn.dataset.drawer = name;
    btn.setAttribute('aria-expanded','false');
    btn.append(icon(name),create('span','fo-label',title),icon('chevron'));
    btn.onclick = () => toggleDrawer(name,btn);
    return btn;
  }
  function quickJump(){
    if(!nav || $('#fo-jump') || $('dialog[open],[role=dialog],[role=menu],[data-fo-role=search] input'))return;
    dismiss();
    const modal=own(create('dialog'));
    modal.id='fo-jump';
    const prompt=local('Gå till','Jump to');
    modal.setAttribute('aria-label',prompt);
    const top=create('div');
    const input=create('input');
    input.type='search';input.autocomplete='off';
    input.placeholder=local('Sök bland sidor','Search pages');
    input.setAttribute('aria-label',prompt);
    const close=create('button','','Esc');
    close.type='button';close.onclick=()=>modal.close();
    top.append(icon('jump'),input,close);
    const list=create('nav');
    list.setAttribute('aria-label',prompt);
    const targets=all('a.fo-item',nav).map(a=>[a.getAttribute('href'),$('.fo-label',a).firstChild.textContent]);
    targets.unshift(['/',local('Startsida','Home')]);
    function filter(){
      list.replaceChildren();
      const query=input.value.toLowerCase().trim();
      for(const [to,name] of targets){
        if(!(name+' '+to).toLowerCase().includes(query))continue;
        const item=row(to,name);
        item.append(icon('chevron'));
        item.addEventListener('click',()=>modal.close());
        list.append(item);
      }
      if(!list.children.length)list.append(create('p','',local('Ingen sida hittades','No matching pages')));
    }
    input.oninput=filter;
    modal.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Enter' && e.target===input){
        e.preventDefault();$('a',list)?.click();return;
      }
      if(!['ArrowDown','ArrowUp'].includes(e.key))return;
      const options=[input,...all('a',list)];
      const current=options.indexOf(e.target);
      if(current<0)return;
      e.preventDefault();
      options[(current+(e.key==='ArrowDown'?1:-1)+options.length)%options.length].focus();
    };
    modal.onclick=e=>{if(e.target===modal)modal.close()};
    modal.onclose=()=>modal.remove();
    modal.append(top,list);
    document.body.append(modal);
    filter();modal.showModal();input.focus();
  }
  document.addEventListener('keydown',e=>{
    if(!nav || e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.shiftKey ||
       !e.altKey || e.code!=='KeyJ' || e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    quickJump();
    if($('#fo-jump'))e.preventDefault();
  });
  function sidebar() {
    const links = all('a[href]',header).filter(a => a.origin === location.origin && clean(a));
    labels = new Map(links.map(a => [a.pathname,clean(a)]));
    swedish = labels.get('/tournaments')?.toLowerCase() === 'turneringar';
    const key = JSON.stringify([[...labels],!!social,!!events]);
    if (nav?.isConnected && navKey === key) return;
    navKey = key;
    nav?.remove();
    nav = own(create('aside'));
    nav.id = 'fo-sidebar';
    const list = create('nav','fo-nav');
    list.setAttribute('aria-label','Esplay');
    if (social) list.append(drawerButton('friends',local('Vänner','Friends')));
    const play = create('section','fo-play');
    const heading = link('/','fo-title',local('SPELA','PLAY'));
    heading.append(create('small','', 'CS2'));
    play.append(heading);
    const add = (zone, to, sub) => { if (labels.has(to)) zone.append(row(to,'',sub)); };
    add(play,'/matchmaking','Prime');
    add(play,'/ladders');
    add(play,'/tournaments');
    play.append(row('/#gathers','Gathers'));
    list.append(play);
    const stats = create('section','fo-group');
    add(stats,'/ranking');
    add(stats,'/levels');
    list.append(stats);
    const extras = create('section','fo-extras');
    for (const page of ['/medals','/drops','/news','/clips']) add(extras,page);
    const known = new Set(['/','/premium', ...all('a',list).map(a => a.pathname),'/shop','/spaces',...all('a',extras).map(a=>a.pathname)]);
    for (const page of labels.keys()) if (!known.has(page)) add(extras,page);
    list.append(extras);
    const lower = create('section','fo-lower');
    if (events) lower.append(drawerButton('events',local('Event & streams','Events & streams')));
    add(lower,'/spaces');
    add(lower,'/shop');
    list.append(lower);
    nav.append(list);
    const jump=create('button','fo-credit');
    jump.type='button';jump.setAttribute('aria-keyshortcuts','Alt+J');
    jump.append(icon('jump'),create('b','',local('Gå till','Jump to')),create('kbd','','Alt J'));
    jump.onclick=quickJump;
    nav.append(jump);
    document.body.append(nav);
    if (!drawerClose) {
      drawerClose = own(create('button'));
      drawerClose.id = 'fo-close';
      drawerClose.append(icon('close'));
      drawerClose.onclick = dismiss;
      document.body.append(drawerClose);
    }
    toggleDrawer('');
  }
  function activeLink() {
    const current = path();
    for (const a of all('.fo-item[href]',nav)) {
      const match = a.hash ? current.startsWith('/g/') :
        current === a.pathname || current.startsWith(a.pathname+'/') ||
        (a.pathname === '/tournaments' && current.includes('/tournament/')) ||
        (a.pathname === '/ladders' && current.includes('/ladder/')) ||
        (a.pathname === '/matchmaking' && current.startsWith('/m/'));
      if (match) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
  }

  function buildDashboard(hero) {
    home = own(create('section'));
    home.id = 'fo-home';
    home.setAttribute('aria-label',local('Spela','Play'));
    const left = create('div','fo-games');
    const info = create('div','fo-info');
    const cards = create('div','fo-cards');
    for (const [to,asset] of [['/matchmaking','queue'],['/ladders','ladder'],['/tournaments','cup']]) {
      const card = link(to,'fo-card');
      const art = create('div','fo-art');
      const img = create('img');
      img.alt = '';
      img.src = chrome.runtime.getURL('assets/'+asset+'.svg');
      art.append(img);
      const caption=create('span','',labels.get(to) || to.slice(1));
      caption.append(icon('chevron'));
      card.append(art,caption);
      cards.append(card);
    }
    left.append(info,cards);
    const right = create('div','fo-ranks');
    const header = create('div','fo-rank-head');
    const view = link('/ranking','',local('Visa alla','View all'));
    view.append(icon('chevron'));
    header.append(create('strong','',labels.get('/ranking') || 'Rank'),view);
    right.append(header,create('div','fo-month'),create('div','fo-scores'));
    home.append(left,right);
    hero.after(home);
  }
  function updateRanks(feed) {
    // Use the site's current monthly results, including the metric and localized column names.
    const board = all('table',feed).find(t => t.tHead?.rows[0]?.cells.length === 2 && $('a[href^="/u/"]',t));
    const rows = [...(board?.tBodies[0]?.rows || [])].slice(0,5);
    const head = board?.tHead.rows[0];
    const title = $('h3',board?.parentElement);
    const results = rows.map(r => {
      const player = all('a[href^="/u/"]',r).find(a=>clean(a));
      const avatar = $('a[href^="/u/"] > .bg-cover', r);
      return player && [player.getAttribute('href'),clean(player),clean(r.cells[1]),avatar?.style.backgroundImage];
    }).filter(Boolean);
    const key = JSON.stringify([results,clean(head),clean(title?.parentElement)]);
    if (key === dashboardKey) return;
    dashboardKey = key;
    const scores = $('.fo-scores',home);
    scores.replaceChildren();
    setText($('.fo-month',home),[clean(title),clean(title?.nextElementSibling)].filter(Boolean).join(' · '));
    if (!results.length) {
      const list = create('div','fo-shortcuts');
      for (const page of ['/ranking','/levels','/medals','/drops']) if (labels.has(page)) list.append(row(page));
      scores.append(list);
      return;
    }
    const headings = create('div','fo-score fo-score-labels');
    headings.append(create('span','','#'),create('span','',clean(head.cells[0])),create('span','',clean(head.cells[1])));
    scores.append(headings);
    results.forEach(([url,name,value,bg], index) => {
      const player = create('a','fo-score');
      player.href = url;
      const label = create('span','fo-player');
      const pic = create('i');
      if (bg) pic.style.backgroundImage = bg;
      label.append(pic,create('b','',name));
      player.append(create('span','',String(index+1)),label,create('span','',value));
      player.onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        const orig = all('a[href^="/u/"]',board).find(a => a.getAttribute('href') === url && clean(a));
        if (orig?.isConnected) { e.preventDefault(); orig.click(); }
      };
      scores.append(player);
    });
  }
  function dashboard() {
    const hero = $(':scope > div:has(> video):has(h1)',main);
    const feed = $(':scope > div[class*="max-w-"]:has(a[href])',main);
    if (!hero || !feed) { clearHome(); return; }
    mark(hero,'hero');
    mark(feed,'feed');
    const stories = $('a[href^="/news/"]',feed)?.parentElement;
    if (stories?.classList.contains('grid')) mark(stories,'stories');
    const gather = all('h3',feed).find(n=>/^gathers?$/i.test(clean(n)))?.closest('.border') ||
      $('a[href^="/g/"]',feed)?.closest('table')?.parentElement?.parentElement;
    for (const n of marked) if(n.dataset.foRole==='gathers' && n!==gather){
      delete n.dataset.foRole;
      marked.delete(n);
    }
    mark(gather,'gathers');
    if (!home?.isConnected) { dashboardKey=''; buildDashboard(hero); }
    const info = $('.fo-info',home);
    const stats = all('h2 ~ .my-1 > div',hero);
    if (!info.childElementCount) {
      for (let i=0;i<2;i++) {
        const pill = create('span');
        pill.append(create('small'),create('b'));
        info.append(pill);
      }
    }
    const rank = all('.backdrop-blur-md .font-teko.truncate',hero);
    for (let i=0;i<2;i++) {
      const stat = rank[i] || stats[i];
      const caption = rank[i]?.previousElementSibling || rank[i]?.parentElement?.previousElementSibling?.firstElementChild;
      const title = rank[i] ? clean(caption) : clean($('span',stat)).replace(/:$/,'');
      const number = rank[i] ? clean(stat) : clean(stat).replace(clean($('span',stat)),'').trim();
      const pill = info.children[i];
      pill.hidden = !number;
      setText(pill.firstChild,title);
      setText(pill.lastChild,number);
    }
    updateRanks(feed);
    if (pending === 'gathers' && gather) {
      pending = '';
      gather.scrollIntoView({block:'start'});
    }
  }
  function detectPage() {
    const p = path();
    if (p === '/') return 'home';
    if (p.includes('/tournament/')) return 'tournament';
    if (p.includes('/ladder/')) return 'ladder';
    return ({u:'profile',m:'match',g:'gather',s:'space'})[p.split('/')[1]] || p.split('/')[1];
  }
  function refresh() {
    timer = 0;
    if (!enabled || !document.body) return;
    for (const n of marked) if (!n.isConnected) marked.delete(n);
    const next = $('.root-outlet');
    const bar = $('.root-topbar');
    const nextRoute = detectPage();
    if (route !== location.pathname || main !== next || bar !== header) {
      $('#fo-jump')?.remove();
      if (drawer) toggleDrawer('');
      clearHome();
      main = next;
      header = bar;
      route = location.pathname;
    }
    if (html.dataset.foPage !== nextRoute) html.dataset.foPage = nextRoute;
    if (!wide.matches || !main || !nativeLink('/matchmaking') || !nativeLink('/tournaments')) {
      if (nav) closeLayout();
      return;
    }
    const content = main.closest('.root-content');
    toolbar = $(':scope > div > .grow-0',header);
    if (!content || !toolbar) { if (nav) closeLayout(); return; }
    social = $(':scope > div.w-64.border-l', content);
    events = $(':scope > div.border-r:has(a)',content);
    mark(social,'friends');
    mark(events,'events');
    mark(toolbar,'toolbar');
    mark($('.transition-all:has(> button), .transition-all:has(input)',toolbar),'search');
    mark($(':scope > [class*="3A35FB" i],:scope > :is(div,button,a):has(.tradeit-logo-only),:scope > a[href="/premium"] + :is(div,button,a):has(img):not(:has(a))',toolbar),'promo');
    mark($(':scope > .flex:has(> div a[href^="/u/"])',toolbar),'party');
    const signed = !$('.button-steam',toolbar);
    const avatar = toolbar.lastElementChild;
    if (signed && avatar?.matches('button,[aria-haspopup="menu"],[data-state]')) mark(avatar,'account');
    if (social) {
      mark($(':scope > .border-b[class*="py-1.5"]',social),'ac');
      mark($(':scope > .border-2, :scope > [class*="border-theme-400"]:not(.border-b)',social),'status');
    }
    html.dataset.foAuth = signed ? 'yes' : 'no';
    sidebar();
    activeLink();
    html.dataset.foShell = '';
    if (nextRoute === 'home') dashboard();
    if (nextRoute === 'matchmaking') {
      const deck = $('div[style*="overflow-anchor"]:has(.text-5xl)',main);
      if (deck) {
        mark(deck.parentElement.parentElement,'arena');
        mark(deck,'deck');
        mark($('.relative:has(> [style*="clip-path"])',deck),'slots');
        mark($('.grid:has([role="switch"])',deck),'settings');
      }
    }
  }
  function schedule() {
    if (enabled && !timer) timer = setTimeout(refresh,50);
  }
  function apply(on) {
    enabled = on;
    observer.disconnect();
    clearTimeout(timer);
    timer = 0;
    if (!on) {
      closeLayout();
      delete html.dataset.fo;
      return;
    }
    html.dataset.fo = '';
    observer.observe(document,{subtree:true,childList:true,characterData:true});
    refresh();
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.enabled) apply(changes.enabled.newValue !== false);
  });
  wide.addEventListener('change',schedule);
  window.addEventListener('pageshow',schedule);
  window.addEventListener('popstate',schedule);
  window.navigation?.addEventListener('navigatesuccess',schedule);
  chrome.storage.local.get({enabled:true}).then(state=>apply(state.enabled));
})();
