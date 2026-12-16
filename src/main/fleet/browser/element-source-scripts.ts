import {
  ELEMENT_SOURCE_PICK_ATTRIBUTE,
  ELEMENT_SOURCE_PICK_MARK
} from '../../../shared/fleet/element-source'

// Forca fork (LOCAL-267): the page-side code for "Option+click an element to open its source".
// Keep every script ASCII only: the grab picker needs its whole script one byte per character.

/**
 * Function declarations that read where an element came from, in the page's own world (that is
 * where frameworks keep it). `forcaElementSource(el)` returns `{ source, component }`; `source`
 * is `{ file, line, column }` (1-based) or null. Order: React (`_debugSource` up to React 18,
 * the `_debugStack` frames of React 19), then the element and its parents: inspector attributes
 * (`data-v-inspector`, `data-inspector-*`, `data-loc`), Svelte `__svelte_meta.loc`, Vue
 * `__vueParentComponent.type.__file` / Vue 2 `__vue__`.
 */
export const ELEMENT_SOURCE_FUNCTIONS = `
  function forcaSourceLoc(file, line, column) {
    if (typeof file !== 'string' || !file) return null;
    var lineNumber = Number(line);
    var columnNumber = Number(column);
    return {
      file: file.slice(0, 1000),
      line: Number.isFinite(lineNumber) && lineNumber >= 1 ? Math.floor(lineNumber) : 1,
      column: Number.isFinite(columnNumber) && columnNumber >= 1 ? Math.floor(columnNumber) : 1
    };
  }

  function forcaSourceFromStack(stack) {
    var lines = String(stack || '').split('\\n');
    for (var i = 0; i < lines.length; i++) {
      var match = /((?:https?|file|webpack[a-z-]*|turbopack):\\/\\/[^\\s()]+?):(\\d+):(\\d+)\\)?\\s*$/.exec(lines[i]);
      if (!match) continue;
      if (/node_modules|\\/\\.vite\\/deps\\/|react-dom|react_jsx|jsx-dev-runtime|\\/chunk-/.test(match[1])) continue;
      return forcaSourceLoc(match[1], match[2], match[3]);
    }
    return null;
  }

  function forcaReactFiber(node) {
    var keys = Object.keys(node);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf('__reactFiber$') === 0 || keys[i].indexOf('__reactInternalInstance$') === 0) {
        return node[keys[i]] || null;
      }
    }
    return null;
  }

  function forcaReactName(fiber) {
    var type = fiber && (fiber.type || fiber.elementType);
    if (!type || typeof type === 'string') return null;
    var name = type.displayName || type.name ||
      (type.render && (type.render.displayName || type.render.name)) ||
      (type.type && (type.type.displayName || type.type.name));
    return typeof name === 'string' && name.length > 1 ? name : null;
  }

  function forcaReactSource(el) {
    var fiber = null;
    for (var node = el, up = 0; node && !fiber && up < 10; node = node.parentElement, up++) {
      fiber = forcaReactFiber(node);
    }
    var source = null;
    var component = null;
    for (var depth = 0; fiber && depth < 40 && (!source || !component); depth++) {
      if (!source && fiber._debugSource && fiber._debugSource.fileName) {
        source = forcaSourceLoc(fiber._debugSource.fileName, fiber._debugSource.lineNumber,
          fiber._debugSource.columnNumber);
      }
      if (!source && fiber._debugStack) {
        source = forcaSourceFromStack(fiber._debugStack.stack || fiber._debugStack);
      }
      if (!component) component = forcaReactName(fiber);
      fiber = fiber.return;
    }
    return { source: source, component: component };
  }

  function forcaAttributeSource(node) {
    var packed = node.getAttribute('data-v-inspector') || node.getAttribute('data-loc') ||
      node.getAttribute('data-source-loc');
    if (packed) {
      var match = /^(.*?):(\\d+)(?::(\\d+))?$/.exec(packed);
      return match ? forcaSourceLoc(match[1], match[2], match[3]) : forcaSourceLoc(packed, 1, 1);
    }
    var file = node.getAttribute('data-inspector-relative-path');
    return file ? forcaSourceLoc(file, node.getAttribute('data-inspector-line'),
      node.getAttribute('data-inspector-column')) : null;
  }

  function forcaFileName(file) {
    var base = String(file).split(/[\\\\/]/).pop() || '';
    return base.replace(/\\.[^.]*$/, '') || null;
  }

  function forcaFrameworkSource(node) {
    var svelte = node.__svelte_meta && node.__svelte_meta.loc;
    if (svelte && typeof svelte.file === 'string') {
      // Svelte 4 counts lines from 0 (and gives char); Svelte 5 from 1. Columns count from 0.
      var line = Number(svelte.line) + (typeof svelte.char === 'number' ? 1 : 0);
      return { source: forcaSourceLoc(svelte.file, line, Number(svelte.column) + 1),
        component: forcaFileName(svelte.file) };
    }
    var vue = node.__vueParentComponent && node.__vueParentComponent.type;
    if (vue && typeof vue.__file === 'string') {
      return { source: forcaSourceLoc(vue.__file, 1, 1),
        component: vue.name || vue.__name || forcaFileName(vue.__file) };
    }
    var vue2 = node.__vue__ && node.__vue__.$options;
    if (vue2 && typeof vue2.__file === 'string') {
      return { source: forcaSourceLoc(vue2.__file, 1, 1), component: vue2.name || forcaFileName(vue2.__file) };
    }
    return null;
  }

  function forcaElementSource(el) {
    var found = { source: null, component: null };
    try {
      found = forcaReactSource(el);
      for (var node = el, up = 0; node && !found.source && up < 40; node = node.parentElement, up++) {
        var fromAttribute = forcaAttributeSource(node);
        var fromFramework = fromAttribute ? null : forcaFrameworkSource(node);
        if (fromAttribute) found = { source: fromAttribute, component: found.component };
        if (fromFramework) {
          found = { source: fromFramework.source, component: found.component || fromFramework.component };
        }
      }
    } catch (e) {
      // A page's getters may throw; what was found so far still counts.
    }
    return found;
  }
`

