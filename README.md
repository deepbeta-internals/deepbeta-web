# Deepbeta Web

Marketing site for **DeepBeta Capital** — `www.deepbeta.com` · `deepbeta.mn`.

A 13-model quantitative ML investing platform. The site links to the internal
**Brainy** platform at `https://brainy.deepbeta.mn/`.

## Stack

Static — no bundler. One standard-library Python step at deploy generates the `/mn/` and
`/ko/` pages (see *Languages & SEO*); on any other host, run it into the output directory too.

- [index.html](index.html) — the home page: who we are and what we do, in short chapters
- [technology/index.html](technology/index.html), [results/index.html](results/index.html),
  [platform/index.html](platform/index.html) — the detail pages
- [styles.css](styles.css), [script.js](script.js) — shared by every page
- `logo/` — brand assets (the page sets the wordmark as live text; the icons and `og-image.jpg` come from here).
  The logo set is in `logo/deepbeta/` (see *Brand logos*)
- `i18n/mn.json`, `i18n/ko.json` — Mongolian / Korean page text and meta tags
- `robots.txt`, `sitemap.xml`, `favicon.ico`
- `data/brainy-platform.json` — the Brainy endpoint catalogue behind the platform section
- `tools/` — the exporters (endpoint catalogue, paper book), the logo builder and the language-page builder

## Page structure & design conventions

**The home page introduces the company; the detail lives one click away.** A first-time visitor
should learn who we are, what we do, how it works, that we are looking for investors and how to reach us in
about ten screens. Model cards, pipeline layers and API routes belong on the detail pages,
with a short summary and a link from the home page. Before adding a block to `index.html`, ask
whether a visitor deciding to talk to us needs it, or whether it belongs on a detail page.

**Four rules for the text** (31 Dec 2026):

1. **B2B only.** We sell to businesses, never to individuals. The hero, the company facts, the services
   intro, the footer and the search description all say so; keep new text in line with it.
2. **Introduce, don't report.** Technical facts (markets, agents, the daily run, how a model is tested) are
   fine. Performance figures are not published: see *Track record*.
3. **Decks go out by e-mail.** No page links a deck: see *Decks and investor information*.
4. **We are looking for investors**, and `#investors` says it with the technology. An investor buys equity and
   becomes a shareholder of Deep Beta Technology LLC. It is not fund management: that is done with our partner
   firms (unnamed here, see *Partner* below), so never write that we manage an investor's money. No valuation,
   round, terms or expected return on the site.

Each page is told as numbered chapters. A chapter is a `<section data-chapter="NN">` with a
`.chap-tag` (number + name) and a headline.

**Home (`/`, `index.html`)**

| # | id | What it says |
|---|----|--------------|
| 00 | `#top` (hero) | The one-line claim and what we do in plain words, over the ridgeline terrain and the live tape |
| 01 | `#company` | The belief statement, who we are (one paragraph, four facts), mission / vision / promise (the one chapter on paper) |
| — | `.numbers` | What runs every day: markets, calls, risk per trade, custody |
| 02 | `#services` | The three practices, with partners and showcases |
| 03 | `#approach` | The daily run in six plain steps, and the platform band (links to /technology/, /platform/) |
| 04 | `#difference` | A desk by hand and with DeepBeta (from the pitch deck), a link to /results/ |
| 05 | `#investors` | We are looking for investors: the technology in three facts, an investor is an owner of the company (not fund management), a request by e-mail |
| 06 | `#founder` | The founder and the founder's former collaborations (`#partners`) |
| 07 | `#contact` | Contact, and three requests by e-mail: company introduction, partner overview, investor information |

**Detail pages** — each opens with a `.page-top` chapter (the page's `h1` and an "on this page"
`.toc`) and closes with the `.next` band (the other pages and the contact).

| Page | Chapters |
|------|----------|
| `/technology/` | 01 `#engine`: models (`#models`), selection (`#selection`), inputs (`#features`), markets and session clocks (`#assets`) · 02 `#stack`: the daily run, side pipelines, integrations, the seven layers · 03 `#principles` |
| `/results/` (named "Proof") | 01 `#proof`: the four steps (`#ladder`), daily checks (`#checks`), the track record on request (`#record`). Not in the header nav: reached from the home page, the footer and the "keep reading" bands |
| `/platform/` | 01 `#platform`: access (`#access`), quick start (`#api`), desks (`#desks`), endpoint explorer (`#endpoints`) |

