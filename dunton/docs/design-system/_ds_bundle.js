/* @ds-bundle: {"format":4,"namespace":"HudsonDesignSystem_109aa6","components":[{"name":"HUDShell","sourcePath":"components/chrome/HUDShell.jsx"},{"name":"JobProgress","sourcePath":"components/chrome/JobProgress.jsx"},{"name":"ReadyState","sourcePath":"components/chrome/ReadyState.jsx"},{"name":"Badge","sourcePath":"components/core/Badge.jsx"},{"name":"Button","sourcePath":"components/core/Button.jsx"},{"name":"Chip","sourcePath":"components/core/Chip.jsx"},{"name":"ICON_NAMES","sourcePath":"components/core/Icon.jsx"},{"name":"Icon","sourcePath":"components/core/Icon.jsx"},{"name":"IconButton","sourcePath":"components/core/IconButton.jsx"},{"name":"ILLUSTRATION_NAMES","sourcePath":"components/core/Illustration.jsx"},{"name":"Illustration","sourcePath":"components/core/Illustration.jsx"},{"name":"Input","sourcePath":"components/core/Input.jsx"},{"name":"Kbd","sourcePath":"components/core/Kbd.jsx"},{"name":"Segmented","sourcePath":"components/core/Segmented.jsx"},{"name":"Switch","sourcePath":"components/core/Switch.jsx"},{"name":"ClaimCard","sourcePath":"components/review/ClaimCard.jsx"},{"name":"ConfirmCard","sourcePath":"components/review/ConfirmCard.jsx"},{"name":"DiffBlock","sourcePath":"components/review/DiffBlock.jsx"},{"name":"QuoteBlock","sourcePath":"components/review/QuoteBlock.jsx"},{"name":"ReceiptCard","sourcePath":"components/review/ReceiptCard.jsx"},{"name":"EmptyState","sourcePath":"components/status/EmptyState.jsx"},{"name":"STATUS_KINDS","sourcePath":"components/status/StatusCard.jsx"},{"name":"StatusCard","sourcePath":"components/status/StatusCard.jsx"},{"name":"SourceRow","sourcePath":"components/tray/SourceRow.jsx"},{"name":"SourceTray","sourcePath":"components/tray/SourceTray.jsx"}],"sourceHashes":{"components/chrome/HUDShell.jsx":"f079c1a494b0","components/chrome/JobProgress.jsx":"5e9b83da610b","components/chrome/ReadyState.jsx":"7f2462549a82","components/core/Badge.jsx":"cff82a6d2d35","components/core/Button.jsx":"d44ec5c6a3bd","components/core/Chip.jsx":"3e246e679018","components/core/Icon.jsx":"855d5e9538ae","components/core/IconButton.jsx":"2935bb532adc","components/core/Illustration.jsx":"bc760addc5fe","components/core/Input.jsx":"d9b65528a55a","components/core/Kbd.jsx":"d6954739a0b9","components/core/Segmented.jsx":"010a41f9c9a8","components/core/Switch.jsx":"0fddb733dd8b","components/review/ClaimCard.jsx":"1eb2e5759eac","components/review/ConfirmCard.jsx":"99b149ffa809","components/review/DiffBlock.jsx":"7ea081628504","components/review/QuoteBlock.jsx":"b8067cbf77fa","components/review/ReceiptCard.jsx":"acda580f51f0","components/status/EmptyState.jsx":"2dfd345925be","components/status/StatusCard.jsx":"f640ca0943d4","components/tray/SourceRow.jsx":"88dc89d4029e","components/tray/SourceTray.jsx":"944a6a61402d"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.HudsonDesignSystem_109aa6 = window.HudsonDesignSystem_109aa6 || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/chrome/HUDShell.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const CONTOUR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='132' height='92' viewBox='0 0 132 92'%3E%3Cg fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M-8 24C12 6 30 14 52 24s44 16 66 2 22-8 30-12'/%3E%3Cpath d='M-8 52C14 34 34 44 56 52s42 14 62 0 20-6 30-10'/%3E%3Cpath d='M-8 80C12 62 32 72 54 80s44 12 64-2 22-4 30-8'/%3E%3Cpath d='M8 0v92M72 0v92' stroke-opacity='.5' stroke-dasharray='1 7'/%3E%3C/g%3E%3C/svg%3E")`;
const css = `.hud-shell{position:absolute;display:flex;flex-direction:column;background-color:var(--surface-panel);border:1px solid var(--glass-edge);border-radius:var(--r-shell);overflow:hidden;box-shadow:var(--shadow-panel);transition:width var(--t-morph) var(--ease-needle),height var(--t-morph) var(--ease-needle),top var(--t-morph) var(--ease-needle),right var(--t-morph) var(--ease-needle),bottom var(--t-morph) var(--ease-needle),left var(--t-morph) var(--ease-needle)}
.hud-shell-glass{background-color:var(--glass-panel);backdrop-filter:blur(var(--glass-blur)) saturate(1.15);-webkit-backdrop-filter:blur(var(--glass-blur)) saturate(1.15)}
.hud-shell-sidebar{top:10px;right:10px;bottom:10px;width:var(--hud-sidebar-w)}
.hud-shell-floating{top:24px;right:24px;width:var(--hud-float-w);height:var(--hud-float-h)}
.hud-shell-drawer{left:10px;right:10px;bottom:10px;height:var(--hud-drawer-h);width:auto}
.hud-shell-contour::before{content:"";position:absolute;inset:0;pointer-events:none;background-color:var(--contour-ink);-webkit-mask:${CONTOUR} repeat;mask:${CONTOUR} repeat;-webkit-mask-size:132px 92px;mask-size:132px 92px}
.hud-shell-datum{flex:none;position:relative;z-index:1;padding:12px var(--panel-pad) 14px}
.hud-shell-datum::after{content:"";position:absolute;left:var(--panel-pad);right:var(--panel-pad);bottom:4px;height:8px;background-image:radial-gradient(circle at 1.5px 1.5px,var(--hair-strong) 1.4px,transparent 1.5px),repeating-linear-gradient(90deg,var(--hair-strong) 0 1px,transparent 1px 14px);background-position:0 0,0 3px;background-repeat:repeat-x;background-size:7px 3px,14px 5px}
.hud-shell-datum::before{content:"";position:absolute;left:var(--panel-pad);bottom:2px;width:2px;height:13px;border-radius:2px;background:var(--accent)}
.hud-shell-body{position:relative;z-index:1;flex:1;overflow:auto;padding:var(--panel-pad);display:flex;flex-direction:column;gap:var(--zone-gap);min-height:0}
.hud-shell-foot{position:relative;z-index:1;flex:none;padding:10px var(--panel-pad);border-top:1px solid var(--hair)}
.hud-shell-grain::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:var(--grain-alpha);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E")}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-shell');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-shell';
  s.textContent = css;
  document.head.appendChild(s);
}
function HUDShell({
  layout = 'sidebar',
  glass = true,
  grain = true,
  contour = true,
  header,
  footer,
  children,
  style,
  className,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("section", _extends({
    className: `hud-shell hud-shell-${layout}${glass ? ' hud-shell-glass' : ''}${grain ? ' hud-shell-grain' : ''}${contour ? ' hud-shell-contour' : ''}${className ? ' ' + className : ''}`,
    style: style,
    "aria-label": "Dunton"
  }, rest), header ? /*#__PURE__*/React.createElement("div", {
    className: "hud-shell-datum"
  }, header) : null, /*#__PURE__*/React.createElement("div", {
    className: "hud-shell-body"
  }, children), footer ? /*#__PURE__*/React.createElement("div", {
    className: "hud-shell-foot"
  }, footer) : null);
}
Object.assign(__ds_scope, { HUDShell });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/chrome/HUDShell.jsx", error: String((e && e.message) || e) }); }

