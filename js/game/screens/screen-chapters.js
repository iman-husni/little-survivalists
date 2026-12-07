/**
 * screen-chapters.js — 3. Adventure Selection (world map)
 *
 * The approved master world map IS the selection interface: each of
 * the four locations is a circular white pin badge over its spot on
 * the illustration. Tapping an unlocked location goes straight to
 * that chapter's introduction. Unlock order and progression logic
 * are unchanged (state.js).
 *
 * Travel trail: when the player returns after newly completing a
 * chapter (state.justCompletedChapter), a 1.8s glowing golden
 * firefly train animates along an SVG path tracing the exact sandy
 * road curves between the completed landmark and the next chapter's
 * landmark (with a gentle chime), a warm dotted trail stays visible
 * along the road, and the destination pin pops open with a golden
 * pulse ring. The marker is cleared afterwards so the animation
 * plays only once per chapter.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { getState, getJustCompletedChapter, clearJustCompletedChapter } from '/js/game/core/state.js';
import { allChapters } from '/js/game/core/registry.js';
import { topbar } from '/js/game/components/topbar.js';
import { toast } from '/js/game/components/feedback.js';
import { openFieldGuide } from '/js/game/components/field-guide.js';
import { SFX } from '/js/game/sfx.js';

/**
 * Sandy-road SVG path segments between ADJACENT chapter landmarks,
 * drawn in a 1000×562 viewBox aligned directly over the map image
 * (same aspect ratio, so the curves track the artwork at any size).
 */
const ROAD_SEGMENTS = {
  // Pekan Ceria (Mall) -> signpost fork -> Tapak Perkhemahan (Campsite):
  // up the main road from the mall, curve right at the fork
  chapter1: 'M 240 450 C 252 384 284 328 340 287 L 340 287 C 388 272 440 260 480 247',
  // Tapak Perkhemahan (Campsite) -> fork -> winding jungle road -> Hutan Rimba
  chapter2: 'M 480 247 C 440 260 388 272 340 287 L 340 287 C 293 299 238 276 200 236 C 173 209 163 185 170 180 C 190 137 214 108 240 90',
  // Hutan Rimba (Woods) -> fork -> upper-middle road -> coastal road -> Dapur Rimba
  chapter3: 'M 240 90 C 214 108 190 137 170 180 C 163 185 173 209 200 236 C 238 276 293 299 340 287 L 340 287 C 381 263 423 238 460 214 C 511 186 556 157 580 169 C 630 146 680 122 720 124 C 753 114 776 106 790 96',
};

