export default `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Esplay stats and FACEIT Elo for CS2 | Overtime</title>
  <meta name="description" content="Overtime is a Chrome extension for Esplay. Compare CS2 player stats over 5, 10 or 30 matches, check FACEIT Elo and see map win rates before your first ban.">
  <meta name="google-site-verification" content="hvmLqPB8meKSvNtuVRmcbFjliNdrvanowGaH49nPTMI">
  <link rel="canonical" href="https://overtime-esplay.seeberghampus.workers.dev/">
  <style>
    :root { --accent: #ff8548 }
    :root { color-scheme: dark; --ink: #f5f6f7; --muted: #b6bcc6; --rule: #30353d; }
    * { box-sizing: border-box }
    body { margin: 0; background: #101216; color: var(--ink); font: 1rem/1.6 system-ui, sans-serif }
    main, header, footer { width: min(1110px, 90%); margin: auto }
    header, nav, .brand, .actions, footer { display: flex; align-items: center; flex-wrap: wrap; gap: 12px 24px }
    header, footer { justify-content: space-between; font-size: .9rem; padding-block: 22px }
    header { border-bottom: 1px solid var(--rule) }
    .brand { gap: 10px; font-size: 1.24rem; font-weight: 750; letter-spacing: -.04em }
    svg { color: var(--accent) }
    a { color: var(--ink); text-underline-offset: .22em; text-decoration-color: var(--muted) }
    a:hover { color: var(--accent) }
    a:focus-visible { outline: 3px solid var(--accent); outline-offset: 5px }
    .hero { display: grid; grid-template-columns: 1.1fr 1fr; align-items: center; gap: 6%; padding-block: clamp(42px, 7vw, 92px) }
    h1, h2, p, figure { margin: 0 }
    h1 { font-size: clamp(2.4rem, 5vw, 4.3rem); line-height: 1.02; letter-spacing: -.055em; text-wrap: balance }
    p { color: var(--muted); margin-top: 16px }
    .hero p { font-size: 1.1rem; max-width: 46ch }
    .actions { margin-top: 28px; font-size: .94rem }
    .install { background: var(--accent); color: #101216; font-weight: 720; padding: 12px 19px; border-radius: 9px; text-decoration: none }
    .install:hover { background: white; color: #101216 }
    figure { background: #1a1e24; border: 1px solid #373c45; border-radius: 18px; padding: clamp(16px, 2.7vw, 32px); box-shadow: 0 16px 42px #0002 }
    figcaption { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-weight: 650; font-size: 1.1rem }
    small, th, footer { color: var(--muted); font-weight: 500 }
    small, th { font-size: .82rem }
    figure p { font-size: .91rem }
    .guide { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4%; border-block: 1px solid var(--rule); padding-block: 38px }
    h2 { font-size: 1.21rem; letter-spacing: -.025em; line-height: 1.25 }
    .guide p { margin-top: 10px; font-size: .96rem }
    strong { color: var(--ink); font-weight: 600 }
    @media (max-width: 850px) {
      main, header, footer { max-width: 600px }
      .hero, .guide { grid-template-columns: 1fr; gap: 28px }
      h1 { font-size: clamp(2.15rem, 9.3vw, 3.65rem) }
      .hero p { font-size: 1rem }
      nav, .actions { gap: 12px 18px }
    }
    .form { display: flex; gap: 5px; list-style: none; padding: 0; margin: 22px 0 }
    .form li { flex: 1; text-align: center; padding: 8px 0; border-radius: 5px; background: #254237; color: #a4f6c4; font-weight: 700 }
    .form .loss { background: #4b3036; color: #ffb1b8 }
    dl { display: grid; grid-template-columns: repeat(3, 1fr); margin: 0 }
    dt { color: var(--muted); font-size: .85rem }
    dd { margin: 0; font-size: 1.65rem; letter-spacing: -.04em; font-weight: 650; font-variant-numeric: tabular-nums }
    @media (max-width: 420px) { .form { gap: 3px } dd { font-size: 1.35rem } }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
        <circle cx="16" cy="16" r="13"/><path d="M16 7v9l6 3.5" stroke-linecap="round"/>
      </svg>
      Overtime
    </div>
    <nav>
      <a href="https://github.com/HampusSE/esplay-faceit-overhaul">GitHub</a>
      <a href="https://github.com/HampusSE/esplay-faceit-overhaul#svenska">På svenska</a>
    </nav>
  </header>
  <main>
    <div class="hero">
      <div>
        <h1>Esplay stats in your match room</h1>
        <p>Overtime is a free Chrome extension for Esplay. Click a player’s stats to check their recent CS2 matches, FACEIT Elo and previous games with you.</p>
        <div class="actions">
          <a class="install" href="https://chromewebstore.google.com/detail/pphgkhnfckbojdlagldclglaokjhhmlg">Get Overtime for Chrome</a>
          <a href="https://github.com/HampusSE/esplay-faceit-overhaul/blob/main/store/02-form.png">See the scoreboard</a>
        </div>
      </div>
      <figure>
        <figcaption>Last 10 matches <small>Example player</small></figcaption>
        <ol class="form" aria-label="Wins and losses, newest first">
          <li>W</li><li>W</li><li class="loss">L</li><li>W</li><li>W</li>
          <li class="loss">L</li><li>W</li><li class="loss">L</li><li>W</li><li>W</li>
        </ol>
        <dl>
          <div><dt>Win rate</dt><dd>70%</dd></div>
          <div><dt>K/D</dt><dd>1.25</dd></div>
          <div><dt>K/R</dt><dd>0.80</dd></div>
        </dl>
        <p>164 kills, 131 deaths, 205 rounds. Overtime divides total kills by total rounds to calculate K/R.</p>
      </figure>
    </div>
    <div class="guide">
      <section>
        <h2>Where do I see my stats?</h2>
        <p>Install in Chrome or Brave and reload Esplay. Open a match and click the numbers under a name. In <a href="https://github.com/HampusSE/esplay-faceit-overhaul/releases/tag/v1.1.0">Overtime 1.1.0</a> you can compare <strong>5, 10 or 30 matches</strong>.</p>
      </section>
      <section>
        <h2>Which map should we ban?</h2>
        <p>Open <strong>Map comparison</strong> during the veto. Check how many matches each team played on a map before comparing win rates. A win shared by five teammates counts once.</p>
      </section>
      <section>
        <h2>Can I keep my layout?</h2>
        <p>Yes. Choose <strong>Layout → Original</strong> or switch to the FACEIT sidebar. Both show the same stats. For CS2 demo analysis, try <a href="https://github.com/HampusSE/esplay-scout">Scout for Esplay</a>.</p>
      </section>
    </div>
  </main>
  <footer>
    <span>By Hampus Seeberg. Independent of Esplay, FACEIT and Valve.</span>
    <a href="https://github.com/HampusSE/esplay-faceit-overhaul/blob/main/PRIVACY.md">Extension privacy</a>
    <a href="/privacy">Service privacy</a>
  </footer>
</body>
</html>`;

export function sitemap(method) {
  const document = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://overtime-esplay.seeberghampus.workers.dev/</loc></url>
</urlset>
`;
  return new Response(method === 'HEAD' ? null : document, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}
