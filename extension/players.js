(() => {
  const {el,send,defaults,translator} = Overtime;
  const {maps,summarize,encounters,comparison,formChange} = MatchForm;
  const memo=new Map(), people=new Map(), tasks=[];
  const mapPanel=Symbol('map comparison');
  let running=0, settings, t, route, race=0, timeout, room, panel, selected, groups=[], mine='', matchCache=0;
  let vetoTimer, vetoStarted=0, windowSize=30, opener, lang;
  const label=k=>Overtime.label(lang,k);
  const squad=()=>groups.map(names=>names.map(name=>people.get(name)||{name,rows:[],loading:true})
    .map(p=>p.rows?p:{...p,rows:[]}));
  const homeSide=i=>mine && groups[i].includes(mine);
  const teamLabel=i=>homeSide(i)?label('yourTeam'):t(19)+' '+(i?'B':'A');
  const rate=s=>s.played?Math.round(s.wins*100/s.played)+'%':'–';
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
    const current=route?.split('/')[2];
    return summarize(list.filter(m=>String(m?.id)!==current));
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
        if(settings.faceit && /^\d{1,10}$/.test(profile.steamid)) {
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
  function record(p,limit=30) {
    const me=people.get(mine);
    if(!settings.encounters || !me?.rows || !p.rows || p.k===mine)return [];
    return encounters(me.rows.slice(0,limit),p.rows.slice(0,limit));
  }
  function retry(row) {
    if(!row?.error || !people.get(row.k)?.error)return;
    people.delete(row.k);
    redraw(person(row.name));
  }
  function retryButton(text,rows) {
    const button=el('button','hs-retry',text);
    button.type='button';
    button.onclick=()=>rows.forEach(retry);
    return button;
  }
  function redraw(p) {
    for(const node of all('.hs-stat')) {
      if(node.dataset.player!==p.k && mine!==p.k)continue;
      const row=people.get(node.dataset.player);
      if(row) fill(node,row);
    }
    updateStrip();
    if(panel?.isConnected && (selected===p.k || selected===mapPanel || p.k===mine)) renderPanel();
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
      const current=people.get(node.dataset.player);
      if(current?.error)retry(current);
      else if(current)open(current.k,node);
    };
    fill(node,p);
    box.append(node);
  }
  function closePanel(restore=false) {
    panel?.remove();panel=null;selected='';
    if(restore && opener?.isConnected)opener.focus({preventScroll:true});
    opener=null;
  }
  function open(id,anchor) {
    if(panel && id===selected) {closePanel();return}
    closePanel();
    selected=id;opener=anchor;windowSize=30;
    panel=el('section','hs-panel');
    panel.dataset.foUi='';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-label',id===mapPanel?t(9):people.get(id).name);
    const close=el('button','hs-x','×');close.type='button';close.title=t(37);
    close.setAttribute('aria-label',t(37));close.onclick=()=>closePanel(true);
    const handle=el('div','hs-handle','OVERTIME  /  '+(id===mapPanel?t(9):t(2)));
    handle.onpointerdown=e=>{
      if(e.button!==0)return;
      const r=panel.getBoundingClientRect();
      handle.setPointerCapture(e.pointerId);
      handle.onpointermove=ev=>{
        if(!panel || !handle.hasPointerCapture(ev.pointerId))return;
        panel.style.left=Math.max(0,Math.min(innerWidth-r.width,r.left+ev.clientX-e.clientX))+'px';
        panel.style.top=Math.max(0,Math.min(innerHeight-65,r.top+ev.clientY-e.clientY))+'px';
      };
    };
    const header=el('div','hs-dialog-head');
    header.append(handle,close);
    panel.append(header,el('div','hs-body'));
    document.body.append(panel);
    const kind=id===mapPanel?'mapSize':'playerSize';
    const size=settings[kind];
    const rect=anchor.getBoundingClientRect();
    panel.style.width=(size?.[0]||(id===mapPanel?484:416))+'px';
    panel.style.height=(size?.[1]||(id===mapPanel?710:490))+'px';
    const left=anchor.closest('#fo-sidebar')?anchor.closest('#fo-sidebar').getBoundingClientRect().right+10:rect.left;
    panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-12,left))+'px';
    panel.style.top=Math.max(8,Math.min(innerHeight-panel.offsetHeight-14,rect.bottom+8))+'px';
    let initialSize;
    panel.onpointerdown=()=>{initialSize=[panel.offsetWidth,panel.offsetHeight]};
    panel.onpointerup=()=>{
      if(!panel)return;
      const size=[panel.offsetWidth,panel.offsetHeight];
      if(!initialSize || size.every((n,i)=>n===initialSize[i]))return;
      settings[kind]=size;
      chrome.storage.local.set({[kind]:size});
    };
    renderPanel();
    close.focus({preventScroll:true});
  }
  function periodPicker(){
    const row=el('div','hs-period');
    row.append(el('span','',t(20)+' '+windowSize+' '+t(21).toLowerCase()));
    for(const n of [5,10,30]){
      const b=el('button','',n);
      b.type='button';b.dataset.period=n;
      b.setAttribute('aria-pressed',String(n===windowSize));
      b.setAttribute('aria-label',t(20)+' '+n+' '+t(21).toLowerCase());
      b.onclick=()=>{windowSize=n;renderPanel()};
      row.append(b);
    }
    return row;
  }
  function renderPanel() {
    if(!panel?.isConnected)return;
    const active=panel.contains(document.activeElement)?document.activeElement:null;
    const focus=active?.dataset.period;
    const href=active?.getAttribute('href');
    const scroll=panel.scrollTop;
    const open=qs('.hs-chart',panel)?.open;
    draw();
    const chart=qs('.hs-chart',panel);
    if(chart)chart.open=open??true;
    const next=focus?qs('[data-period="'+focus+'"]',panel):
      href?all('a',panel).find(a=>a.getAttribute('href')===href):
      active?.tagName==='SUMMARY'?qs('summary',panel):null;
    next?.focus({preventScroll:true});
    panel.scrollTop=scroll;
  }
  function draw() {
    const body=qs('.hs-body',panel);
    if(!body)return;
    body.replaceChildren();
    if(selected===mapPanel) {radar(body);return}
    const player=people.get(selected);
    if(!player)return;
    const p=player.rows?{...player,...summarize(player.rows.slice(0,windowSize))}:player;
    body.append(periodPicker());
    const h=el('h3','',p.name);
    body.append(h);
    if(p.face && settings.faceit) {
      const f=el('a','hs-profile','FACEIT  '+p.face.nickname+'  ·  LVL '+p.face.level+'  ·  '+p.face.elo+' Elo ↗');
      f.href='https://www.faceit.com/en/players/'+encodeURIComponent(p.face.nickname);
      f.target='_blank';f.rel='noopener noreferrer';
      body.append(f);
    }
    if(p.error){body.append(retryButton(t(41),[player]));return}
    if(!p.n){body.append(el('p','',p.loading?label('waiting'):t(40)));return}
    const delta=formChange(p.rows);
    if(delta!==null){
      const trend=el('div','hs-trend');
      trend.append(el('span','',label('trend')+' · Esplay'),
        el('b',delta>0?'W':delta<0?'L':'',(delta>0?'+':'')+delta+' Elo'));
      body.append(trend);
    }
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
      game.setAttribute('aria-label',p.history[i]+' · '+game.title);
      games.append(game);
    });
    body.append(games);
    if(settings.encounters && mine!==p.k){
      body.append(el('h4','',t(10)));
      const matches=record(p,windowSize);
      if(!mine)body.append(el('p','',t(54)+' → '+t(18)));
      else if(people.get(mine)?.loading)body.append(el('p','',label('waiting')));
      else if(people.get(mine)?.error)body.append(retryButton(t(41),[people.get(mine)]));
      else if(!matches.length)body.append(el('p','',t(28)+' · '+t(20)+' '+windowSize));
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
  function updateStrip(){
    const strip=qs('#hs-overview');
    if(!strip || groups.length!==2 || strip.children.length!==3)return;
    const teams=squad();
    const sides=teams.map(team=>MatchForm.teamHistory(team));
    const values=sides.map((side,i)=>{
      const elo=Number(room['team'+(i+1)+'_elo']);
      return [teamLabel(i),elo>0?elo+' Elo':'',settings.win && side.played?rate(side)+' WR':''].filter(Boolean);
    });
    const key=JSON.stringify(values);
    if(strip.dataset.summary===key)return;
    strip.dataset.summary=key;
    for(const [i,parts] of values.entries()){
      const section=strip.children[i?2:0];
      section.replaceChildren(el('strong','side'+i,parts[0]),...parts.slice(1).map(s=>el('span','',s)));
    }
  }
  function radar(body) {
    if(groups.length!==2){body.append(el('p','',t(56)));return}
    const teams=squad();
    const {sides,rows,best}=comparison(room,teams,windowSize);
    const ids=rows.map(r=>r.id);
    const banned=new Set(rows.filter(r=>r.banned).map(r=>r.id));
    const stats=teams.map((_,i)=>rows.map(r=>r.records[i]));
    const pending=teams.flat().filter(p=>p.loading).length;
    const errors=teams.flat().filter(p=>p.error);
    body.append(periodPicker());
    const overview=el('div','hs-sides');
    sides.forEach((side,i)=>{
      const team=teams[i];
      const box=el('section','hs-side');
      const count=team.filter(p=>p.n).length;
      box.append(el('strong','side'+i,teamLabel(i)+' · '+count+'/'+team.length),
        el('div','hs-rate',rate(side)),
        el('small','',side.wins+' / '+side.played+' · '+t(4)));
      if(settings.faceit && side.rated)box.append(el('span','', 'Ø '+side.elo+' FACEIT Elo · '+side.rated+'/'+team.length));
      if(side.duo && settings.encounters){
        const duo=el('small','hs-duo',side.duo.names.join(' + ')+' · '+side.duo.ids.length);
        duo.title=label('paired');
        box.append(el('span','',label('paired')),duo);
      }
      overview.append(box);
    });
    body.append(overview);
    if(pending)body.append(el('p','',label('waiting')+' · '+pending));
    if(errors.length){
      body.append(retryButton(label('absent')+' · '+errors.length+' / '+t(41),errors));
    }
    if(!ids.length){if(!pending)body.append(el('p','',t(56)));return}
    if(best && !pending && !errors.length && !room.map_id && !room.completed){
      const hint=el('div','hs-lead');
      const i=best.difference>0?0:1;
      hint.append(el('small','',label('outlook')),el('strong','',maps[best.id]||'#'+best.id),
        el('b','side'+i,teamLabel(i)+' +'+Math.abs(best.difference)+' pp'));
      body.append(hint);
    }
    const header=el('div','hs-map-head');
    header.append(el('strong','',label('pool')),el('span','',rows.filter(r=>!r.banned).length+' / '+ids.length+' '+label('left')));
    body.append(header);
    for(const {id,records,banned:removed} of rows){
      const row=el('div','hs-match-map'+(removed?' hs-banned':'')+(id===room.map_id?' hs-chosen':''));
      if(removed)row.title=label('banned');
      for(const [i,r] of records.entries()){
        const col=el('div','side'+i);
        const track=el('span','hs-track');
        const fill=el('i');
        if(r.n)fill.style.width=r.value+'%';
        track.append(fill);
        const figure=el('b','',r.n?r.value+'%':'–');
        if(r.n)figure.append(el('small','', ' ('+r.n+')'));
        col.append(figure,track);
        if(i)row.append(el('strong','',maps[id]||'#'+id));
        row.append(col);
      }
      body.append(row);
    }
    body.append(el('p','',label('samples')+' · WR (%)'));
    if(!room.map_id && !room.completed)body.append(el('p','',label('limit')));
    if(ids.length<3)return;
    const chart=el('details','hs-chart');
    chart.append(el('summary','',t(9)+' · Radar'));
    body.append(chart);
    const canvas=el('canvas');
    canvas.width=740;canvas.height=440;canvas.style.width='100%';
    canvas.setAttribute("aria-hidden","true");chart.append(canvas);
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
    stats.forEach((side,i)=>{
      const color=i?'#ff7130':'#59baff';
      if(side.every(r=>r.n))poly(side.map(s=>s.value),color,i?'#ff66202c':'#59baff2c');
      else side.forEach((r,j)=>{
        if(!r.n)return;
        ctx.beginPath();ctx.fillStyle=color;ctx.arc(...point(j,r.value*.79),3,0,Math.PI*2);ctx.fill();
      });
    });
  }
  function reset() {
    clearTimeout(vetoTimer);vetoStarted=0;
    race++;closePanel();people.clear();groups=[];room=null;matchCache=0;
    all('.hs-stat,#hs-radar,#hs-overview').forEach(n=>n.remove());
    all('.hs-anchor').forEach(n=>n.classList.remove('hs-anchor','hs-compact'));
  }
  function schedule(){if(!timeout)timeout=setTimeout(scan,200)}
  function scan() {
    timeout=0;
    const path=location.pathname.replace(/\/+$/,'');
    const next=/\/replay(?:\/|$)/.test(path)?'':path.split('/').slice(0,3).join('/');
    if(route!==next) {reset();route=next}
    const m=/^\/(m|g)\/([\w-]+)/.exec(route);
    const main=qs('.root-outlet');
    if(document.hidden || !m || !main || !settings || (!settings.form && (!settings.maps || m[1]!=='m')) || (m[1]==='g'&&!settings.gathers) || route.endsWith('/replay'))return;
    if(settings.encounters && settings.name){mine=key(settings.name);person(settings.name)}
    const current=race;
    if(m[1]==='m' && matchCache<Date.now()) {
      matchCache=Date.now()+300000;
      load('match/get',{id:m[2]},4500).then(match=>{
        if(current!==race)return;
        if(!Array.isArray(match?.users))throw Error('Missing roster');
        room=match;
        groups=[1,2].map(team=>[...new Set(match.users.filter(p=>p.team===team && p.username).map(p=>key(p.username)))]);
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
      }).catch(()=>{if(current===race){
        matchCache=Date.now()+30000;
        clearTimeout(vetoTimer);vetoTimer=setTimeout(schedule,30050);
      }});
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
      for(const u of room.users.filter(p=>[1,2].includes(p.team) && p.username))person(u.username);
      const sidebar=qs('#fo-sidebar .fo-play');
      const scoreboard=qs('.flex.items-stretch:has(>div>.grid.tabular-nums>.contents>.group.bg-cover)',main);
      let strip=qs('#hs-overview');
      const trigger=(cls)=>{
        const btn=el('button',cls,t(9));
        btn.type='button';btn.dataset.foUi='';
        btn.setAttribute('aria-haspopup','dialog');
        btn.onclick=()=>open(mapPanel,btn);
        return btn;
      };
      const radar=qs('#hs-radar')||trigger('hs-mapbtn');
      radar.id='hs-radar';
      radar.classList.toggle('hs-inline',!sidebar && !!scoreboard);
      const mount=sidebar||(!scoreboard && document.body);
      if(mount && radar.parentElement!==mount)mount.append(radar);
      if(scoreboard){
        if(!strip){
          strip=el('div','hs-overview');strip.id='hs-overview';strip.dataset.foUi='';
          strip.append(el('div'),el('div'));
        }
        const middle=sidebar?(qs('.hs-compare',strip)||trigger('hs-compare')):radar;
        if(strip.children[1]!==middle){
          if(strip.children.length===3)strip.children[1].remove();
          strip.lastElementChild.before(middle);
        }
        if(strip.nextElementSibling!==scoreboard)scoreboard.before(strip);
        updateStrip();
      }else strip?.remove();
    }
  }
  const watch=new MutationObserver(records=>{
    if(records.some(r=>!r.target.closest?.('[data-fo-ui]')))schedule();
  });
  async function init(){
    settings=await chrome.storage.local.get({...defaults,siteLanguage:'en',mapSize:null,playerSize:null});
    lang=settings.lang==='auto'?settings.siteLanguage:settings.lang;
    t=translator(lang);mine='';
    reset();schedule();
  }
  watch.observe(document,{subtree:true,childList:true});
  const related=new Set(['form','gathers','win','kills','kd','kr','streak','roles','faceit','maps','encounters','name','lang','siteLanguage']);
  chrome.storage.onChanged.addListener((ch,area)=>{
    if(area==='local' && Object.keys(ch).some(k=>related.has(k)))init();
    else if(area==='local' && ch.enabled)schedule();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && panel)closePanel(true)});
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