// components/core/Icon.jsx
try { (() => {
// Generated from assets/icons/*.svg (Lucide, ISC). Monoline 24px grid.
const ICONS = {
  "arrow-right": "<path d=\"M5 12h14\"></path> <path d=\"m12 5 7 7-7 7\"></path>",
  "arrow-up-right": "<path d=\"M7 7h10v10\"></path> <path d=\"M7 17 17 7\"></path>",
  "book-open": "<path d=\"M12 5v16\"></path> <path d=\"M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z\"></path>",
  "check": "<path d=\"M20 6 9 17l-5-5\"></path>",
  "check-check": "<path d=\"M18 6 7 17l-5-5\"></path> <path d=\"m22 10-7.5 7.5L13 16\"></path>",
  "chevron-down": "<path d=\"m6 9 6 6 6-6\"></path>",
  "chevron-left": "<path d=\"m15 18-6-6 6-6\"></path>",
  "chevron-right": "<path d=\"m9 18 6-6-6-6\"></path>",
  "chevron-up": "<path d=\"m18 15-6-6-6 6\"></path>",
  "circle-alert": "<circle cx=\"12\" cy=\"12\" r=\"10\"></circle> <line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\"></line> <line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\"></line>",
  "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"></circle> <path d=\"M12 6v6l4 2\"></path>",
  "command": "<path d=\"M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3\"></path>",
  "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"></rect> <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"></path>",
  "database": "<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"></ellipse> <path d=\"M3 5V19A9 3 0 0 0 21 19V5\"></path> <path d=\"M3 12A9 3 0 0 0 21 12\"></path>",
  "eye": "<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"></path> <circle cx=\"12\" cy=\"12\" r=\"3\"></circle>",
  "eye-off": "<path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49\"></path> <path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\"></path> <path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\"></path> <path d=\"m2 2 20 20\"></path>",
  "file-text": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"></path> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\"></path> <path d=\"M10 9H8\"></path> <path d=\"M16 13H8\"></path> <path d=\"M16 17H8\"></path>",
  "folder-open": "<path d=\"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2\"></path>",
  "git-compare": "<circle cx=\"18\" cy=\"18\" r=\"3\"></circle> <circle cx=\"6\" cy=\"6\" r=\"3\"></circle> <path d=\"M13 6h3a2 2 0 0 1 2 2v7\"></path> <path d=\"M11 18H8a2 2 0 0 1-2-2V9\"></path>",
  "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\"></circle> <path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\"></path> <path d=\"M2 12h20\"></path>",
  "hourglass": "<path d=\"M5 22h14\"></path> <path d=\"M5 2h14\"></path> <path d=\"M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22\"></path> <path d=\"M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2\"></path>",
  "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"></circle> <path d=\"M12 16v-4\"></path> <path d=\"M12 8h.01\"></path>",
  "key-round": "<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\"></path> <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"></circle>",
  "keyboard": "<path d=\"M10 8h.01\"></path> <path d=\"M12 12h.01\"></path> <path d=\"M14 8h.01\"></path> <path d=\"M16 12h.01\"></path> <path d=\"M18 8h.01\"></path> <path d=\"M6 8h.01\"></path> <path d=\"M7 16h10\"></path> <path d=\"M8 12h.01\"></path> <rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\"></rect>",
  "layout-grid": "<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"></rect> <rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"></rect> <rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"></rect> <rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"></rect>",
  "link": "<path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"></path> <path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"></path>",
  "loader-circle": "<path d=\"M21 12a9 9 0 1 1-6.219-8.56\"></path>",
  "lock": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"></rect> <path d=\"M7 11V7a5 5 0 0 1 10 0v4\"></path>",
  "minus": "<path d=\"M5 12h14\"></path>",
  "moon": "<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\"></path>",
  "panel-bottom": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"></rect> <path d=\"M3 15h18\"></path>",
  "panel-right": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"></rect> <path d=\"M15 3v18\"></path>",
  "pencil": "<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"></path> <path d=\"m15 5 4 4\"></path>",
  "picture-in-picture-2": "<path d=\"M21 9V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h4\"></path> <rect width=\"10\" height=\"7\" x=\"12\" y=\"13\" rx=\"2\"></rect>",
  "plus": "<path d=\"M5 12h14\"></path> <path d=\"M12 5v14\"></path>",
  "radar": "<path d=\"M19.07 4.93A10 10 0 0 0 6.99 3.34\"></path> <path d=\"M4 6h.01\"></path> <path d=\"M2.29 9.62A10 10 0 1 0 21.31 8.35\"></path> <path d=\"M16.24 7.76A6 6 0 1 0 8.23 16.67\"></path> <path d=\"M12 18h.01\"></path> <path d=\"M17.99 11.66A6 6 0 0 1 15.77 16.67\"></path> <circle cx=\"12\" cy=\"12\" r=\"2\"></circle> <path d=\"m13.41 10.59 5.66-5.66\"></path>",
  "refresh-cw": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"></path> <path d=\"M21 3v5h-5\"></path> <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"></path> <path d=\"M8 16H3v5\"></path>",
  "rotate-ccw": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"></path> <path d=\"M3 3v5h5\"></path>",
  "rows-3": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"></rect> <path d=\"M21 9H3\"></path> <path d=\"M21 15H3\"></path>",
  "search": "<path d=\"m21 21-4.34-4.34\"></path> <circle cx=\"11\" cy=\"11\" r=\"8\"></circle>",
  "settings-2": "<path d=\"M14 17H5\"></path> <path d=\"M19 7h-9\"></path> <circle cx=\"17\" cy=\"17\" r=\"3\"></circle> <circle cx=\"7\" cy=\"7\" r=\"3\"></circle>",
  "shield-alert": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"></path> <path d=\"M12 8v4\"></path> <path d=\"M12 16h.01\"></path>",
  "sliders-horizontal": "<path d=\"M10 5H3\"></path> <path d=\"M12 19H3\"></path> <path d=\"M14 3v4\"></path> <path d=\"M16 17v4\"></path> <path d=\"M21 12h-9\"></path> <path d=\"M21 19h-5\"></path> <path d=\"M21 5h-7\"></path> <path d=\"M8 10v4\"></path> <path d=\"M8 12H3\"></path>",
  "square-terminal": "<path d=\"m7 11 2-2-2-2\"></path> <path d=\"M11 13h4\"></path> <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\"></rect>",
  "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"></circle> <path d=\"M12 2v2\"></path> <path d=\"M12 20v2\"></path> <path d=\"m4.93 4.93 1.41 1.41\"></path> <path d=\"m17.66 17.66 1.41 1.41\"></path> <path d=\"M2 12h2\"></path> <path d=\"M20 12h2\"></path> <path d=\"m6.34 17.66-1.41 1.41\"></path> <path d=\"m19.07 4.93-1.41 1.41\"></path>",
  "terminal": "<path d=\"M12 19h8\"></path> <path d=\"m4 17 6-6-6-6\"></path>",
  "triangle-alert": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"></path> <path d=\"M12 9v4\"></path> <path d=\"M12 17h.01\"></path>",
  "unplug": "<path d=\"m19 5 3-3\"></path> <path d=\"m2 22 3-3\"></path> <path d=\"M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z\"></path> <path d=\"M7.5 13.5 10 11\"></path> <path d=\"M10.5 16.5 13 14\"></path> <path d=\"m12 6 6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z\"></path>",
  "wifi-off": "<path d=\"M12 20h.01\"></path> <path d=\"M8.5 16.429a5 5 0 0 1 7 0\"></path> <path d=\"M5 12.859a10 10 0 0 1 5.17-2.69\"></path> <path d=\"M19 12.859a10 10 0 0 0-2.007-1.523\"></path> <path d=\"M2 8.82a15 15 0 0 1 4.177-2.643\"></path> <path d=\"M22 8.82a15 15 0 0 0-11.288-3.764\"></path> <path d=\"m2 2 20 20\"></path>",
  "x": "<path d=\"M18 6 6 18\"></path> <path d=\"m6 6 12 12\"></path>"
};
const ICON_NAMES = Object.keys(ICONS);
function Icon({
  name,
  size = 16,
  strokeWidth = 1.75,
  label,
  style,
  className
}) {
  const inner = ICONS[name];
  if (!inner) return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    style: style,
    className: className
  }, /*#__PURE__*/React.createElement("rect", {
    x: "4",
    y: "4",
    width: "16",
    height: "16",
    rx: "3",
    fill: "none",
    stroke: "currentColor",
    strokeDasharray: "3 3"
  }));
  return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    role: label ? 'img' : undefined,
    "aria-label": label,
    "aria-hidden": label ? undefined : 'true',
    focusable: "false",
    style: {
      flex: 'none',
      ...style
    },
    className: className,
    dangerouslySetInnerHTML: {
      __html: inner
    }
  });
}
Object.assign(__ds_scope, { ICON_NAMES, Icon });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Icon.jsx", error: String((e && e.message) || e) }); }

