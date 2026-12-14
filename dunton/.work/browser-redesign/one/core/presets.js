// Presets: named combinations. A preset never turns AI on and never skips consent (synthesis §2c). The one consent default
// here is the founder's (2026-10-30): a Run may send from the start, behind the grant step; read-only stays in the panel.
// variants = one letter per cluster plus per-view overrides; letters that are not built yet fall back quietly.
// Recommended = the 46 blind-review picks (review/SYNTHESIS.md § 1, list in review/final/picks.txt), one letter per view.
Dunton.preset({ id: 'rec', name: 'Recommended', provisional: true, axes: { runAccess: Dunton.RUN_ACCESS_DEFAULT },
  variants: '00-first-run.a,01-default-browser.g,08-shape.d,42-profile-import.a,04-browsing.d,05-extensions.a,60-history.a,61-downloads.d,62-library.d,63-bangs.a,70-lens.g,30-window-glance.d,31-inline-glance.d,32-glance-promotion.d,33-glance-close.d,34-glance-archive.a,35-glance-overflow.d,12-create-profile.g,40-space-binding.a,41-profile-groups.d,43-isolation.d,03-home.d,07-command.d,10-switcher.e,11-spaces.b,14-restore.d,15-splits.d,17-workbench.e,13-activation.a,17d-run-review.d,17e-health.a,25-export-sync.a,26-vault.a,20-routeplan.d,21-route-conflict.d,22-external-link.d,23-route-announce.d,24-route-rules.g,50-run-context.a,51-lease-grant.d,52-lease-audit.a,53-brokered-actions.d,06-threads.d,16-knowledge.d,18-domains.a,19-provider-binding.a' });
Dunton.preset({ id: 'familiar', name: 'Most familiar', axes: { layout: 'strip', newTabs: 'home' }, familiar: ['chrome', 'safari'] });
Dunton.preset({ id: 'calm', name: 'Calmest', computed: true, axes: {} }); // lowest worst-state Heft per view from ledger/latest.js
Dunton.preset({ id: 'last', name: "Founder's last", stored: true, axes: {} }); // the last link the founder copied (this browser only)
