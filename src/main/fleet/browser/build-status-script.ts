import { BUILD_REPORT_MARK, type FleetBuildHint } from '../../../shared/fleet/build-status'

// Forca fork (LOCAL-263): the page-side half of the build light. It runs in an isolated world of a
// local page, so the page's own code never sees it, and opens its own socket to the dev server's
// live-reload (HMR) endpoint next to the page's. The page's socket is left alone. Each message
// about a build is logged at debug level with BUILD_REPORT_MARK; main reads it (build-status.ts).
//
// Which server: Vite pages load `/@vite/client` and Next pages load from `/_next/`, both seen in the
// DOM. A webpack-dev-server page shows nothing, so main passes the `webpack` hint for it. The script
// never probes an address it is not sure of: a failed socket would put an error in the console.
//
// Vite (6+) wants the token from its client module, read here from that module's source:
// `const wsToken = "…";`, `const hmrPort = null;`, and the host and path in `socketHost`.

const BODY = String.raw`function (hint, mark) {
  if (window.__forcaBuildWatch) return;
  function report(tool, event, error) {
    console.debug(mark, JSON.stringify({ tool: tool, event: String(event), error: error == null ? null : String(error).slice(0, 4000) }));
  }
  function text(value) {
    if (typeof value === 'string') return value;
    if (value && typeof value.message === 'string') return value.message;
    return '';
  }
  function firstOf(list) {
    return Array.isArray(list) && list.length > 0 ? text(list[0]) : null;
  }
  function socketBase(protocol) {
    return (protocol || (location.protocol === 'https:' ? 'wss' : 'ws')) + '://';
  }
  function listen(tool, url, protocol, read) {
    var socket;
    try {
      socket = protocol ? new WebSocket(url, protocol) : new WebSocket(url);
    } catch (error) {
      return;
    }
    socket.addEventListener('message', function (message) {
      var data;
      try {
        data = JSON.parse(message.data);
      } catch (error) {
        return;
      }
      if (!data || typeof data !== 'object') return;
      var heard = read(data);
      if (heard) report(tool, heard[0], heard[1]);
    });
    socket.addEventListener('close', function () {
      report(tool, 'closed', null);
    });
  }
  function readVite(data) {
    if (data.type === 'connected') {
      var overlay = document.querySelector('vite-error-overlay');
      if (!overlay) return ['connected', null];
      var body = overlay.shadowRoot && overlay.shadowRoot.querySelector('.message-body');
      return ['overlay', body ? body.textContent : ''];
    }
    if (data.type === 'error') return ['error', text(data.err)];
    if (data.type === 'update' || data.type === 'full-reload') return [data.type, null];
    return null;
  }
  function readWebpack(data) {
    if (data.type === 'errors') return ['errors', firstOf(data.data) || ''];
    if (['invalid', 'ok', 'still-ok', 'warnings'].indexOf(data.type) >= 0) return [data.type, null];
    return null;
  }
  function readNext(data) {
    var action = data.action || data.type;
    if (action === 'building' || action === 'turbopack-connected') return [action, null];
    if (action === 'built' || action === 'sync') return [action, firstOf(data.errors)];
    if (action === 'serverError') {
      try {
        return [action, text(JSON.parse(data.errorJSON))];
      } catch (error) {
        return [action, ''];
      }
    }
    return null;
  }
  function viteSocketUrl(client, source) {
    function literal(pattern) {
      var match = pattern.exec(source);
      if (!match) return undefined;
      try {
        return JSON.parse(match[1]);
      } catch (error) {
        return undefined;
      }
    }
    var token = literal(/\bwsToken\s*=\s*("[^"]*")/);
    var port = literal(/\bhmrPort\s*=\s*([^;\s]+)\s*;/);
    var hostname = literal(/\bsocketHost\s*=\s*\x60\$\{(.*?) \|\| importMetaUrl\.hostname\}/);
    var path = literal(/importMetaUrl\.port\}\$\{(.*?)\}\x60/);
    var protocol = literal(/\bsocketProtocol\s*=\s*(\S+?) \|\|/);
    var fallbackPath = client.pathname.slice(0, client.pathname.lastIndexOf('@vite/client'));
    var host = (hostname || client.hostname) + ':' + (port || client.port || (client.protocol === 'https:' ? 443 : 80));
    var query = typeof token === 'string' ? '?token=' + encodeURIComponent(token) : '';
    return socketBase(protocol) + host + (typeof path === 'string' ? path : fallbackPath) + query;
  }

  var viteScript = document.querySelector('script[src*="/@vite/client"]');
  var nextScript = document.querySelector('script[src*="/_next/"]');
  if (viteScript) {
    window.__forcaBuildWatch = true;
    var client = new URL(viteScript.src, location.href);
    fetch(client.href)
      .then(function (response) {
        return response.ok ? response.text() : null;
      })
      .then(function (source) {
        if (source) listen('vite', viteSocketUrl(client, source), 'vite-hmr', readVite);
      })
      .catch(function () {});
  } else if (nextScript) {
    window.__forcaBuildWatch = true;
    var asset = new URL(nextScript.src, location.href).pathname;
    var prefix = asset.slice(0, asset.indexOf('/_next/'));
    listen('next', socketBase(null) + location.host + prefix + '/_next/webpack-hmr', null, readNext);
  } else if (hint === 'webpack') {
    window.__forcaBuildWatch = true;
    listen('webpack', socketBase(null) + location.host + '/ws', null, readWebpack);
  }
}`

/** The script for one injection; it does nothing when it already listens in this page load. */
export function buildWatchScript(hint: FleetBuildHint | null): string {
  return `(${BODY})(${JSON.stringify(hint)}, ${JSON.stringify(BUILD_REPORT_MARK)})`
}
