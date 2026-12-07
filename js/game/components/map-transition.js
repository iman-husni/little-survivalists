/**
 * map-transition.js — reusable map → chapter transition.
 *
 * The master world map stays STATIONARY throughout. The journey is
 * told by footsteps animated along the SVG route traced from the
 * actual illustrated road (map-routes.js), plus a destination
 * highlight on arrival. The artwork itself is never modified.
 *
 *   1. INTRODUCTION — full map; optional dialogue + "Let's go!".
 *   2. TRAVEL — glowing footsteps appear progressively along the
 *      traced road from Rumah Kita to the destination.
 *   3. ARRIVAL — the destination lights up, then the chapter
 *      environment crossfades in and the chapter introduction
 *      takes over.
 *
 * Footstep positions come from getTotalLength()/getPointAtLength()
 * on the SVG route, so they follow the road's curves exactly and
 * stay aligned at any rendered size (SVG viewBox = image space).
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { getChapter } from '/js/game/core/registry.js';
import { CHAPTER_ROUTES, MAP_POINTS } from '/js/game/components/map-routes.js';

export const MAP_IMAGE = '/assets/img/master-world-map.jpg';

const FOOTSTEP_COUNT = 14;
const FOOTSTEP_INTERVAL_MS = 380;

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Build the map transition screen.
 *
 * @param {Object} opts
 * @param {string} opts.chapterId destination chapter ('chapter1'…'chapter4')
 * @param {string|null} [opts.dialogue] optional pre-journey dialogue
 * @returns {HTMLElement}
 */
export function mapTransition({ chapterId, dialogue = null }) {
  const chapter = getChapter(chapterId);
  const routeD = CHAPTER_ROUTES[chapterId] ?? CHAPTER_ROUTES.chapter1;
  const dest = MAP_POINTS[chapterId] ?? { x: 224, y: 206 };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- layers ---------------------------------------------------- */

  // soft visible trail + invisible trace used to sample footsteps
  const routeSvg = document.createElementNS(SVG_NS, 'svg');
  routeSvg.setAttribute('viewBox', '0 0 779 435');
  routeSvg.setAttribute('class', 'map-route');
  routeSvg.setAttribute('aria-hidden', 'true');

  // glow underlay: wide soft blur beneath the dashed line
  const trailGlow = document.createElementNS(SVG_NS, 'path');
  trailGlow.setAttribute('d', routeD);
  trailGlow.setAttribute('class', 'map-route__glow');

  // playful dashed trail on top of the road
  const trailDash = document.createElementNS(SVG_NS, 'path');
  trailDash.setAttribute('d', routeD);
  trailDash.setAttribute('class', 'map-route__trail');

  // invisible path: JS samples footstep positions from it
  const routePath = document.createElementNS(SVG_NS, 'path');
  routePath.setAttribute('d', routeD);
  routePath.setAttribute('fill', 'none');
  routePath.setAttribute('class', 'map-route__trace');

  routeSvg.append(trailGlow, trailDash, routePath);

  // destination highlight marker
  const destSpot = h('span', {
    class: 'map-dest',
    style: {
      left: (dest.x / 779) * 100 + '%',
      top: (dest.y / 435) * 100 + '%',
    },
    'aria-hidden': 'true',
  }, h('span', { class: 'map-dest__icon' }, chapter?.icon ?? '📍'));

  // the map stage: full-bleed cover wallpaper + route svg overlay
  // (viewBox matches the artwork's pixel space, so alignment holds)
  const mapStage = h('div', {
    class: 'map-frame',
    style: { backgroundImage: `url("${MAP_IMAGE}")` },
    role: 'img',
    'aria-label': 'Adventure map with the walking path',
  },
    routeSvg,
    destSpot,
  );

  // environment image for the arrival crossfade (full-bleed cover)
  const envLayer = chapter?.scene?.environment
    ? h('div', {
        class: 'map-arrival',
        style: { backgroundImage: `url("${chapter.scene.environment}")` },
        'aria-hidden': 'true',
      })
    : null;

  // dialogue panel (over the map; the character is not on the map)
  let dialogueEl = null;
  if (dialogue) {
    dialogueEl = h('div', { class: 'map-dialogue' },
      h('div', { class: 'cloud-bubble' },
        h('p', { style: { margin: 0 } }, dialogue)
      ),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => startJourney(),
      }, 'Let\'s go! ▶')
    );
  }

  let started = false;

  /* --- journey --------------------------------------------------- */

  function startJourney() {
    if (started) return;
    started = true;
    dialogueEl?.classList.add('is-hidden');
    runJourney();
  }

  function runJourney() {
    if (reduceMotion) {
      finish();
      return;
    }

    // sample the traced road for footstep positions (+ heading angle)
    const total = routePath.getTotalLength();
    let step = 0;
    const timer = setInterval(() => {
      if (step >= FOOTSTEP_COUNT) {
        clearInterval(timer);
        setTimeout(finish, FOOTSTEP_INTERVAL_MS);
        return;
      }
      const at = (step / (FOOTSTEP_COUNT - 1)) * total;
      const p = routePath.getPointAtLength(at);
      // tangent angle: sample a point slightly ahead along the path
      const ahead = routePath.getPointAtLength(Math.min(at + 2, total));
      const angle = Math.atan2(ahead.y - p.y, ahead.x - p.x) * (180 / Math.PI);
      routeSvg.append(footstep(p.x, p.y, step, angle));
      step += 1;
    }, FOOTSTEP_INTERVAL_MS);
  }

  function footstep(x, y, index, angleDeg) {
    // Scout boot footprint: alternating left/right shoe soles drawn
    // directly in SVG image coordinates, rotated to point along the
    // direction of travel (path tangent).
    const g = document.createElementNS(SVG_NS, 'g');
    const side = index % 2 === 0 ? 1 : -1; // alternate left/right foot
    g.setAttribute('class', `map-route__step map-route__step--${side > 0 ? 'left' : 'right'}`);
    // translate to the sample point, rotate to the tangent, then offset
    // perpendicular so the two feet walk side-by-side on the road
    const off = side * 3.2; // ~3px lateral spacing in image space
    const rad = (angleDeg * Math.PI) / 180;
    const ox = -Math.sin(rad) * off;
    const oy = Math.cos(rad) * off;
    g.setAttribute(
      'transform',
      `translate(${x + ox} ${y + oy}) rotate(${angleDeg})`
    );

    // boot sole: rounded heel + toe outline, ~14px long in image space
    const boot = document.createElementNS(SVG_NS, 'path');
    boot.setAttribute('d',
      'M -3.4,-6.5 C -3.4,-9 3.4,-9 3.4,-6.5 ' +      // rounded toe
      'C 3.4,-2 3.2,2.5 2.6,5 ' +                      // inner arch
      'C 2.2,6.8 -2.2,6.8 -2.6,5 ' +                   // rounded heel
      'C -3.2,2.5 -3.4,-2 -3.4,-6.5 Z');
    g.append(boot);
    return g;
  }

  function finish() {
    destSpot.classList.add('is-lit');
    if (envLayer) {
      envLayer.classList.add('is-visible');
      setTimeout(() => go('chapter-intro', { chapterId }), 900);
    } else {
      setTimeout(() => go('chapter-intro', { chapterId }), 350);
    }
  }

  if (!dialogue) {
    // auto-start when used as a pure transition (no dialogue step)
    setTimeout(startJourney, 350);
  }

  /* --- screen ---------------------------------------------------- */

  return h('main', { class: 'screen screen--map-intro screen--no-topbar' },
    h('div', { class: 'world-map' },
      mapStage,
      envLayer,
      dialogueEl
    )
  );
}
