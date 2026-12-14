// Reach v1, the parts a machine can check, shared by the prototype (window.DuntonReach) and scripts/ux/reach.cjs.
// Reach = 30·Steps + 20·InPlace + 15·Words + 15·Cold + 10·Undo + 10·Backstop (docs/product/16-heft-and-reach.md).
// Cold is human (a reviewer's Cold find); until it is recorded the score shows as "pending(n)".
(function (root) {
  const WEIGHTS = { steps: 30, inPlace: 20, words: 15, cold: 15, undo: 10, backstop: 10 };
  const COST = { click: 1, key: 1, type: 1, hover: 0.5 };
  const stepCost = s => (s.hover ? COST.hover : 1);
  // Steps to the editable control: every action before the last one (the last one is the change itself).
  const steps = path => path.slice(0, -1).reduce((a, s) => a + stepCost(s), 0);
  const stepsScore = n => (n <= 1 ? 1 : n <= 2 ? 0.75 : n <= 3 ? 0.4 : 0);
  // A copy of kit/vocabulary.json "banned" (the page cannot read JSON from file://). reach.cjs fails when they drift.
  const BANNED = ['RoutePlan', 'resolver', 'Browser Context', 'lease', 'Tier 1', 'Persona', 'Cast', 'Steward', 'AI', 'config', 'preferences', 'workspace', 'seamless', 'magic', 'unlock', 'Revoke', 'Reader mode', 'Reading mode', 'Sweep', 'Previews', 'Connectors', 'Thread', 'Threads'];
  const CASED = new Set(['Persona', 'Cast', 'Steward', 'AI', 'Revoke', 'Thread', 'Threads']); // whole word, case-sensitive
  function bannedIn(text, list = BANNED) {
    return list.filter(w => { const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, CASED.has(w) ? '' : 'i'); return re.test(text); });
  }
  // Words: the final control's accessible name contains a need phrase (1), only its row text does (.5), neither (0).
  function wordsScore(name, rowText, need, { allowBanned = [] } = {}) {
    const n = (name ?? '').toLowerCase(), r = (rowText ?? '').toLowerCase();
    const bad = bannedIn(name ?? '').filter(w => !allowBanned.includes(w));
    if (bad.length) return { score: 0, bad };
    const hit = t => need.some(p => { const words = p.toLowerCase().replace(/[’']/g, '').split(/\s+/).filter(w => w.length > 2); const tt = t.replace(/[’']/g, ''); return tt.includes(p.toLowerCase()) || (words.length && words.every(w => tt.includes(w))); });
    return { score: hit(n) ? 1 : hit(r) ? 0.5 : 0, bad: [] };
  }
  function total(parts, { inPlaceForbidden = false } = {}) {
    if (inPlaceForbidden) { const v = Math.round((((parts.words ?? 0) * 15 + (parts.backstop ?? 0) * 10) / 25) * 100); return { value: v, pending: false, label: String(v) }; } // Words + Backstop only, target 55
    let sum = 0; const pending = parts.cold == null;
    for (const [k, w] of Object.entries(WEIGHTS)) if (parts[k] != null) sum += w * parts[k];
    const v = parts.cold === 0 ? Math.min(Math.round(sum), 59) : Math.round(sum); // a failed Cold find caps the moment at 59
    return { value: v, pending, label: pending ? `pending(${Math.round(sum + WEIGHTS.cold)})` : String(v) };
  }

  // ── in-page selector engine (the same grammar Playwright accepts): role=<role>[name="…"] | [name*="…"] | text=… | css ──
  const IMPLICIT = el => {
    const t = el.tagName.toLowerCase(), type = (el.getAttribute('type') ?? '').toLowerCase();
    if (t === 'button' || (t === 'input' && ['button', 'submit', 'reset'].includes(type))) return 'button';
    if (t === 'a' && el.hasAttribute('href')) return 'link';
    if (t === 'input' && type === 'checkbox') return 'checkbox';
    if (t === 'input' && type === 'radio') return 'radio';
    if (t === 'input' && type === 'search') return 'searchbox';
    if (t === 'input' || t === 'textarea') return 'textbox';
    if (t === 'select') return 'combobox';
    if (/^h[1-6]$/.test(t)) return 'heading';
    if (t === 'summary') return 'button';
    return null;
  };
  const roleOf = el => el.getAttribute('role') ?? IMPLICIT(el);
  function nameOf(el) {
    const by = el.getAttribute('aria-labelledby');
    if (by) return by.split(/\s+/).map(id => el.ownerDocument.getElementById(id)?.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();
    const al = el.getAttribute('aria-label'); if (al) return al.trim();
    if (el.matches('input, textarea, select')) { const id = el.id && el.ownerDocument.querySelector(`label[for="${el.id}"]`); return (id?.textContent ?? el.closest('label')?.textContent ?? el.getAttribute('placeholder') ?? el.getAttribute('title') ?? '').replace(/\s+/g, ' ').trim(); }
    return (el.textContent ?? '').replace(/\s+/g, ' ').trim() || el.getAttribute('title') || '';
  }
  function resolveAll(sel, scope = root.document) {
    let m = /^role=([a-z]+)(?:\[name(\*?)="(.*)"\])?$/.exec(sel);
    if (m) { const [, role, partial, name] = m; return [...scope.querySelectorAll('*')].filter(el => roleOf(el) === role && el.checkVisibility() && (name == null || (partial ? nameOf(el).includes(name) : nameOf(el) === name))); }
    m = /^text=(.*)$/.exec(sel);
    if (m) { const t = m[1].replace(/^"|"$/g, ''); return [...scope.querySelectorAll('button, a, [role], label, span, p, li, h1, h2, h3')].filter(el => el.checkVisibility() && el.textContent.replace(/\s+/g, ' ').trim() === t); }
    try { return [...scope.querySelectorAll(sel)].filter(el => el.checkVisibility()); } catch { return []; }
  }
  const resolve = (sel, scope) => resolveAll(sel, scope)[0] ?? null;
  // Pointer paths must use role/name or text selectors: a path the person cannot see is not a path.
  const classSelector = sel => !/^role=|^text=/.test(sel) && /[.#]/.test(sel);

  // Static (live meter) part of one moment: steps and words now; InPlace/Undo/Backstop come from the last CI row.
  function staticReach(row, moment) {
    const path = moment.path ?? [];
    const n = steps(path);
    const last = path[path.length - 1];
    const target = last?.click && resolve(last.click);
    const name = target ? nameOf(target) : last?.click?.match(/name\*?="(.*)"/)?.[1] ?? '';
    const w = wordsScore(name, '', row.need ?? []);
    const first = path[0]?.click && resolve(path[0].click);
    return { steps: n, parts: { steps: stepsScore(n), words: w.score, inPlace: null, cold: null, undo: null, backstop: null }, firstFound: !!first, bad: w.bad, classSelector: path.some(s => s.click && classSelector(s.click)) };
  }

  const api = { version: 1, WEIGHTS, steps, stepsScore, wordsScore, bannedIn, total, roleOf, nameOf, resolve, resolveAll, classSelector, staticReach, BANNED };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.DuntonReach = api;
})(typeof window !== 'undefined' ? window : globalThis);
