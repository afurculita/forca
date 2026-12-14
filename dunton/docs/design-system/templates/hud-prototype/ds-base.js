// Loads this design system into the template. In a consuming project, point
// base at the bound DS folder relative to this file (e.g. '_ds/<folder>' at
// the project root, '../_ds/<folder>' one level down) — one line to edit.
// document.write keeps load order: styles + bundle land before the babel scripts run.
(() => {
  const base = '../..';
  for (const p of ["styles.css"]) document.write('<link rel="stylesheet" href="' + base + '/' + p + '">');
  document.write('<script src="' + base + '/_ds_bundle.js"></scr' + 'ipt>');
})();