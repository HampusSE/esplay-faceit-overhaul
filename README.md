# Overtime för Esplay

<a name="svenska"></a> **Svenska** · [English](README.en.md)

Med Overtime ser du spelarnas senaste CS2-matcher och FACEIT Elo direkt i lobbyn på Esplay. Om någon har vunnit fem raka kan du snabbt kolla hur det gått över 30 matcher.

**[Installera i Chrome eller Brave](https://chromewebstore.google.com/detail/pphgkhnfckbojdlagldclglaokjhhmlg?hl=sv)** · [Se räkneexemplet (engelska)](https://overtime-esplay.seeberghampus.workers.dev/) · [Hämta 1.1.0 (ZIP)](https://github.com/HampusSE/esplay-faceit-overhaul/releases/download/v1.1.0/Overtime-1.1.0.zip)

[![Overtime visar hur det har gått för en spelare på Esplay](store/sv/02-form.png)](store/sv/02-form.png)

## Se hur det gått för en spelare

Ladda om [Esplay](https://esplay.com/) efter installationen och öppna en match. Klicka på statistiken under spelarens namn. Växla mellan de senaste **5**, **10** och **30** matcherna för att jämföra vinstprocent, K/D och förändring i Elo. Klicka på ett resultat för att öppna matchen.

Vill du se om ni har spelat med eller mot varandra? Öppna Overtime i webbläsaren och fyll i ditt användarnamn på Esplay under **Statistik**. Du behöver inget separat konto.

## Välj hur Esplay ska se ut

Vill du bara lägga till statistiken? Välj **Layout → Original** så behåller du Esplays egna menyer. [Se originalvyn](store/sv/04-controls.png).

I **FACEIT Overhaul** får du i stället en [sidomeny med kortkommandon](store/sv/01-overhaul.png). Tryck **Alt+J**, välj en sida med piltangenterna och tryck **Enter**.

Du kan jämföra spelare och kartor i båda lägena. Om du vill se FACEIT-kort på Steam-profiler behöver du slå på det separat.

## Jämför kartor

Öppna **Kartjämförelse** när ni väljer karta. [Panelen visar vinstprocent och antal matcher för båda lagen](store/sv/03-veto.png). Om den skymmer kartvalet kan du dra den åt sidan eller göra den mindre.

Vill du se var motståndarna brukar stå i början av rundan? [Scout](https://github.com/HampusSE/esplay-scout) kan analysera dina CS2-demos oavsett vilken vy du använder.

<details>
<summary>Så räknas statistiken</summary>

Overtime räknar på upp till 30 avslutade matcher per spelare. I [exemplet med tio matcher](https://overtime-esplay.seeberghampus.workers.dev/) har spelaren 164 kills och 131 deaths på 205 rundor.

- **K/D** · 164 kills delat med 131 deaths ger **1,25**.
- **K/R** · 164 kills delat med 205 rundor ger **0,80**.

Overtime visar bara hur mycket spelarens Elo på Esplay har ändrats om det finns uppgifter för varje match i urvalet. Lagets genomsnittliga FACEIT Elo räknas på de spelare som Overtime hittat en FACEIT-profil för.

Om flera lagkamrater spelade samma match räknas den en gång för laget. Om de mötte varandra räknas matchen bort. Två spelare måste ha spelat minst tre matcher i samma lag för att visas som ett par.

**Vilken karta markeras?** Overtime letar efter den största skillnaden i vinstprocent bland kartorna som är kvar. Båda lagen behöver minst fyra matcher var på kartan. Minst hälften av spelarna i varje lag måste finnas med i resultaten.

Är skillnaden lika stor på två kartor? Då avgör laget med minst antal matcher på respektive karta. Säg att lagen har spelat 4 och 12 matcher på Mirage, men 6 och 8 på Nuke. Overtime jämför då 4 med 6 och markerar **Nuke**. Blir det fortfarande lika avgör ordningen i kartvalet.

</details>

## Installera från ZIP

Chrome Web Store uppdaterar tillägget automatiskt. Om butiken fortfarande visar en äldre version kan du [hämta 1.1.0 här](https://github.com/HampusSE/esplay-faceit-overhaul/releases/download/v1.1.0/Overtime-1.1.0.zip).

1. Packa upp ZIP-filen där du vill ha tillägget. Låt mappen ligga kvar efter installationen. Inaktivera andra versioner av Overtime om du redan har tillägget.
2. Öppna `chrome://extensions` eller `brave://extensions`. Aktivera **Programmerarläge** och välj **Läs in opaketerat tillägg**.
3. Välj mappen med `manifest.json` och ladda om [Esplay](https://esplay.com/).

## Utveckling

Du kan läsa in mappen `extension/` direkt i webbläsaren utan att bygga tillägget först. Använd Node.js 24 och Python 3. Kör offlinetesterna med `node --test tests/*.test.*`. Med Playwright installerat kan du även köra två webbläsartester i tillfälliga Chromium-profiler.

```sh
node tests/rooms.cjs
node tests/browser.cjs
```

`rooms.cjs` simulerar en gather, en ändring i kartvalet och hur du bläddrar mellan repriser. `browser.cjs` öppnar offentliga sidor på Esplay och en avslutad match i båda vyerna. Testet ställer dig inte i kö och skickar inga meddelanden.

Logga in för att testa kartvalet och knapparna för din grupp manuellt. Kontrollera också att menyerna fungerar när du ändrar fönsterstorlek.

Overtime hämtar profiler direkt från Esplay och FACEIT. Den valfria tjänsten i `service/` hanterar GIF-bilder och integritetspolicyn. När du uppdaterar tillägget tar det bort gamla inloggningsuppgifter för Overtime ur webbläsaren. Du behöver hantera publicering av tjänsten och eventuella ändringar av lagringen för äldre versioner separat.

När du ska ge ut en ny version paketerar `python package.py` innehållet i `extension/` i en ZIP-fil bredvid projektmappen. Licensen för Inter finns i `extension/assets/Inter-OFL.txt`. Titlarna finns i `extension/_locales/`, butiksmaterialet i `store/` och svenska bilder i `store/sv/`.

[Integritetspolicy på engelska](PRIVACY.md) · Fristående projekt av Hampus Seeberg utan koppling till Esplay, FACEIT eller Valve.