// components/chrome/JobProgress.jsx
try { (() => {
const css = `.hud-job{display:flex;flex-direction:column;gap:8px}
.hud-job-stages{display:flex;gap:6px}
.hud-job-stage{flex:1;display:flex;align-items:center;gap:5px;font:500 var(--fs-caption)/1.25 var(--font-mono);letter-spacing:.02em;color:var(--text-3);min-width:0}
.hud-job-stage span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-job-stage[data-state="done"]{color:var(--text-2)}
.hud-job-stage[data-state="active"]{color:var(--accent-text)}
.hud-job-stage[data-state="error"]{color:var(--signal-error)}
.hud-job-dot{width:6px;height:6px;border-radius:99px;background:currentColor;flex:none}
.hud-job-stage[data-state="active"] .hud-job-dot{animation:hud-pulse 1.2s ease-in-out infinite}
@keyframes hud-pulse{0%,100%{opacity:1}50%{opacity:.3}}
@media (prefers-reduced-motion:reduce){.hud-job-stage[data-state="active"] .hud-job-dot{animation:none}}
.hud-job-rail{position:relative;height:10px}
.hud-job-base{position:absolute;left:0;right:0;top:4px;height:2px;background-image:repeating-linear-gradient(90deg,var(--hair-strong) 0 2px,transparent 2px 6px)}
.hud-job-run{position:absolute;left:0;top:4px;height:2px;background:var(--accent);transition:width var(--t-move) var(--ease-needle)}
.hud-job-station{position:absolute;top:1px;width:8px;height:8px;transform:translateX(-50%);border-radius:99px;border:1.5px solid var(--hair-strong);background:var(--surface-panel)}
.hud-job-station[data-on="true"]{border-color:var(--accent);background:var(--accent)}
.hud-job-needle{position:absolute;top:-2px;width:10px;height:14px;transform:translateX(-50%);transition:left var(--t-move) var(--ease-needle)}
.hud-job-needle::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:1.5px;background:var(--accent);transform:translateX(-50%)}
.hud-job-needle[data-live="true"]{animation:hud-pulse 1.2s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.hud-job-needle[data-live="true"]{animation:none}}
.hud-job-note{font:var(--text-receipt);color:var(--text-3);font-variant-numeric:tabular-nums}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-job');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-job';
  s.textContent = css;
  document.head.appendChild(s);
}
function JobProgress({
  stages = [],
  note
}) {
  const done = stages.filter(s => s.state === 'done').length;
  const active = stages.some(s => s.state === 'active') ? 0.5 : 0;
  const pct = stages.length ? Math.round((done + active) / stages.length * 100) : 0;
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-job"
  }, /*#__PURE__*/React.createElement("div", {
    className: "hud-job-stages"
  }, stages.map(s => /*#__PURE__*/React.createElement("div", {
    key: s.id,
    className: "hud-job-stage",
    "data-state": s.state
  }, s.state === 'done' ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "check",
    size: 11
  }) : s.state === 'error' ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "triangle-alert",
    size: 11
  }) : /*#__PURE__*/React.createElement("span", {
    className: "hud-job-dot",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("span", null, s.label)))), /*#__PURE__*/React.createElement("div", {
    className: "hud-job-rail",
    role: "progressbar",
    "aria-valuenow": pct,
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-label": "Job progress",
    title: "Survey traverse \u2014 stations set as stages complete, meridian at the current position"
  }, /*#__PURE__*/React.createElement("div", {
    className: "hud-job-base"
  }), /*#__PURE__*/React.createElement("div", {
    className: "hud-job-run",
    style: {
      width: pct + '%'
    }
  }), stages.map((s, i) => /*#__PURE__*/React.createElement("span", {
    key: s.id,
    className: "hud-job-station",
    "data-on": s.state === 'done' ? 'true' : 'false',
    style: {
      left: `calc(${(i + 1) / stages.length * 100}% - ${(i + 1) / stages.length * 8}px)`
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "hud-job-needle",
    "data-live": stages.some(s => s.state === 'active') ? 'true' : 'false',
    style: {
      left: pct + '%'
    }
  })), note ? /*#__PURE__*/React.createElement("div", {
    className: "hud-job-note",
    role: "status",
    "aria-live": "polite"
  }, note) : null);
}
Object.assign(__ds_scope, { JobProgress });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/chrome/JobProgress.jsx", error: String((e && e.message) || e) }); }

// components/chrome/ReadyState.jsx
try { (() => {
const css = `.hud-ready-seg{background:none;border:0;padding:2px 4px;margin:-2px -4px;border-radius:var(--r-inner);color:inherit;font:inherit;cursor:pointer}
.hud-ready-seg:hover{background:var(--hair);color:var(--text-1)}
.hud-ready-dot{display:flex;align-items:center;gap:8px;font:var(--text-count);font-variant-numeric:tabular-nums;color:var(--text-1);flex-wrap:wrap}
.hud-ready-dot .hud-ready-n{color:var(--accent-text)}
.hud-ready-dot i{font-style:normal;color:var(--text-3)}
.hud-ready-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.hud-ready-chip{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:var(--r-pill);background:var(--surface-raised);border:1px solid var(--hair);font:500 var(--fs-caption)/1 var(--font-body);color:var(--text-2)}
.hud-ready-chip b{font-weight:500;color:var(--text-1)}
.hud-ready-chip-n{background:var(--accent-dim);border-color:var(--accent-hair);color:var(--accent-text)}
.hud-block{display:flex;flex-direction:column;gap:7px}
.hud-block-r1{display:flex;align-items:baseline;gap:8px}
.hud-block-n{font:300 34px/.95 var(--font-display);font-variant-numeric:tabular-nums;letter-spacing:-.01em;color:var(--text-1)}
.hud-block-cap{font:var(--text-caption);color:var(--text-2)}
.hud-block-eng{margin-left:auto;display:inline-flex;align-items:center;gap:6px;font:var(--text-receipt);color:var(--text-3)}
.hud-block-eng::before{content:"";width:5px;height:5px;border-radius:99px;background:var(--signal-ok)}
.hud-block-path{display:flex;align-items:center;gap:5px;font:var(--text-label);color:var(--text-2);min-width:0}
.hud-block-path .hud-ready-brief{color:var(--text-1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-block-path svg{color:var(--text-3)}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-ready');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-ready';
  s.textContent = css;
  document.head.appendChild(s);
}
function Seg({
  onPick,
  part,
  children,
  pickable
}) {
  if (!pickable) return /*#__PURE__*/React.createElement("span", null, children);
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "hud-ready-seg",
    onClick: () => onPick && onPick(part),
    title: `Change ${part}`
  }, children);
}
function ReadyState({
  variant = 'block',
  sources = 0,
  project,
  brief,
  engine,
  onPick
}) {
  const pick = !!onPick;
  if (variant === 'dotline') return /*#__PURE__*/React.createElement("div", {
    className: "hud-ready-dot",
    role: "group",
    "aria-label": "Ready state"
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-ready-n"
  }, sources, " sources"), /*#__PURE__*/React.createElement("i", null, "\xB7"), /*#__PURE__*/React.createElement(Seg, {
    onPick: onPick,
    part: "project",
    pickable: pick
  }, project), /*#__PURE__*/React.createElement("i", null, "\xB7"), /*#__PURE__*/React.createElement(Seg, {
    onPick: onPick,
    part: "brief",
    pickable: pick
  }, brief), /*#__PURE__*/React.createElement("i", null, "\xB7"), /*#__PURE__*/React.createElement(Seg, {
    onPick: onPick,
    part: "engine",
    pickable: pick
  }, engine));
  if (variant === 'chips') return /*#__PURE__*/React.createElement("div", {
    className: "hud-ready-chips",
    role: "group",
    "aria-label": "Ready state"
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-ready-chip hud-ready-chip-n"
  }, sources, " sources"), /*#__PURE__*/React.createElement(Seg, {
    onPick: onPick,
    part: "project",
    pickable: pick
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-ready-chip"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "folder-open",
    size: 12
  }), /*#__PURE__*/React.createElement("b", null, project))), /*#__PURE__*/React.createElement(Seg, {
    onPick: onPick,
    part: "brief",
    pickable: pick
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-ready-chip"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "file-text",
    size: 12
  }), /*#__PURE__*/React.createElement("b", null, brief))), /*#__PURE__*/React.createElement(Seg, {
    onPick: onPick,
    part: "engine",
    pickable: pick
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-ready-chip"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "terminal",
    size: 12
  }), /*#__PURE__*/React.createElement("b", null, engine))));
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-block",
    role: "group",
    "aria-label": "Ready state"
  }, /*#__PURE__*/React.createElement("div", {
    className: "hud-block-r1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-block-n"
  }, sources), /*#__PURE__*/React.createElement("span", {
    className: "hud-block-cap"
  }, "sources in this window"), /*#__PURE__*/React.createElement("span", {
    className: "hud-block-eng"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "terminal",
    size: 12
  }), /*#__PURE__*/React.createElement(Seg, {
    onPick: onPick,
    part: "engine",
    pickable: pick
  }, engine))), /*#__PURE__*/React.createElement("div", {
    className: "hud-block-path"
  }, /*#__PURE__*/React.createElement(Seg, {
    onPick: onPick,
    part: "project",
    pickable: pick
  }, project), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "chevron-right",
    size: 12
  }), /*#__PURE__*/React.createElement(Seg, {
    onPick: onPick,
    part: "brief",
    pickable: pick
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-ready-brief"
  }, brief))));
}
Object.assign(__ds_scope, { ReadyState });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/chrome/ReadyState.jsx", error: String((e && e.message) || e) }); }

