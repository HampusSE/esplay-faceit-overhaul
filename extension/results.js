// All rates use completed matches. Missing data and zero observations stay distinct from zero percent.
(() => {
  const outcome = match => {
    const delta = (match.score_1-match.score_2)*(match.team===1?1:-1);
    return delta>0?'W':delta<0?'L':'D';
  };
  const maps = {1:'Ancient',2:'Anubis',3:'Dust II',4:'Inferno',5:'Mirage',6:'Nuke',7:'Vertigo',8:'Cache 2025',9:'Overpass',10:'Office',11:'Cobblestone',12:'Train',102:'Cache'};
  const ratio = (x,total) => total ? (x/total).toFixed(2) : '—';
  function summarize(matches) {
    const rows = [...new Map(matches.filter(m=>m.id && (m.team===1 || m.team===2) && m.score_1+m.score_2>0).map(m=>[m.id,m])).values()].slice(0,30);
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
    return {rows,history,byMap,streak,best,n:rows.length,win:rows.length?Math.round(wins*100/rows.length)+'%':'—',
      kd:ratio(kills,deaths),kr:ratio(kills,rounds),kills:rows.length?(kills/rows.length).toFixed(1):'—'};
  }
  function encounters(mine,other) {
    const index=new Map(other.map(m=>[m.id,m.team]));
    return mine.filter(m=>index.has(m.id)).map(m=>({...m,same:m.team===index.get(m.id),result:outcome(m)}));
  }
  function percent(players,id) {
    const {w,n}=players.reduce((total,p)=>{
      const map=p.byMap[id];
      if(map){total.n+=map.n;total.w+=map.w;}
      return total;
    },{w:0,n:0});
    return {value:n?Math.round(w*100/n):null,n};
  }
  globalThis.MatchForm={maps,summarize,encounters,percent};
})();
