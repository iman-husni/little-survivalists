/**
 * screen-map-intro.js — RUMAH KITA world-map introduction
 *
 * First journey after character selection: the map with the opening
 * dialogue, then the reusable map transition (walk + zoom) into
 * Pekan Ceria. All map/zoom logic lives in map-transition.js.
 */

import { h } from '/js/game/core/dom.js';
import { topbar } from '/js/game/components/topbar.js';
import { mapTransition } from '/js/game/components/map-transition.js';

const DIALOGUE =
  "We're going camping! But first, we need to visit Pekan Ceria to get everything we need. Are you ready?";

export function renderMapIntro() {
  return h('main', { class: 'screen screen--map-intro' },
    topbar({ title: 'Rumah Kita', backTo: 'character' }),
    mapTransition({ chapterId: 'chapter1', dialogue: DIALOGUE })
  );
}