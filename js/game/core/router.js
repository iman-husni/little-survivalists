/**
 * router.js — screen navigation with history support.
 *
 * Every screen registers a route:  registerRoute('menu', renderMenu)
 * Navigation:  go('menu')  |  go('chapters')  ...
 * The router renders into the #app element, keeps browser back/forward
 * working via the History API, and emits ScreenChanged.
 */

import { mount } from './dom.js';
import { emit, Topics } from './events.js';
import { hasCharacter } from './state.js';

const routes = new Map();
let appEl = null;
let current = null;

export function registerRoute(name, renderFn) {
  routes.set(name, renderFn);
}

export function currentRoute() {
  return current;
}

/**
 * Navigate to a route.
 * @param {string} name registered route id
 * @param {object} [params] optional params merged into the route entry
 */
export function go(name, params = {}) {
  if (!routes.has(name)) {
    console.warn(`[router] unknown route "${name}"`);
    return;
  }

  // guard: gameplay screens require a chosen character
  if (name !== 'menu' && name !== 'character' && !hasCharacter()) {
    name = 'character';
    params = { ...params, reason: 'pick-character' };
  }

  current = name;
  render(name, params);

  const url = new URL(window.location);
  url.hash = `#/${name}`;
  try {
    window.history.pushState({ route: name, params }, '', url);
  } catch {
    // history API blocked (e.g. sandboxed iframe): navigation still works
  }

  emit(Topics.ScreenChanged, { route: name, params });
}

/** Re-render the current route (e.g. after progress changed). */
export function refresh(params = {}) {
  if (current) render(current, params);
}

function render(name, params) {
  if (!appEl) appEl = document.getElementById('app');
  const node = routes.get(name)(params);
  mount(appEl, node);
}

/** Wire browser back/forward + initial load. Call once from main.js. */
export function initRouter() {
  window.addEventListener('popstate', (event) => {
    const route = event.state?.route;
    if (route && routes.has(route)) {
      current = route;
      render(route, event.state.params ?? {});
      emit(Topics.ScreenChanged, { route, params: event.state.params ?? {} });
    }
  });

  // restore from a deep link like #/chapters on first load.
  // Routes that need params (chapter screens) are not deep-linkable
  // without them, so fall back to the chapter map instead.
  const initial = window.location.hash.replace(/^#\//, '');
  const needsParams = (name) => name === 'chapter-intro' || name === 'mission' || name === 'chapter-complete';
  const start = routes.has(initial) && !needsParams(initial) ? initial : 'chapters';
  current = start;
  render(start, {});
  try {
    window.history.replaceState({ route: start, params: {} }, '', `#/${start}`);
  } catch {
    /* ignore */
  }
  emit(Topics.ScreenChanged, { route: start, params: {} });
}
// NOTE: first-load routing assumes a character may already be chosen
// (returning player). If not, go() guards redirect to character select.
