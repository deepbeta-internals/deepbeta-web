/* Deep Beta Technology LLC — interactions */
(() => {
  const $  = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const prefersReducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---- year ---- */
  $$('[data-year]').forEach(y => { y.textContent = new Date().getFullYear(); });

  /* ---- live tape ----
     Crypto:  Binance public REST (no key, CORS-enabled) — last price and 24h % change.
     Macro:   optional JSON proxy endpoint you host (keeps any API keys server-side). Configure via
                <meta name="deepbeta-macro-url" content="https://…"> or window.DEEPBETA_MACRO_URL.
              Expected shape: { "AAPL": { "price": 309.4, "changePct": -1.84 }, … }
     The tape stays hidden until a feed has answered, so the page never shows an old price as live. */
  const tape = $('[data-tape]');
  if (tape) {
    const CRYPTO_API = 'https://api.binance.com/api/v3/ticker/24hr';
    const CRYPTO_REFRESH_MS = 10000;
    const MACRO_REFRESH_MS = 30000;
    const CRYPTO_SYMS = ['BTCUSD', 'ETHUSD', 'SOLUSD', 'BNBUSD', 'XRPUSD'];
    const MACRO_SYMS = ['DXY', 'SP500', 'NASDAQ', 'AAPL', 'NVDA'];
    const macroEndpoint =
      (window.DEEPBETA_MACRO_URL || '').trim() ||
      ($('meta[name="deepbeta-macro-url"]')?.content || '').trim();
    const track = $('[data-tape-track]', tape), clock = $('[data-tape-clock]', tape);
    const quotes = new Map();   // sym -> { price, chg, dir }
    let builtFor = '';

    const fmtPx = v => {
      const a = Math.abs(v);
      if (a >= 1000) return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (a >= 1)    return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
      return v.toFixed(4);
    };
    const paint = () => {
      const syms = [...CRYPTO_SYMS, ...MACRO_SYMS].filter(s => quotes.has(s));
      if (!syms.length) return;
      if (syms.join() !== builtFor) {
        builtFor = syms.join();
        /* the track is two identical halves (the loop slides one half); each half repeats the set
           so it is wider than any screen */
        const set = syms.map(s => `<span class="tk" data-sym="${s}"><span class="tk-s">${s}</span><span class="tk-p"></span><span class="tk-c"></span></span>`).join('');
        track.innerHTML = set.repeat(6);
      }
      $$('.tk', track).forEach(el => {
        const q = quotes.get(el.dataset.sym);
        if (!q) return;
        const px = fmtPx(q.price), p = el.children[1], c = el.children[2];
        if (p.textContent && p.textContent !== px) {   /* restart the flash on every real change */
          el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
        }
        p.textContent = px;
        if (Number.isFinite(q.chg)) {
          c.textContent = `${q.chg >= 0 ? '▲ +' : '▼ −'}${Math.abs(q.chg).toFixed(2)}%`;
          c.className = `tk-c ${q.chg >= 0 ? 'up' : 'down'}`;
        }
      });
      clock.textContent = 'LIVE';
      const at = document.createElement('i');   /* styles.css hides the time on phones */
      at.textContent = ' · ' + new Date().toTimeString().slice(0, 8);
      clock.append(at);
      tape.hidden = false;
    };
    const setQuote = (sym, price, chg) => { if (Number.isFinite(price)) quotes.set(sym, { price, chg }); };

    const toBinance = sym => sym.replace(/USD$/, 'USDT'); // BTCUSD -> BTCUSDT
    const fetchCrypto = async () => {
      try {
        const url = `${CRYPTO_API}?symbols=${encodeURIComponent(JSON.stringify(CRYPTO_SYMS.map(toBinance)))}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`Binance ${res.status}`);
        const byPair = new Map((await res.json()).map(d => [d.symbol, d]));
        CRYPTO_SYMS.forEach(sym => {
          const d = byPair.get(toBinance(sym));
          if (d) setQuote(sym, parseFloat(d.lastPrice), parseFloat(d.priceChangePercent));
        });
        paint();
      } catch (err) {
        /* keep the last good values; surface for debugging only */
        console.warn('[deepbeta] crypto feed unavailable:', err.message);
      }
    };
    const fetchMacro = async () => {
      try {
        const res = await fetch(macroEndpoint, { cache: 'no-store' });
        if (!res.ok) throw new Error(`macro ${res.status}`);
        const data = await res.json();
        MACRO_SYMS.forEach(sym => {
          const q = data && data[sym];
          if (q) setQuote(sym, parseFloat(q.price), parseFloat(q.changePct));
        });
        paint();
      } catch (err) {
        console.warn('[deepbeta] macro feed unavailable:', err.message);
      }
    };

    fetchCrypto();
    setInterval(fetchCrypto, CRYPTO_REFRESH_MS);
    if (macroEndpoint) { fetchMacro(); setInterval(fetchMacro, MACRO_REFRESH_MS); }
  }

  /* ---- Brainy platform: quick-start tabs, desk cards and the endpoint explorer ----
     Data: data/brainy-platform.json, written by tools/export_platform.py. It holds paths, methods,
     descriptions and example links only; the access key is never part of the page. */
  const pfRoot = $('#platform');
  if (pfRoot) {
    const pf = name => $(`[data-pf="${name}"]`, pfRoot);
    const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const flashLabel = (btn, msg) => {
      if (!btn.dataset.label) btn.dataset.label = btn.textContent;
      btn.textContent = msg;
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { btn.textContent = btn.dataset.label; }, 1400);
    };
    const copyText = (text, btn) => {
      const done = () => flashLabel(btn, 'copied');
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => flashLabel(btn, 'copy failed'));
      else flashLabel(btn, 'copy failed');
    };

    /* quick start: one snippet per language */
    const snippets = $$('.pf-pre', pfRoot);
    let codeLang = 'curl';
    pf('lang').addEventListener('click', e => {
      const b = e.target.closest('button[data-lang-code]');
      if (!b) return;
      codeLang = b.dataset.langCode;
      $$('button', pf('lang')).forEach(x => { const on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', String(on)); });
      snippets.forEach(p => { p.hidden = p.dataset.code !== codeLang; });
    });
    pf('copy-snippet').addEventListener('click', e => {
      const pre = snippets.find(p => p.dataset.code === codeLang);
      if (pre) copyText(pre.textContent, e.currentTarget);
    });

    /* endpoint explorer */
    const explorer = pf('explorer'), list = pf('list'), search = pf('q'), pick = pf('svc');
    const st = { cat: null, order: [], svc: '', m: '', q: '', open: new Set() };
    const label = sid => $(`.svc[data-svc="${sid}"] h3`, pfRoot)?.textContent || sid;
    const bare = url => url.replace(/^https?:\/\//, '');
    const curlFor = (svc, e) => {
      const flags = (e.m === 'GET' ? '' : `-X ${e.m} `) + ((e.x || []).includes('stream') ? '-N ' : '');
      return `curl ${flags}-H "X-Access-Key: $BRAINY_KEY" '${e.try || svc.host + e.p}'`;
    };
    const matches = (sid, e) => {
      if (st.svc && sid !== st.svc) return false;
      if (st.m && e.m !== st.m) return false;
      if (!st.q) return true;
      const hay = `${e.m} ${e.p} ${e.d} ${label(sid)} ${(e.req || []).join(' ')} ${(e.opt || []).join(' ')} ${(e.x || []).join(' ')}`.toLowerCase();
      return st.q.split(/\s+/).every(w => hay.includes(w));
    };

    const rowHtml = (sid, e, i) => {
      const path = esc(e.p).replace(/\{(\w+)\}/g, '<i>{$1}</i>');
      const head = e.try
        ? `<a class="ep-p" href="${esc(e.try)}" target="_blank" rel="noopener" title="Open the example: ${esc(e.try)}">${path}</a>`
        : `<span class="ep-p">${path}</span>`;
      const needs = (e.req || []).length ? ` · needs <code>${e.req.map(esc).join('=</code> <code>')}=</code>` : '';
      const opt = (e.opt || []).length ? ` <span class="ep-opt">· params ${esc(e.opt.join(' · '))}</span>` : '';
      return `<li class="ep-row">
        <span class="ep-m ${e.m === 'GET' ? 'get' : 'set'}">${esc(e.m)}</span>
        <div>${head}${(e.x || []).map(f => `<span class="ep-x">${esc(f)}</span>`).join('')}
          <div class="ep-d">${esc(e.d)}${needs}${opt}</div></div>
        <button type="button" class="ep-copy" data-copy="${esc(sid)}|${i}" aria-label="Copy a curl command for ${esc(e.m)} ${esc(e.p)}">curl</button>
      </li>`;
    };

    const renderExplorer = () => {
      const filtered = !!(st.q || st.svc || st.m);
      let shown = 0, total = 0;
      const html = st.order.map(sid => {
        const svc = st.cat.services[sid], all = svc.endpoints;
        total += all.length;
        const rows = all.map((e, i) => (matches(sid, e) ? rowHtml(sid, e, i) : '')).filter(Boolean);
        if (!rows.length) return '';
        shown += rows.length;
        const open = filtered || st.open.has(sid);
        return `<details class="ep-g" data-sid="${esc(sid)}"${open ? ' open' : ''}>
          <summary><span class="ep-g-name">${esc(label(sid))}</span><span class="ep-g-host">${esc(bare(svc.host))}</span>
            <span class="ep-g-n">${rows.length === all.length ? all.length : `${rows.length} of ${all.length}`} endpoint${all.length === 1 ? '' : 's'}</span></summary>
          <ul class="ep-rows">${rows.join('')}</ul>
        </details>`;
      }).join('');
      list.innerHTML = html || '<p class="ep-empty">No endpoint matches. Try fewer words, or set the desk to “all desks”.</p>';
      pf('count').textContent = filtered ? `${shown} of ${total} endpoints` : `${total} endpoints · ${st.order.length} desks`;
    };

    const showDesk = sid => {
      st.svc = sid; pick.value = sid;
      renderExplorer();
      explorer.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    };

    const initPlatform = cat => {
      if (!cat || !cat.services) throw new Error('catalogue has no services');
      st.cat = cat;
      /* the cards' order first, then any group the server grew that has no card yet */
      const carded = $$('.svc[data-svc]', pfRoot).map(c => c.dataset.svc).filter(sid => cat.services[sid]);
      st.order = [...carded, ...Object.keys(cat.services).filter(sid => !carded.includes(sid))];
      const totalEl = pf('total');
      if (totalEl) totalEl.textContent = st.order.reduce((n, sid) => n + cat.services[sid].endpoints.length, 0);
      pick.innerHTML = '<option value="">all desks</option>' +
        st.order.map(sid => `<option value="${esc(sid)}">${esc(label(sid))}</option>`).join('');
      $$('.svc-eps[data-show]', pfRoot).forEach(b => {
        const svc = cat.services[b.dataset.show];
        if (!svc) return;
        const n = svc.endpoints.length;
        b.textContent = `${n} endpoint${n === 1 ? '' : 's'} →`;
        b.setAttribute('aria-label', `Show the ${n} ${label(b.dataset.show)} endpoints`);
        b.hidden = false;
      });
      pf('foot').innerHTML = `Example links fill path parameters with sample values (GOLD, BTCUSD, bar-feed …) and open in a new tab; sign in once per host.
        The <b>curl</b> button copies the command with <code>$BRAINY_KEY</code> in place of your key.
        Catalogue read from the live OpenAPI specs on ${esc(String(cat.generated_utc || '').slice(0, 16))} UTC.`;

      pfRoot.addEventListener('click', e => {
        const b = e.target.closest('.svc-eps[data-show]');
        if (b) showDesk(b.dataset.show);
      });
      list.addEventListener('click', e => {
        const b = e.target.closest('.ep-copy[data-copy]');
        if (!b) return;
        const [sid, i] = b.dataset.copy.split('|'), svc = st.cat.services[sid];
        copyText(curlFor(svc, svc.endpoints[+i]), b);
      });
      list.addEventListener('toggle', e => {  /* remember what was opened while no filter is set */
        const g = e.target.closest?.('.ep-g');
        if (!g || st.q || st.svc || st.m) return;
        if (g.open) st.open.add(g.dataset.sid); else st.open.delete(g.dataset.sid);
      }, true);
      search.addEventListener('input', () => { st.q = search.value.trim().toLowerCase(); renderExplorer(); });
      pick.addEventListener('change', () => { st.svc = pick.value; renderExplorer(); });
      pf('method').addEventListener('click', e => {
        const b = e.target.closest('button[data-m]');
        if (!b) return;
        st.m = b.dataset.m;
        $$('button', pf('method')).forEach(x => { const on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', String(on)); });
        renderExplorer();
      });

      explorer.hidden = false;
      renderExplorer();
    };

    fetch('/data/brainy-platform.json', { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw new Error(`catalogue ${r.status}`); return r.json(); })
      .then(initPlatform)
      .catch(err => console.warn('[deepbeta] endpoint catalogue unavailable:', err.message)); /* the desk cards still link out */
  }

  /* ---- language ----
     Each language is its own pre-rendered page (/, /mn/, /ko/, /technology/, /mn/technology/ …
     see tools/build_i18n_pages.py) so search engines can index all three. Remember an explicit
     choice: the inline script in <head> sends a returning visitor who picked МН or KO from an
     English page to the same page in their language. Crawlers never have a stored choice, so
     they always get the URL they asked for. */
  $$('.lang-switch a[data-lang]').forEach(a => a.addEventListener('click', () => {
    try { localStorage.setItem('deepbeta-lang', a.dataset.lang); } catch {}
  }));

  /* ---- market sessions ----
     Local time and regular-hours state of each exchange, computed in the visitor's browser.
     data-hours holds the sessions as minutes after local midnight ("540-690,750-930" = a lunch break).
     Exchange holidays are not modelled; the note under the board says so. */
  const sessions = $('[data-sessions]');
  if (sessions && window.Intl?.DateTimeFormat) {
    try {
      const rows = $$('li[data-tz]', sessions).map(li => ({
        li, time: $('[data-mk-time]', li),
        fmt: new Intl.DateTimeFormat('en-GB', { timeZone: li.dataset.tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
        hours: li.dataset.hours.split(',').map(r => r.split('-').map(Number)),
      }));
      const utc = $('[data-utc]', sessions), pad = n => String(n).padStart(2, '0');
      const tick = () => {
        const now = new Date();
        rows.forEach(r => {
          const p = Object.fromEntries(r.fmt.formatToParts(now).map(x => [x.type, x.value]));
          const mins = (+p.hour % 24) * 60 + +p.minute;
          const open = p.weekday !== 'Sat' && p.weekday !== 'Sun' && r.hours.some(([a, b]) => mins >= a && mins < b);
          r.time.textContent = `${pad(+p.hour % 24)}:${p.minute}`;
          r.li.dataset.state = open ? 'open' : 'closed';
        });
        if (utc) utc.textContent = `UTC ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}`;
      };
      tick();
      setInterval(tick, 15000);
    } catch (err) {
      console.warn('[deepbeta] session clocks unavailable:', err.message);
    }
  }

  /* ---- daily clock ----
     The run follows the daily candle, which closes at 00:00 UTC = 08:00 in Ulaanbaatar (UTC+8, no
     daylight saving). The schedule itself is static HTML; this adds the local time there, the
     countdown to the next run, and lights the step in progress during the 40-minute run. */
  const dayClock = $('[data-clock]');
  if (dayClock) {
    const nowEl = $('[data-clock-now]', dayClock), ubEl = $('[data-ub-time]', dayClock), nextEl = $('[data-ub-next]', dayClock);
    const stops = $$('.clock-line li[data-at]', dayClock), pad2 = n => String(n).padStart(2, '0');
    const tickClock = () => {
      const d = new Date(), s = d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds();
      const ub = (s + 8 * 3600) % 86400, left = 86400 - s, min = s / 60;
      ubEl.textContent = `${pad2(Math.floor(ub / 3600))}:${pad2(Math.floor((ub % 3600) / 60))}`;
      nextEl.textContent = `${pad2(Math.floor(left / 3600))}:${pad2(Math.floor((left % 3600) / 60))}:${pad2(left % 60)}`;
      stops.forEach((li, i) => {
        const from = +li.dataset.at, to = i < stops.length - 1 ? +stops[i + 1].dataset.at : 45;
        li.classList.toggle('now', min >= from && min < to);
      });
      nowEl.hidden = false;
    };
    tickClock();
    setInterval(tickClock, 1000);
  }

  /* ---- menu (small screens: the primary nav becomes a full-screen sheet) ---- */
  const root = document.documentElement, menuBtn = $('[data-menu]'), siteNav = $('#site-nav');
  const navLinks = siteNav ? $$('a', siteNav) : [];
  const setMenu = open => {
    root.classList.toggle('nav-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
  };
  menuBtn?.addEventListener('click', () => setMenu(!root.classList.contains('nav-open')));
  siteNav?.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  window.matchMedia?.('(min-width: 1280px)').addEventListener?.('change', e => { if (e.matches) setMenu(false); });

  /* ---- scroll reveals and count-ups ---- */
  const revealed = $$('[data-rv]');
  const countUp = el => {
    const to = +el.dataset.count, t0 = performance.now(), dur = 1300;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealed.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(countUp);
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    revealed.forEach(el => io.observe(el));
  }

  /* ---- the thesis reads itself in as it scrolls ---- */
  const manifesto = $('[data-words]');
  let words = [];
  if (manifesto && !prefersReducedMotion) {
    const text = manifesto.textContent.trim().split(/\s+/);
    manifesto.textContent = '';
    text.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w'; s.textContent = w;
      manifesto.append(s, i < text.length - 1 ? ' ' : '');
    });
    words = $$('.w', manifesto);
  }

  /* ---- pipeline: a gold spine fills, and steps light, as the list is read ---- */
  const pipe = $('[data-pipe]'), pipeSteps = pipe ? $$('.pipe-step', pipe) : [];
  if (pipe) {
    const dot = document.createElement('li');
    dot.className = 'pipe-dot'; dot.setAttribute('aria-hidden', 'true');
    pipe.append(dot);
    if (prefersReducedMotion) { pipe.style.setProperty('--p', 1); pipeSteps.forEach(s => s.classList.add('on')); }
  }

  /* ---- chapter rail + current nav link ----
     The nav holds links to pages (/technology/) and to chapters of the home page (/#services);
     the builder prefixes both with /mn or /ko on the translated pages. A page link is current on
     its own page; a chapter link is current while its chapter is on screen. */
  const chapters = $$('[data-chapter]'), depth = $('[data-depth]'), paper = $('.paper');
  const pathOf = p => p.replace(/index\.html$/, '');
  const here = pathOf(location.pathname);
  const navTargets = navLinks.map(a => {
    const u = new URL(a.getAttribute('href'), location.href);
    return { a, path: pathOf(u.pathname), hash: u.hash.slice(1) };
  });
  navTargets.forEach(t => {
    if (t.path === here && !t.hash) { t.a.classList.add('is-current'); t.a.setAttribute('aria-current', 'page'); }
  });
  const chapterLinks = navTargets.filter(t => t.path === here && t.hash);
  let depthLinks = [], depthY = [];
  if (depth && chapters.length > 1) {
    chapters.forEach(c => {
      /* the label is the chapter's own (already translated) tag */
      const a = document.createElement('a'), id = c.id || 'top', label = $('.chap-tag span', c)?.textContent;
      a.href = '#' + id; a.tabIndex = -1; a.dataset.for = id;
      if (label) { const s = document.createElement('span'); s.textContent = label; a.append(s); }
      a.append(c.dataset.chapter);
      depth.append(a);
    });
    depthLinks = $$('a', depth);
  }
  const measureDepth = () => { depthY = depthLinks.map(a => { const r = a.getBoundingClientRect(); return r.top + r.height / 2; }); };

  const head = $('[data-head]');
  let current = null, ticking = false;
  const onScroll = () => {
    ticking = false;
    const vh = window.innerHeight;
    head?.classList.toggle('is-stuck', window.scrollY > 24);

    let cur = chapters[0];
    for (const c of chapters) if (c.getBoundingClientRect().top <= vh * 0.42) cur = c;
    if (cur !== current) {
      current = cur;
      const id = cur?.id || 'top', navId = cur?.dataset.nav || id;   /* data-nav: show a chapter under another's link */
      chapterLinks.forEach(t => t.a.classList.toggle('is-current', t.hash === navId));
      depthLinks.forEach(a => a.classList.toggle('is-current', a.dataset.for === id));
    }
    if (paper && depthLinks.length) {   /* the rail is fixed: tone it by what is behind its middle */
      const r = paper.getBoundingClientRect(), mid = depthY.length ? depthY[Math.floor(depthY.length / 2)] : vh / 2;
      depth.dataset.tone = r.top < mid && r.bottom > mid ? 'paper' : '';
    }

    if (words.length) {
      const r = manifesto.getBoundingClientRect();
      const n = Math.ceil(clamp01((vh * 0.9 - r.top) / (r.height + vh * 0.4)) * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    }

    if (pipe && !prefersReducedMotion) {
      const r = pipe.getBoundingClientRect(), p = clamp01((vh * 0.6 - r.top) / r.height);
      pipe.style.setProperty('--p', p.toFixed(4));
      pipeSteps.forEach(s => {
        const n = s.firstElementChild;
        s.classList.toggle('on', s.offsetTop + n.offsetTop + n.offsetHeight / 2 <= p * r.height + 1);
      });
    }
  };
  const requestScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', () => { measureDepth(); requestScroll(); });
  measureDepth();
  onScroll();

  /* ---- hero terrain ----
     A field of gold ridgelines drawn back to front (each row hides what is behind it), slowly
     flowing toward the viewer, with one green signal riding a ridge. It is decoration, not data:
     the heights come from layered value noise. Paused off-screen; a single still frame when the
     visitor prefers reduced motion. */
  const terrain = $('[data-terrain]');
  if (terrain?.getContext) {
    const ctx = terrain.getContext('2d');
    const INK = '#0a0a09', GOLD = '227, 179, 65', DOT = '47, 191, 113';
    let W = 0, H = 0, dpr = 1, raf = 0, visible = true, last = 0, mx = 0, mxTarget = 0;

    const hash = (x, y) => {
      let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const smooth = t => t * t * (3 - 2 * t);
    const noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
      const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    /* 0..1: soft rolling ground plus sharp ridges, tallest in a massif around world x = 0 */
    const height = (wx, wz) => {
      const n = noise(wx * 1.35 + 20, wz * 1.1) * 0.6 + noise(wx * 2.9 + 4.7, wz * 2.4 + 9.1) * 0.28 + noise(wx * 6.1 + 1.3, wz * 5.2 + 3.3) * 0.12;
      const ridge = 1 - Math.abs(2 * noise(wx * 1.9 + 51, wz * 1.5 + 17) - 1);
      const massif = Math.exp(-Math.pow(wx / 0.62, 2));
      return massif * (0.2 + 0.8 * ridge * ridge) * (0.45 + n) + 0.09 * n;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(terrain.clientWidth * dpr));
      H = Math.max(1, Math.round(terrain.clientHeight * dpr));
      terrain.width = W; terrain.height = H;
    };

    const draw = t => {
      const narrow = W / dpr < 820;
      const rows = narrow ? 30 : 46, cols = narrow ? 70 : 150;
      const vx = (narrow ? 0.5 : 0.71) + mx * 0.012;       /* where the massif sits on screen */
      const horizon = H * (narrow ? 0.5 : 0.25), floor = H * 1.04;
      const lift = H * (narrow ? 0.26 : 0.36);
      ctx.clearRect(0, 0, W, H);

      /* first light behind the range */
      const glow = ctx.createRadialGradient(W * vx, horizon + H * 0.06, 0, W * vx, horizon + H * 0.06, H * 0.62);
      glow.addColorStop(0, `rgba(${GOLD}, 0.13)`); glow.addColorStop(1, `rgba(${GOLD}, 0)`);
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

      const flow = t * 0.035;
      const sigRow = Math.round(rows * 0.6), sigK = (t / 15) % 1;
      const sigWx = -0.55 + 1.0 * (sigK * sigK * (3 - 2 * sigK));   /* eased sweep across the massif */
      const sigFade = Math.min(1, sigK / 0.08, (1 - sigK) / 0.08);

      for (let r = 0; r < rows; r++) {
        const z = r / (rows - 1);                               /* 0 far … 1 near */
        const yb = horizon + (floor - horizon) * Math.pow(z, 1.7);
        const half = (0.62 + z * 1.3) / 2;                      /* perspective: near rows spread wider */
        const amp = lift * (0.16 + 0.84 * z);
        const wz = (1 - z) * 2.5 + flow;
        const yAt = wx => yb - amp * height(wx, wz);

        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const x = (c / cols) * W, y = yAt((x / W - vx) / half);
          if (c) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
        ctx.fillStyle = INK; ctx.fill();                        /* hide everything behind this ridge */

        const a = 0.07 + 0.5 * Math.pow(z, 1.25);
        const g = ctx.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, `rgba(${GOLD}, ${narrow ? a * 0.5 : a * 0.16})`);
        g.addColorStop(Math.max(0.05, Math.min(0.95, vx)), `rgba(${GOLD}, ${a})`);
        g.addColorStop(1, `rgba(${GOLD}, ${a * 0.45})`);
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const x = (c / cols) * W, y = yAt((x / W - vx) / half);
          if (c) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = g; ctx.lineWidth = dpr * (0.7 + 0.5 * z); ctx.stroke();

        if (r === sigRow && sigFade > 0) {                      /* the signal: a green dot and its trail */
          const sx = wx => W * (vx + wx * half);
          const tailFrom = sigWx - 0.3, n = 26;
          for (let i = 0; i < n; i++) {
            const w0 = tailFrom + (0.3 * i) / n, w1 = tailFrom + (0.3 * (i + 1)) / n;
            ctx.beginPath(); ctx.moveTo(sx(w0), yAt(w0)); ctx.lineTo(sx(w1), yAt(w1));
            ctx.strokeStyle = `rgba(${DOT}, ${0.85 * sigFade * Math.pow((i + 1) / n, 2)})`;
            ctx.lineWidth = dpr * 1.8; ctx.stroke();
          }
          const px = sx(sigWx), py = yAt(sigWx);
          const halo = ctx.createRadialGradient(px, py, 0, px, py, dpr * 22);
          halo.addColorStop(0, `rgba(${DOT}, ${0.45 * sigFade})`); halo.addColorStop(1, `rgba(${DOT}, 0)`);
          ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(px, py, dpr * 22, 0, 6.2832); ctx.fill();
          ctx.fillStyle = `rgba(${DOT}, ${sigFade})`; ctx.beginPath(); ctx.arc(px, py, dpr * 4, 0, 6.2832); ctx.fill();
        }
      }
    };

    const frame = now => {
      raf = 0;
      if (!visible || document.hidden) return;
      if (now - last >= 32) {             /* ~30 fps is plenty for a slow drift */
        last = now;
        mx += (mxTarget - mx) * 0.05;
        draw(now / 1000);
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && !prefersReducedMotion) raf = requestAnimationFrame(frame); };

    resize();
    if (prefersReducedMotion) draw(6.5);
    else {
      draw(0);
      start();
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); if (visible) start(); }).observe(terrain);
      }
      document.addEventListener('visibilitychange', start);
      terrain.parentElement.addEventListener('pointermove', e => { mxTarget = (e.clientX / window.innerWidth) * 2 - 1; }, { passive: true });
    }
    if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); draw(prefersReducedMotion ? 6.5 : performance.now() / 1000); }).observe(terrain);
    else window.addEventListener('resize', () => { resize(); draw(6.5); });
  }
})();
