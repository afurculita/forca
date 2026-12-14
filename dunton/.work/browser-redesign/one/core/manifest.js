// Every script, in order (classic scripts: file:// blocks ES modules). Integrator-owned.
// View, port and tour files are listed in core/files.js, which scripts/ux/files.cjs regenerates (verify.cjs runs it).
(() => {
  const ROOT = '../../../scripts/ux/';
  const scripts = [
    '../kit/data.js', '../kit/data-clusters.js', '../kit/sites.js', '../kit/components.js',
    `${ROOT}heft-core.js`, `${ROOT}reach-core.js`, `${ROOT}calib/references.js`, 'ledger/latest.js',
    'core/dunton.js', 'core/views.js', 'core/settings.js', 'core/frame.js', 'core/router.js', 'core/frame-view.js',
    'core/settings-page.js', 'core/catalog.js', 'core/tours.js', 'core/meter.js', 'core/review-panel.js', 'core/presets.js',
    'core/files.js', 'core/boot.js',
  ];
  for (const s of scripts) document.write(`<script src="${s}"><\/script>`);
})();
