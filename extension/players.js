(() => {
  const {el,send,defaults,translator} = Overtime;
  const {maps,summarize,encounters,percent} = MatchForm;
  const memo=new Map(), people=new Map(), tasks=[];
  const mapPanel=Symbol('map comparison');
  let running=0, settings, t, route, race=0, timeout, room, panel, selected, groups=[], mine='', matchCache=0;
  let vetoTimer, vetoStarted=0;
  const qs=(s,n=document)=>n?.querySelector(s);
  const all=(s,n=document)=>[...n.querySelectorAll(s)];
  const text=n=>n.textContent.trim();
  const key=name=>name.toLowerCase();
  function pump() {
    while(running<4 && tasks.length) {
      const job=tasks.shift();
      running++;
      job.fn().then(job.resolve,job.reject).finally(()=>{running--;setTimeout(pump,90)});
    }
  }
  function load(endpoint,data,ttl=180000) {
    const url='/api/'+endpoint+'?'+new URLSearchParams(data);
    if(memo.get(url)?.until>Date.now()) return memo.get(url).value;
    if(memo.size>420) memo.clear();
    const value=new Promise((resolve,reject)=>{
      tasks.push({resolve,reject,fn:async()=>{
        const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8500)});
        if (!res.ok) throw Error('HTTP '+res.status);
        return res.json();
      }});
      pump();
    }).catch(err=>{memo.delete(url);throw err});
    memo.set(url,{value,until:Date.now()+ttl});
    return value;
  }
  async function history(id,token) {
    const list=[];
    for (let i=0;i<3 && token===race;i++) {
      const query={id,limit:10,max_timestamp:0,flags:0,map_id:'null',size:0};
      if(list.length) query.offset=list.at(-1).id;
      const rows=await load('profile/matches/list',query);
      if(!Array.isArray(rows)) throw Error('No matches');
      list.push(...rows);
      if(rows.length<10)break;
    }
    return summarize(list);
  }
  function person(name) {
    const k=key(name);
    if(people.has(k))return people.get(k);
    const p={name,k,loading:true};
    people.set(k,p);
    const token=race;
    (async()=>{
      try {
        const profile=await load('profile/get',{username:name,game_id:1,steam:1});
        if (!profile.id || token!==race) throw Error();
        p.id=profile.id;
        if(settings.faceit && profile.steamid) {
          const id=String(BigInt(profile.steamid)+76561197960265728n);
          send({type:'faceit',id}).then(f=>{if(token===race && f) {p.face=f; redraw(p)}}).catch(()=>{});
        }
        const form=await history(profile.id,token);
        if(token!==race)return;
        Object.assign(p,form);
        if (settings.roles && form.n) load('stats/user/entry_success',{id:p.id,game_id:1}).then(v=>{
          if (token===race && v.opening_kills>=30 && v.opening_kills>1.2*v.opening_deaths){p.entry=true;redraw(p)}
        }).catch(()=>{});
      }catch{p.error=true}
      finally {if(token===race){p.loading=false;redraw(p)}}
    })();
    return p;
  }
  function tags(p) {
    if(!settings.roles || !p.n)return [];
    return [p.streak>=3 && p.history[0]!=='D' && t(p.history[0]==='W'?26:27),
      p.entry && t(25),p.best && maps[p.best]+' · '+t(24)].filter(Boolean);
  }
  function metrics(p) {
    return [['win','WR',p.win],['kills','AVG',p.kills],['kd','K/D',p.kd],['kr','K/R',p.kr]].filter(([opt])=>settings[opt]);
  }
  function record(p) {
    const me=people.get(mine);
    if(!settings.encounters || !me?.rows || !p.rows || p.k===mine)return [];
    return encounters(me.rows,p.rows);
  }
  function redraw(p) {
    for(const node of all('.hs-stat')) {
      if(node.dataset.player!==p.k && mine!==p.k)continue;
      const row=people.get(node.dataset.player);
      if(row) fill(node,row);
    }
    if(panel?.isConnected && !panel.matches(':focus-within') && (selected===p.k || selected===mapPanel || p.k===mine)) renderPanel();
  }
  function fill(node,p) {
    node.replaceChildren();
    node.title=p.name+' · '+t(29);
    node.setAttribute('aria-label',node.title);
    if(p.loading){node.append(el('span','','•••'));return}
    if(p.error){node.append(el('span','',t(41)));return}
    if(!p.n)node.append(el('span','',t(40)));
    else {
      for(const [,label,value] of metrics(p)) {
        const part=el('span','',label+' ');
        part.append(el('b','',value));
        node.append(part);
      }
      if(settings.streak && p.streak>1)node.append(el('strong',p.history[0],p.history[0]+p.streak));
    }
    if(settings.faceit && p.face)node.append(el('strong','hs-f','F'+p.face.level+' · '+p.face.elo));
    const common=record(p);
    if(common.length)node.append(el('span','hs-met','↔ '+common.length));
    const roles=tags(p);
    if(roles.length)node.append(el('span','hs-tag',roles[0]));
    if(!node.childNodes.length) node.append(el('span','',t(29)));
    node.title=[p.name,t(20)+' '+(p.n||0),...roles,p.face?.nickname].filter(Boolean).join(' · ');
  }
  function attach(box,p,compact=false) {
    let node=qs(':scope > .hs-stat',box);
    if(node?.dataset.player===p.k)return;
    node?.remove();
    box.classList.add('hs-anchor');
    if(compact)box.classList.add('hs-compact');
    node=el('button','hs-stat');node.type='button';node.dataset.player=p.k;node.dataset.foUi='';
    node.onclick=e=>{
      e.stopPropagation();e.preventDefault();
      if(p.error) {people.delete(p.k);node.remove();schedule();return}
      open(p.k,node);
    };
    fill(node,p);
    box.append(node);
  }
  function closePanel() {panel?.remove();panel=null;selected=''}
  function open(id,anchor) {
    if(panel && id===selected) {closePanel();return}
    closePanel();
    selected=id;
    panel=el('section','hs-panel');
    panel.dataset.foUi='';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-label',id===mapPanel?t(9):people.get(id).name);
    const close=el('button','hs-x','×');close.type='button';close.title=t(37);
    close.onclick=()=>{closePanel();anchor.focus({preventScroll:true})};
    const handle=el('div','hs-handle','OVERTIME  /  '+(id===mapPanel?t(9):t(2)));
    handle.onpointerdown=e=>{
      const r=panel.getBoundingClientRect();
      handle.setPointerCapture(e.pointerId);
      handle.onpointermove=ev=>{
        if(!panel || !handle.hasPointerCapture(ev.pointerId))return;
        panel.style.left=Math.max(0,Math.min(innerWidth-r.width,r.left+ev.clientX-e.clientX))+'px';
        panel.style.top=Math.max(0,Math.min(innerHeight-65,r.top+ev.clientY-e.clientY))+'px';
      };
    };
    panel.append(close,handle,el('div','hs-body'));
    document.body.append(panel);
    const kind=id===mapPanel?'mapSize':'playerSize';
    const size=settings[kind];
    const rect=anchor.getBoundingClientRect();
    panel.style.width=(size?.[0]||410)+'px';
    panel.style.height=(size?.[1]||(id===mapPanel?660:450))+'px';
    const left=anchor.closest('#fo-sidebar')?anchor.closest('#fo-sidebar').getBoundingClientRect().right+10:rect.left;
    panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-12,left))+'px';
    panel.style.top=Math.max(8,Math.min(innerHeight-panel.offsetHeight-14,rect.bottom+8))+'px';
    panel.onpointerup=()=>{
      if(!panel)return;
      const size=[panel.offsetWidth,panel.offsetHeight];
      settings[kind]=size;
      chrome.storage.local.set({[kind]:size});
    };
    renderPanel();
  }
  function renderPanel() {
    const body=qs('.hs-body',panel);
    if(!body)return;
    body.replaceChildren();
    if(selected===mapPanel) {radar(body);return}
    const p=people.get(selected);
    if(!p)return;
    const h=el('h3','',p.name);
    body.append(h);
    if(p.face && settings.faceit) {
      const f=el('a','hs-profile','FACEIT  '+p.face.nickname+'  ·  LVL '+p.face.level+'  ·  '+p.face.elo+' Elo ↗');
      f.href='https://www.faceit.com/en/players/'+encodeURIComponent(p.face.nickname);
      f.target='_blank';f.rel='noopener noreferrer';
      body.append(f);
    }
    if(!p.n){body.append(el('p','',t(40)));return}
    const grid=el('div','hs-metrics');
    for(const [,label,value] of metrics(p)) {
      const tile=el('div','',label);tile.append(el('b','',value));grid.append(tile);
    }
    body.append(grid,el('div','hs-tags',tags(p).join('  ·  ')),el('h4','',t(20)+' '+p.n));
    const games=el('div','hs-games');
    p.rows.forEach((m,i)=>{
      const game=el('a',p.history[i],p.history[i]);
      game.title=(maps[m.map_id]||'#'+m.map_id)+' · '+m.score_1+'–'+m.score_2;
      game.href='/m/'+encodeURIComponent(m.id);
      games.append(game);
    });
    body.append(games);
    if(settings.encounters && mine!==p.k){
      body.append(el('h4','',t(10)));
      const matches=record(p);
      if(!mine)body.append(el('p','',t(54)+' → '+t(18)));
      else if(!matches.length)body.append(el('p','',t(28)+' · '+t(20)+' 30'));
      else {
        for(const same of [true,false]){
          const list=matches.filter(m=>m.same===same);
          if(!list.length)continue;
          body.append(el('p','',(same?t(22):t(23))+' · '+list.length+'   '+['W','L','D'].map(v=>v+list.filter(m=>m.result===v).length).join(' / ')));
        }
        for(const m of matches.slice(0,5)){
          const game=el('a','hs-row', (m.same?t(22):t(23))+' · '+(maps[m.map_id]||m.map_id));
          game.href='/m/'+encodeURIComponent(m.id);
          game.append(el('b',m.result,m.result+'  '+m.score_1+'–'+m.score_2+' ↗'));
          body.append(game);
        }
      }
    }
    if(settings.maps){
      body.append(el('h4','',t(9)));
      for(const [id,m] of Object.entries(p.byMap)){
        const line=el('div','hs-row',maps[id]||'#'+id);
        line.append(el('b','',Math.round(m.w*100/m.n)+'%  ·  '+m.n));
        body.append(line);
      }
    }
  }
  function radar(body) {
    const teams=groups.map(names=>names.map(k=>people.get(k)).filter(p=>p?.n));
    if(teams.length<2){body.append(el('p','',t(56)));return}
    const ids=room?.map_pool?.length?room.map_pool:[1,2,3,4,5,6,7,9,102];
    const banned=new Set(room?.map_bans?.map(x=>Number(x.map_id??x))||[]);
    const stats=teams.map(team=>ids.map(id=>percent(team,id)));
    const legend=el('div','hs-row');
    teams.forEach((team,i)=>legend.append(el('b','side'+i,t(19)+' '+(i?'B':'A')+' · '+team.length+'/'+groups[i].length)));
    body.append(legend);
    const canvas=el('canvas');
    canvas.width=740;canvas.height=440;canvas.style.width='100%';
    body.append(canvas);
    const ctx=canvas.getContext('2d');ctx.scale(2,2);
    function point(i,r){const a=Math.PI*2*i/ids.length;return [185+Math.sin(a)*r,110-Math.cos(a)*r]}
    function poly(data,col,fill) {
      ctx.beginPath();data.forEach((v,i)=>ctx.lineTo(...point(i,v*.79)));ctx.closePath();
      ctx.strokeStyle=col;ctx.lineWidth=fill?1.8:1;ctx.stroke();
      if(fill){ctx.fillStyle=fill;ctx.fill()}
    }
    [25,50,75,100].forEach(r=>poly(ids.map(()=>r),'#353535'));
    ids.forEach((id,i)=>{
      ctx.beginPath();ctx.moveTo(185,110);ctx.lineTo(...point(i,79));ctx.stroke();
      ctx.fillStyle=banned.has(id)?'#777':'#ddd';ctx.font='600 11px Arial';ctx.textAlign='center';
      ctx.fillText(maps[id]||'#'+id,...point(i,98));
    });
    stats.forEach((side,i)=>poly(side.map(s=>s.value??0),i?'#ff7130':'#59baff',i?'#ff66202c':'#59baff2c'));
    ids.forEach((id,i)=>{
      const line=el('div','hs-row'+(banned.has(id)?' hs-banned':''));
      for(let j=0;j<2;j++){
        const s=stats[j][i];
        line.append(el('b','side'+j,s.n?s.value+'%  ('+s.n+')':'—'));
        if(!j)line.append(el('span','',maps[id]||'#'+id));
      }
      body.append(line);
    });
    body.append(el('p','',t(20)+' 30 · WR % ('+t(21)+')'));
  }
  function reset() {
    clearTimeout(vetoTimer);vetoStarted=0;
    race++;closePanel();people.clear();groups=[];room=null;matchCache=0;
    all('.hs-stat,#hs-radar').forEach(n=>n.remove());
    all('.hs-anchor').forEach(n=>n.classList.remove('hs-anchor','hs-compact'));
  }
  function schedule(){if(!timeout)timeout=setTimeout(scan,200)}
  function scan() {
    timeout=0;
    if(route!==location.pathname) {reset();route=location.pathname}
    const m=/^\/(m|g)\/([\w-]+)/.exec(route);
    const main=qs('.root-outlet');
    if(document.hidden || !m || !main || !settings || (!settings.form && (!settings.maps || m[1]!=='m')) || (m[1]==='g'&&!settings.gathers) || route.endsWith('/replay'))return;
    if(settings.encounters && settings.name){mine=key(settings.name);person(settings.name)}
    const current=race;
    if(m[1]==='m' && matchCache<Date.now()) {
      matchCache=Date.now()+300000;
      load('match/get',{id:m[2]},4500).then(match=>{
        if(current!==race || !match.users)return;
        room=match;
        groups=[1,2].map(team=>match.users.filter(p=>p.team===team).map(p=>key(p.username)));
        if(!match.map_id && !match.completed && settings.maps){
          vetoStarted ||= Date.now();
          if(Date.now()-vetoStarted<600000){
            const delay=selected===mapPanel?5000:12000;
            matchCache=Date.now()+delay;
            clearTimeout(vetoTimer);
            vetoTimer=setTimeout(schedule,delay+20);
          }
        }
        schedule();
        if(selected===mapPanel)renderPanel();
      }).catch(()=>{if(current===race)matchCache=Date.now()+30000});
    }
    const names=new Set(groups.flat());
    const live=new Set();
    for(const a of settings.form?all('a[href^="/u/"]',main):[]) {
      if(!text(a) || a.closest('.hs-panel,.hs-stat'))continue;
      let name;
      try{name=decodeURIComponent(a.pathname.split('/')[2])}catch{continue}
      if(!name || key(text(a))!==key(name))continue;
      const row=a.closest('.contents');
      const slot=a.closest('[class*="h-[46px]"],[class*="h-[52px]"],[class*="h-[56px]"]');
      const cell=a.closest('.group.bg-cover,.group.bg-center');
      const holder=row && Array.from(row.children).find(c=>c.contains(a));
      const target=slot || cell || holder;
      if(!target || !qs('a[href^="/u/"] .bg-cover',target) || target.closest('footer, [role=dialog]'))continue;
      if (m[1]==='m' && names.size && !names.has(key(name)))continue;
      if (all('a[href^="/u/"]',target).length>4)continue;
      live.add(target);
      attach(target,person(name),m[1]==='g');
    }
    for(const box of all('.hs-anchor',main))if(!live.has(box)){
      qs('.hs-stat',box)?.remove();box.classList.remove('hs-anchor','hs-compact');
    }
    if(settings.maps && m[1]==='m' && groups.length===2){
      for(const u of room.users.filter(p=>[1,2].includes(p.team)))person(u.username);
      const sidebar=qs('#fo-sidebar .fo-play');
      const scoreboard=!sidebar && qs('.flex.items-stretch:has(>div>.grid.tabular-nums>.contents>.group.bg-cover)',main);
      const mount=sidebar || scoreboard?.parentElement || document.body;
      const radar=qs('#hs-radar')||el('button','hs-mapbtn','◈   '+t(9));
      if(radar.parentElement!==mount || (scoreboard && radar.nextElementSibling!==scoreboard)){
        radar.id='hs-radar';radar.dataset.foUi='';radar.type='button';
        radar.classList.toggle('hs-inline',!!scoreboard);
        radar.onclick=()=>open(mapPanel,radar);
        if(scoreboard)scoreboard.before(radar);else mount.append(radar);
      }
    }
  }
  const watch=new MutationObserver(records=>{
    if(records.some(r=>!r.target.closest?.('[data-fo-ui]')))schedule();
  });
  async function init(){
    settings=await chrome.storage.local.get({...defaults,siteLanguage:'en',mapSize:null,playerSize:null});
    t=translator(settings.lang==='auto'?settings.siteLanguage:settings.lang);mine='';
    reset();schedule();
  }
  watch.observe(document,{subtree:true,childList:true});
  chrome.storage.onChanged.addListener(ch=>{if(Object.keys(ch).some(k=>k in defaults || k==='siteLanguage'))init()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanel()});
  window.addEventListener('resize',()=>{
    if(!panel?.isConnected)return;
    const rect=panel.getBoundingClientRect();
    panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,rect.left))+'px';
    panel.style.top=Math.max(8,Math.min(innerHeight-panel.offsetHeight-8,rect.top))+'px';
  });
  document.addEventListener('visibilitychange',schedule);
  window.navigation?.addEventListener('navigatesuccess',schedule);
  init();
})();


