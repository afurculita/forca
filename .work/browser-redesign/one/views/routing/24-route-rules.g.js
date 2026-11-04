// Astra g · routing · the destination sentence, saved. API 1.1.
// Fixture rules remain read-only. Only the supported whole-site policy uses settings.set. A whole-site fixture rule is
// seeded into the `routes` store (per Profile, silently), so this page, the site menu and the route note agree.
(() => {
  const { esc } = DuntonKit;
  const states = [
    ['no-rules', 'No saved rules'], ['list', 'Saved rules'], ['many', 'Find a rule'],
    ['detail', 'Rule detail'], ['last-fired', 'Last used'], ['editing', 'Edit a whole-site rule'],
    ['scope-preview', 'Review the exact scope'], ['paused', 'Paused rule'],
    ['unavailable', 'Target temporarily unavailable'], ['retired', 'Target space retired'],
    ['deleted-profile', 'Profile deletion preflight'], ['conflicting', 'Conflicting rules'],
    ['test', 'Test a link'], ['save-error', 'Could not save'], ['delete-error', 'Could not delete'],
  ].map(([id, label]) => ({ id, label }));
  const content = text => `<span data-heft="content">${esc(text)}</span>`;
  const button = (action, text, extra = '') => `<button type="button" class="rg24-button" data-action="${action}" ${extra}>${text}</button>`;
  const pill = (action, text, extra = '') => `<button type="button" class="dk-btn" data-action="${action}" ${extra}>${text}</button>`; // a chrome action under the content

  Dunton.view({
    id: '24-route-rules', variant: 'g', name: 'The saved destination', familiar: 'chrome',
    states, quietState: 'no-rules', taskState: 'list', slot: 'page',
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: ['routes'], keys: ['Escape'],
    mount(ctx) {
      const m = { state: 'no-rules', ruleId: 'rule-figma', query: '', site: 'figma.com', target: 'studio-halden', blockedSpace: null, result: '', error: '', url: '', returnState: 'list', focusRule: null };
      const rule = () => ctx.data.rules.find(r => r.id === m.ruleId) ?? ctx.data.rules[0];
      const space = id => ctx.data.spaces.find(s => s.id === id);
      const destination = id => {
        const s = space(id), p = ctx.data.profiles.find(x => x.id === s?.profile);
        return s && p ? `${DuntonKit.short(p)} · ${s.name}` : 'Destination unavailable'; // Profile first, no word Profile (SYNTHESIS § 4)
      };
      const destinationHTML = id => {
        const s = space(id), p = ctx.data.profiles.find(x => x.id === s?.profile);
        return s && p ? `${content(DuntonKit.short(p))} · ${content(s.name)}` : 'Destination unavailable';
      };
      const match = r => `${r.site}${r.path ?? ''}`;
      const title = (text, right = '') => `<header class="dn-page-title">${DuntonKit.icon('branch', 20)}<h1 tabindex="-1">${text}</h1>${right}</header>`;
      const actions = html => `<div class="rg24-actions">${html}</div>`;
      const seedAll = () => { for (const r of ctx.data.rules) if (!r.path && !r.paused && ctx.settings.explain('routes', { site: r.site }).stored === undefined) ctx.settings.set('routes', r.policy === 'ask' ? 'ask' : r.space, { site: r.site, silent: true }); };
      // What a rule does now: a whole-site rule follows the store; a path rule is its fixture.
      const policyOf = r => (r.path ? (r.policy === 'ask' ? 'ask' : r.space) : ctx.settings.get('routes', { site: r.site }));
      const go = (state, focus = true) => {
        m.state = state; m.error = ''; draw();
        if (focus) ctx.root.querySelector('h1')?.focus();
      };
      const back = () => {
        go(m.returnState === 'many' ? 'many' : 'list', false);
        const target = [...ctx.root.querySelectorAll('[data-rule]')].find(el => el.dataset.rule === m.focusRule);
        (target ?? ctx.root.querySelector('h1'))?.focus();
      };
      const sentence = r => { const v = r.paused ? (r.policy === 'ask' ? 'ask' : r.space) : policyOf(r); return v === 'ask' ? `Ask where to open ${content(match(r))}` : space(v) ? `Always open ${content(match(r))}<br>in ${destinationHTML(v)}` : `Links to ${content(match(r))} open where you click them`; };
      const routeHeader = r => `<p class="rg24-sentence">${sentence(r)}</p>`;
      const lifecycle = r => m.state === 'paused' || r.paused ? 'Paused' : m.state === 'unavailable' ? 'Suspended' : m.state === 'retired' ? 'Space retired' : '';
      const detail = () => {
        const r = rule(), state = lifecycle(r);
        let explanation = '';
        if (m.state === 'paused') explanation = 'Retained, but ignored. Other rules and ordinary browsing still apply.';
        if (m.state === 'unavailable') explanation = 'The Profile is unavailable. Matching links will ask; the destination stays unchanged.';
        if (m.state === 'retired') explanation = 'Choose a destination for future links. Open pages stay where they are.';
        const provenance = r.correction ? content(r.correction) : 'Created by you';
        const meta = `<p class="rg24-meta">${provenance} · ${content(r.created)}<br>${state ? `${state} · ` : ''}${r.lastFired ? `Last used ${content(r.lastFired)}` : 'Not used yet'}</p>`;
        const primary = m.state === 'paused' ? pill('resume', 'Resume rule') : ['unavailable', 'retired'].includes(m.state) ? pill('edit', 'Choose another space') : pill('policy', 'Change rule', 'data-setting-entry="routes" aria-haspopup="menu"');
        const extra = ['unavailable', 'retired'].includes(m.state) ? pill('manage', 'Manage spaces') : ''; // one Change: editing sits in its menu
        return `${title('Where links open')}${routeHeader(r)}${meta}${explanation ? `<p>${explanation}</p>` : ''}${actions(primary + extra + pill('more', 'More', 'aria-haspopup="menu"') + pill('back', 'Back'))}`;
      };
      function drawList() {
        const q = m.query.toLowerCase().trim();
        const rules = ctx.data.rules.filter(r => r.paused || r.path || space(policyOf(r)) || policyOf(r) === 'ask').filter(r => !q || `${match(r)} ${destination(r.space)}`.toLowerCase().includes(q));
        const grouped = new Map();
        const groupOf = r => (space(policyOf(r)) && !r.paused ? policyOf(r) : r.space);
        for (const r of rules) { if (!grouped.has(groupOf(r))) grouped.set(groupOf(r), []); grouped.get(groupOf(r)).push(r); }
        const search = m.state === 'many' ? `<label class="dk-address dn-page-search">${DuntonKit.icon('search', 16)}<input type="search" name="rule-search" value="${esc(m.query)}" aria-label="Find a site or space" placeholder="Find a site or space" autocomplete="off"></label>` : '';
        const n = ctx.data.rules.length;
        return `${title('Where links open', search)}<p class="dn-page-status">${n} saved ${n === 1 ? 'rule' : 'rules'}. Links with no rule stay in their source space.</p><div class="rg24-rule-list" aria-label="Saved rules" data-choice-set>${[...grouped].map(([id, rows]) => `<section class="rg24-group"><h2>${destinationHTML(id)}</h2><ul>${rows.map(r => `<li>${button('detail', `${content(match(r))}${r.paused ? '<span class="rg24-state">Paused</span>' : policyOf(r) === 'ask' ? '<span class="rg24-state">Ask each time</span>' : ''}`, `data-rule="${esc(r.id)}" aria-label="${esc(match(r))} in ${esc(destination(groupOf(r)))}"`)}</li>`).join('')}</ul></section>`).join('') || '<p>No matching rules.</p>'}</div>${actions(pill('add', 'Add a rule') + pill('test', 'Test a link'))}`;
      }
      function drawEditor() {
        const r = rule();
        if (r.path && m.state !== 'scope-preview') {
          return `${title('Edit this rule')}${routeHeader(r)}<p>This path rule could not be edited. Its scope and destination are unchanged.</p>${actions(pill('back-detail', 'Back to rule') + pill('test', 'Test a link'))}`;
        }
        if (m.state === 'scope-preview') {
          return `${title('Save this site rule?')}<p>Always open every path on ${content(m.site)}<br>in ${destinationHTML(m.target)}.</p><p>Other subdomains are excluded. Future links only.</p>${actions(pill('save', 'Save rule', 'data-setting="routes"') + pill('edit', 'Back') + pill('back-detail', 'Cancel'))}`;
        }
        const values = ctx.settings.values('routes').filter(v => space(v.value) && v.value !== m.blockedSpace);
        return `${title('Edit this rule')}<p>Whole site. Every path; other subdomains excluded.</p><label class="rg24-field">Site<input name="rule-site" value="${esc(m.site)}" autocomplete="off" spellcheck="false"></label><label class="rg24-field">Open in<select name="rule-target">${!m.target ? '<option value="" selected>Choose a named space</option>' : ''}${values.map(o => `<option value="${esc(o.value)}"${m.target === o.value ? ' selected' : ''}>${esc(destination(o.value))}</option>`).join('')}</select></label><p>Future links only. Open pages stay where they are.</p>${actions(pill('preview', 'Review scope') + pill('back-detail', 'Cancel'))}`;
      }
      function draw() {
        seedAll(); const r = rule(); let body;
        if (m.state === 'no-rules') {
          const preferred = ctx.settings.get('links.externalSpace');
          const fallback = preferred === 'last-general' ? ctx.data.spaces.find(s => s.name === 'General' && s.profile === ctx.profile.id)?.id : preferred;
          body = `${title('Where links open')}<p>No saved rules.</p><p>Browser links stay in their source space. Links from other apps use ${destinationHTML(fallback)} until you choose a destination.</p>${actions(pill('external', 'Links from other apps') + pill('add', 'Add a rule'))}`;
        } else if (['list', 'many'].includes(m.state)) body = drawList();
        else if (['editing', 'scope-preview'].includes(m.state)) body = drawEditor();
        else if (m.state === 'deleted-profile') {
          const affected = ctx.data.rules.filter(x => space(x.space)?.profile === 'halden');
          body = `${title('Rules affected by Profile deletion')}<p>Deleting this Profile also deletes its saved rules.</p><ul class="rg24-plain">${affected.map(x => `<li>${content(match(x))} → ${destinationHTML(x.space)}</li>`).join('')}</ul>${actions(pill('manage', 'Review Profile deletion') + pill('back', 'Back'))}`;
        } else if (m.state === 'conflicting') {
          body = `${title('Two rules disagree')}<p>Links will ask until you change or remove a rule.</p><p>Could not load both rules. No rule has changed.</p>${actions(pill('rules', 'View saved rules') + pill('back', 'Back'))}`;
        } else if (m.state === 'test') {
          body = `${title('Test where a link would open')}<label class="rg24-field">Link<input name="test-url" type="url" value="${esc(m.url)}" autocomplete="off" spellcheck="false"></label>${actions(pill('run-test', 'Test') + pill('back-detail', 'Back'))}<p class="rg24-result" role="status">${esc(m.result || 'Testing opens no page and changes no rule.')}</p>`;
        } else if (['save-error', 'delete-error'].includes(m.state)) {
          body = `${title(m.state === 'delete-error' ? 'Could not delete this rule' : 'Could not save this rule')}${routeHeader(r)}<p>Your rule is unchanged.</p>${actions(pill('retry', 'Try again') + pill('back-detail', 'Cancel'))}`;
        } else body = detail();
        ctx.root.innerHTML = `<main class="dn-page rg24"><div class="dn-page-body">${body}<p class="rg24-error" role="status">${esc(m.error)}</p></div></main>`;
      }
      const syncPolicy = () => {
        const line = ctx.root.querySelector('.rg24-sentence');
        if (line) line.innerHTML = sentence(rule());
      };
      function edit() {
        if (m.state !== 'scope-preview') {
          m.blockedSpace = ['unavailable', 'retired'].includes(m.state) ? rule().space : null;
          m.site = rule().site; m.target = m.blockedSpace ? '' : rule().space;
        }
        go('editing');
      }
      function error(text) {
        m.error = text;
        const el = ctx.root.querySelector('.rg24-error'); if (el) el.textContent = text;
        ctx.announce(text);
      }
      function policy(at) {
        const r = rule();
        // A whole-site setting must not masquerade as an edit to a path rule.
        if (r.path) { error('This path rule could not be edited. Its scope is unchanged.'); return; }
        const cur = ctx.settings.get('routes', { site: r.site });
        const words = { ask: 'Ask each time', none: 'Open where I click them' }; // 'none' is "No rule" in settings.js; here it says what happens
        const ex = ctx.settings.explain('routes', { scope: 'site', site: r.site });
        // Every space is in this menu, so a correction is two steps (fix round 3); the editor keeps only the scope.
        const spaces = ctx.data.profiles.map(p => ctx.data.spaces.filter(s => s.profile === p.id && s.id !== m.blockedSpace)).filter(g => g.length);
        ctx.openMenu([{ heading: `Links to ${r.site}${ex.source ? ` · ${ex.source}` : ''}` },
          ...['ask', 'none'].map(v => ({ label: words[v], role: 'menuitemradio', checked: cur === v, value: v, setting: 'routes' })),
          { heading: 'Always open in' },
          ...spaces.flatMap((g, i) => [...(i ? ['separator'] : []), ...g.map(s => ({ label: destination(s.id), role: 'menuitemradio', checked: cur === s.id, value: s.id, setting: 'routes' }))]),
          'separator', { label: 'Change scope…', act: 'edit' }], {
          at, label: 'Change rule', onPick(item) {
            if (item.act === 'edit') return edit();
            if (item.value === cur) return;
            ctx.settings.set('routes', item.value, { scope: 'site', site: r.site, toast: space(item.value) ? `Future links from ${r.site} open in ${destination(item.value)}` : `${r.site}: ${words[item.value]}` });
          },
        });
      }
      function testURL() {
        let url;
        try { url = new URL(m.url); } catch { error('Enter a complete web address.'); return; }
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
          m.result = 'This link would not open: unsupported scheme or embedded credentials.';
        } else {
          const matches = ctx.data.rules.filter(r => !r.paused && r.site === url.hostname && (!r.path || url.pathname === r.path || url.pathname.startsWith(`${r.path}/`)));
          const targets = [...new Set(matches.map(r => r.space))];
          const ex = ctx.settings.explain('routes', { scope: 'site', site: url.hostname });
          if (ex.stored === 'ask' || matches.some(r => r.policy === 'ask') || targets.length > 1) m.result = 'Would ask before opening. No page opened.';
          else if (ex.stored && space(ex.stored)) m.result = `Saved site policy: open in ${destination(ex.stored)}. No page opened.`;
          else if (ex.stored === 'none' || !matches.length) m.result = 'No saved rule matches. Browser links inherit their source space; links from other apps use the chosen General space.';
          else m.result = `Saved rule matches: ${destination(targets[0])}. Availability and placement must be checked before opening.`;
        }
        draw(); ctx.root.querySelector('[data-action="run-test"]')?.focus();
      }
      ctx.root.addEventListener('input', event => {
        const input = event.target;
        if (input.name === 'rule-search') {
          m.query = input.value; const selection = input.selectionStart; draw();
          const next = ctx.root.querySelector('[name="rule-search"]'); next?.focus(); next?.setSelectionRange(selection, selection);
        } else if (input.name === 'rule-site') m.site = input.value;
        else if (input.name === 'test-url') m.url = input.value;
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', event => { if (event.target.name === 'rule-target') m.target = event.target.value; }, { signal: ctx.signal });
      ctx.root.addEventListener('click', event => {
        const b = event.target.closest('[data-action]'); if (!b || !ctx.root.contains(b)) return;
        switch (b.dataset.action) {
          case 'detail': m.returnState = m.state; m.focusRule = b.dataset.rule; m.ruleId = b.dataset.rule; return go('detail');
          case 'back': return back();
          case 'back-detail': return go('detail');
          case 'rules': return go('list');
          case 'external': return ctx.go('22-external-link', { variant: 'g', state: 'preferences' });
          case 'manage': return ctx.go('40-space-binding');
          case 'policy': return policy(b);
          case 'edit': return edit();
          case 'add': m.ruleId = 'rule-figma'; m.site = rule().site; m.target = rule().space; return go('editing');
          case 'preview': {
            let url;
            try { url = new URL(m.site.includes('://') ? m.site : `https://${m.site}`); } catch { return error('Enter a site such as figma.com.'); }
            if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash || url.port) return error('Use a site without a path, port or embedded credentials. Nothing changed.');
            if (!space(m.target) || m.target === m.blockedSpace) return error('Choose an available named space. Nothing changed.');
            m.site = url.hostname; return go('scope-preview');
          }
          case 'save':
            ctx.settings.set('routes', m.target, { scope: 'site', site: m.site, toast: `Future links from ${m.site} open in ${destination(m.target)}` });
            return;
          case 'test': m.url = `https://${match(rule())}`; m.result = ''; return go('test');
          case 'run-test': return testURL();
          case 'resume': return error('Could not resume this rule. It remains paused.');
          case 'retry': return error(m.state === 'delete-error' ? 'Could not delete. Your rule is still here.' : 'Could not save. Your rule is unchanged.');
          case 'more':
            return ctx.openMenu([{ label: 'Pause rule', action: 'pause' }, { label: 'Delete rule', action: 'delete' }, { label: 'Test a link', action: 'test' }], { at: b, label: 'Rule actions', onPick(item) {
              if (item.action === 'test') { m.url = `https://${match(rule())}`; m.result = ''; go('test'); }
              else error(item.action === 'pause' ? 'Could not pause. Your rule is unchanged.' : 'Could not delete. Your rule is still here.');
            } });
          default: return;
        }
      }, { signal: ctx.signal });
      ctx.settings.on('routes', syncPolicy);
      return {
        setState(state) {
          m.state = state; m.error = ''; m.result = ''; m.query = ''; m.returnState = 'list'; m.blockedSpace = null;
          m.ruleId = state === 'paused' ? 'rule-linear' : ['unavailable', 'deleted-profile'].includes(state) ? 'rule-confluence' : 'rule-figma';
          m.site = rule().site; m.target = rule().space; m.url = `https://${match(rule())}`; draw();
        },
        update: syncPolicy,
        onKey(combo) {
          if (combo !== 'Escape') return false;
          if (m.state === 'many' && m.query) { m.query = ''; draw(); ctx.root.querySelector('[name="rule-search"]')?.focus(); return true; }
          if (!['no-rules', 'list', 'many'].includes(m.state)) { back(); return true; }
          return false;
        },
      };
    },
  });
})();