// components/core/Badge.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const css = `.hud-badge{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 8px;border-radius:var(--r-pill);font:500 var(--fs-micro)/1 var(--font-mono);font-variant-numeric:tabular-nums;letter-spacing:.02em;border:1px solid transparent;white-space:nowrap}
.hud-badge-neutral{background:var(--surface-sunken);color:var(--text-2);border-color:var(--hair)}
.hud-badge-accent{background:var(--accent-dim);color:var(--accent-text);border-color:var(--accent-hair)}
.hud-badge-ok{background:var(--signal-ok-dim);color:var(--signal-ok)}
.hud-badge-warn{background:var(--signal-warn-dim);color:var(--signal-warn)}
.hud-badge-error{background:var(--signal-error-dim);color:var(--signal-error)}
.hud-badge-delta{background:var(--signal-delta-dim);color:var(--signal-delta)}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-badge');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-badge';
  s.textContent = css;
  document.head.appendChild(s);
}
function Badge({
  tone = 'neutral',
  icon,
  children,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("span", _extends({
    className: `hud-badge hud-badge-${tone}`
  }, rest), icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 11
  }) : null, children);
}
Object.assign(__ds_scope, { Badge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Badge.jsx", error: String((e && e.message) || e) }); }

// components/core/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const css = `.hud-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:var(--control-h);padding:0 14px;border-radius:var(--r-control);border:1px solid transparent;font:var(--text-label);color:var(--text-1);background:transparent;cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums;transition:background var(--t-tap) linear,border-color var(--t-tap) linear,color var(--t-tap) linear,transform var(--t-tap) linear}
.hud-btn:active{transform:translateY(1px)}
.hud-btn[disabled]{opacity:.45;pointer-events:none}
.hud-btn-primary{background:var(--btn-fill,var(--btn-accent-fill));color:var(--btn-ink,var(--btn-accent-ink));font-weight:600;box-shadow:0 2px 0 var(--btn-edge,color-mix(in oklab,var(--btn-accent-fill),#000 28%))}
.hud-btn-primary:hover{background:color-mix(in oklab,var(--btn-fill,var(--btn-accent-fill)),#fff 10%)}
.hud-btn-primary:active{box-shadow:0 1px 0 var(--btn-edge,color-mix(in oklab,var(--btn-accent-fill),#000 28%))}
.hud-btn-tone-tray{--btn-fill:var(--zone-tray);--btn-ink:var(--on-tray);--btn-edge:color-mix(in oklab,var(--zone-tray),#000 30%);--btn-kbd-plate:rgba(255,255,255,.45)}
.hud-btn-tone-review{--btn-fill:var(--zone-review);--btn-ink:var(--on-review);--btn-edge:color-mix(in oklab,var(--zone-review),#000 30%);--btn-kbd-plate:rgba(255,255,255,.45)}
.hud-btn-tone-receipt{--btn-fill:var(--zone-receipt);--btn-ink:var(--on-receipt);--btn-edge:color-mix(in oklab,var(--zone-receipt),#000 30%);--btn-kbd-plate:rgba(255,255,255,.45)}
.hud-btn-tone-status{--btn-fill:var(--btn-status-fill);--btn-ink:var(--btn-status-ink);--btn-edge:color-mix(in oklab,var(--btn-status-fill),#000 30%)}
.hud-btn-neutral{background:var(--surface-raised);border-color:var(--accent-hair);color:var(--accent-text);box-shadow:var(--shadow-raise)}
.hud-btn-neutral:hover{background:var(--accent-dim)}
.hud-btn-ghost{color:var(--text-2)}
.hud-btn-ghost:hover{background:var(--accent-dim);color:var(--accent-text)}
.hud-btn-danger{color:var(--signal-error)}
.hud-btn-danger:hover{background:var(--signal-error-dim)}
.hud-btn-sm{height:var(--control-h-sm);padding:0 10px;font:500 var(--fs-caption)/1.2 var(--font-body)}
.hud-btn-full{width:100%}
.hud-btn kbd{border:0;background:var(--btn-kbd-plate,rgba(0,0,0,.28));color:inherit;margin-left:2px}
.hud-btn-ghost kbd,.hud-btn-neutral kbd,.hud-btn-danger kbd{background:var(--surface-sunken);border:1px solid var(--hair)}
@keyframes hud-spin{to{transform:rotate(360deg)}}
.hud-spin{animation:hud-spin .9s linear infinite}
@media (prefers-reduced-motion:reduce){.hud-spin{animation-duration:2.5s}}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-btn');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-btn';
  s.textContent = css;
  document.head.appendChild(s);
}
function Button({
  variant = 'neutral',
  tone,
  size = 'md',
  icon,
  kbd,
  loading = false,
  full = false,
  disabled = false,
  type = 'button',
  children,
  ...rest
}) {
  const isz = size === 'sm' ? 13 : 15;
  const v = tone ? 'primary' : variant;
  return /*#__PURE__*/React.createElement("button", _extends({
    type: type,
    disabled: disabled,
    className: `hud-btn hud-btn-${v}${tone ? ` hud-btn-tone-${tone}` : ''}${size === 'sm' ? ' hud-btn-sm' : ''}${full ? ' hud-btn-full' : ''}`
  }, rest), loading ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "loader-circle",
    size: isz,
    className: "hud-spin"
  }) : icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: isz
  }) : null, children, kbd ? /*#__PURE__*/React.createElement("kbd", null, kbd) : null);
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Button.jsx", error: String((e && e.message) || e) }); }

// components/core/Chip.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const css = `.hud-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 2px 2px 12px;min-height:28px;border-radius:var(--r-pill);background:var(--accent-dim);border:1px solid var(--accent-hair);color:var(--accent-text);font:500 var(--fs-caption)/1.3 var(--font-body);max-width:100%}
.hud-chip-label{padding:4px 0;display:inline-flex;align-items:center;gap:6px;min-width:0}
.hud-chip-label>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-chip-act{width:24px;height:24px;border-radius:99px;display:grid;place-items:center;border:0;background:transparent;color:inherit;cursor:pointer;flex:none;transition:background var(--t-tap) linear,color var(--t-tap) linear}
.hud-chip-yes:hover{background:var(--btn-accent-fill);color:var(--btn-accent-ink)}
.hud-chip-no:hover{background:var(--hair-strong);color:var(--text-1)}
.hud-chip-context{background:var(--surface-raised);border-color:var(--hair-strong);color:var(--text-2);padding-right:12px}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-chip');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-chip';
  s.textContent = css;
  document.head.appendChild(s);
}
function Chip({
  icon,
  children,
  onAccept,
  onDismiss,
  tone = 'suggest',
  ...rest
}) {
  return /*#__PURE__*/React.createElement("span", _extends({
    className: `hud-chip${tone === 'context' ? ' hud-chip-context' : ''}`
  }, rest), /*#__PURE__*/React.createElement("span", {
    className: "hud-chip-label"
  }, icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 13
  }) : null, /*#__PURE__*/React.createElement("span", null, children)), tone === 'suggest' && onAccept ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "hud-chip-act hud-chip-yes",
    "aria-label": "Accept suggestion",
    title: "Accept",
    onClick: onAccept
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "check",
    size: 13
  })) : null, tone === 'suggest' && onDismiss ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "hud-chip-act hud-chip-no",
    "aria-label": "Dismiss suggestion",
    title: "Dismiss",
    onClick: onDismiss
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "x",
    size: 13
  })) : null);
}
Object.assign(__ds_scope, { Chip });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Chip.jsx", error: String((e && e.message) || e) }); }

// components/core/IconButton.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const css = `.hud-iconbtn{display:grid;place-items:center;width:var(--control-h-sm);height:var(--control-h-sm);border-radius:var(--r-control);border:1px solid transparent;background:transparent;color:var(--text-2);cursor:pointer;transition:background var(--t-tap) linear,color var(--t-tap) linear,border-color var(--t-tap) linear}
.hud-iconbtn:hover{background:var(--hair);color:var(--text-1)}
.hud-iconbtn:active{transform:translateY(1px)}
.hud-iconbtn[disabled]{opacity:.45;pointer-events:none}
.hud-iconbtn-neutral{background:var(--surface-raised);border-color:var(--hair-strong)}
.hud-iconbtn-neutral:hover{background:color-mix(in oklab,var(--surface-raised),var(--text-1) 6%)}
.hud-iconbtn[aria-pressed="true"]{background:var(--accent-dim);color:var(--accent-text);border-color:var(--accent-hair)}
.hud-iconbtn-md{width:var(--control-h);height:var(--control-h)}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-iconbtn');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-iconbtn';
  s.textContent = css;
  document.head.appendChild(s);
}
function IconButton({
  name,
  label,
  size = 'sm',
  variant = 'ghost',
  active,
  disabled = false,
  iconSize,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    disabled: disabled,
    "aria-label": label,
    title: label,
    "aria-pressed": active === undefined ? undefined : active,
    className: `hud-iconbtn${variant === 'neutral' ? ' hud-iconbtn-neutral' : ''}${size === 'md' ? ' hud-iconbtn-md' : ''}`
  }, rest), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: name,
    size: iconSize || 15
  }));
}
Object.assign(__ds_scope, { IconButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/IconButton.jsx", error: String((e && e.message) || e) }); }

// components/core/Illustration.jsx
try { (() => {
// Generated from assets/illustrations/*.svg — Dunton monoline register (1.75 stroke, accent+neutral).
const ILLOS = {
  "benchmark-stone": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M44 100h72\"></path><path d=\"M52 100V52l28-14 28 14v48\"></path><path d=\"M52 52h56\"></path></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M66 80h28\" stroke=\"var(--ill-2,#3ECFB2)\"></path><path d=\"M80 62v14M80 62l-8 9M80 62l8 9\"></path></g>",
  "card-catalog": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"30\" y=\"58\" width=\"100\" height=\"34\" rx=\"3\"></rect><rect x=\"66\" y=\"66\" width=\"28\" height=\"12\" rx=\"2\"></rect><path d=\"M72 84c0 3.5 16 3.5 16 0\"></path><rect x=\"38\" y=\"38\" width=\"14\" height=\"20\" rx=\"1.5\"></rect><rect x=\"54\" y=\"42\" width=\"14\" height=\"16\" rx=\"1.5\"></rect><rect x=\"86\" y=\"40\" width=\"14\" height=\"18\" rx=\"1.5\"></rect><rect x=\"102\" y=\"44\" width=\"14\" height=\"14\" rx=\"1.5\"></rect></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"70\" y=\"30\" width=\"14\" height=\"28\" rx=\"1.5\"></rect><path d=\"M74 38h6\" stroke=\"var(--ill-3,#FFC945)\"></path></g>",
  "catalog-gap": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M30 92h100\"></path><rect x=\"36\" y=\"52\" width=\"11\" height=\"34\" rx=\"1.5\"></rect><rect x=\"50\" y=\"56\" width=\"11\" height=\"30\" rx=\"1.5\"></rect><rect x=\"64\" y=\"50\" width=\"11\" height=\"36\" rx=\"1.5\"></rect><rect x=\"96\" y=\"54\" width=\"11\" height=\"32\" rx=\"1.5\"></rect><rect x=\"110\" y=\"50\" width=\"11\" height=\"36\" rx=\"1.5\"></rect></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"80\" y=\"52\" width=\"11\" height=\"34\" rx=\"1.5\" stroke-dasharray=\"4 4\"></rect></g>",
  "compass-rose": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"80\" cy=\"62\" r=\"40\"></circle><path d=\"M80 28L86 56L114 62L86 68L80 96L74 68L46 62L74 56Z\"></path><path d=\"M80 15v6M80 103v6M127 62h-6M39 62h-6\"></path></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\"><path d=\"M80 62V28\"></path><circle cx=\"80\" cy=\"62\" r=\"2.5\" fill=\"var(--ill-3,#FFC945)\" stroke=\"none\"></circle></g>",
  "contour-station": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 96c22-30 40-44 66-44s44 14 66 44\"></path><path d=\"M30 98c18-24 32-34 50-34s32 10 50 34\" opacity=\".8\"></path><path d=\"M46 100c14-18 22-25 34-25s20 7 34 25\" opacity=\".6\"></path><path d=\"M62 102c9-11 12-16 18-16s9 5 18 16\" opacity=\".4\"></path></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M80 78V56M80 56l-7 8M80 56l7 8\"></path><circle cx=\"80\" cy=\"86\" r=\"2.4\" fill=\"var(--ill-2,#3ECFB2)\" stroke=\"none\"></circle></g>",
  "hourglass": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M62 26h36M62 94h36\"></path><path d=\"M68 30c0 15 10 19 10 30s-10 15-10 30M92 30c0 15-10 19-10 30s10 15 10 30\"></path></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\"><path d=\"M74 88q6-5 12 0\"></path><circle cx=\"80\" cy=\"66\" r=\"1.4\" fill=\"var(--ill-3,#FFC945)\" stroke=\"none\"></circle><circle cx=\"80\" cy=\"74\" r=\"1.4\" fill=\"var(--ill-3,#FFC945)\" stroke=\"none\"></circle></g>",
  "key-tag": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"46\" cy=\"62\" r=\"12\"></circle><path d=\"M58 62h34M84 62v10M92 62v7\"></path></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"102\" y=\"46\" width=\"32\" height=\"20\" rx=\"3\"></rect><circle cx=\"109\" cy=\"56\" r=\"2.5\"></circle><path d=\"M92 62c4-8 8-8 14-6\" opacity=\".6\"></path></g>",
  "meter-pegged": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"36\" y=\"28\" width=\"88\" height=\"64\" rx=\"6\"></rect><path d=\"M50 78a34 34 0 0 1 60 0\"></path><path d=\"M53 63l-4-3M64 51l-3-4M80 47v-5M96 51l3-4\"></path><circle cx=\"42\" cy=\"34\" r=\"1.5\" fill=\"var(--ill-line,#A9A499)\" stroke=\"none\"></circle><circle cx=\"118\" cy=\"34\" r=\"1.5\" fill=\"var(--ill-line,#A9A499)\" stroke=\"none\"></circle><circle cx=\"42\" cy=\"86\" r=\"1.5\" fill=\"var(--ill-line,#A9A499)\" stroke=\"none\"></circle><circle cx=\"118\" cy=\"86\" r=\"1.5\" fill=\"var(--ill-line,#A9A499)\" stroke=\"none\"></circle></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\"><path d=\"M107 63l4-3M110 70l5-1.5\"></path><path d=\"M80 82l31-14\"></path><circle cx=\"80\" cy=\"82\" r=\"2.5\" fill=\"var(--ill-accent,#E4599B)\" stroke=\"none\"></circle></g>",
  "patch-cable": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M30 74c-12 0-14-22 2-20 8 1 6 6 14 6\"></path><rect x=\"46\" y=\"52\" width=\"22\" height=\"16\" rx=\"3\"></rect><rect x=\"68\" y=\"55\" width=\"7\" height=\"10\"></rect><path d=\"M75 60h12\"></path><circle cx=\"90\" cy=\"60\" r=\"2.5\"></circle></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\"><circle cx=\"122\" cy=\"60\" r=\"11\"></circle><circle cx=\"122\" cy=\"60\" r=\"4\"></circle><path d=\"M104 52l-3-3M104 68l-3 3\" opacity=\".6\"></path></g>",
  "semaphore": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M80 98V26M66 98h28\"></path><path d=\"M74 56h12M74 66h12M74 76h12\"></path><path d=\"M46 98h68\" opacity=\".5\"></path></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M80 30l24 9-24 7z\"></path></g>",
  "signal-meter": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"36\" y=\"28\" width=\"88\" height=\"64\" rx=\"6\"></rect><path d=\"M52 80a34 34 0 0 1 56 0\" opacity=\"0\"></path><path d=\"M50 78a34 34 0 0 1 60 0\"></path><path d=\"M53 63l-4-3M64 51l-3-4M80 47v-5M96 51l3-4M107 63l4-3\"></path><circle cx=\"42\" cy=\"34\" r=\"1.5\" fill=\"var(--ill-line,#A9A499)\" stroke=\"none\"></circle><circle cx=\"118\" cy=\"34\" r=\"1.5\" fill=\"var(--ill-line,#A9A499)\" stroke=\"none\"></circle><circle cx=\"42\" cy=\"86\" r=\"1.5\" fill=\"var(--ill-line,#A9A499)\" stroke=\"none\"></circle><circle cx=\"118\" cy=\"86\" r=\"1.5\" fill=\"var(--ill-line,#A9A499)\" stroke=\"none\"></circle></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\"><path d=\"M80 82 62 56\"></path><circle cx=\"80\" cy=\"82\" r=\"2.5\" fill=\"var(--ill-accent,#E4599B)\" stroke=\"none\"></circle></g>",
  "theodolite": "<g stroke=\"var(--ill-line,#A9A499)\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M80 74v26M80 100l-22 8M80 100l22 8M80 100v0\"></path><path d=\"M58 108h44\"></path><rect x=\"60\" y=\"46\" width=\"40\" height=\"18\" rx=\"3\"></rect><path d=\"M100 55h14M46 55h14\"></path><circle cx=\"80\" cy=\"55\" r=\"5\"></circle><path d=\"M80 46V38\"></path></g><g stroke=\"var(--ill-accent,#E4599B)\" stroke-width=\"1.75\" stroke-linecap=\"round\"><path d=\"M114 55l16-9\"></path><path d=\"M124 28l8 12-14 3z\" stroke=\"var(--ill-3,#FFC945)\" stroke-linejoin=\"round\"></path></g>"
};
const ILLUSTRATION_NAMES = Object.keys(ILLOS);
function Illustration({
  name,
  width = 160,
  label,
  style,
  className
}) {
  const inner = ILLOS[name];
  if (!inner) return null;
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 160 120",
    width: width,
    height: Math.round(width * 0.75),
    fill: "none",
    role: label ? 'img' : undefined,
    "aria-label": label,
    "aria-hidden": label ? undefined : 'true',
    focusable: "false",
    style: style,
    className: className,
    dangerouslySetInnerHTML: {
      __html: inner
    }
  });
}
Object.assign(__ds_scope, { ILLUSTRATION_NAMES, Illustration });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Illustration.jsx", error: String((e && e.message) || e) }); }

// components/core/Input.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const css = `.hud-input{display:flex;align-items:center;gap:8px;height:var(--control-h);padding:0 10px;background:var(--surface-sunken);border:1px solid var(--hair-strong);border-radius:var(--r-control);color:var(--text-1);transition:border-color var(--t-tap) linear}
.hud-input:focus-within{outline:2px solid var(--focus-ring);outline-offset:1px}
.hud-input input{border:0;background:transparent;color:inherit;font:var(--text-body);outline:0;width:100%;min-width:0;font-variant-numeric:tabular-nums}
.hud-input input::placeholder{color:var(--text-3)}
.hud-input .hud-input-icon{color:var(--text-3);flex:none}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-input');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-input';
  s.textContent = css;
  document.head.appendChild(s);
}
function Input({
  icon,
  ariaLabel,
  style,
  trailing,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-input",
    style: style
  }, icon ? /*#__PURE__*/React.createElement("span", {
    className: "hud-input-icon"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 14
  })) : null, /*#__PURE__*/React.createElement("input", _extends({
    "aria-label": ariaLabel
  }, rest)), trailing || null);
}
Object.assign(__ds_scope, { Input });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Input.jsx", error: String((e && e.message) || e) }); }

