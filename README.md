[![Overtime for Esplay by HampusSE](store/promo-wide.png)](https://github.com/HampusSE/esplay-faceit-overhaul/releases/latest)

<p align="center">
  <strong><a href="https://github.com/HampusSE/esplay-faceit-overhaul/releases/download/v1.0.4/Overtime-1.0.4.zip">Download Overtime 1.0.4 (.zip)</a></strong> &nbsp; · &nbsp;
  <a href="#install">Install</a> &nbsp; · &nbsp;
  <a href="#svenska">På svenska</a> &nbsp; · &nbsp;
  <a href="https://github.com/HampusSE/esplay-faceit-overhaul/releases/latest">Release notes</a> &nbsp; · &nbsp;
  <a href="https://overtime-esplay.seeberghampus.workers.dev/privacy">Privacy</a>
</p>

# Overtime for Esplay

See how each player has performed over their last 30 matches, compare both teams before a veto and find games you played together. Use the FACEIT-inspired desktop layout or keep Esplay’s original interface. Both support the same player tools.

## Install

1. **[Download Overtime-1.0.4.zip](https://github.com/HampusSE/esplay-faceit-overhaul/releases/download/v1.0.4/Overtime-1.0.4.zip)** and extract it to a folder you can keep. The folder should contain `manifest.json`.
2. Open `chrome://extensions` in Chrome or `brave://extensions` in Brave.
3. Turn on **Developer mode**, click **Load unpacked** and select the extracted folder.
4. Open [Esplay](https://esplay.com/) or reload your tab. Click the puzzle piece in your browser toolbar and select **Overtime**.

Keep the folder in place. This preview needs manual updates. If you switch to the Chrome Web Store version, disable the unpacked copy first. Each installation has its own settings.

<a id="svenska"></a>
<details>
<summary><strong>Installera i Chrome eller Brave på svenska</strong></summary>

1. [Ladda ner Overtime-1.0.4.zip](https://github.com/HampusSE/esplay-faceit-overhaul/releases/download/v1.0.4/Overtime-1.0.4.zip) och packa upp filen i en mapp som du kan behålla.
2. Öppna `chrome://extensions` i Chrome eller `brave://extensions` i Brave.
3. Slå på **Programmerarläge**, klicka på **Läs in opaketerat tillägg** och välj mappen som innehåller `manifest.json`.
4. Ladda om [Esplay](https://esplay.com/). Klicka på pusselbiten i webbläsaren och välj **Overtime**.

Behåll mappen på datorn. Stäng av den här versionen innan du installerar tillägget från Chrome Web Store. Inställningarna sparas separat.

</details>

## Try it in a match

| Choose your layout | Read the lineup |
| --- | --- |
| [![Overtime desktop and navigation](store/01-overhaul.png)](store/01-overhaul.png) | [![Recent form with sample players](store/02-form.png)](store/02-form.png) |
| Use **Layout** to switch designs, choose an accent or enable GIF drafts. Narrow windows keep compact navigation. | Click a player’s stats to open match links, streaks and map results. Enter your Esplay username under **Stats** for encounters. |
| **Compare the map pool** | **Make it yours** |
| [![Map comparison with sample teams](store/03-veto.png)](store/03-veto.png) | [![Overtime settings and style preview](store/04-controls.png)](store/04-controls.png) |
| Open **Map comparison** to see the win rate and sample size for both teams. Drag the panel by its header and resize it from the corner. | Pick a banner and name effect in **Style**. Turn individual stats on or off, including optional FACEIT cards on Steam profiles. |

Overtime never queues, accepts a match, bans a map or sends a message for you. If another extension shows the same stats, disable the overlapping tools in one of them.

## Community

Read suggestions without signing in. To share a style, post, comment or vote, enter your Esplay name in **Community** and verify your linked Steam account. Verification lasts 30 days. **Disconnect** removes local access. **Delete shared data** removes your community record and contributions.

The main controls support English, Svenska, Norsk, Suomi and Dansk. Some help text and service messages are in English.

## What the numbers mean

Each player's window contains up to 30 unique, scored games from the public profile. K/D and K/R use total kills divided by total deaths and total rounds. A dash means insufficient data. Encounters are the intersection of two recent windows. A team's map rate pools player results, so teammates who played together can each contribute an observation. A missing FACEIT match leaves the badge blank. Map strength needs at least four games and 65% wins. The opening-duel tag uses Esplay's separate opening stats.

## Development

To run from source, load the `extension` directory directly in a Chromium browser version 120 or later. No build step is required.

Use Node.js 24 and Python 3. From the repository root run

```sh
node --test tests/*.test.*
python package.py
```

The tests cover form, encounters, per-map calculations, reactions, authentication failures and the community handlers against temporary SQLite data. Packaging creates a versioned ZIP beside this repository, with the manifest at its root. Only files under `extension/` are packaged. The bundled Inter typeface includes its license in `extension/assets/Inter-OFL.txt`. Store media and the listing text live under `store/`.

The optional browser check uses a fresh temporary profile and the live public website. Run it from the repository root with Playwright available. Set `CHROMIUM_PATH` to an existing Playwright Chromium executable to use that installation.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
node tests/rooms.cjs
node tests/connection.cjs
```

The first check navigates to the matchmaking page without entering the queue. It tests a public completed match in both layouts and inserts a GIF into a local test field. The other two checks run simulated rooms, veto updates and a simulated identity provider. None of these tests use a personal browser profile.

## Service

The [Worker](https://overtime-esplay.seeberghampus.workers.dev/) serves the [privacy policy](https://overtime-esplay.seeberghampus.workers.dev/privacy), reaction images, shared styles and suggestions. It uses a dedicated EU D1 database. Game data is requested directly from Esplay and FACEIT by the browser. The service checks a public profile only during community verification. Keep access keys and deployment credentials outside the repository.

For the existing deployment run `npm ci` in `service/`, then `npm run check` for the Cloudflare dry run. The separate `npm run deploy` command publishes that Worker. For a different environment, bind a separate D1 database as DB in `cloudflare.config.ts`, execute every statement in `schema.sql` as a batch, and update the extension's service origin, privacy link and manifest host together. Never point a staging build at production for write tests.

## Release checks

Check the home cards, sidebar, events drawer, matchmaking page and responsive fallback. Visit a completed 5v5, open a player and compare the maps. Disable the overhaul and verify that the stat strips stay visible. Test a live gather, veto, party controls and accessible keyboard navigation before claiming full live coverage. Steam verification and chat sending require accounts. Website markup and public API availability can change.

Overtime is independent of Esplay, FACEIT, Valve, Esplay Enhancer and Elovate.
