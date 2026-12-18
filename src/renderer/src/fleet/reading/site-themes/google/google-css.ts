// Forca fork: the Google Search tools' styles (fleet/plans/essential-sites.md, step 3). Only what
// the tools add: the picked result, the × that hides a site, and the hidden-results lines. Google's
// own look stays as served (decided 2026-12-18). Works on Google's light and dark pages.
export function googleCss(): string {
  return `[data-forca-g-result] { position: relative !important; }
[data-forca-g-focus] { background: rgba(124, 58, 237, 0.08) !important; box-shadow: inset 3px 0 0 #7c3aed !important; border-radius: 8px !important; }
[data-forca-g-x] { position: absolute; top: 2px; right: 2px; z-index: 2; width: 20px; height: 20px; padding: 0; border: 0; border-radius: 50%; background: rgba(124, 58, 237, 0.12); color: #7c3aed; font: 14px/20px Arial, sans-serif; cursor: pointer; opacity: 0; transition: opacity 120ms; }
[data-forca-g-result]:hover > [data-forca-g-x], [data-forca-g-focus] > [data-forca-g-x], [data-forca-g-x]:focus-visible { opacity: 1; }
[data-forca-g-hidden] { display: none !important; }
[data-forca-g-show-hidden] [data-forca-g-hidden] { display: block !important; opacity: 0.6; }
[data-forca-g-line] { margin: 6px 0 14px; color: #70757a; font: 13px/1.4 Arial, sans-serif; }
[data-forca-g-line] button { padding: 0; border: 0; background: none; color: #7c3aed; font: inherit; cursor: pointer; }
[data-forca-g-line] button:hover { text-decoration: underline; }`
}
