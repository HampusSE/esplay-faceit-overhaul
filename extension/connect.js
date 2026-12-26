// Only the matching browser can redeem this two-minute ticket. No session key enters the page.
(async()=>{
  const pair=document.querySelector('#pair[data-ticket][data-challenge]');
  if(!pair || location.pathname!=='/verified')return;
  const {ticket,challenge}=pair.dataset;
  pair.removeAttribute('data-ticket');
  pair.removeAttribute('data-challenge');
  history.replaceState(null,'','/verified');
  const reply=await chrome.runtime.sendMessage({type:'connect',ticket,challenge}).catch(()=>null);
  if(!reply?.value?.name){
    pair.textContent='Restart verification in the same browser where you opened Overtime.';
    return;
  }
  document.querySelector('h1').textContent='You’re connected';
  pair.textContent='Verified as '+reply.value.name+'. You can close this tab and open Community in Overtime. Nothing has been published.';
})();
