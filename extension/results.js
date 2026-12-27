// All rates use completed matches. Missing data and zero observations stay distinct from zero percent.
(() => {
  const outcome = match => {
    const delta = (match.score_1-match.score_2)*(match.team===1?1:-1);
    return delta>0?'W':delta<0?'L':'D';
  };
  const maps = {1:'Ancient',2:'Anubis',3:'Dust II',4:'Inferno',5:'Mirage',6:'Nuke',7:'Vertigo',8:'Cache 2025',9:'Overpass',10:'Office',11:'Cobblestone',12:'Train',102:'Cache'};
  const ratio = (x,total) => total ? (x/total).toFixed(2) : '–';
  function summarize(matches) {
    const rows = [...new Map(matches.filter(m=>m?.id && m.completed!==false && m.completed!==null && m.completed!==0 && (m.team===1 || m.team===2) && Number.isSafeInteger(m.map_id) && m.map_id>0 &&
      [m.score_1,m.score_2].every(n=>Number.isSafeInteger(n)&&n>=0) && m.score_1+m.score_2>0).map(m=>[String(m.id),m])).values()].slice(0,30);
    let kills=0, deaths=0, rounds=0, wins=0, streak=0;
    const history=rows.map(outcome), byMap={};
    for (const [i,m] of rows.entries()) {
      if (i===streak && history[i]===history[0]) streak++;
      kills+=m.kills||0; deaths+=m.deaths||0; rounds+=m.score_1+m.score_2;
      const map=byMap[m.map_id] ||= {n:0,w:0};
      map.n++;
      if(history[i]==='W') { map.w++; wins++; }
    }
    const best=Object.entries(byMap).filter(([id,m])=>maps[id] && m.n>=4 && m.w/m.n>=.65)
      .sort((a,b)=>b[1].w/b[1].n-a[1].w/a[1].n || b[1].n-a[1].n)[0]?.[0];
    return {rows,history,byMap,streak,best,n:rows.length,win:rows.length?Math.round(wins*100/rows.length)+'%':'–',
      kd:rows.every(r=>Number.isFinite(r.kills)&&Number.isFinite(r.deaths))?ratio(kills,deaths):'–',
      kr:rows.every(r=>Number.isFinite(r.kills))?ratio(kills,rounds):'–',kills:rows.length&&rows.every(r=>Number.isFinite(r.kills))?(kills/rows.length).toFixed(1):'–'};
  }
  function encounters(mine,other) {
    const index=new Map(other.map(m=>[String(m.id),m.team]));
    return mine.filter(m=>index.has(String(m.id))).map(m=>({...m,same:m.team===index.get(String(m.id)),result:outcome(m)}));
  }
  // Teammates often share matches. If they faced each other, there is no
  // single team result, so omit that match from this side's record.
  function teamHistory(players,limit=30) {
    const matches=new Map(), pairs=new Map();
    for(const player of players){
      for(const row of player.rows.slice(0,limit)){
        const id=String(row.id);
        const entry=matches.get(id);
        if(!entry)matches.set(id,{row,players:[player.name]});
        else {
          if(entry.row.team!==row.team || entry.row.map_id!==row.map_id ||
             entry.row.score_1!==row.score_1 || entry.row.score_2!==row.score_2) entry.conflict=true;
          entry.players.push(player.name);
        }
      }
    }
    const byMap=new Map();
    let wins=0, played=0;
    for(const [id,entry] of matches){
      if(entry.conflict)continue;
      const {row,players:names}=entry;
      const win=Number(outcome(row)==='W');
      const map=byMap.get(row.map_id) || {w:0,n:0,players:new Set()};
      map.w+=win;map.n++;
      wins+=win;played++;
      for(const name of names)map.players.add(name);
      byMap.set(row.map_id,map);
      if(names.length<2)continue;
      names.sort();
      for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){
        const pair=[names[i],names[j]], key=JSON.stringify(pair);
        if(!pairs.has(key))pairs.set(key,{names:pair,ids:[]});
        pairs.get(key).ids.push(id);
      }
    }
    const duo=[...pairs.values()].filter(p=>p.ids.length>=3)
      .sort((a,b)=>b.ids.length-a.ids.length || a.names.join(' ').localeCompare(b.names.join(' '),'en'))[0];
    const ratings=players.map(p=>p.face?.elo).filter(Number.isFinite);
    return {byMap,played,wins,duo,rated:ratings.length,
      elo:ratings.length?Math.round(ratings.reduce((a,b)=>a+b,0)/ratings.length):null};
  }
  function mapRecord(team,id){
    const row=team.byMap.get(id);
    return row?{value:Math.round(row.w*100/row.n),n:row.n,players:row.players.size}:{value:null,n:0,players:0};
  }
  function percent(players,id) {
    const {value,n}=mapRecord(teamHistory(players),id);
    return {value,n};
  }
  function comparison(room,groups,limit=30) {
    const sides=groups.map(lineup=>teamHistory(lineup,limit));
    const pool=Array.isArray(room.map_pool)?room.map_pool:[];
    const ids=[...new Set(pool.map(m=>Number(m?.map_id??m?.id??m)).filter(n=>Number.isSafeInteger(n)&&n>0))];
    const banned=new Set((Array.isArray(room.map_bans)?room.map_bans:[]).map(x=>Number(x?.map_id??x?.id??x)));
    if(!ids.length)ids.push(...new Set([Number(room.map_id),...sides.flatMap(s=>[...s.byMap.keys()])].filter(Boolean)));
    const rows=ids.map(id=>{
      const records=sides.map(s=>mapRecord(s,id));
      const usable=records.every((r,i)=>r.n>=4 && r.players*2>=groups[i].length);
      return {id,banned:banned.has(id),records,difference:usable?records[0].value-records[1].value:null};
    });
    // Stable sort resolves remaining ties in veto order.
    const best=rows.filter(r=>!r.banned && r.difference && pool.length)
      .sort((a,b)=>Math.abs(b.difference)-Math.abs(a.difference) ||
        Math.min(...b.records.map(r=>r.n))-Math.min(...a.records.map(r=>r.n)))[0];
    return {rows,sides,best};
  }
  function formChange(rows) {
    if(!rows.length || !rows.every(m=>Number.isFinite(m.elo_change)))return null;
    return rows.reduce((a,m)=>a+m.elo_change,0);
  }
  globalThis.MatchForm={maps,summarize,encounters,percent,comparison,teamHistory,formChange};
})();