// components/core/Kbd.jsx
try { (() => {
function Kbd({
  keys,
  children
}) {
  return /*#__PURE__*/React.createElement("kbd", {
    className: "hud-kbd"
  }, keys ? keys.join(' ') : children);
}
Object.assign(__ds_scope, { Kbd });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Kbd.jsx", error: String((e && e.message) || e) }); }

// components/core/Segmented.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const {
  useRef
} = React;
const css = `.hud-seg{display:inline-flex;background:var(--surface-sunken);border:1px solid var(--hair);border-radius:var(--r-control);padding:2px;gap:2px}
.hud-seg-opt{height:calc(var(--control-h) - 6px);min-height:24px;padding:0 10px;border-radius:calc(var(--r-control) - 3px);font:500 var(--fs-caption)/1 var(--font-body);color:var(--text-2);display:inline-flex;align-items:center;gap:6px;border:1px solid transparent;background:transparent;cursor:pointer;white-space:nowrap;transition:background var(--t-tap) linear,color var(--t-tap) linear}
.hud-seg-opt:hover{color:var(--text-1)}
.hud-seg-opt[aria-checked="true"]{background:var(--surface-raised);color:var(--text-1);border-color:var(--hair-strong);box-shadow:var(--shadow-raise)}
.hud-seg-full{display:flex;width:100%}
.hud-seg-full .hud-seg-opt{flex:1;justify-content:center}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-seg');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-seg';
  s.textContent = css;
  document.head.appendChild(s);
}
function Segmented({
  options,
  value,
  onChange,
  ariaLabel,
  full = false,
  ...rest
}) {
  const ref = useRef(null);
  const idx = options.findIndex(o => o.value === value);
  const onKey = e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = options[(idx + (e.key === 'ArrowRight' ? 1 : options.length - 1)) % options.length];
    onChange && onChange(next.value);
    const btns = ref.current.querySelectorAll('button');
    const i = options.indexOf(next);
    if (btns[i]) btns[i].focus();
  };
  return /*#__PURE__*/React.createElement("div", _extends({
    ref: ref,
    role: "radiogroup",
    "aria-label": ariaLabel,
    className: `hud-seg${full ? ' hud-seg-full' : ''}`,
    onKeyDown: onKey
  }, rest), options.map(o => /*#__PURE__*/React.createElement("button", {
    key: o.value,
    type: "button",
    role: "radio",
    "aria-checked": o.value === value,
    tabIndex: o.value === value ? 0 : -1,
    className: "hud-seg-opt",
    title: o.title || undefined,
    onClick: () => onChange && onChange(o.value)
  }, o.icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: o.icon,
    size: 13
  }) : null, o.label)));
}
Object.assign(__ds_scope, { Segmented });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Segmented.jsx", error: String((e && e.message) || e) }); }

// components/core/Switch.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const css = `.hud-switch{display:inline-flex;align-items:center;gap:10px;min-height:28px;cursor:pointer;font:var(--text-label);color:var(--text-1);position:relative}
.hud-switch input{position:absolute;opacity:0;width:1px;height:1px}
.hud-switch-track{width:34px;height:18px;border-radius:99px;background:var(--surface-sunken);border:1px solid var(--hair-strong);position:relative;flex:none;transition:background var(--t-quick) var(--ease-needle),border-color var(--t-quick) linear}
.hud-switch-knob{position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:99px;background:var(--text-2);transition:transform var(--t-quick) var(--ease-needle),background var(--t-quick) linear}
.hud-switch input:checked~.hud-switch-track{background:var(--accent);border-color:transparent}
.hud-switch input:checked~.hud-switch-track .hud-switch-knob{transform:translateX(16px);background:var(--on-accent)}
.hud-switch input:focus-visible~.hud-switch-track{outline:2px solid var(--focus-ring);outline-offset:2px}
.hud-switch input:disabled~*{opacity:.45}
.hud-switch input:disabled~span{cursor:default}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-switch');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-switch';
  s.textContent = css;
  document.head.appendChild(s);
}
function Switch({
  checked,
  onChange,
  label,
  disabled = false,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("label", _extends({
    className: "hud-switch"
  }, rest), /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    role: "switch",
    checked: checked,
    disabled: disabled,
    onChange: e => onChange && onChange(e.target.checked)
  }), /*#__PURE__*/React.createElement("span", {
    className: "hud-switch-track",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-switch-knob"
  })), label ? /*#__PURE__*/React.createElement("span", null, label) : null);
}
Object.assign(__ds_scope, { Switch });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Switch.jsx", error: String((e && e.message) || e) }); }