/**
 * Grab picker add-on (seam in grab-guest-react-script.ts): the same lookup as `path:line:col`
 * for the payload's `sourceFile` when React's own `_debugSource` gave none. Uses the picker's
 * `clampStr`, `containsSecret` and `BUDGET`, which share its scope.
 */
export const GRAB_ELEMENT_SOURCE_SCRIPT = `${ELEMENT_SOURCE_FUNCTIONS}
  function forcaGrabSourceFile(el) {
    var source = forcaElementSource(el).source;
    if (!source) return null;
    var text = source.file + ':' + source.line + ':' + source.column;
    return containsSecret(text) ? null : clampStr(text, BUDGET.sourceFileMaxLength);
  }
`

/**
 * Runs in an isolated world of a local page, so the page never sees it. On Option+click (Alt
 * on Windows and Linux) it stops the click, marks the element and tells main through a debug
 * line carrying this guest's `nonce`, which the page cannot read. The open picker owns clicks.
 */
export function elementSourceWatchScript(nonce: string): string {
  return `(() => {
  if (window.__forcaElementSourceWatch) return
  window.__forcaElementSourceWatch = true
  const isPick = (e) => e.isTrusted && e.button === 0 && e.altKey && !e.metaKey && !e.ctrlKey &&
    !e.shiftKey && !document.getElementById('__orca-grab-host')
  const swallow = (e) => {
    if (isPick(e)) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  }
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup']) {
    window.addEventListener(type, swallow, true)
  }
  window.addEventListener('click', (e) => {
    if (!isPick(e)) return
    swallow(e)
    const first = e.composedPath()[0]
    const el = first instanceof Element ? first : first && first.parentElement
    if (!el) return
    const id = crypto.randomUUID()
    el.setAttribute(${JSON.stringify(ELEMENT_SOURCE_PICK_ATTRIBUTE)}, id)
    console.debug(${JSON.stringify(ELEMENT_SOURCE_PICK_MARK)}, ${JSON.stringify(nonce)}, id)
  }, true)
})()`
}

/** Runs in the page's own world: reads the marked element's source and takes the mark off. */
export function elementSourceLookupScript(pickId: string): string {
  const selector = `[${ELEMENT_SOURCE_PICK_ATTRIBUTE}="${pickId}"]`
  return `(function() {
  ${ELEMENT_SOURCE_FUNCTIONS}
  var el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return null;
  el.removeAttribute(${JSON.stringify(ELEMENT_SOURCE_PICK_ATTRIBUTE)});
  var found = forcaElementSource(el);
  return {
    source: found.source,
    component: typeof found.component === 'string' ? found.component.slice(0, 200) : null,
    tagName: String(el.tagName || '').toLowerCase().slice(0, 50),
    text: String(el.innerText || el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 120)
  };
})()`
}
