// Live meter: runs scripts/ux/heft-core.js 300 ms after any mount, state, axis or tour step (the same file runs in CI,
// so the numbers cannot drift) and the machine half of Reach for the moments the current view declares.
(() => {
  const { esc } = DuntonKit;
  let last = null, timer = null;
  const ledger = () => window.DN_LEDGER ?? { rows: {}, reach: {}, typical: null, worst: null, coverage: null };

  function moments(route) {
    const out = [];
    for (const row of Dunton.settings.rows()) for (const m of row.moments ?? []) if (m.view === route.view && m.variant === route.letter) out.push({ row, m });
    for (const [key, list] of Dunton.pathRegistry) { const [v, l, sid] = key.split('/'); if (v === route.view && l === route.letter) for (const m of list) out.push({ row: Dunton.settings.row(sid), m }); }
    return out;
  }
  function reach(route) {
    const list = moments(route);
    if (!list.length) return { label: 'Reach —', value: null, blocked: 0, rows: [] };
    let blocked = 0;
    const rows = list.map(({ row, m }) => {
      const st = DuntonReach.staticReach(row, m);
      const recorded = ledger().reach?.[`${row.id}/${m.id}/${route.view}/${route.letter}`];
      const parts = { ...st.parts, ...(recorded?.parts ?? {}) };
      const here = m.state === route.state && (m.layout === 'any' || !m.layout || m.layout === Dunton.settings.get('layout'));
      if (here && !st.firstFound) blocked++;
      const t = DuntonReach.total(parts, { inPlaceForbidden: !!(m.inPlaceForbidden || (row.inPlaceForbidden && m.expect?.value === true)) });
      return { id: row.id, moment: m.id, label: row.label, total: t, here, found: st.firstFound };
    });
    const mean = Math.round(rows.reduce((a, r) => a + r.total.value + (r.total.pending ? 15 : 0), 0) / rows.length);
    const pending = rows.some(r => r.total.pending);
    return { label: pending ? `Reach pending(${mean})` : `Reach ${mean}`, value: mean, pending, blocked, rows };
  }
  function measure() {
    const route = Dunton.router.current(); if (!route || route.view === 'catalog') return;
    const m = DuntonHeft.measureWindow(document, { compareWithReplica: true });
    last = { ...m, reach: reach(route), route };
    window.DN_METER = last;
    Dunton.bus.emit('meter', last);
  }
  const schedule = () => { clearTimeout(timer); timer = setTimeout(measure, 300); };
  for (const t of ['route', 'frame:changed', 'setting', 'tour', 'ready']) Dunton.bus.on(t, schedule);

  const bar = (k, v, w) => `<tr><th>${esc(k)}</th><td><span class="mt-bar" style="--v:${Math.min(1, v / w)}"></span></td><td>${v}</td></tr>`;
  function detailsHTML() {
    if (!last) return '';
    const L = ledger();
    const s = last.active ?? last.frame;
    const parts = (x, title) => `<table class="mt-parts" aria-label="${esc(title)}"><caption>${esc(title)}: Heft ${x.heft} · ${esc(x.band)}${x.restRule ? ` · at rest vs reference ${x.reference ?? '—'}: ${x.restRule}` : ''}</caption>${Object.entries(DuntonHeft.WEIGHTS).map(([k, w]) => bar(`${k} ${x.raw[k]}`, x.parts[k], w)).join('')}</table>`;
    return `<details class="mt-details"><summary>Why this number</summary>
      ${parts(last.window, last.atRest ? 'Window at rest' : 'Window')}${s && s !== last.window ? parts(s, `${s.kind}${s.view ? ` · ${s.view}` : ''}`) : ''}
      ${(last.violations ?? []).length ? `<p class="tw-note" role="alert">Violations: ${last.violations.map(v => `${esc(v.rule)} (${esc(v.at)})`).join(' · ')}</p>` : ''}
      <p class="tw-note">Heaviest: ${(last.window.top ?? []).map(t => esc(t.label || t.selector)).join(' · ') || '—'}</p>
      <p class="tw-note">Typical ${L.typical ?? 'not measured'} · Worst ${L.worst ?? 'not measured'} · ${esc(L.coverage ?? '0/47 views checked')}</p>
      ${last.reach.rows.length ? `<p class="tw-note">${last.reach.rows.map(r => `${esc(r.label)} (${esc(r.moment)}): ${esc(r.total.label)}${r.here && !r.found ? ' · blocked here' : ''}`).join('<br>')}</p>` : ''}
    </details>`;
  }
  window.Meter = { measure, last: () => last, detailsHTML };
})();