- **Shared header and footer.** They are copied into all four pages and must stay identical
  (only the language links differ, pointing at that page's translations): the builder fails if
  they drift. Change them in all four files at once. Links to the site's own pages are
  root-absolute (`/#services`, `/results/`); the builder moves them under `/mn/` and `/ko/`.

- **Showcases.** A practice row in `#services` can end with `.practice-case` lines: the client's
  mark (`.logo-plate`, files in `logo/clients/`) and one sentence saying what was built. Marks are
  shown in their own colours on transparent (no plate behind them; use a transparent PNG), and a
  mark links to the client's website in a new tab (`<a class="logo-plate" href="…"
  target="_blank" rel="noopener">`). Each practice row is a `<div>` whose `.practice-go` link
  covers the row, which is what lets a link sit inside it. Label the relationship as it is:
  "Partner" for a firm that applies our solutions,
  "Showcase" for work built for a client (Unu Munkhiin Ekhlel LLC — Өнө мөнхийн эхлэл ХХК in
  Mongolian — art21.mn). Name a firm only with their consent, and claim only what is true of
  the relationship. A mark with its own alt text per language gets a `data-i18n` key
  (`case.unu.logo`); that is also how a page swaps in the mark in its own script.
  When a name must stay private, use `.logo-plate.is-withheld` (an abstract blurred mark) and a
  sentence that names nobody. Never blur a real logo with CSS: the page source would still name the firm. A practice with
  no client yet says so (`.practice-case.is-open`).
  **Both partner firms are withheld, and the broker is not named either** (23 Dec 2026). That covers
  text, alt text, links, meta tags, file names and commit messages: this repo is public.
- **Founder's former collaborations** (`#partners`, inside `#founder`). Personal engagements of the
  founder before DeepBeta, never partnerships of the firm, and the caption says so. Each
  `.collab-card` starts with a `.collab-logo` tile: the mark centred on a dark tile, sized by its
  `width`/`height` attributes, with `alt=""` because the name is set right beside it. Originals
  are kept in `partner/founder-collaboration/`; the web versions in `logo/collab/` are made for
  the dark page (Anna's slate "ANNA" set in paper, orange kept; Upwork's black mark in paper on
  transparent). A mark with its own ground fills the tile (`.is-fill`, Deerfield Green); a firm
  with no mark on file shows its initials (`.is-text`, EIP Holding). Names as the firms use them:
  Anna Asset Management (Oslo), which manages Anna Fund. Upwork is listed as the platform where
  the founder built a global reputation. Locations are translated (`partners.loc.*`); firm names
  stay in Latin script.
- **The founder's name** is "Nyam-Ochir Bold" in English, "Болдын Ням-Очир" in Mongolian
  (patronymic first) and "냠오치르 볼드" in Korean, with the Latin spelling as a `<small>` line
  under the name on those two pages (`founder.p`, `about.f3.v`).
- **The green full stop.** The wordmark is "DeepBeta." with a green dot, so every headline closes
  with `<span class="pt">.</span>`. Keep it on new headlines, in all three languages.
- **Type.** Inter Tight for headlines, Inter for text, JetBrains Mono only for evidence
  (numbers, labels, code). Colours are the custom properties at the top of `styles.css`.
- **Motion.** `data-rv` fades an element in when it scrolls into view (`style="--d:1"` staggers
  it); `data-count="13"` counts a numeral up. Everything is visible without JavaScript and still
  when the visitor prefers reduced motion.
- **The chapter rail** on wide screens is built by `script.js` from the `data-chapter`
  sections (only on pages with two or more). The nav marks the current page's link, and on the
  home page the link of the chapter on screen; a chapter can borrow another's link with `data-nav`.
- **Nothing shown as live unless it is.** The tape stays hidden until the price feed answers,
  and the session clocks are computed in the browser from regular exchange hours.
- The hero terrain is decoration drawn from noise, not data. Performance numbers appear nowhere.

## Brand logos

The wordmark is "DeepBeta." in Inter Tight ExtraBold, letter-spacing -0.03em, gold `#e3b341` with
a green full stop `#2fbf71` (on light backgrounds: `#b48616` and `#1b6d4c`). The symbol is its
first letter and its full stop, "D.", on a rounded tile, and it is the favicon.

`logo/deepbeta/svg/` holds the masters (letters outlined, so they open anywhere without the font);
`logo/deepbeta/png/` the same files as PNG, transparent where there is no tile.

| File | What | Use it on |
|------|------|-----------|
| `deepbeta-symbol-dark` / `-light` / `-gold` | "D." on an ink, paper or gold tile | App icons, avatars, social profiles |
| `deepbeta-symbol-black` / `-white` | One colour, letters cut out of the tile | Print, stamps, single-colour uses |
| `deepbeta-mark-on-dark` / `-on-light` / `-black` / `-white` | "D." without a tile | Small spaces where the tile would crowd |
| `deepbeta-wordmark-on-dark` / `-on-light` / `-black` / `-white` | "DeepBeta." | Documents, slides, the default logo |
| `deepbeta-lockup-on-dark` / `-on-light` / `-black` / `-white` | Symbol + "DeepBeta." | Letterheads, decks, partner pages |
| `deepbeta-favicon.svg` | The symbol with larger letters, for 16–48 px | The browser tab (linked in every page's head) |

`favicon.ico` (16, 32, 48), `logo/icon-192.png` and `logo/apple-touch-icon.png` (full square: iOS
rounds it) are drawn from the same outlines. Everything here is generated by
[tools/build_brand_logos.py](tools/build_brand_logos.py) from the Inter Tight variable font
(SIL Open Font License); change the colours or proportions there and re-run it, don't edit the
files by hand.

## Track record

Performance figures (returns, win rates, drawdowns, the paper book) are **not on the site** and not in this
repo's served files. Since 31 Dec 2026 the track record goes out by e-mail to businesses and investors who ask;
`/results/` explains the method and ends with that request. Don't put a single good number back on a page: a
result needs its account type, start date and caveat beside it, which is what the e-mailed record is for.

[tools/export_focus_book.py](tools/export_focus_book.py) still writes the paper book to `data/focus-book.json`
for use on this computer. No page reads that file and git ignores it: everything committed here is served.

The figures that do appear describe the engine, not its returns. When the engine changes, update the English
text and the same keys in `i18n/mn.json` and `i18n/ko.json`:

| Where | Keys | What |
|-------|------|------|
| `/` `.numbers`, `#approach`, `#difference` | `num.*`, `how.*`, `diff.*` | What runs every day, the six steps, the before / after table |
| `/` `#investors` | `inv.*` | Agents on watch, candidates tested, minutes from data to decision |
| `/technology/` `#stack` | `glance.*`, `clock.*`, `lane.*`, `flows.*` | The daily run, its clock, the three side pipelines, integrations |
| `/technology/` `#selection` | `select.*`, `split.*`, `lesson.*`, `team.p` | How a model is chosen (70 / 20 / 10, the October lesson) |
| `/results/` | `ladder.*`, `check.*` | The four steps to real money, the daily checks |

The countdown in the daily clock is computed in the browser from 00:00 UTC, when the daily candle closes.

## Languages & SEO

Each page in each language is its own URL so search engines index all of them:
`/`, `/technology/`, `/results/`, `/platform/` in English, and the same under `/mn/` and `/ko/`.
The translated pages are **generated** by [tools/build_i18n_pages.py](tools/build_i18n_pages.py):
for each English page it swaps in the translations from `i18n/<lang>.json` (every element with
a `data-i18n` key; keys without a translation stay English), rewrites `<html lang>`, the title,
description, canonical and social tags (the head tags marked `data-seo`; per-page title and
description come from `meta.pages` in the JSON) and moves links to the site's own pages under
`/<lang>/`. It fails the deploy if the markup stops matching or if the shared header or footer
differs between pages, so a broken page never ships.

**The generated pages are committed** (`mn/…`, `ko/…`), so a local preview and a branch deploy
both have them. After any change to an English page or `i18n/*.json`, regenerate and commit
them with the change:

```bash
python3 tools/build_i18n_pages.py .
git add mn ko
```

Never edit the pages under `mn/` or `ko/` by hand; the next run overwrites them.

- To change or add a translation, edit `i18n/<lang>.json`, not `script.js`.
- **Mongolian must be exact.** Write what the English line means, in plain sentences, not word for word.
  A term that is more exact in English stays in English, as in the pitch decks: quant («квант» is
  *quantum*), backtest, walk-forward, stop-loss, take-profit, Paper Desk, demo, live, Treasury,
  endpoint, route. The other terms: client «харилцагч», call «дохио», feature «үзүүлэлт», dashboard
  «самбар», morning brief «өглөөний тойм», engine «систем», models «моделиуд», investor «хөрөнгө
  оруулагч», shareholder «хувьцаа эзэмшигч», fund management «хөрөнгө
  оруулалтын сангийн менежмент», e-mail «имэйл».
  We do not hold assets: «хадгалдаггүй» («кастодиан» is the custodian firm). Have a changed line
  read by a Mongolian speaker.
- New translatable text needs a `data-i18n="key"` and an entry in each JSON. A key can be used
  on several pages (the nav, the "keep reading" cards).
- Use root-absolute paths (`/styles.css`, `/data/…`, `/results/`) in the pages and `script.js`:
  the same markup is served from `/mn/` and `/ko/`.
- Adding a page: create `<name>/index.html` with the shared header and footer, add `<name>` to
  `PAGES` in the builder, its title and description to `meta.pages` in each JSON, its three URLs
  to `sitemap.xml`, and the folder to the copy step in the deploy workflow.
- The canonical host is `https://www.deepbeta.mn/` — the canonical/hreflang tags, JSON-LD,
  `sitemap.xml` and `robots.txt` all use it.

## Brainy access key

The exporters read the live server with the Brainy access key. Put it in `.env`
(git-ignored; see [.env.example](.env.example)) or export it in the shell:

```bash
BRAINY_API_KEY=...      # sent as the X-Access-Key header
```

It is a master key (admin role): it must never appear in `index.html`,
`script.js` or anything under `data/`. The exported JSON holds numbers, paths and
descriptions only.

## Platform section · every desk, every endpoint

The `/platform/` page has the access instructions (key, browser sign-in,
`X-Access-Key` header, curl / Python / Node quick start), a card per desk with
its link, and a filterable explorer of every endpoint with an example link and a
copy-as-curl button. The desk cards are static HTML in `index.html`; the endpoint
list comes from `data/brainy-platform.json`, written by
[tools/export_platform.py](tools/export_platform.py):

```bash
python tools/export_platform.py           # read the live OpenAPI specs
python tools/export_platform.py --check   # ...and GET every light endpoint once to prove the links answer
```

Desks covered: Brainy dashboard, Paper Desk, live chart (TradingView), technical
desk (`technical.deepbeta.mn`), agents board (`agents.deepbeta.mn`),
options desk (`options.deepbeta.mn`), focus products, investor portal, live
dashboard, training GUI, server monitor and MLflow. Routes the OpenAPI specs
don't describe (live chart, agents, options, MLflow) are listed by hand in
`MANUAL` in the tool. New routes on the main API are not published until they get
a prefix in `ROUTES`; the tool prints what it left out.

The catalogue is regenerated by hand, not in CI, so the git diff can be reviewed
before it goes public. Server docstrings can name clients or internal files:
the tool prints a "review description" line for anything that looks like a file
path, and `DESCRIBE` overrides any wording that shouldn't be published. To add a
desk, add its card to `platform/index.html` with a matching `data-svc` id.

## Local preview

```bash
python3 tools/build_i18n_pages.py .   # rewrites mn/ and ko/ (committed); re-run after edits
python3 -m http.server 8080
# then open http://localhost:8080  (and /technology/, /results/, /platform/, /mn/, /ko/ …)
```

## Deploy to deepbeta.mn

Any static host works.

### Cloudflare Pages
1. Push this repo to GitHub/GitLab.
2. Cloudflare Pages → Create project → connect repo.
3. Build command: *(empty)* · Output dir: `/`.
4. Add custom domains `deepbeta.mn` and `www.deepbeta.com`.
5. Update DNS at your registrar per Cloudflare's instructions.

### Netlify
```bash
npx netlify deploy --prod --dir .
```
Then add `deepbeta.mn` and `www.deepbeta.com` as custom domains.

### GitHub Pages (current)
- Settings → Pages → Source is currently **"Deploy from a branch"** (`main`, `/`): every push publishes
  the repo root as it is, which is why the generated `mn/` and `ko/` pages are committed.
- [.github/workflows/pages.yml](.github/workflows/pages.yml) also deploys on every push.
  Both produce the same pages.
  Switching the source to "GitHub Actions" would make the workflow the only deployer.
- `CNAME` contains `www.deepbeta.mn`; the apex `deepbeta.mn` should only have GitHub's four A records
  (185.199.108–111.153) so it redirects to `www` over HTTPS.

## Brainy access for visitors

The Brainy platform is linked from the header, the home page's platform band, the
/platform/ page, the contact section and the footer. No credential is on the page or in its source: every desk shows
Brainy's own sign-in form, and keys are issued on request via
nyam-ochir@deepbeta.mn.

## Decks and investor information

No deck is linked from the site. The contact section (`req.intro`, `req.partner`, `req.investor`), the investor
chapter (`inv.cta`) and the Proof page (`record.cta`) each open an e-mail to nyam-ochir@deepbeta.mn with the
subject and three questions (company, name and role, what they would like to know) filled in. The subject is
translated, so the whole link sits inside the translated element and is written out in each JSON.

Never link a deck or copy one here: this repo is public and is served as it is, so a file in any folder can be
downloaded by anyone. Investor terms are given in person, after an NDA.

## Notes

- DeepAlpha was a previously cooperated organization and is **no longer**
  associated with DeepBeta Capital. Current entity: **DeepBeta Capital**.
- Founder: Nyam-Ochir Bold ·
  [LinkedIn](https://www.linkedin.com/in/nyamochirbold/) ·
  [Upwork](https://www.upwork.com/fl/nyamochirbold).
