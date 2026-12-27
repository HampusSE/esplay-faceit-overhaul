const {el, translator, defaults} = Overtime;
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
  main.append(el('p','',Overtime.label(document.documentElement.lang,'local')));
}
function layout(){
  const switcher=el('label','layout-choice');
  const layoutToggle=el('input');layoutToggle.type='checkbox';layoutToggle.id='enabled';layoutToggle.checked=prefs.enabled;
  layoutToggle.setAttribute('role','switch');layoutToggle.setAttribute('aria-label',t(1));
  layoutToggle.onchange=async()=>{await save('enabled',layoutToggle.checked);render();$('#enabled').focus({preventScroll:true})};
  switcher.append(layoutToggle);
  for(const on of [false,true]){
    const choice=el('span','layout-option',on?t(1):t(31));
    choice.onclick=event=>{
      event.preventDefault();
      if(on!==layoutToggle.checked)layoutToggle.click();
    };
    const thumbnail=el('span',on?'desktop':'native');
    thumbnail.setAttribute('aria-hidden','true');
    thumbnail.append(el('i'),el('i'),el('i'),el('i'));
    choice.prepend(thumbnail);
    switcher.append(choice);
  }
  main.append(switcher,el('p','hint',Overtime.label(document.documentElement.lang,'both')));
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
function render(){
  document.documentElement.lang=prefs.lang==='auto'?prefs.siteLanguage:prefs.lang;
  t=translator(prefs.lang==='auto'?prefs.siteLanguage:prefs.lang);
  main.replaceChildren();nav.replaceChildren();notify();
  document.documentElement.style.setProperty('--accent',prefs.accent||'#ff5b0a');
  $('footer a').textContent=t(72);
  for(const [i,l] of [0,33,16].entries()) {
    const tab=btn(t(l),()=>{page=i;render()});
    tab.setAttribute('aria-pressed',String(page===i));nav.append(tab);
  }
  [layout,stats,appearance][page]();
  main.scrollTop=0;
}
chrome.storage.local.get({...defaults,siteLanguage:'en'}).then(data=>{
  prefs=data;
  const lang=$('#lang');
  lang.value=prefs.lang;
  lang.onchange=async()=>{await save('lang',lang.value);render()};
  render();
});
