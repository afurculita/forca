// 02 Browser chrome · A Quiet spine (Fable), ported as a frame look (core/API.md § 15). Round 1: 02-frame/a-quiet-spine.html.
// Sidebar frame only. The column reads as three stacked facts: Profile (mark + name), the space name in the display face,
// then back · forward · reload beside the address. Tabs below. The frame owns every control;
// this look only re-orders the sidebar's own rows and sets type, ground and the active-tab wash.
(() => {
  const el = (tag, cls, attrs = {}) => { const n = document.createElement(tag); n.className = cls; for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  Dunton.frameLook({
    id: 'quiet-spine', variant: 'a', name: 'A · Quiet spine', layouts: ['sidebar'],
    decorate(win, info) {
      if (info.layout !== 'sidebar') return;
      const side = win.querySelector('.fr-side');
      if (!side || side.querySelector('.qs-navrow')) return; // the frame rebuilt the column; decorate once per rebuild
      const head = side.querySelector('.fr-side-head'), nav = side.querySelector('.fr-nav'), addr = side.querySelector('.fr-address');
      const plateRow = side.querySelector('.fr-side-plate'), plate = plateRow?.querySelector('.dk-plate');
      if (!head || !nav || !addr || !plateRow || !plate) return;
      // Row 1: window buttons left, the Project button and the browser menu right.
      head.append(el('span', 'qs-grow'));
      for (const sel of ['.fr-project', '[data-act="menu"]']) { const b = plateRow.querySelector(sel); if (b) head.append(b); }
      // Fact 1: the Profile line says what it is.
      const name = plate.querySelector('b');
      if (name && !plate.querySelector('.qs-label')) { const label = el('span', 'qs-label', { 'data-text': 'meta' }); label.textContent = 'Profile'; name.after(label); }
      // Fact 3: back · forward · reload beside the address, under the space name.
      const row = el('div', 'qs-navrow'); row.append(nav, addr); plateRow.after(row);
    },
  });
})();
