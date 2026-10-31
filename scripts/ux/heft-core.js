// Heft v2: how heavy a screen feels before you do anything on it. One file, used by the prototype's live meter
// (classic <script>, sets window.DuntonHeft) and by scripts/ux/measure.cjs (Playwright injects this file).
// Definition and budgets: docs/product/16-heft-and-reach.md. Raw values are always kept; scores never hide them.
//
// Heft = Σ wᵢ × r(xᵢ, lowᵢ, highᵢ), r(x,a,b) = min(1, max(0, (x−a)/(b−a))), weights sum to 100.
(function (root) {
  const VERSION = 3; // v3 (2026-10-28): theme neutrals (ground, card, text) are never a hue (REQUESTS R-10s-1); a picture of a page is the core-issued page-picture region, skipped like every proven region (R-31)
  // v2: // v2 (2026-10-28): exemptions proven by DOM ownership, choices = max(tagged, inferred), every surface
  // divides territory by the window, transient indicators count, 13/12 px text limits, violations reported (16-heft-and-reach.md).
  const WEIGHTS = { territory: 20, controls: 18, words: 15, choices: 12, hues: 8, small: 10, nesting: 9, signals: 8 };

  // Territory "low" for the frame at rest = the measured share of the calmest browser of that shape
  // (scripts/ux/calib/references.js overrides these after the calibration pass).
  const SHAPES = { onerow: 0.06, strip: 0.10, vtabs: 0.21, sidebar: 0.20 };
  // [low, high] per part and surface kind. frame = frame at rest (and the whole window at rest).
  // band and window (a task surface open) are integrator v1 columns: synthesis.md §2a has no column for them.
  const RAMPS = {
    frame: { territory: null, controls: [8, 16], words: [6, 40], choices: [8, 16], hues: [0, 2], small: [0, 0.15], nesting: [0, 2], signals: [1, 3] },
    page: { territory: [0.2, 0.55], controls: [8, 24], words: [40, 150], choices: [3, 9], hues: [0, 2], small: [0, 0.15], nesting: [0, 2], signals: [0, 4] },
    overlay: { territory: [0.1, 0.4], controls: [6, 14], words: [20, 70], choices: [4, 9], hues: [0, 2], small: [0, 0.15], nesting: [0, 2], signals: [0, 2] },
    dialog: { territory: [0.06, 0.25], controls: [2, 5], words: [15, 50], choices: [2, 4], hues: [0, 1], small: [0, 0.1], nesting: [0, 1], signals: [0, 1] },
    'side-panel': { territory: [0.08, 0.28], controls: [6, 16], words: [30, 110], choices: [4, 9], hues: [0, 2], small: [0, 0.15], nesting: [0, 2], signals: [0, 3] },
    band: { territory: [0.02, 0.08], controls: [2, 6], words: [6, 24], choices: [2, 4], hues: [0, 1], small: [0, 0.1], nesting: [0, 1], signals: [0, 2] },
    window: { territory: null, controls: [8, 36], words: [6, 220], choices: [8, 16], hues: [0, 2], small: [0, 0.15], nesting: [0, 2], signals: [1, 5] },
  };
  // [green ≤, amber ≤]; above amber is red.
  const BANDS = { frame: [12, 20], page: [25, 40], overlay: [20, 30], dialog: [22, 32], 'side-panel': [22, 35], band: [20, 30], window: [32, 45] };
  const TEXT_MIN = { body: 13, meta: 12 }; // product body and primary labels ≥ 13 px; [data-text="meta"] metadata and <kbd> hints ≥ 12 px
  const REST_MARGIN = 5; // window at rest ≤ the shape's replica Heft + 5

  // Never measured: not UI at all. Everything else is measured unless an exemption below is proven by where it sits.
  const NEVER = 'script, style, template, noscript';
  const LEGACY = '[data-site], .site, .proto-bar, .dn-fav, .dn-traffic'; // round-1 originals in their own frame only
  const REVIEW_TOOLS = '.dn-review, .dn-meter'; // review tools: exempt only outside the simulated window
  // An exemption counts only when the DOM proves it; otherwise the element is measured and a violation is recorded.
  // Returns 'exempt', 'measure' or a violation message (the element is then measured).
  let selfRoot = null; // the element being measured: review tools measuring themselves are not exempt from themselves
  // A content region (a Glance's web page, a reading-mode article, a Run's output) is the person's content, not Dunton UI,
  // but only when the core issued it and nobody changed it since: Frame.contentRegionOf(el) proves both.
  const regionKind = el => root.Frame?.contentRegionOf?.(el) ?? null;
  function exemption(el) {
    const region = el.closest('[data-content-region]');
    if (region) return regionKind(region) ? 'exempt' : 'a content region the core did not issue, or one changed after it was issued';
    const site = el.closest('[data-site]');
    if (site) { const host = site.parentElement; if (host?.matches('[data-surface="page"]') && !host.hasAttribute('data-view') && !host.closest('[data-heft="picture"]')) return 'exempt'; if (el.closest('[data-heft="picture"]')) return 'measure'; return 'a [data-site] that is not the frame\'s own web page'; }
    const fav = el.closest('.dn-fav');
    if (fav) { const r = fav.getBoundingClientRect(); return r.width <= 20 && r.height <= 20 && fav.textContent.trim().length <= 2 ? 'exempt' : '.dn-fav on something that is not a favicon (≤ 20 × 20)'; }
    const traffic = el.closest('.dn-traffic');
    if (traffic) { const r = traffic.getBoundingClientRect(); const s = traffic.closest('[data-surface]'); return s?.dataset.surface === 'frame' && r.width <= 90 && r.height <= 20 ? 'exempt' : '.dn-traffic outside the frame chrome'; }
    const scrim = el.closest('[data-scrim]');
    if (scrim) return scrim.parentElement?.hasAttribute('data-dialog-host') ? 'exempt' : 'a scrim outside the frame\'s dialog host';
    const tool = el.closest(REVIEW_TOOLS);
    if (tool && !tool.contains(selfRoot)) return tool.closest('[data-surface="frame"]') ? 'review tools inside the window' : 'exempt';
    return 'measure';
  }
  const ACTION = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [contenteditable=""], [contenteditable="true"], [role=button], [role=tab], [role=switch], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option], [role=treeitem], [role=link], [role=checkbox], [role=radio], [tabindex="0"]';
  const SETS = '[role=listbox], [role=menu], [role=list], [role=tablist], [role=radiogroup], [role=tree], ul, ol'; // a tree is one set: every visible item
  const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
  const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const round1 = n => Math.round(n * 10) / 10;
  const sel = el => { const out = []; for (let e = el; e && e.tagName && out.length < 4; e = e.parentElement) { let t = e.tagName.toLowerCase(); if (e.id) { out.unshift(`${t}#${e.id}`); break; } if (e.classList?.[0]) t += `.${e.classList[0]}`; out.unshift(t); } return out.join(' > '); };

  function measureRoot(rootEl, kind, opts = {}) {
    const doc = rootEl.ownerDocument, win = doc.defaultView;
    const W = win.innerWidth, H = win.innerHeight;
    const R = rootEl.getBoundingClientRect();
    const box = { L: Math.max(0, R.left), T: Math.max(0, R.top), R: Math.min(W, R.right), B: Math.min(H, R.bottom) };
    const shape = opts.shape ?? rootEl.closest('[data-layout]')?.dataset.layout ?? 'strip';
    const refs = root.DuntonHeft?.references ?? null;
    // Territory is a share of the window for every kind but the page (a panel never divides by its own area).
    const frameBox = (rootEl.matches?.('[data-surface="frame"]') ? rootEl : rootEl.closest?.('[data-surface="frame"]'))?.getBoundingClientRect();
    const areaRef = kind === 'page' ? null : frameBox ? Math.max(1, frameBox.width * frameBox.height) : Math.max(1, (box.R - box.L) * (box.B - box.T));

    // ── colour, style, visibility helpers (memoised per run) ──
    const cv = doc.createElement('canvas'); cv.width = cv.height = 1;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const cc = new Map();
    const rgba = c => { let v = cc.get(c); if (v) return v; g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; v = [d[0], d[1], d[2], d[3] / 255]; cc.set(c, v); return v; };
    const sc = new Map(); const cs = el => { let s = sc.get(el); if (!s) { s = win.getComputedStyle(el); sc.set(el, s); } return s; };
    const hsl = ([r, gg, b]) => { r /= 255; gg /= 255; b /= 255; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn; const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (gg - b) / d + (gg < b ? 6 : 0) : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4; return [h * 60, s, l]; };
    const saturated = rgb => { if (!rgb) return false; const [, s, l] = hsl(rgb); return s >= 0.35 && l >= 0.2 && l <= 0.85; };
    // Theme neutrals are never a hue: Paper's warm ground (hsl 41 38% 85%) passes the HSL test alone (REQUESTS R-10s-1).
    const neutrals = (() => { const probe = doc.createElement('i'); probe.style.display = 'none'; rootEl.append(probe);
      const out = ['--background', '--card', '--popover', '--muted', '--foreground'].map(t => { probe.style.color = `var(${t})`; return rgba(win.getComputedStyle(probe).color); });
      probe.remove(); return out; })();
    const neutral = rgb => neutrals.some(n => Math.hypot(rgb[0] - n[0], rgb[1] - n[1], rgb[2] - n[2]) < 12);
    const bgMemo = new Map();
    const bgOf = el => { // composited background colour behind el, or null when an image or gradient is under it
      if (bgMemo.has(el)) return bgMemo.get(el);
      const layers = []; let unknown = false;
      for (let a = el; a; a = a.parentElement) { const s = cs(a); if (s.backgroundImage !== 'none') { unknown = true; break; } const c = rgba(s.backgroundColor); if (c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; } }
      let b = null;
      if (!unknown) { b = [255, 255, 255]; for (let i = layers.length - 1; i >= 0; i--) { const [r, gg, bb, a] = layers[i]; b = [r * a + b[0] * (1 - a), gg * a + b[1] * (1 - a), bb * a + b[2] * (1 - a)]; } }
      bgMemo.set(el, b); return b;
    };
    const clipMemo = new Map();
    const clipOf = el => { // the rectangle el may paint into, after every clipping ancestor
      if (!el || el === doc.documentElement) return { L: 0, T: 0, R: W, B: H };
      if (clipMemo.has(el)) return clipMemo.get(el);
      const up = clipOf(el.parentElement); let c = up;
      const s = cs(el);
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible' || s.contain.includes('paint')) { const q = el.getBoundingClientRect(); c = { L: Math.max(up.L, q.left), T: Math.max(up.T, q.top), R: Math.min(up.R, q.right), B: Math.min(up.B, q.bottom) }; }
      clipMemo.set(el, c); return c;
    };
    const opMemo = new Map();
    const opacityOf = el => { if (!el || el === doc.documentElement) return 1; if (opMemo.has(el)) return opMemo.get(el); const v = parseFloat(cs(el).opacity) * opacityOf(el.parentElement); opMemo.set(el, v); return v; };
    const scaleMemo = new Map();
    const scaleOf = el => { if (!el || el === doc.documentElement) return 1; if (scaleMemo.has(el)) return scaleMemo.get(el); const t = cs(el).transform; let k = 1; if (t && t !== 'none') { const m = new win.DOMMatrixReadOnly(t); k = Math.hypot(m.a, m.b); } const v = k * scaleOf(el.parentElement); scaleMemo.set(el, v); return v; };
    const layers = [...doc.querySelectorAll('[data-layer="opaque"]')].filter(l => l.checkVisibility()).map(l => ({ el: l, r: l.getBoundingClientRect() }));
    const underLayer = (el, r) => layers.some(l => !l.el.contains(el) && !el.contains(l.el) && r.L >= l.r.left && r.R <= l.r.right && r.T >= l.r.top && r.B <= l.r.bottom && (l.el.compareDocumentPosition(el) & 2));
    const vis = (el, rect) => {
      if (!el.checkVisibility({ visibilityProperty: true })) return null;
      if (opacityOf(el) <= 0.05) return null;
      const r = rect ?? el.getBoundingClientRect(), c = clipOf(el.parentElement);
      const out = { L: Math.max(c.L, r.left, box.L), T: Math.max(c.T, r.top, box.T), R: Math.min(c.R, r.right, box.R), B: Math.min(c.B, r.bottom, box.B), w: r.width, h: r.height };
      if (out.R - out.L < 1 || out.B - out.T < 1) return null;
      return underLayer(el, out) ? null : out;
    };
    const legacy = !rootEl.closest('[data-surface]') && !rootEl.querySelector('[data-surface="frame"]');
    selfRoot = rootEl;
    const violations = new Map(); // message → selector of the first offender
    const exMemo = new Map();
    const exempted = el => {
      if (exMemo.has(el)) return exMemo.get(el);
      let v;
      if (el.closest(NEVER)) v = true;
      else if (legacy && rootEl.closest(REVIEW_TOOLS)) v = false; // a review tool measuring itself
      else if (legacy) v = !!el.closest(`${LEGACY}, ${REVIEW_TOOLS}`);
      else { const e = exemption(el); if (e === 'exempt') v = true; else { v = false; if (e !== 'measure' && !violations.has(e)) violations.set(e, sel(el)); } }
      exMemo.set(el, v); return v;
    };
    const inScope = el => {
      if (!rootEl.contains(el) || exempted(el)) return false;
      if (kind === 'window') return true;
      const s = el.closest('[data-surface]');
      return s === rootEl || (!s && rootEl.contains(el));
    };
    // Tags that lower Heft are honoured only where they are true (otherwise: a violation, and no discount).
    const identityOk = el => { const id = el.closest('[data-heft="identity"]'); if (!id) return false; const r = id.getBoundingClientRect(); if (id.matches('svg.dk-mark') && r.width <= 40 && r.height <= 40) return true; note('data-heft="identity" on something that is not a Profile mark (≤ 40 × 40)', id); return false; };
    const pictureOf = el => { const p = el.closest('[data-heft="picture"]'); if (!p) return null; if (p.querySelector(ACTION)) { note('a [data-heft="picture"] that holds controls', p); return null; } return p; };
    const transientOk = el => { const t = el.closest('[data-heft="transient"]'); if (!t) return false; if (t.closest('.fr-toast')) return true; note('data-heft="transient" outside the frame\'s toast', t); return false; };
    const note = (msg, el) => { if (!violations.has(msg)) violations.set(msg, sel(el)); };

    // ── DN strings: content-tagged text counts .25 only if the person's world contains it ──
    const dnText = (() => { const out = []; const walk = v => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(win.DN ?? {}); return '\u0001' + out.join('\u0001') + '\u0001'; })();
    const contentOk = new Map();
    const isContent = el => { const c = el.closest('[data-heft="content"]'); if (!c) return false; if (!contentOk.has(c)) contentOk.set(c, dnText.includes(c.textContent.replace(/\s+/g, ' ').trim())); return contentOk.get(c); };

    // ── grid for territory ──
    const GS = 4, GX = Math.ceil(W / GS), GY = Math.ceil(H / GS), grid = new Uint8Array(GX * GY);
    const mark = r => { for (let y = Math.max(0, Math.floor(r.T / GS)); y < Math.min(GY, Math.ceil(r.B / GS)); y++) for (let x = Math.max(0, Math.floor(r.L / GS)); x < Math.min(GX, Math.ceil(r.R / GS)); x++) grid[y * GX + x] = 1; };
    // Issued content regions are holes: a Glance box that holds a web page owns its bar and edges, not the page.
    const holes = new Uint8Array(GX * GY);
    for (const reg of rootEl.querySelectorAll('[data-content-region]')) { if (!regionKind(reg)) continue; const q = reg.getBoundingClientRect(); for (let y = Math.max(0, Math.ceil(q.top / GS)); y < Math.min(GY, Math.floor(q.bottom / GS)); y++) for (let x = Math.max(0, Math.ceil(q.left / GS)); x < Math.min(GX, Math.floor(q.right / GS)); x++) holes[y * GX + x] = 1; }
    const cells = () => grid.reduce((a, b, i) => a + (b && !holes[i] ? 1 : 0), 0) * GS * GS;

    const all = [...rootEl.querySelectorAll('*')].filter(inScope);
    const visible = new Map();
    for (const el of all) { const r = vis(el); if (r) visible.set(el, r); }
    const hues = new Map();
    const addHue = (rgb, weight) => { if (!saturated(rgb) || neutral(rgb)) return; const k = Math.round(hsl(rgb)[0] / 30) % 12; hues.set(k, (hues.get(k) ?? 0) + weight); };

    // Words, small text, ink.
    let words = 0, chars = 0, smallChars = 0, minBody = Infinity, minMeta = Infinity;
    const tw = doc.createTreeWalker(rootEl, 4);
    const range = doc.createRange();
    const perEl = new Map(); // element → word count, for "heaviest elements"
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const el = n.parentElement; if (!el || !visible.has(el)) continue;
      const t = n.textContent; const k = (t.match(WORD) ?? []).length; if (!k) continue;
      range.selectNodeContents(n); const rr = range.getBoundingClientRect(); const r = vis(el, rr); if (!r) continue;
      const nch = t.replace(/\s+/g, '').length; const picture = pictureOf(el);
      const s = cs(el); const wk = isContent(el) ? 0.25 * k : k; // an author's picture is not proven content: its words count (a picture of a page: contentRegion 'page-picture')
      words += wk; perEl.set(el, (perEl.get(el) ?? 0) + wk);
      const eff = parseFloat(s.fontSize) * (el.currentCSSZoom ?? 1) * scaleOf(el);
      if (!picture) { chars += nch; if (eff < 12) smallChars += nch; if (el.closest('[data-text="meta"], kbd')) minMeta = Math.min(minMeta, eff); else minBody = Math.min(minBody, eff); }
      const bg = bgOf(el); const fg = rgba(s.color); if (bg) addHue([fg[0] * fg[3] + bg[0] * (1 - fg[3]), fg[1] * fg[3] + bg[1] * (1 - fg[3]), fg[2] * fg[3] + bg[2] * (1 - fg[3])], k * 40);
      if (kind === 'page' || kind === 'window') mark(r);
    }

    // Controls (grouped), choices, boxes, signals, hues from paint.
    const actions = [...visible.keys()].filter(el => el.matches(ACTION) && !el.parentElement.closest(ACTION));
    const groups = new Map();
    for (const el of actions) { const key = `${el.tagName}|${el.getAttribute('role') ?? ''}|${el.classList[0] ?? ''}`; let m = groups.get(el.parentElement); if (!m) groups.set(el.parentElement, (m = new Map())); m.set(key, (m.get(key) ?? 0) + 1); }
    let controls = 0; for (const m of groups.values()) for (const n of m.values()) controls += n >= 3 ? 1 + Math.log2(n) : n;
    let choices = 0; // the largest decision on screen: tagged sets and inferred sets both count (max of the two)
    const tagged = [...rootEl.querySelectorAll('[data-choice-set]')].filter(e => inScope(e) && visible.has(e));
    for (const s of tagged) choices = Math.max(choices, actions.filter(a => s.contains(a)).length);
    for (const s of rootEl.querySelectorAll(SETS)) { if (!inScope(s) || !visible.has(s)) continue; if (s.matches('[role=tree]')) { choices = Math.max(choices, actions.filter(a => a.matches('[role=treeitem]') && s.contains(a)).length); continue; } const m = new Map(); for (const a of actions) if (a.parentElement === s || a.parentElement?.parentElement === s) { const key = `${a.tagName}|${a.getAttribute('role') ?? ''}`; m.set(key, (m.get(key) ?? 0) + 1); } for (const n of m.values()) choices = Math.max(choices, n); }

    const boxes = new Set(); let depth = 0; let signals = 0; const counted = new Set();
    for (const [el, r] of visible) {
      const s = cs(el); const area = (r.R - r.L) * (r.B - r.T);
      const own = rgba(s.backgroundColor); const bg = own[3] > 0.05 ? bgOf(el) : null;
      const picture = pictureOf(el);
      if (bg && area >= 400) addHue(bg, area);
      const sides = ['Top', 'Right', 'Bottom', 'Left'].filter(sd => parseFloat(s[`border${sd}Width`]) >= 0.5 && rgba(s[`border${sd}Color`])[3] >= 0.15);
      if (sides.length) addHue(rgba(s[`border${sides[0]}Color`]), (r.w + r.h) * 2);
      if (el instanceof win.SVGElement && el.tagName !== 'svg') { const f = s.fill, st = s.stroke; const wgt = Math.max(area, 16); if (f && f !== 'none') addHue(rgba(f), wgt); if (st && st !== 'none') addHue(rgba(st), wgt); }
      const interactive = el.matches(ACTION);
      const inputWrap = r.h < 64 && el.querySelector('input, textarea, select');
      if (el !== rootEl && !interactive && !inputWrap && r.w >= 80 && r.h >= 32 && (!picture || picture === el)) {
        const pbg = el.parentElement ? bgOf(el.parentElement) : null;
        const fills = bg && pbg && Math.hypot(bg[0] - pbg[0], bg[1] - pbg[1], bg[2] - pbg[2]) >= 12;
        if (sides.length >= 3 || s.boxShadow !== 'none' || fills || picture === el) {
          boxes.add(el); let d = 1; for (let a = el.parentElement; a && a !== rootEl; a = a.parentElement) if (boxes.has(a)) d++;
          depth = Math.max(depth, d);
        }
      }
      const ind = el.dataset.indicator; const identity = identityOk(el);
      if (!identity && ind) { signals++; counted.add(el); } // every tagged indicator counts while it is on screen (transient ones too)
      else if (!identity && !ind && !interactive && !picture && r.w <= 24 && r.h <= 24 && area >= 9 && bg && saturated(bg) && !transientOk(el) && !el.closest('[data-indicator]')) { signals++; counted.add(el); }
      if (kind === 'page' && el.closest('[data-surface]') === rootEl && (sides.length >= 3 || (bg && own[3] > 0.05)) && area < 0.4 * W * H) mark(r);
    }
    const anims = new Set(doc.getAnimations().filter(a => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).map(a => a.effect.target).filter(t => t && visible.has(t)));
    signals += 2 * anims.size;

    // Territory.
    const painted = el => { const st = cs(el); return rgba(st.backgroundColor)[3] > 0.05 || st.boxShadow !== 'none' || ['Top', 'Right', 'Bottom', 'Left'].some(sd => parseFloat(st[`border${sd}Width`]) >= 0.5 && rgba(st[`border${sd}Color`])[3] >= 0.15); };
    const nested = [...rootEl.querySelectorAll('[data-surface]')];
    const holdsSurface = el => nested.some(n => n !== el && el.contains(n));
    // An absolutely placed layer that paints nothing (an empty menu or toast host) takes no room from the page: only what it holds counts.
    const emptyLayer = el => /^(absolute|fixed)$/.test(cs(el).position) && !painted(el);
    let territory;
    if (kind === 'page') territory = cells() / Math.max(1, (box.R - box.L) * (box.B - box.T));
    else if (kind === 'frame') { // chrome only: union of frame elements that do not hold a surface (02-F floats over the page)
      for (const [el, r] of visible) if (el.closest('[data-surface]') === rootEl && !holdsSurface(el) && !emptyLayer(el)) mark(r);
      territory = cells() / areaRef;
    } else if (kind === 'window' && rootEl.matches('[data-surface]')) { // assembled window; page text was marked above
      for (const [el, r] of visible) {
        const sfc = el.closest('[data-surface]');
        if (sfc && sfc !== rootEl && sfc.dataset.surface === 'page') continue;
        if (holdsSurface(el) || emptyLayer(el) || (el.matches('[data-surface]') && !painted(el))) continue;
        mark(r);
      }
      territory = cells() / areaRef;
    } else if (kind === 'window') { // legacy whole-window file (round 1): painted UI and text, never a box that holds the page
      for (const [el, r] of visible) if (!el.querySelector('[data-site], .site') && (painted(el) || el.matches(ACTION))) mark(r);
      territory = cells() / areaRef;
    } else { // overlay, panel, dialog, chrome-band: the whole outer rect, whitespace included
      if (painted(rootEl)) { const r = vis(rootEl); if (r) mark(r); } else for (const c of rootEl.children) { const r = visible.get(c); if (r) mark(r); }
      territory = cells() / areaRef;
    }

    const raw = { territory: +territory.toFixed(3), controls: round1(controls), words: round1(words), choices, hues: Math.max(0, [...hues.values()].filter(v => v >= 400).length - 1), small: chars ? +(smallChars / chars).toFixed(3) : 0, nesting: Math.max(0, depth - 1), signals };
    const rampKind = RAMPS[kind] ? kind : 'window';
    const rp = { ...RAMPS[rampKind] };
    const atRest = !!opts.atRest;
    // References are per window width (replicas are measured at 1440 and 960): compare with the nearest width.
    const frameEl = rootEl.matches?.('[data-surface=frame]') ? rootEl : rootEl.closest?.('[data-surface=frame]') ?? rootEl.ownerDocument?.querySelector('[data-surface=frame]');
    const winW = opts.width ?? frameEl?.getBoundingClientRect().width ?? 1440;
    const widthKey = refs?.byWidth ? Object.keys(refs.byWidth).sort((a, b) => Math.abs(a - winW) - Math.abs(b - winW))[0] : null;
    const ref = widthKey ? refs.byWidth[widthKey] : refs;
    const restShare = (ref?.territory?.[shape]) ?? SHAPES[shape] ?? 0.1;
    if (kind === 'frame' || (kind === 'window' && atRest)) Object.assign(rp, RAMPS.frame, { territory: [restShare, restShare + 0.18] });
    if (kind === 'window' && !atRest) rp.territory = [restShare, 0.55];
    const parts = {}; let heft = 0;
    for (const [k, w] of Object.entries(WEIGHTS)) { const [a, b] = rp[k]; const p = ramp(raw[k], a, b); parts[k] = round1(w * p); heft += w * p; }
    heft = round1(heft);
    const bandKind = kind === 'window' && atRest ? 'frame' : (BANDS[kind] ? kind : 'window');
    const [gr, am] = BANDS[bandKind];
    const band = heft <= gr ? 'green' : heft <= am ? 'amber' : 'red';
    // The rest rule compares like with like: only when asked (measure.cjs does it with the one-tab load the replicas have).
    const reference = kind === 'window' && atRest && opts.compareWithReplica ? ref?.heft?.[shape] ?? null : null;
    const restRule = reference != null ? (heft <= reference + REST_MARGIN ? 'pass' : 'fail') : null;

    // The three heaviest elements (words + 4 × controls), descending into a child that holds most of the weight.
    const weightOf = el => { let w = 0; for (const [e, k] of perEl) if (el.contains(e)) w += k; for (const a of actions) if (el.contains(a)) w += 4; return w; };
    let level = [...rootEl.children].filter(c => inScope(c) && visible.has(c));
    for (let i = 0; i < 4 && level.length; i++) { const ws = level.map(weightOf), tot = ws.reduce((a, b) => a + b, 0); const j = ws.indexOf(Math.max(...ws)); if (tot && ws[j] / tot > 0.7 && level[j].children.length) level = [...level[j].children].filter(c => visible.has(c)); else break; }
    const pathOf = el => { const out = []; for (let e = el; e && e !== rootEl && out.length < 4; e = e.parentElement) { let s = e.tagName.toLowerCase(); if (e.id) { out.unshift(`${s}#${e.id}`); break; } if (e.classList[0]) s += `.${e.classList[0]}`; const sib = e.parentElement ? [...e.parentElement.children].filter(x => x.tagName === e.tagName) : []; if (sib.length > 1) s += `:nth-of-type(${sib.indexOf(e) + 1})`; out.unshift(s); } return out.join(' > '); };
    const top = level.map(el => ({ el, w: weightOf(el) })).filter(x => x.w > 0).sort((a, b) => b.w - a.w).slice(0, 3)
      .map(x => ({ selector: pathOf(x.el), label: (x.el.getAttribute('aria-label') ?? x.el.textContent).replace(/\s+/g, ' ').trim().slice(0, 48), weight: round1(x.w) }));

    const text = { body: Number.isFinite(minBody) ? round1(minBody) : null, meta: Number.isFinite(minMeta) ? round1(minMeta) : null };
    if (text.body != null && text.body < TEXT_MIN.body) note(`text at ${text.body} px (body and labels need ${TEXT_MIN.body}; tag metadata data-text="meta")`, rootEl);
    if (text.meta != null && text.meta < TEXT_MIN.meta) note(`metadata at ${text.meta} px (needs ${TEXT_MIN.meta})`, rootEl);
    return { kind, shape, atRest, raw, parts, heft, band, reference, restRule, minFont: Math.min(text.body ?? 99, text.meta ?? 99) === 99 ? null : Math.min(text.body ?? 99, text.meta ?? 99), text, top, violations: [...violations].map(([rule, at]) => ({ rule, at })), heftVersion: VERSION };
  }

  // Measure the assembled window of the unified prototype: the frame, every open surface, and the window itself.
  function measureWindow(doc = root.document, opts = {}) {
    const frame = doc.querySelector('[data-surface="frame"]');
    if (!frame) return { legacy: true, window: measureRoot(doc.body, 'window', opts) };
    const frameSite = e => { const site = e.closest('[data-site]'); return !!site && site.parentElement?.matches('[data-surface="page"]') && !site.parentElement.hasAttribute('data-view'); };
    const hasContent = s => [...s.querySelectorAll('*')].some(e => e.closest('[data-surface]') === s && !frameSite(e) && !(e.closest('.dn-fav') && e.closest('[data-surface]') === frame) && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0);
    const surfaces = [...frame.querySelectorAll('[data-surface]')].filter(s => s.checkVisibility() && hasContent(s));
    // The slot follows behaviour: a surface that is modal or keeps Tab inside is a dialog wherever it is anchored.
    // aria-modal and a modal <dialog> are read from the DOM; the Tab probe (Frame.probeFocusTrap) moves focus, so it
    // runs only when the caller asks (measure.cjs, the regression harness), never in the live meter.
    const modalWhy = s => {
      if (!['overlay', 'band', 'side-panel'].includes(s.dataset.surface)) return null;
      if (s.querySelector('[aria-modal="true"], [role="alertdialog"]')) return 'aria-modal';
      if ([...s.querySelectorAll('dialog')].some(d => d.matches(':modal'))) return 'a modal <dialog>';
      return opts.probeFocus ? root.Frame?.probeFocusTrap?.(s) ?? null : null;
    };
    const measured = surfaces.map(s => {
      const view = s.dataset.view ?? s.querySelector('[data-view]')?.dataset.view ?? null;
      const m = measureRoot(s, s.dataset.surface, opts);
      const why = modalWhy(s);
      return why ? { ...measureRoot(s, 'dialog', opts), slot: s.dataset.surface, measuredAsDialog: why, view } : { ...m, slot: s.dataset.surface, view };
    });
    const atRest = measured.length === 0;
    const order = ['dialog', 'overlay', 'side-panel', 'band', 'page'];
    const active = order.map(k => measured.find(m => m.kind === k)).find(Boolean) ?? null;
    const frameM = measureRoot(frame, 'frame', opts), windowM = measureRoot(frame, 'window', { ...opts, atRest });
    // UI outside the simulated window cannot be measured, so it is refused (review tools and the catalog excepted).
    const outside = [...doc.body.querySelectorAll('*')].filter(e => !frame.contains(e) && !e.contains(frame) && !e.closest(`${REVIEW_TOOLS}, .dn-catalog, ${NEVER}`) && e.checkVisibility?.({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0);
    const violations = new Map();
    for (const m of [frameM, windowM, ...measured]) for (const v of m.violations) if (!violations.has(v.rule)) violations.set(v.rule, v.at);
    if (outside.length) violations.set('UI outside the simulated window', sel(outside[0]));
    return { frame: frameM, surfaces: measured, active, atRest, window: windowM, violations: [...violations].map(([rule, at]) => ({ rule, at })) };
  }

  const api = { version: VERSION, WEIGHTS, RAMPS, BANDS, SHAPES, REST_MARGIN, TEXT_MIN, measureRoot, measureWindow, references: root.DuntonHeft?.references ?? null };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.DuntonHeft = api;
})(typeof window !== 'undefined' ? window : globalThis);
