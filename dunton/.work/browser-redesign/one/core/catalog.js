// Catalog: every view, every built variant, and all 48 round-1 originals (in their own frame), with the latest
// ledger Heft. Opened from the review panel's "All views" search; "Back" returns to the prototype in the same tab.
(() => {
  const { esc } = DuntonKit;
  let el;
  const latest = () => window.DN_LEDGER ?? { rows: {}, round1: {}, at: null };
  const heftOf = key => { const r = latest().rows[key]; return r ? `<span class="ct-heft" data-band="${esc(r.band)}">Heft ${r.heft} · ${esc(r.band)}${r.delta ? ` ${r.delta > 0 ? '▲' : '▼'}${Math.abs(r.delta)}` : ''}</span>` : '<span class="ct-heft">Not measured</span>'; };
  function show(q = '') {
    if (!el) { el = document.createElement('div'); el.className = 'dn-catalog'; document.body.append(el); }
    document.querySelector('.dn-app').hidden = true; el.hidden = false;
    const t = q.toLowerCase();
    const match = f => !t || `${f.id} ${f.title} ${f.cluster}`.toLowerCase().includes(t);
    const clusters = Object.entries(Dunton.clusters).map(([c, name]) => {
      const views = [...Dunton.facts.values()].filter(f => f.cluster === c && match(f));
      if (!views.length) return '';
      return `<section><h2>${esc(name)}</h2><ul>${views.map(f => {
        const letters = Dunton.lettersFor(f.id);
        const links = letters.length ? letters.map(l => `<a href="#/${esc(f.id)}/${esc(l)}">${esc(Dunton.variant(f.id, l).name)}</a> ${heftOf(`${f.id}/${l}`)}`).join(' · ') : '<span class="ct-none">Not built yet</span>';
        return `<li><b>${esc(f.title)}</b>${f.exploratory ? ' <span class="ct-none">exploratory, pre-charter</span>' : ''}<span class="ct-page">${esc(f.page)}.md</span><div>${links}</div></li>`;
      }).join('')}</ul></section>`;
    }).join('');
    const r1 = (Dunton.round1 ?? []).filter(f => !t || f.toLowerCase().includes(t));
    const legacy = r1.length ? `<section><h2>Round 1 (own frame)</h2><ul class="ct-r1">${r1.map(f => { const h = latest().round1[f]; return `<li><a href="../${esc(f)}">${esc(f)}</a> ${h ? `<span class="ct-heft" data-band="${esc(h.band)}">Heft ${h.heft} · ${esc(h.band)}</span>` : '<span class="ct-heft">Not measured</span>'}</li>`; }).join('')}</ul></section>` : '';
    el.innerHTML = `<header><button type="button" class="dk-btn" data-back>Back to the prototype</button><label class="dk-address"><input type="search" aria-label="Search views" placeholder="Search all views" value="${esc(q)}"></label><span class="ct-at">${latest().at ? `Ledger ${esc(latest().at)}` : 'No ledger yet'}</span></header>${clusters}${legacy}`;
    el.querySelector('[data-back]').onclick = () => (history.length > 1 ? history.back() : (location.hash = '#/02-frame/core'));
    const input = el.querySelector('input');
    input.oninput = () => Dunton.router.set({ search: input.value || null });
    requestAnimationFrame(() => { input.focus(); input.setSelectionRange(input.value.length, input.value.length); });
  }
  function hide() { if (el) el.hidden = true; const app = document.querySelector('.dn-app'); if (app) app.hidden = false; }
  window.Catalog = { show, hide };
})();
