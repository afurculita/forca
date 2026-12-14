// Dunton Browser prototypes — review toolbar and URL switches.
// URL params: ?theme=cream|ink|paper  &density=comfortable|compact  &grey=1  &state=<id>  &shot=1 (hides the toolbar)
// A page registers its states once, after its own markup exists:
//   Proto.states([{ id: 'default', label: 'Default' }, { id: 'runtime-down', label: 'Runtime unavailable' }], id => render(id))
// The current state is also mirrored on <body data-state="…"> so CSS can switch on it.
// The verify script reads window.PROTO_STATES and screenshots each state through ?state=<id>.
(() => {
  const params = new URLSearchParams(location.search);
  const root = document.documentElement;
  const THEMES = { cream: null, ink: 'dark', paper: 'paper' };
  let stateList = [];
  let onState = () => {};

  function setTheme(name) {
    const value = THEMES[name] ?? null;
    if (value) root.dataset.theme = value;
    else delete root.dataset.theme;
    root.dataset.protoTheme = name in THEMES ? name : 'cream';
    syncBar();
  }
  function setDensity(name) {
    if (name === 'compact') root.dataset.density = 'compact';
    else delete root.dataset.density;
    syncBar();
  }
  function setGrey(on) {
    if (on) root.dataset.grey = '';
    else delete root.dataset.grey;
    syncBar();
  }
  function setState(id) {
    const known = stateList.find(s => s.id === id) ?? stateList[0];
    if (!known) return;
    document.body.dataset.state = known.id;
    onState(known.id);
    syncBar();
  }

  let bar;
  function syncBar() {
    if (!bar) return;
    bar.querySelectorAll('[data-theme-btn]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeBtn === root.dataset.protoTheme)));
    bar.querySelector('[data-density-btn]').setAttribute('aria-pressed', String(root.dataset.density === 'compact'));
    bar.querySelector('[data-grey-btn]').setAttribute('aria-pressed', String('grey' in root.dataset));
    const select = bar.querySelector('select');
    select.hidden = stateList.length < 2;
    if (document.body.dataset.state) select.value = document.body.dataset.state;
  }
  function buildBar() {
    bar = document.createElement('div');
    bar.className = 'proto-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Prototype review controls');
    bar.innerHTML = `
      <button class="proto-bar-toggle" type="button" title="Hide or show review controls">≡</button>
      <button type="button" data-theme-btn="cream">Cream</button>
      <button type="button" data-theme-btn="ink">Ink</button>
      <button type="button" data-theme-btn="paper">Paper</button>
      <span class="proto-sep"></span>
      <button type="button" data-density-btn>Compact</button>
      <button type="button" data-grey-btn title="Identity must stay readable without colour">Greyscale</button>
      <select aria-label="State"></select>`;
    bar.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.classList.contains('proto-bar-toggle')) bar.toggleAttribute('data-collapsed');
      else if (t.dataset.themeBtn) setTheme(t.dataset.themeBtn);
      else if ('densityBtn' in t.dataset) setDensity(root.dataset.density === 'compact' ? 'comfortable' : 'compact');
      else if ('greyBtn' in t.dataset) setGrey(!('grey' in root.dataset));
    });
    bar.querySelector('select').addEventListener('change', e => setState(e.target.value));
    document.body.append(bar);
  }

  window.Proto = {
    setTheme, setDensity, setGrey, setState,
    states(list, render) {
      stateList = list;
      onState = render ?? (() => {});
      window.PROTO_STATES = list.map(s => s.id);
      const select = bar?.querySelector('select');
      if (select) select.innerHTML = list.map(s => `<option value="${s.id}">${s.label}</option>`).join('');
      setState(params.get('state') ?? list[0]?.id);
    },
    // Small brand tile standing in for a site favicon. Key from DN.sites.
    fav(key) {
      const s = window.DN?.sites?.[key];
      if (!s) return '<span class="dn-fav" style="background:#8a8172">?</span>';
      return `<span class="dn-fav" style="background:${s.color}" aria-hidden="true">${s.letter}</span>`;
    },
  };

  if (params.has('shot')) root.dataset.shot = '';
  setTheme(params.get('theme') ?? 'cream');
  setDensity(params.get('density') ?? 'comfortable');
  setGrey(params.get('grey') === '1');
  const start = () => { buildBar(); syncBar(); };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
