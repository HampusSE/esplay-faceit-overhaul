# Overtime for Esplay

An independent Manifest V3 extension by HampusSE. Overtime brings a FACEIT-inspired desktop layout and CS2 stats to Esplay. Esplay handles matchmaking, parties, chat, vetoes and sign-in. Overtime has no automatic queue, ready, accept, ban or send action.

![Overtime for Esplay](store/promo-wide.png)

## Use Overtime

Load the `extension` directory as an unpacked extension in Chrome or Brave 120+ and refresh any open Esplay tabs. Keep the unpacked folder in place. The extension has no build step. When switching to a store installation, use only one copy at a time.

- **Layout** switches the desktop interface and includes the accent palette, GIF drafts, update notices and optional FACEIT cards on Steam profiles. Below 1040 CSS pixels the site keeps its compact navigation.
- **Stats** configures form, gather stats, individual numbers, streaks, player tags, map comparisons, encounters and FACEIT information. Set your Esplay username to enable shared results. Click a stat strip for match links and per-map results. Drag a panel by its header and resize it from the corner.
- **Style** previews a local banner and a name effect. Enable shared styles to see what other Overtime users have published.
- **Community** opens the suggestions board. To post, vote or publish a style, enter your Esplay name and verify the linked account through Steam OpenID. When Steam returns you to Overtime, the initiating extension connects automatically. Verification lasts 30 days. Disconnect removes local access. Delete shared data removes the community record along with its contributions.

The main controls support English, Svenska, Norsk, Suomi and Dansk. Some help text and service responses are in English. Other enhancements may place their own elements in the same room. Turn off overlapping features if you keep several extensions installed. Overtime has its own settings and shared content.

| Desktop | Room |
| --- | --- |
| ![New layout](store/01-overhaul.png) | ![Player form](store/02-form.png) |
| ![Team map comparison](store/03-veto.png) | ![Extension controls](store/04-controls.png) |

## What the numbers mean

Each player's window contains up to 30 unique, scored games from the public profile. K/D and K/R use total kills divided by total deaths and total rounds. A dash means insufficient data. Encounters are the intersection of two recent windows. A team's map rate pools player results, so teammates who played together can each contribute an observation. A missing FACEIT match leaves the badge blank. Map strength needs at least four games and 65% wins. The opening-duel tag uses Esplay's separate opening stats.

## Development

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