/** The chapter after `completedId` in the walk order (or null). */
const CHAPTER_ORDER = ['chapter1', 'chapter2', 'chapter3', 'chapter4'];
function trailDestination(completedId) {
  const idx = CHAPTER_ORDER.indexOf(completedId);
  return idx >= 0 && idx < CHAPTER_ORDER.length - 1 ? CHAPTER_ORDER[idx + 1] : null;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

export function renderChapters() {
  const progress = getState().chapters;
  const chapters = allChapters();
  const justCompleted = getJustCompletedChapter();
  const destId = justCompleted ? trailDestination(justCompleted) : null;

  // the next playable destination (first unlocked, not completed)
  const nextPlay = chapters.find(
    (ch) => progress[ch.id]?.unlocked && !progress[ch.id]?.completed
  )?.id ?? null;

  // all four badges earned → the golden trophy shortcut to the
  // Grand Scout Graduation certificate is available
  const allBadgesEarned = chapters.every((ch) => progress[ch.id]?.completed);

  return h('main', { class: 'screen screen--chapters' },
    topbar({ title: 'Adventure Map', backTo: 'menu' }),

    h('h1', { class: 'map-select__heading' }, 'Where shall we go?'),

    // golden trophy button: grand finale certificate (all 4 badges only)
    allBadgesEarned
      ? h('button', {
          class: 'graduation-trophy',
          title: 'Grand Scout Graduation — view your certificate!',
          'aria-label': 'Grand Scout Graduation — view your certificate',
          onclick: () => go('graduation'),
        }, '🏆')
      : null,

    // 📖 Field Guide: illustrated storybook handbook (bottom-left corner)
    h('button', {
      class: 'field-guide-btn',
      title: 'Open the Scout Field Guide',
      'aria-label': 'Open the Scout Field Guide storybook',
      onclick: () => openFieldGuide(),
    }, '📖 Field Guide'),

    h('div', { class: 'world-map map-select' },
      h('div', {
        class: 'map-frame',
        style: { backgroundImage: 'url("/assets/img/master-world-map.jpg")' },
        role: 'img',
        'aria-label': 'Adventure map with Pekan Ceria, Tapak Perkhemahan, Hutan Rimba and Dapur Rimba',
      },
        // firefly trail SVG overlay (only when a chapter was just
        // completed). Built defensively: if anything in the trail
        // fails, the map must still render.
        justCompleted && destId ? safeTrail(justCompleted, destId) : null,

        chapters.map((ch) => {
          const spot = MAP_PIN_SPOTS[ch.id];
          const p = progress[ch.id];
          const unlocked = p?.unlocked ?? false;
          const done = p?.completed ?? false;
          const isNext = ch.id === nextPlay;
          const isTrailDestination = ch.id === destId;

          return h('button', {
            class: [
              'map-spot',
              isNext ? 'map-spot--next' : '',
              done ? 'map-spot--done' : '',
              unlocked ? '' : 'map-spot--locked',
              isTrailDestination ? 'map-spot--unlock-pop' : '',
            ].filter(Boolean).join(' '),
            style: {
              left: (spot.x / 1000) * 100 + '%',
              top: (spot.y / 562) * 100 + '%',
              ...(isTrailDestination ? { animationDelay: '1.8s' } : null),
            },
            'aria-label': `${ch.title}: ${done ? 'completed' : unlocked ? 'let\'s go' : 'locked'}`,
            onclick: () => {
              if (!unlocked) {
                toast('Finish the last adventure first! 🔒');
                return;
              }
              go('chapter-intro', { chapterId: ch.id });
            },
          },
            // circular white pin badge with the chapter icon
            h('span', { class: 'map-spot__bubble', 'aria-hidden': 'true' },
              h('span', { class: 'map-spot__label' }, ch.icon)
            ),
            // crisp friendly name tag, shown on hover/focus only
            h('span', { class: 'map-spot__name' }, ch.title),
            done
              ? h('span', { class: 'map-spot__medal', title: 'Adventure complete!' }, '🏅')
              : null,
            unlocked
              ? null
              : h('span', { class: 'map-spot__lock', title: 'Locked' }, '🔒')
          );
        })
      )
    )
  );
}

/** Pin positions in the same 1000×562 space as ROAD_SEGMENTS. */
const MAP_PIN_SPOTS = {
  chapter1: { x: 240, y: 400 }, // Pekan Ceria — over the parking/plaza, sign clear
  chapter2: { x: 470, y: 275 }, // Tapak Perkhemahan — grassy clearing beside tents
  chapter3: { x: 240, y: 146 }, // Hutan Rimba — winding forest trail curve
  chapter4: { x: 840, y: 157 }, // Dapur Rimba — outdoor kitchen / hearth area
};

/**
 * Defensive wrapper: build the firefly trail, but never let a trail
 * failure blank the whole map screen.
 */
function safeTrail(completedId, destId) {
  try {
    return fireflyTrail(completedId, destId);
  } catch (err) {
    console.warn('[map] firefly trail failed to build', err);
    clearJustCompletedChapter();
    return null;
  }
}

/**
 * Firefly trail layer: a warm dotted road path plus a train of
 * glowing golden orbs that travels along the curve over 1.8s.
 * Plays the success chime, then hands off to the unlock pop and
 * clears the just-completed marker.
 */
function fireflyTrail(completedId, destId) {
  const pathD = ROAD_SEGMENTS[completedId];
  if (!pathD) return null;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 562');
  svg.setAttribute('class', 'map-firefly');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('preserveAspectRatio', 'none');

  // hidden measuring path + the visible dotted trail
  const measure = document.createElementNS(SVG_NS, 'path');
  measure.setAttribute('d', pathD);
  measure.setAttribute('class', 'map-firefly__measure');
  svg.append(measure);

  const trailPath = document.createElementNS(SVG_NS, 'path');
  trailPath.setAttribute('d', pathD);
  trailPath.setAttribute('class', 'map-firefly__trail');
  svg.append(trailPath);

  // the travelling orb train: 6 golden orbs staggered along the path
  const ORBS = 6;
  const orbs = [];
  for (let i = 0; i < ORBS; i++) {
    const orb = document.createElementNS(SVG_NS, 'circle');
    orb.setAttribute('r', i === 0 ? '11' : '7');
    orb.setAttribute('class', 'map-firefly__orb');
    // each orb lags a little behind the leader
    orb.style.animationDelay = `${i * 0.09}s`;
    svg.append(orb);
    orbs.push(orb);
  }

  // animate the orbs along the real path geometry. Measurement must
  // wait until the SVG is attached to the document — getTotalLength()
  // throws on detached elements — so the first rAF kicks things off
  // after the screen has mounted.
  const DURATION = 1800; // ms
  let start = null;

  function step(ts) {
    let len;
    try {
      len = measure.getTotalLength();
    } catch (err) {
      // path not measurable (e.g. detached): abandon the animation
      // quietly — the unlock pop still plays via its CSS delay
      console.warn('[map] trail measurement failed', err);
      svg.classList.add('is-done');
      setTimeout(() => { svg.remove(); clearJustCompletedChapter(); }, 200);
      return;
    }
    if (start == null) start = ts;
    const t = Math.min((ts - start) / DURATION, 1);
    const eased = t * t * (3 - 2 * t); // smooth ease-in-out

    orbs.forEach((orb, i) => {
      // leader at eased position; followers trail behind
      const back = (i / ORBS) * 0.22;
      const pos = Math.max(eased - back, 0.001);
      const p = measure.getPointAtLength(pos * len);
      orb.setAttribute('cx', p.x);
      orb.setAttribute('cy', p.y);
      // fade the followers in/out as the train travels
      orb.style.opacity = t >= 1 && i > 0 ? '0' : '1';
    });

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      // trail played: fade the layer out, pop handled via CSS delay
      svg.classList.add('is-done');
      setTimeout(() => {
        svg.remove();
        clearJustCompletedChapter();
      }, 1400);
    }
  }

  // gentle chime as the trail sets off
  SFX.playSuccess();
  requestAnimationFrame(step);

  return svg;
}