// components/review/ClaimCard.jsx
try { (() => {
const css = `.hud-claim{display:flex;flex-direction:column;gap:6px;padding:10px 0;border-top:1px solid var(--hair)}
.hud-claim:first-child{border-top:0;padding-top:0}
.hud-claim-head{display:flex;align-items:center;gap:8px}
.hud-claim-text{font:400 var(--fs-body)/var(--lh-read) var(--font-body);color:var(--text-1);margin:0}
.hud-claim-cites{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.hud-claim-cite{background:none;border:0;padding:2px 5px;border-radius:var(--r-inner);color:var(--zone-review-ink);font:500 var(--fs-caption)/1.25 var(--font-mono);cursor:pointer}
.hud-claim-cite:hover{background:var(--zone-review-ground)}
.hud-claim-cite[disabled]{cursor:default;pointer-events:none}
.hud-claim-detail{font:var(--text-caption);color:var(--text-2);margin:0}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-claim');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-claim';
  s.textContent = css;
  document.head.appendChild(s);
}
const STATUS = {
  supported: {
    tone: 'ok',
    icon: 'check',
    label: 'supported'
  },
  unverified: {
    tone: 'warn',
    icon: 'circle-alert',
    label: 'unverified'
  },
  contradicted: {
    tone: 'delta',
    icon: 'git-compare',
    label: 'contradicted'
  }
};
function ClaimCard({
  claim,
  citations = [],
  status,
  detail,
  onOpenCitation
}) {
  const st = STATUS[status];
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-claim"
  }, st ? /*#__PURE__*/React.createElement("div", {
    className: "hud-claim-head"
  }, /*#__PURE__*/React.createElement(__ds_scope.Badge, {
    tone: st.tone,
    icon: st.icon
  }, st.label)) : null, /*#__PURE__*/React.createElement("p", {
    className: "hud-claim-text"
  }, claim), detail ? /*#__PURE__*/React.createElement("p", {
    className: "hud-claim-detail"
  }, detail) : null, citations.length ? /*#__PURE__*/React.createElement("div", {
    className: "hud-claim-cites",
    "aria-label": "Citations"
  }, citations.map(c => /*#__PURE__*/React.createElement("button", {
    key: c,
    type: "button",
    className: "hud-claim-cite",
    disabled: !onOpenCitation,
    onClick: () => onOpenCitation && onOpenCitation(c)
  }, "[S", c, "]"))) : null);
}
Object.assign(__ds_scope, { ClaimCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/review/ClaimCard.jsx", error: String((e && e.message) || e) }); }

// components/review/ConfirmCard.jsx
try { (() => {
const css = `.hud-confirm{background:var(--surface-raised);border:1px solid var(--hair-strong);border-radius:var(--r-card);padding:12px;display:flex;flex-direction:column;gap:10px;box-shadow:var(--shadow-raise)}
.hud-confirm-title{font:var(--text-title);color:var(--text-1);letter-spacing:var(--track-display)}
.hud-confirm-writes{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}
.hud-confirm-writes li{display:flex;align-items:center;gap:8px;font:var(--text-receipt);color:var(--text-2)}
.hud-confirm-writes svg{color:var(--accent-text)}
.hud-confirm-note{font:400 var(--fs-caption)/var(--lh-snug) var(--font-body);color:var(--text-2)}
.hud-confirm-acts{display:flex;gap:8px;align-items:center}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-confirm');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-confirm';
  s.textContent = css;
  document.head.appendChild(s);
}
function ConfirmCard({
  title,
  writes = [],
  note = 'Adds are receipted. Nothing else in the Brief changes.',
  confirmLabel = 'Confirm save',
  kbd = '↩',
  onConfirm,
  onCancel,
  busy = false
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-confirm",
    role: "group",
    "aria-label": title
  }, /*#__PURE__*/React.createElement("div", {
    className: "hud-confirm-title"
  }, title), writes.length ? /*#__PURE__*/React.createElement("ul", {
    className: "hud-confirm-writes"
  }, writes.map((w, i) => /*#__PURE__*/React.createElement("li", {
    key: i
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: w.icon || 'plus',
    size: 12
  }), w.text || w))) : null, /*#__PURE__*/React.createElement("div", {
    className: "hud-confirm-note"
  }, note), /*#__PURE__*/React.createElement("div", {
    className: "hud-confirm-acts"
  }, /*#__PURE__*/React.createElement(__ds_scope.Button, {
    variant: "primary",
    kbd: kbd,
    loading: busy,
    onClick: onConfirm
  }, confirmLabel), /*#__PURE__*/React.createElement(__ds_scope.Button, {
    variant: "ghost",
    onClick: onCancel
  }, "Keep editing")));
}
Object.assign(__ds_scope, { ConfirmCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/review/ConfirmCard.jsx", error: String((e && e.message) || e) }); }

// components/review/DiffBlock.jsx
try { (() => {
const css = `.hud-diff{border:1px solid var(--hair);border-radius:var(--r-card);overflow:hidden;background:var(--surface-panel)}
.hud-diff-head{padding:7px 12px;background:var(--surface-sunken);font:var(--text-receipt);color:var(--text-2);display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--hair)}
.hud-diff-head b{font-weight:500;color:var(--text-1)}
.hud-diff-body{padding:8px 12px;display:flex;flex-direction:column}
.hud-diff-line{display:flex;gap:10px;padding:2px 0;font:400 var(--fs-caption)/var(--lh-snug) var(--font-body)}
.hud-diff-g{font:500 var(--fs-caption)/var(--lh-snug) var(--font-mono);width:10px;flex:none;text-align:center}
.hud-diff-line[data-k="add"]{color:var(--text-1)}
.hud-diff-line[data-k="add"] .hud-diff-g{color:var(--accent-text)}
.hud-diff-line[data-k="del"]{color:var(--text-3);text-decoration:line-through;text-decoration-color:var(--hair-strong)}
.hud-diff-line[data-k="del"] .hud-diff-g{color:var(--text-3);text-decoration:none}
.hud-diff-line[data-k="ctx"]{color:var(--text-2)}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-diff');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-diff';
  s.textContent = css;
  document.head.appendChild(s);
}
function DiffBlock({
  target,
  summary,
  lines = []
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-diff"
  }, /*#__PURE__*/React.createElement("div", {
    className: "hud-diff-head"
  }, /*#__PURE__*/React.createElement("b", null, target), summary ? /*#__PURE__*/React.createElement("span", null, summary) : null), /*#__PURE__*/React.createElement("div", {
    className: "hud-diff-body"
  }, lines.map((l, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "hud-diff-line",
    "data-k": l.kind
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-diff-g",
    "aria-hidden": "true"
  }, l.kind === 'add' ? '+' : l.kind === 'del' ? '−' : ''), /*#__PURE__*/React.createElement("span", null, l.kind === 'add' ? /*#__PURE__*/React.createElement("span", {
    className: "sr-only-none"
  }) : null, l.text)))));
}
Object.assign(__ds_scope, { DiffBlock });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/review/DiffBlock.jsx", error: String((e && e.message) || e) }); }

// components/review/QuoteBlock.jsx
try { (() => {
const css = `.hud-quote{position:relative;background:var(--zone-review-ground);border:1px solid var(--zone-review-hair);border-radius:var(--r-card);padding:10px 14px 9px 34px;font:400 var(--fs-body)/var(--lh-read) var(--font-body);font-style:italic;color:var(--text-1)}
.hud-quote::before{content:"\\201C";position:absolute;left:11px;top:4px;font:600 26px/1 var(--font-display);font-style:normal;color:var(--zone-review-ink)}
.hud-quote-cite{display:flex;align-items:center;gap:6px;margin-top:6px;font:var(--text-receipt);font-style:normal;color:var(--zone-review-ink);min-width:0}
.hud-quote-cite em{font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-quote-idx{background:none;border:0;padding:1px 4px;margin:-1px -4px;border-radius:var(--r-inner);color:var(--zone-review-ink);font:500 var(--fs-caption)/1.25 var(--font-mono);cursor:pointer}
.hud-quote-idx:hover{background:var(--zone-review-hair)}
.hud-quote-idx[disabled]{cursor:default;pointer-events:none}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-quote');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-quote';
  s.textContent = css;
  document.head.appendChild(s);
}
function QuoteBlock({
  quote,
  cite,
  onOpen
}) {
  return /*#__PURE__*/React.createElement("figure", {
    className: "hud-quote",
    style: {
      margin: 0
    }
  }, quote, cite ? /*#__PURE__*/React.createElement("figcaption", {
    className: "hud-quote-cite"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "hud-quote-idx",
    disabled: !onOpen,
    onClick: () => onOpen && onOpen(cite)
  }, "[S", cite.index, "]"), /*#__PURE__*/React.createElement("em", null, cite.title), /*#__PURE__*/React.createElement("span", null, "\u2014"), /*#__PURE__*/React.createElement("span", null, cite.origin)) : null);
}
Object.assign(__ds_scope, { QuoteBlock });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/review/QuoteBlock.jsx", error: String((e && e.message) || e) }); }

// components/review/ReceiptCard.jsx
try { (() => {
const {
  useEffect,
  useState
} = React;
const css = `.hud-receipt{position:relative;background:var(--zone-receipt-ground);border:1px solid var(--zone-receipt-hair);border-top-style:dashed;border-bottom-style:dashed;border-radius:3px;padding:12px 14px;display:flex;flex-direction:column;gap:9px;overflow:hidden}
.hud-receipt-top{display:flex;justify-content:space-between;gap:10px;font:400 var(--fs-micro)/1.2 var(--font-mono);letter-spacing:.05em;color:var(--zone-receipt-ink)}
.hud-receipt-mark{display:flex;align-items:center;gap:10px;color:var(--zone-receipt-ink)}
.hud-receipt-title{font:300 27px/1 var(--font-display);letter-spacing:-.01em;color:var(--text-1)}
.hud-receipt-lines{display:flex;flex-direction:column;gap:3px;font:var(--text-receipt);font-variant-numeric:tabular-nums;color:var(--text-2)}
.hud-receipt-lines b{font-weight:500;color:var(--text-1)}
.hud-receipt-acts{display:flex;gap:8px;align-items:center;position:relative}
.hud-receipt-wm{position:absolute;right:-12px;bottom:-14px;color:var(--zone-receipt);opacity:.16;pointer-events:none}
.hud-receipt-in{animation:hud-receipt-in var(--t-peak) var(--ease-pop) both}
@keyframes hud-receipt-in{from{transform:scale(.9);opacity:0}to{transform:scale(1);opacity:1}}
.hud-cf{position:absolute;top:-8px;width:6px;height:9px;border-radius:1.5px;opacity:0;pointer-events:none;animation:hud-cf-fall var(--t-celebrate) linear both}
@keyframes hud-cf-fall{0%{opacity:0;transform:translateY(-6px) rotate(0deg)}10%{opacity:1}100%{opacity:0;transform:translateY(130px) rotate(300deg)}}
@media (prefers-reduced-motion:reduce){.hud-receipt-in{animation:none}.hud-cf{display:none}}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-receipt');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-receipt';
  s.textContent = css;
  document.head.appendChild(s);
}
function ReceiptCard({
  counts,
  brief,
  time,
  url = '#',
  onCopy,
  animate = true
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);
  return /*#__PURE__*/React.createElement("div", {
    className: `hud-receipt${animate ? ' hud-receipt-in' : ''}`,
    role: "status",
    "aria-live": "polite"
  }, animate ? ['#E4599B', '#FF6B4A', '#FFC945', '#3ECFB2', '#8B5CF6', '#FF6B4A', '#FFC945', '#E4599B', '#3ECFB2', '#8B5CF6'].map((c, i) => /*#__PURE__*/React.createElement("i", {
    key: i,
    className: "hud-cf",
    "aria-hidden": "true",
    style: {
      left: `${6 + i * 9.5}%`,
      background: c,
      animationDelay: `${i * 53 % 340}ms`
    }
  })) : null, /*#__PURE__*/React.createElement("div", {
    className: "hud-receipt-top"
  }, /*#__PURE__*/React.createElement("span", null, "dunton \u2014 receipt"), time ? /*#__PURE__*/React.createElement("span", null, time.split(' · ')[0]) : null), /*#__PURE__*/React.createElement("div", {
    className: "hud-receipt-mark"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "check-check",
    size: 24,
    label: "Saved"
  }), /*#__PURE__*/React.createElement("span", {
    className: "hud-receipt-title"
  }, "saved!")), /*#__PURE__*/React.createElement("div", {
    className: "hud-receipt-lines"
  }, /*#__PURE__*/React.createElement("span", null, counts), /*#__PURE__*/React.createElement("span", null, "\u2192 ", /*#__PURE__*/React.createElement("b", null, brief)), time ? /*#__PURE__*/React.createElement("span", null, time) : null), /*#__PURE__*/React.createElement("div", {
    className: "hud-receipt-acts"
  }, /*#__PURE__*/React.createElement(__ds_scope.Button, {
    size: "sm",
    icon: "arrow-up-right",
    onClick: () => {
      if (url && url !== '#') window.open(url, '_blank');
    }
  }, "Open in Notion"), /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
    name: copied ? 'check' : 'copy',
    label: copied ? 'Link copied' : 'Copy Notion link',
    onClick: () => {
      setCopied(true);
      onCopy && onCopy();
    }
  })), /*#__PURE__*/React.createElement("svg", {
    className: "hud-receipt-wm",
    width: "96",
    height: "96",
    viewBox: "0 0 32 32",
    fill: "none",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M22 4v23",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M22 12.5a7.5 7.5 0 1 0 0 12",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round"
  })));
}
Object.assign(__ds_scope, { ReceiptCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/review/ReceiptCard.jsx", error: String((e && e.message) || e) }); }

// components/status/EmptyState.jsx
try { (() => {
const css = `.hud-empty{--ill-accent:var(--zone-tray);display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:22px 14px}
.hud-empty-title{font:600 var(--fs-body-lg)/1.3 var(--font-display);color:var(--text-1)}
.hud-empty-body{font:var(--text-caption);color:var(--text-2);max-width:260px;margin:0;text-wrap:pretty}
.hud-empty-act{margin-top:4px}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-empty');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-empty';
  s.textContent = css;
  document.head.appendChild(s);
}
function EmptyState({
  illustration = 'card-catalog',
  title,
  body,
  action,
  width = 140
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-empty"
  }, /*#__PURE__*/React.createElement(__ds_scope.Illustration, {
    name: illustration,
    width: width
  }), /*#__PURE__*/React.createElement("div", {
    className: "hud-empty-title"
  }, title), body ? /*#__PURE__*/React.createElement("p", {
    className: "hud-empty-body"
  }, body) : null, action ? /*#__PURE__*/React.createElement("div", {
    className: "hud-empty-act"
  }, action) : null);
}
Object.assign(__ds_scope, { EmptyState });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/status/EmptyState.jsx", error: String((e && e.message) || e) }); }

// components/status/StatusCard.jsx
try { (() => {
const css = `.hud-status{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:20px 16px;background:var(--zone-status-ground);border:1px solid var(--zone-status-hair);border-radius:var(--r-card);--ill-accent:var(--zone-status)}
.hud-status-title{font:600 var(--fs-title)/1.2 var(--font-display);letter-spacing:var(--track-display);color:var(--text-1)}
.hud-status-body{font:var(--text-caption);color:var(--text-2);max-width:280px;margin:0;text-wrap:pretty}
.hud-status-detail{font:400 var(--fs-caption)/1.35 var(--font-mono);font-variant-numeric:tabular-nums;color:var(--zone-status-ink)}
.hud-status-acts{display:flex;gap:8px;align-items:center;margin-top:2px}
.hud-status .hud-btn-neutral{background:var(--surface-overlay);border-color:var(--zone-status-hair);color:var(--zone-status-ink)}
.hud-status .hud-btn-neutral:hover{background:color-mix(in oklab,var(--zone-status),transparent 86%)}
.hud-status .hud-btn-ghost{color:var(--zone-status-ink)}
.hud-status .hud-btn-ghost:hover{background:color-mix(in oklab,var(--zone-status),transparent 86%);color:var(--zone-status-ink)}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-status');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-status';
  s.textContent = css;
  document.head.appendChild(s);
}
const STATUS_KINDS = {
  offline: {
    ill: 'patch-cable',
    title: 'The companion went quiet',
    body: 'The local bridge isn\u2019t answering \u2014 your tray and draft are safe right here on this window.',
    cta: 'Retry connection',
    icon: 'unplug',
    detail: 'retrying every 20 s'
  },
  provider: {
    ill: 'meter-pegged',
    title: 'Codex hiccuped',
    body: 'The request is saved exactly as sent. Nothing touched Notion.',
    cta: 'Retry sweep',
    icon: 'refresh-cw',
    detail: 'error 500 \u00b7 request kept'
  },
  revoked: {
    ill: 'key-tag',
    title: 'Notion said no',
    body: 'The saved token stopped working. Your draft is kept locally \u2014 relink and it sails through.',
    cta: 'Relink Notion',
    icon: 'key-round',
    detail: 'error 403 \u00b7 relink required'
  },
  missing: {
    ill: 'catalog-gap',
    title: 'That Brief wandered off',
    body: 'It\u2019s not at its saved spot in Notion anymore. Pick it a new home to continue.',
    cta: 'Choose destination',
    icon: 'folder-open',
    detail: 'error 404 \u00b7 record moved'
  },
  rate: {
    ill: 'hourglass',
    title: 'Notion needs a breather',
    body: 'Saving resumes on its own. The draft is queued \u2014 nothing is lost.',
    cta: 'Retry now',
    icon: 'clock',
    detail: 'error 429 \u00b7 retry in 42 s'
  },
  outage: {
    ill: 'semaphore',
    title: 'Notion is having a moment',
    body: 'Their service is down, not your work. The draft is kept and will retry.',
    cta: 'Retry now',
    icon: 'refresh-cw',
    detail: 'error 503 \u00b7 dependency outage'
  }
};
function StatusCard({
  kind,
  title,
  body,
  detail,
  cta,
  onAction,
  secondary,
  compact = false
}) {
  const k = STATUS_KINDS[kind] || {};
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-status",
    role: "status"
  }, /*#__PURE__*/React.createElement(__ds_scope.Illustration, {
    name: k.ill || 'signal-meter',
    width: compact ? 120 : 160
  }), /*#__PURE__*/React.createElement("div", {
    className: "hud-status-title"
  }, title || k.title), /*#__PURE__*/React.createElement("p", {
    className: "hud-status-body"
  }, body || k.body), /*#__PURE__*/React.createElement("div", {
    className: "hud-status-detail"
  }, detail || k.detail), /*#__PURE__*/React.createElement("div", {
    className: "hud-status-acts"
  }, onAction ? /*#__PURE__*/React.createElement(__ds_scope.Button, {
    tone: "status",
    icon: k.icon,
    onClick: onAction
  }, cta || k.cta) : null, secondary || null));
}
Object.assign(__ds_scope, { STATUS_KINDS, StatusCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/status/StatusCard.jsx", error: String((e && e.message) || e) }); }

// components/tray/SourceRow.jsx
try { (() => {
const css = `.hud-src{display:flex;align-items:center;gap:10px;padding:var(--row-pad-y) 8px;border-radius:var(--r-card);position:relative;transition:background var(--t-tap) linear}
.hud-src:hover,.hud-src:focus-within{background:var(--hair)}
.hud-src-fav{width:26px;height:26px;border-radius:var(--r-inner);background:var(--surface-sunken);border:1px solid var(--hair);display:grid;place-items:center;color:var(--text-3);flex:none;overflow:hidden}
.hud-src-fav img{width:14px;height:14px;display:block}
.hud-src-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.hud-src-title{font:var(--text-label);color:var(--text-1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-src-meta{display:flex;align-items:center;gap:6px;font:400 var(--fs-caption)/1.25 var(--font-mono);font-variant-numeric:tabular-nums;color:var(--text-2);white-space:nowrap;overflow:hidden}
.hud-src-meta i{font-style:normal}
.hud-src-acts{display:flex;gap:2px;flex:none;opacity:0;transition:opacity var(--t-tap) linear}
.hud-src:hover .hud-src-acts,.hud-src:focus-within .hud-src-acts{opacity:1}
.hud-src[data-state="excluded"] .hud-src-title{color:var(--text-3);text-decoration:line-through;text-decoration-color:var(--hair-strong)}
.hud-src[data-state="excluded"] .hud-src-fav{opacity:.5}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-src');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-src';
  s.textContent = css;
  document.head.appendChild(s);
}
function SourceRow({
  source,
  onToggle,
  onRemove,
  onRedact
}) {
  const s = source;
  const excluded = s.state === 'excluded';
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-src",
    "data-state": s.state || 'included'
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-src-fav",
    "aria-hidden": "true"
  }, s.favicon ? /*#__PURE__*/React.createElement("img", {
    src: s.favicon,
    alt: ""
  }) : /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: s.icon || 'globe',
    size: 14
  })), /*#__PURE__*/React.createElement("span", {
    className: "hud-src-main"
  }, /*#__PURE__*/React.createElement("span", {
    className: "hud-src-title"
  }, s.title), /*#__PURE__*/React.createElement("span", {
    className: "hud-src-meta"
  }, /*#__PURE__*/React.createElement("span", null, s.origin), s.size ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("i", null, "\xB7"), /*#__PURE__*/React.createElement("span", null, s.size)) : null, excluded && s.reason ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("i", null, "\xB7"), /*#__PURE__*/React.createElement("span", null, "excluded \u2014 ", s.reason)) : null, s.sensitivity ? /*#__PURE__*/React.createElement(__ds_scope.Badge, {
    tone: "warn",
    icon: "lock"
  }, s.sensitivity) : null, s.redacted ? /*#__PURE__*/React.createElement(__ds_scope.Badge, {
    tone: "accent",
    icon: "eye-off"
  }, "redacted") : null, s.duplicate ? /*#__PURE__*/React.createElement(__ds_scope.Badge, {
    tone: "neutral",
    icon: "copy"
  }, "duplicate") : null)), /*#__PURE__*/React.createElement("span", {
    className: "hud-src-acts"
  }, onRedact ? /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
    name: s.redacted ? 'eye' : 'eye-off',
    label: s.redacted ? 'Send unredacted' : 'Redact before sending',
    onClick: () => onRedact(s)
  }) : null, onToggle ? /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
    name: excluded ? 'plus' : 'minus',
    label: excluded ? 'Include in sweep' : 'Exclude from sweep',
    onClick: () => onToggle(s)
  }) : null, onRemove ? /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
    name: "x",
    label: "Remove from tray",
    onClick: () => onRemove(s)
  }) : null));
}
Object.assign(__ds_scope, { SourceRow });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/tray/SourceRow.jsx", error: String((e && e.message) || e) }); }

