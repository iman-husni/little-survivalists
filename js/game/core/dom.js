/**
 * dom.js — tiny DOM helper layer.
 *
 * h(tag, props, ...children) builds an element in one call:
 *   h('button', { class: 'btn btn--primary', onclick: fn }, 'Play!')
 *
 * Screens are pure render functions returning a real DOM node,
 * so no HTML-string injection is used anywhere in the app.
 */

/**
 * @param {string} tag
 * @param {object|null} props  attributes & event handlers (on*)
 * @param {Node|string|number|null} children
 * @returns {HTMLElement}
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);

  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'dataset') {
      Object.assign(el.dataset, value);
    } else if (key === 'style' && typeof value === 'object') {
      Object.assign(el.style, value);
    } else if (key in el && key !== 'list' && el.namespaceURI === 'http://www.w3.org/1999/xhtml') {
      // use property assignment when available (className -> class etc.)
      try { el[key] = value; } catch { el.setAttribute(key, value); }
    } else {
      el.setAttribute(key, value === true ? '' : String(value));
    }
  }

  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of flat(children)) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

function flat(items) {
  return items.flatMap((item) => (Array.isArray(item) ? flat(item) : [item]));
}

/** Shorthand: create a document fragment from a list of nodes. */
export function frag(...children) {
  const f = document.createDocumentFragment();
  for (const child of flat(children)) {
    if (child == null || child === false) continue;
    f.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return f;
}

/** Empty an element (used when re-rendering mounted screens). */
export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

/**
 * mount(app, screenNode) — standard hand-off every screen uses.
 * Wipes the app container and inserts the new screen.
 */
export function mount(app, screenNode) {
  clear(app);
  app.append(screenNode);
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  return app;
}
