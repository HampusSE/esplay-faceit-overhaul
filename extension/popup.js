const {origin, send, el, translator, defaults} = Overtime;
const $=s=>document.querySelector(s), main=$('main'),nav=$('nav'),statusBox=$('#status');
let prefs,t,page=0;
const version = chrome.runtime.getManifest().version;
$('#version').textContent='v'+version;
function notify(s=''){statusBox.textContent=s}
async function save(key,value) {
  prefs[key]=value;
  await chrome.storage.local.set({[key]:value});
}
function btn(label,fn,cls=''){
  const b=el('button',cls,label);
  b.type='button';
  b.onclick=async()=>{
    notify();
    b.disabled=true;
    try{await fn()}catch(err){notify(err.message)}finally{b.disabled=false}
  };
  return b;
}
function toggle(key,label,where=main) {
  const box=el('label','line',typeof label==='number'?t(label):label);
  const input=el('input');input.type='checkbox';input.id=key;input.setAttribute('role','switch');
  input.checked=prefs[key];
  input.onchange=async()=>{
    await save(key,input.checked);
    if(key==='enabled') render();
  };
  box.append(input);where.append(box);
}
function input(label,value='',type='text'){
  const field=el('input');field.placeholder=label;field.setAttribute('aria-label',label);
  field.type=type;field.value=value;field.autocomplete='off';
  return field;
}
function username(){
  const name=input(t(18),prefs.name);
  name.maxLength=40;
  name.onchange=()=>save('name',name.value.trim());
  main.append(el('h3','',t(18)),name);
}
function appearance(){
  const preview=el('div');preview.id='preview';
  function paint(){
    preview.dataset.hsBanner=prefs.banner;
    const label=el('span','',prefs.name||'Overtime');label.dataset.hsEffect=prefs.effect;
    preview.replaceChildren(label);
  }
  main.append(preview);paint();
  username();
  $('#preview + h3 + input').addEventListener('change',paint);
  for(const [key,title,values] of [['banner',52,['none','ember','ice','aurora','carbon']],['effect',53,['none','glow','prism','gold']]]) {
    const row=el('label','line',t(title)), select=el('select');
    for(const entry of values)select.append(new Option(entry==='none'?t(67):entry[0].toUpperCase()+entry.slice(1),entry));
    select.value=prefs[key];
    select.onchange=async()=>{await save(key,select.value);paint()};
    row.append(select);main.append(row);
  }
  toggle('cosmetics',13);
  toggle('community',14);
  main.append(el('p','',({
    sv:'Stilen visas lokalt. Publicera under Community om du vill dela den.',
    no:'Stilen vises bare på denne enheten til du deler den under Fellesskap.',
    da:'Stilen vises kun på denne enhed, indtil du deler den under Fællesskab.',
    fi:'Tyylisi näkyy vain tällä laitteella, kunnes jaat sen Yhteisö-välilehdellä.'
  })[prefs.lang==='auto'?prefs.siteLanguage:prefs.lang] || 'Your style stays on this device until you publish it under Community.'));
}
function layout(){
  toggle('enabled',1);
  const palette=el('div','palette');
  for(const color of ['#ff5500','#ff3968','#b081ff','#569aff','#13bfa3','#a3e635']){
    const b=btn('',async()=>{await save('accent',color);render()});
    b.style.background=color;b.title=color;b.setAttribute('aria-label',color);
    b.setAttribute('aria-pressed',String(color===(prefs.accent||(prefs.enabled?'#ff5500':'#a3e635'))));
    palette.append(b);
  }
  const pick=input(t(30),prefs.accent||'#ff5500','color');
  pick.onchange=()=>save('accent',pick.value);
  palette.append(pick,btn(t(58),async()=>{await save('accent','');render()}));
  main.append(el('h3','',t(30)),palette,el('h3','',t(11)));
  toggle('gifs',12);toggle('steam',34);toggle('notices',15);
  const details=el('details');
  details.append(el('summary','',t(39)+' · '+version),el('p','',Overtime.updates(prefs.lang==='auto'?prefs.siteLanguage:prefs.lang)));
  if(prefs.gifLinks.length) details.append(btn(t(73)+' GIFs',async()=>{await save('gifLinks',[]);render()}));
  main.append(details);
  const link=el('a','','Esplay ↗');link.href='https://esplay.com/';link.target='_blank';link.rel='noreferrer';
  const actions=el('div','actions');actions.id='links';
  actions.append(link,el('p','',prefs.enabled?t(1):t(31)));main.append(actions);
}
function stats(){
  toggle('form',2);toggle('gathers',3);
  const grid=el('div','grid');
  for(const [k,l] of [['win',4],['kills',5],['kd','K/D'],['kr','K/R'],['streak',6],['roles',7]])toggle(k,l,grid);
  main.append(grid);toggle('faceit',8);toggle('maps',9);toggle('encounters',10);
  username();
  main.append(el('p','',t(10)+' · '+t(20)+' 30 '+t(21).toLowerCase()));
}
const write=(route,body)=>send({type:'write',route,body});
const read=route=>send({type:'read',route});
function community(){
  const connected=prefs.session && prefs.member && prefs.sessionExpiry>Date.now();
  if(!connected) {
    username();
    const lang=prefs.lang==='auto'?prefs.siteLanguage:prefs.lang;
    main.append(el('p','',({
      sv:'Verifiera bara om du vill dela en stil, skriva eller rösta. Efter att du godkänt på Steam ansluts Overtime automatiskt.',
      no:'Bekreft bare for å dele en stil, skrive eller stemme. Overtime kobles til når du godkjenner på Steam.',
      da:'Bekræft kun for at dele en stil, skrive eller stemme. Overtime forbinder automatisk efter godkendelse på Steam.',
      fi:'Vahvistusta tarvitaan vain tyylin jakamiseen, kirjoittamiseen ja äänestämiseen. Yhteys muodostetaan automaattisesti Steamissa hyväksymisen jälkeen.'
    })[lang] || 'Only sharing, posting and voting need verification. Approve on Steam to connect Overtime automatically.'));
    const actions=el('div','actions');
    actions.append(btn(t(50),async()=>{
      if(!prefs.name)return notify(t(18));
      await send({type:'verify',name:prefs.name});
    },'main'));
    main.append(actions);
  } else {
    main.append(el('b','',prefs.member+' · '+t(74)));
    const actions=el('div','actions');
    for(const publish of [true,false]){
      const label=t(publish?48:49);
      actions.append(btn(label,async()=>{
        await write('/style',{publish,banner:prefs.banner,effect:prefs.effect});
        notify('✓ '+label+' · '+prefs.member);
      },publish?'main':''));
    }
    const disconnect=async()=>{
      await chrome.storage.local.remove(['member','session','sessionExpiry','votes']);
      prefs.member='';prefs.session='';prefs.votes=[];render();
    };
    actions.append(btn(t(70),disconnect),btn(t(71),async()=>{
      if(!confirm(t(71)+'?'))return;
      await write('/remove');await disconnect();
    },'warn'));
    main.append(actions);
  }
  main.append(el('h3','',t(66)));
  if(connected){
    const proposal=input(t(46));proposal.maxLength=320;
    main.append(proposal,btn(t(46),async()=>{
      await write('/idea',{message:proposal.value});render();
    },'main'));
  }
  const board=el('div');main.append(board);
  Promise.all([read('/board'),connected?write('/me'):null]).then(([ideas,me])=>{
    if(!board.isConnected)return;
    if(Array.isArray(me?.votes))prefs.votes=me.votes;
    if(!ideas.length)board.append(el('p','',t(45)));
    for(const idea of ideas) {
      const article=el('article');
      const actions=el('div','actions'), voted=prefs.votes.includes(idea.id);
      article.append(el('b','',idea.name),el('p','',idea.message),actions);
      if(connected)actions.append(btn('▲ '+idea.votes+' · '+t(voted?69:68),async()=>{
        await write('/vote',{idea:idea.id,vote:!voted});
        render();
      }));
      else actions.append(el('span','','▲ '+idea.votes));
      const thread=el('div');article.append(thread);
      actions.append(btn(t(47)+' · '+idea.comments,async()=>{
        if(thread.childNodes.length){thread.replaceChildren();return}
        for(const reply of await read('/replies/'+idea.id))thread.append(el('b','',reply.name),el('p','',reply.message));
        if(connected){
          const comment=input(t(47));comment.maxLength=320;
          thread.append(comment,btn(t(64),async()=>{await write('/reply',{idea:idea.id,message:comment.value});render()}));
        }else if(!idea.comments)thread.append(el('p','',t(45)));
      }));
      board.append(article);
    }
  }).catch(err=>board.append(el('p','',err.message)));
}
function render(){
  document.documentElement.lang=prefs.lang==='auto'?prefs.siteLanguage:prefs.lang;
  t=translator(prefs.lang==='auto'?prefs.siteLanguage:prefs.lang);
  main.replaceChildren();nav.replaceChildren();notify();
  document.documentElement.style.setProperty('--accent',prefs.accent||'#ff5b0a');
  $('footer a').textContent=t(72);
  for(const [i,l] of [0,33,16,17].entries()) {
    const tab=btn(t(l),()=>{page=i;render()});
    tab.setAttribute('aria-pressed',String(page===i));nav.append(tab);
  }
  [layout,stats,appearance,community][page]();
  main.scrollTop=0;
}
chrome.storage.onChanged.addListener((changes,area)=>{
  if(!prefs || area!=='local' || !changes.session)return;
  for(const key of ['session','sessionExpiry','member','name','votes']){
    if(changes[key])prefs[key]=changes[key].newValue??(key==='votes'?[]:'');
  }
  if(page===3)render();
});
chrome.storage.local.get({...defaults,siteLanguage:'en',votes:[],session:'',sessionExpiry:0,member:''}).then(data=>{
  prefs=data;
  const lang=$('#lang');
  lang.value=prefs.lang;
  lang.onchange=async()=>{await save('lang',lang.value);render()};
  render();
});