// components/tray/SourceTray.jsx
try { (() => {
const {
  useState
} = React;
const css = `.hud-tray-list{display:flex;flex-direction:column;gap:1px}
.hud-tray-grid{position:relative;display:flex;flex-wrap:wrap;gap:6px;overflow:hidden;border-radius:var(--r-card);padding:2px}
.hud-tray-sweepline{position:absolute;left:0;right:0;height:26px;top:-26px;pointer-events:none;background:linear-gradient(180deg,transparent,color-mix(in oklab,var(--zone-tray),transparent 82%) 62%,var(--zone-tray-hair));animation:hud-level 2.6s cubic-bezier(.5,0,.5,1) infinite}
@keyframes hud-level{0%{top:-26px}55%,100%{top:100%}}
@media (prefers-reduced-motion:reduce){.hud-tray-sweepline{display:none}}
.hud-tray-cell{width:32px;height:32px;border-radius:var(--r-inner);background:var(--zone-tray-ground);border:1px solid var(--zone-tray-hair);display:grid;place-items:center;color:var(--zone-tray-ink);position:relative;cursor:default}
.hud-tray-cell img{width:15px;height:15px}
.hud-tray-cell[data-state="excluded"]{opacity:.45;border-style:dashed}
.hud-tray-cell-flag{position:absolute;top:-5px;right:-5px;width:14px;height:14px;border-radius:99px;background:var(--signal-warn);color:var(--surface-panel);display:grid;place-items:center}
.hud-tray-group{border-top:1px solid var(--hair)}
.hud-tray-group:first-child{border-top:0}
.hud-tray-ghead{display:flex;align-items:center;gap:8px;width:100%;padding:8px 8px;background:none;border:0;font:500 var(--fs-caption)/1 var(--font-body);color:var(--text-2);cursor:pointer;border-radius:var(--r-inner)}
.hud-tray-ghead:hover{background:var(--zone-tray-ground);color:var(--zone-tray-ink)}
.hud-tray-ghead .n{margin-left:auto;font:400 var(--fs-micro)/1 var(--font-mono);color:var(--text-3)}`;
if (typeof document !== 'undefined') {
  const prev = document.getElementById('hud-css-tray');
  if (prev) prev.remove();
  const s = document.createElement('style');
  s.id = 'hud-css-tray';
  s.textContent = css;
  document.head.appendChild(s);
}
function SourceTray({
  variant = 'list',
  sources = [],
  onToggle,
  onRemove,
  onRedact,
  sweeping = false
}) {
  const [open, setOpen] = useState({});
  if (variant === 'grid') return /*#__PURE__*/React.createElement("div", {
    className: "hud-tray-grid",
    role: "list",
    "aria-label": "Sources",
    "aria-busy": sweeping || undefined
  }, sweeping ? /*#__PURE__*/React.createElement("span", {
    className: "hud-tray-sweepline",
    "aria-hidden": "true"
  }) : null, sources.map(s => /*#__PURE__*/React.createElement("span", {
    key: s.id,
    role: "listitem",
    className: "hud-tray-cell",
    "data-state": s.state || 'included',
    title: `${s.title} — ${s.origin}${s.state === 'excluded' ? ' (excluded)' : ''}`
  }, s.favicon ? /*#__PURE__*/React.createElement("img", {
    src: s.favicon,
    alt: ""
  }) : /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: s.icon || 'globe',
    size: 14
  }), s.sensitivity ? /*#__PURE__*/React.createElement("span", {
    className: "hud-tray-cell-flag",
    title: s.sensitivity
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "lock",
    size: 8
  })) : null)));
  if (variant === 'accordion') {
    const groups = {};
    sources.forEach(s => {
      (groups[s.origin] = groups[s.origin] || []).push(s);
    });
    return /*#__PURE__*/React.createElement("div", {
      "aria-label": "Sources by origin"
    }, Object.entries(groups).map(([origin, list]) => {
      const isOpen = open[origin] !== false;
      return /*#__PURE__*/React.createElement("div", {
        key: origin,
        className: "hud-tray-group"
      }, /*#__PURE__*/React.createElement("button", {
        type: "button",
        className: "hud-tray-ghead",
        "aria-expanded": isOpen,
        onClick: () => setOpen(o => ({
          ...o,
          [origin]: !isOpen
        }))
      }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
        name: isOpen ? 'chevron-down' : 'chevron-right',
        size: 13
      }), origin, /*#__PURE__*/React.createElement("span", {
        className: "n"
      }, list.length)), isOpen ? /*#__PURE__*/React.createElement("div", {
        className: "hud-tray-list"
      }, list.map(s => /*#__PURE__*/React.createElement(__ds_scope.SourceRow, {
        key: s.id,
        source: s,
        onToggle: onToggle,
        onRemove: onRemove,
        onRedact: onRedact
      }))) : null);
    }));
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "hud-tray-list",
    "aria-label": "Sources"
  }, sources.map(s => /*#__PURE__*/React.createElement(__ds_scope.SourceRow, {
    key: s.id,
    source: s,
    onToggle: onToggle,
    onRemove: onRemove,
    onRedact: onRedact
  })));
}
Object.assign(__ds_scope, { SourceTray });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/tray/SourceTray.jsx", error: String((e && e.message) || e) }); }

