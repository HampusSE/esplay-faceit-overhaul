# Overtime for Esplay

[Svenska](README.md) · **English**

Overtime shows recent form and FACEIT Elo in the CS2 match lobby on Esplay. If someone’s won five in a row, you can see how they’ve done over their last 30 matches.

**[Install in Chrome or Brave](https://chromewebstore.google.com/detail/pphgkhnfckbojdlagldclglaokjhhmlg?hl=en)** · [See a ten-match example](https://overtime-esplay.seeberghampus.workers.dev/) · [Download 1.1.0 (ZIP)](https://github.com/HampusSE/esplay-faceit-overhaul/releases/download/v1.1.0/Overtime-1.1.0.zip)

[![Recent form for a sample player on Esplay](store/02-form.png)](store/02-form.png)

## Check form in the lobby

Reload [Esplay](https://esplay.com/) after installation and open a match. Click the stats below a player’s name. Switch between the last **5**, **10** and **30** matches to compare win rate, K/D and Elo changes. Click a result to open the match.

Played with or against each other before? Enter your Esplay username under **Stats** in the extension popup to see previous encounters. You don’t need a separate account.

## Keep Esplay’s layout or switch to the sidebar

Choose [Layout → Original](store/04-controls.png) to keep Esplay’s navigation. With [FACEIT Overhaul](store/01-overhaul.png), press **Alt+J** to search the sidebar, move with the arrow keys and press **Enter** to open a page. Both layouts include player stats and map tools. FACEIT cards on Steam profiles are off by default.

## Compare maps

Open [Map comparison](store/03-veto.png) during the veto. Check how many matches each percentage represents. Move or resize the panel if it covers the veto.

Want to see where opponents usually start a round? [Scout](https://github.com/HampusSE/esplay-scout) reads your CS2 demos and works with either layout.

<details>
<summary>How the stats work</summary>

Overtime uses up to 30 completed matches per player. In the [ten-match example](https://overtime-esplay.seeberghampus.workers.dev/), the player has 164 kills and 131 deaths over 205 rounds.

- **K/D** · 164 kills divided by 131 deaths gives **1.25**.
- **K/R** · 164 kills divided by 205 rounds gives **0.80**.

Overtime shows the change in Esplay Elo only when every selected match includes an Elo change. The team’s average FACEIT Elo includes only players with a matching FACEIT profile.

Shared matches count once per team. Games where current teammates faced each other are excluded. Two players need at least three matches on the same team to appear as a pair.

**Which map gets highlighted?** Overtime looks for the largest gap in win rates among the remaining maps. Each team needs at least four results covering at least half its lineup.

If two maps have the same gap, Overtime compares the smaller match count on each map. Say the teams have played 4 and 12 matches on Mirage and 6 and 8 on Nuke. **Nuke** wins because 6 beats 4. If those counts also tie, veto order decides.

</details>

## Install from ZIP

The Chrome Web Store updates the extension automatically. If it still lists an older version, [download 1.1.0 here](https://github.com/HampusSE/esplay-faceit-overhaul/releases/download/v1.1.0/Overtime-1.1.0.zip).

1. Extract the ZIP and keep the folder in place. Disable other copies of Overtime.
2. Open `chrome://extensions` or `brave://extensions`. Enable **Developer mode** and choose **Load unpacked**.
3. Select the folder containing `manifest.json` and reload [Esplay](https://esplay.com/).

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

[Privacy](PRIVACY.md)
