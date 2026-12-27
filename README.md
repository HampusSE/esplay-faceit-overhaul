# Overtime for Esplay

Overtime is a Chrome extension for CS2 player stats on Esplay. Open a player’s stat line to compare their last 5, 10 or 30 matches. Check FACEIT Elo and both teams’ map win rates before the veto.

**[Install Overtime from the Chrome Web Store](https://chromewebstore.google.com/detail/pphgkhnfckbojdlagldclglaokjhhmlg)** · [Download 1.1.0 (.zip)](https://github.com/HampusSE/esplay-faceit-overhaul/releases/download/v1.1.0/Overtime-1.1.0.zip) · [På svenska](#svenska) · [Privacy](PRIVACY.md)

[![Overtime for Esplay](store/promo-wide.png)](https://chromewebstore.google.com/detail/pphgkhnfckbojdlagldclglaokjhhmlg)

## Install in Chrome or Brave

Install from the Chrome Web Store for automatic updates. The store may show the previous version during review. To try 1.1.0 directly, download and extract the ZIP above.

1. Open `chrome://extensions` in Chrome or `brave://extensions` in Brave. Disable any other copy of Overtime.
2. Enable **Developer mode**, choose **Load unpacked** and select the extracted folder containing `manifest.json`. Keep that folder in place. No build step is needed.
3. Reload [Esplay](https://esplay.com/) and open a match. To see previous encounters, enter your Esplay username under **Stats** in the toolbar popup.

## Can I keep the original Esplay layout?

Yes. Choose **Layout → Original** to keep Esplay’s navigation. Switch to **FACEIT Overhaul** for the sidebar and keyboard shortcuts. Both layouts keep the player and map tools. The changes apply to the Esplay website.

| Desktop layout | Player form |
| --- | --- |
| [![Home and navigation](store/01-overhaul.png)](store/01-overhaul.png) | [![Recent form with sample players](store/02-form.png)](store/02-form.png) |
| Use **Alt+J** in the sidebar layout to find a page. Arrow keys move the selection and Enter opens it. | Click a stat line and choose 5, 10 or 30 games. Open a result to see the match on Esplay. |
| **Map comparison** | **Original layout** |
| [![Map comparison with sample teams](store/03-veto.png)](store/03-veto.png) | [![Original scoreboard and layout switch](store/04-controls.png)](store/04-controls.png) |
| Track bans and compare the number of results behind each percentage. Drag or resize the panel to keep the veto visible. | Keep Esplay's navigation while using the same stats. Optional FACEIT cards on Steam profiles are off by default. |

[Scout for Esplay](https://github.com/HampusSE/esplay-scout) works alongside either layout if you want to review opening positions in your CS2 demos.

## How the map stats work

Each player contributes up to 30 unique scored matches. K/D and K/R use total kills divided by total deaths and rounds respectively. Esplay Elo changes need a complete set of changes. FACEIT Elo uses matched profiles only. [See how the stats add up over ten matches](https://overtime-esplay.seeberghampus.workers.dev/).

For each team, shared matches count once. Games where teammates faced each other are excluded. The largest difference only considers available maps where each side has at least four results covering at least half the lineup. Ties favour a larger minimum sample, then veto order. A pair needs at least three games together.

## Svenska

**[Installera Overtime för Esplay](https://chromewebstore.google.com/detail/pphgkhnfckbojdlagldclglaokjhhmlg?hl=sv)** i Chrome eller Brave och ladda om matchlobbyn. Tillägget visar CS2-statistik, tidigare möten och FACEIT Elo direkt på Esplay. Under granskningen kan butiken visa en äldre version.

- **Hur är formen?** Klicka på statistiken under ett spelarnamn. Växla mellan 5, 10 och 30 matcher för att se vinster, K/D och förändringen i Elo på Esplay.
- **Vilka kartor är kvar?** Öppna **Kartjämförelse** under kartvalet. Om fem lagkamrater vann samma match räknas den en gång.
- **Vill du behålla Esplays utseende?** Välj **Layout → Original**. Du kan även välja **FACEIT Overhaul** för att få sidomenyn.

För att se tidigare möten anger du ditt användarnamn på Esplay under **Statistik**. Du behöver inget separat konto.

## Development

Load the source folder `extension/` directly for development. Use Node.js 24 and Python 3. Run the offline suite with `node --test tests/*.test.*`. The two browser checks use disposable Playwright Chromium profiles. With Playwright installed, run

```sh
node tests/rooms.cjs
node tests/browser.cjs
```

The room test simulates a gather, a veto update and replay navigation. The second check loads public Esplay pages and a completed match in both layouts. It never joins a queue or sends a message. Check a signed-in live veto, party controls and responsive navigation before claiming full coverage.

The optional Worker under `service/` serves GIFs and the privacy page. Profile lookups go directly to Esplay and FACEIT. The new client removes obsolete sign-in data from the browser on upgrade. Deploying a new Worker or changing storage for earlier versions is a separate operation.

For a requested release, `python package.py` creates a ZIP beside the checkout from `extension/`. The Inter license ships in `extension/assets/Inter-OFL.txt`. English and Swedish titles come from `extension/_locales/`. Store media and descriptions live under `store/`, with Swedish images in `store/sv/`.

Independent project by Hampus Seeberg. Unaffiliated with Esplay, FACEIT or Valve.