__ds_ns.HUDShell = __ds_scope.HUDShell;

__ds_ns.JobProgress = __ds_scope.JobProgress;

__ds_ns.ReadyState = __ds_scope.ReadyState;

__ds_ns.Badge = __ds_scope.Badge;

__ds_ns.Button = __ds_scope.Button;

__ds_ns.Chip = __ds_scope.Chip;

__ds_ns.ICON_NAMES = __ds_scope.ICON_NAMES;

__ds_ns.Icon = __ds_scope.Icon;

__ds_ns.IconButton = __ds_scope.IconButton;

__ds_ns.ILLUSTRATION_NAMES = __ds_scope.ILLUSTRATION_NAMES;

__ds_ns.Illustration = __ds_scope.Illustration;

__ds_ns.Input = __ds_scope.Input;

__ds_ns.Kbd = __ds_scope.Kbd;

__ds_ns.Segmented = __ds_scope.Segmented;

__ds_ns.Switch = __ds_scope.Switch;

__ds_ns.ClaimCard = __ds_scope.ClaimCard;

__ds_ns.ConfirmCard = __ds_scope.ConfirmCard;

__ds_ns.DiffBlock = __ds_scope.DiffBlock;

__ds_ns.QuoteBlock = __ds_scope.QuoteBlock;

__ds_ns.ReceiptCard = __ds_scope.ReceiptCard;

__ds_ns.EmptyState = __ds_scope.EmptyState;

__ds_ns.STATUS_KINDS = __ds_scope.STATUS_KINDS;

__ds_ns.StatusCard = __ds_scope.StatusCard;

__ds_ns.SourceRow = __ds_scope.SourceRow;

__ds_ns.SourceTray = __ds_scope.SourceTray;

})();
