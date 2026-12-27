// Shared by the popup and isolated content scripts. All tools are independent of the layout.
globalThis.Overtime = (() => {
  const origin='https://overtime-esplay.seeberghampus.workers.dev';
  const defaults={enabled:true, form:true, gathers:true, win:true, kills:true, kd:true, kr:true, streak:true,
    roles:true, faceit:true, maps:true, encounters:true, steam:false, gifs:false, cosmetics:true,
    notices:true, accent:'', name:'', banner:'none', effect:'none', lang:'auto', gifLinks:[]};
  const copy = {
    en:["Layout","FACEIT Overhaul","Player form","Stats in gathers","Win rate","Average kills","Streak","Player tags","FACEIT level & Elo","Map comparison","Encounters","Tools","GIFs in chat","Name effects & banners","","Update notices","Style","","Esplay username","Team","Last","Matches","With","Against","Map specialist","Entry duellist","Hot streak","Cold streak","No matches in common","Details","Accent","Original","Appearance","Stats","Steam profiles","Add GIF","Insert link","Close","Save","Updates","No recent matches","Try again","My profile","Most recent","","","","","","","","","Banner","Name effect","Settings","Language","No data","Change language","Default","Shared matches","Switch layout","Draw","Show fewer","Copy","","No results","","Off","","","","","Privacy","Remove","","Read more"],
    sv:["Layout","FACEIT Overhaul","Spelarform","Statistik i gathers","Vinstprocent","Snittkills","Svit","Spelartaggar","FACEIT-nivå och Elo","Kartjämförelse","Tidigare möten","Verktyg","GIF i chatten","Namneffekter och banners","","Uppdateringar","Stil","","Användarnamn på Esplay","Lag","Senaste","Matcher","Med","Mot","Kartspecialist","Öppningsduellant","Vinstsvit","Förlustsvit","Inga gemensamma matcher","Detaljer","Accentfärg","Original","Utseende","Statistik","Steam-profiler","Lägg till GIF","Infoga länk","Stäng","Spara","Nyheter","Inga senaste matcher","Försök igen","Min profil","Senaste","","","","","","","","","Banner","Namneffekt","Inställningar","Språk","Inga data","Byt språk","Standard","Gemensamma matcher","Byt layout","Oavgjort","Visa färre","Kopiera","","Inga resultat","","Av","","","","","Integritet","Ta bort","","Läs mer"],
    no:["Oppsett","FACEIT Overhaul","Spillerform","Statistikk i gathers","Seiersandel","Snittdrap","Rekke","Spillermerker","FACEIT-nivå og Elo","Kartsammenligning","Tidligere møter","Verktøy","GIF i chatten","Navneeffekter og bannere","","Oppdateringer","Stil","","Brukernavn på Esplay","Lag","Siste","Kamper","Med","Mot","Kartspesialist","Åpningsduellant","Seiersrekke","Tapsrekke","Ingen felles kamper","Detaljer","Aksentfarge","Original","Utseende","Statistikk","Steam-profiler","Legg til GIF","Sett inn lenke","Lukk","Lagre","Nyheter","Ingen nylige kamper","Prøv igjen","Min profil","Siste","","","","","","","","","Banner","Navneeffekt","Innstillinger","Språk","Ingen data","Bytt språk","Standard","Felles kamper","Bytt oppsett","Uavgjort","Vis færre","Kopier","","Ingen treff","","Av","","","","","Personvern","Fjern","","Les mer"],
    fi:["Ulkoasu","FACEIT Overhaul","Pelaajan vire","Gather-tilastot","Voittoprosentti","Tapot keskimäärin","Putki","Pelaajatunnisteet","FACEIT-taso ja Elo","Karttavertailu","Kohtaamiset","Työkalut","GIF chatissa","Nimitehosteet ja bannerit","","Päivitykset","Tyyli","","Esplay-käyttäjänimi","Joukkue","Viimeiset","Ottelut","Samalla puolella","Vastaan","Karttaosaaja","Avaaja","Voittoputki","Tappioputki","Ei yhteisiä otteluita","Tiedot","Korostusväri","Alkuperäinen","Ulkoasu","Tilastot","Steam-profiilit","Lisää GIF","Lisää linkki","Sulje","Tallenna","Uutiset","Ei viimeaikaisia otteluita","Yritä uudelleen","Oma profiili","Uusimmat","","","","","","","","","Banneri","Nimitehoste","Asetukset","Kieli","Ei tietoja","Vaihda kieltä","Oletus","Yhteiset ottelut","Vaihda ulkoasua","Tasapeli","Näytä vähemmän","Kopioi","","Ei tuloksia","","Pois","","","","","Tietosuoja","Poista","","Lue lisää"],
    da:["Layout","FACEIT Overhaul","Spillerform","Statistik i gathers","Sejrsprocent","Gns. kills","Stime","Spillermærker","FACEIT-niveau og Elo","Kortsammenligning","Tidligere møder","Værktøjer","GIF i chatten","Navneeffekter og bannere","","Opdateringer","Stil","","Brugernavn på Esplay","Hold","Seneste","Kampe","Med","Mod","Kortekspert","Åbningsduellant","Sejrsstime","Nederlagsstime","Ingen fælles kampe","Detaljer","Accentfarve","Original","Udseende","Statistik","Steam-profiler","Tilføj GIF","Indsæt link","Luk","Gem","Nyheder","Ingen nylige kampe","Prøv igen","Min profil","Seneste","","","","","","","","","Banner","Navneeffekt","Indstillinger","Sprog","Ingen data","Skift sprog","Standard","Fælles kampe","Skift layout","Uafgjort","Vis færre","Kopiér","","Ingen resultater","","Fra","","","","","Privatliv","Fjern","","Læs mere"]
  };
  const translator = lang => index => copy[lang]?.[index] || copy.en[index];
  const el = (tag, cls, text) => {
    const n=document.createElement(tag);
    if(cls) n.className=cls;
    if(text!=null) n.textContent=text;
    return n;
  };
  const send = async payload => {
    const res = await chrome.runtime.sendMessage(payload);
    if(res?.error) throw Error(res.error);
    return res?.value;
  };
  const labels = {
    local:['Your style is visible only to you.','Bara du ser din stil.','Bare du ser stilen din.','Vain sinä näet tyylisi.','Kun du ser din stil.'],
    both:['Player stats and map comparisons work in both layouts.','Spelarstatistik och kartjämförelser fungerar i båda lägena.','Spillerstatistikk og kartsammenligning virker i begge oppsett.','Molemmat näkymät näyttävät pelaajatilastot ja karttavertailun.','Begge visninger har spillerstatistik og kortsammenligning.'],
    changes:['Compare form over 5, 10 or 30 games. Each shared match now counts once per team.','Jämför formen över 5, 10 eller 30 matcher. Varje match räknas en gång per lag.','Sammenlign formen over 5, 10 eller 30 kamper. Hver kamp telles én gang per lag.','Vertaa 5, 10 tai 30 ottelua. Kukin ottelu lasketaan kerran joukkuetta kohti.','Sammenlign 5, 10 eller 30 kampe. Hver kamp tæller én gang pr. hold.'],
    paired:['Played together','Spelat ihop','Spilt sammen','Pelasivat yhdessä','Spillet sammen'],
    outlook:['Largest gap','Störst skillnad','Størst forskjell','Suurin ero','Største forskel'],
    samples:['Unique matches per team','Unika matcher per lag','Unike kamper per lag','Eri ottelut joukkuetta kohti','Unikke kampe pr. hold'],
    waiting:['Loading results','Hämtar resultat','Henter resultater','Haetaan tuloksia','Henter resultater'],
    limit:['At least 4 games and half the roster per side.','Minst 4 matcher och halva laget på båda sidor.','Minst 4 kamper og halve laget på begge sider.','Vähintään 4 ottelua ja puolet pelaajista kummaltakin puolelta.','Mindst 4 kampe og halvdelen af begge hold.'],
    left:['remaining','kvar','igjen','jäljellä','tilbage'],
    pool:['Map pool','Kartpool','Kartoversikt','Kartat','Kortpulje'],
    absent:['Missing results','Resultat saknas','Mangler resultater','Tuloksia puuttuu','Manglende resultater'],
    trend:['Elo change','Elo-förändring','Elo-endring','Elo-muutos','Elo-ændring'],
    yourTeam:['Your team','Ditt lag','Ditt lag','Joukkueesi','Dit hold'],
    banned:['Banned','Bortvald','Utestengt','Poistettu','Fravalgt']
  };
  const label=(lang,key)=>labels[key][['en','sv','no','fi','da'].indexOf(lang)] ?? labels[key][0];
  const updates=lang=>label(lang,'changes');
  return {defaults,translator,el,send,origin,updates,label};
})();
