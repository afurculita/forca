// 02 Browser frame · D Strip and omnibox (Opus), ported as a frame look. Round 1: 02-frame/d-strip-omnibox.html.
// The identity look only: who you are sits at the start of the address field, "[S] Studio › Halden onboarding │ url",
// tinted by the Profile colour (neutral when Profile colour is off). Tabs, address and menus stay core.
(() => {
  Dunton.frameLook({
    id: '02-d', variant: 'd', name: 'D · Identity in the address (Opus)',
    frames: ['strip', 'vtabs', 'onerow', 'sidebar'],
    decorate(win) {
      const plate = win.querySelector('.fr-top .dk-plate, .fr-side .dk-plate');
      const address = win.querySelector('.fr-address');
      if (plate && address) address.prepend(plate);
    },
  });
})();
