/**
 * mission1.js — Chapter 3 · Mission 1: "Clean Up the Jungle"
 * Reward: Clean Forest Star
 *
 * Campsite rubbish drag-and-drop played INSIDE the campsite scene:
 * each playthrough draws 8 random rubbish emojis (at least 2 per
 * category) from an 18-item pool and scatters them at randomised
 * non-overlapping spots on the forest floor; 3 white rounded-square
 * bin cards line the bottom of the scene. Kids drag each piece of
 * rubbish into the matching bin (mouse, touch or pen). A wrong bin
 * gently snaps the item back with one encouraging sentence; sorting
 * all 8 completes the mission. Tapping an item also picks it up,
 * then tapping a bin sorts it — no dragging required.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { whenAttached, attachScene, sceneSpeech, say, wiggle, makeDraggable } from './scene.js';

const SCENE_URL = '/assets/img/hutan-rimba/hutan-campsite-clean.jpg';

/** Full rubbish pool: 6 per category (18 items). `bin` is the correct bin. */
const POOL = [
  // Recyclables
  { icon: '🥤', label: 'Plastic cup', bin: 'recyclables' },
  { icon: '🥫', label: 'Tin can', bin: 'recyclables' },
  { icon: '🛍️', label: 'Shopping bag', bin: 'recyclables' },
  { icon: '📰', label: 'Newspaper', bin: 'recyclables' },
  { icon: '📦', label: 'Cardboard box', bin: 'recyclables' },
  { icon: '🧴', label: 'Plastic bottle', bin: 'recyclables' },
  // Food waste
  { icon: '🍎', label: 'Apple core', bin: 'food' },
  { icon: '🍌', label: 'Banana peel', bin: 'food' },
  { icon: '🥪', label: 'Sandwich', bin: 'food' },
  { icon: '🍉', label: 'Watermelon rind', bin: 'food' },
  { icon: '🦴', label: 'Chicken bone', bin: 'food' },
  { icon: '🥚', label: 'Eggshell', bin: 'food' },
  // Other rubbish
  { icon: '🎈', label: 'Balloon', bin: 'other' },
  { icon: '🔋', label: 'Battery', bin: 'other' },
  { icon: '🧻', label: 'Used tissue', bin: 'other' },
  { icon: '🩹', label: 'Bandage', bin: 'other' },
  { icon: '👟', label: 'Worn shoe', bin: 'other' },
  { icon: '🪥', label: 'Old toothbrush', bin: 'other' },
];

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Draw 8 random items, guaranteeing at least 2 from every category
 * (e.g. 3/3/2 in a shuffled order).
 */
function drawLitter() {
  const byBin = {
    recyclables: shuffled(POOL.filter((p) => p.bin === 'recyclables')),
    food: shuffled(POOL.filter((p) => p.bin === 'food')),
    other: shuffled(POOL.filter((p) => p.bin === 'other')),
  };
  // 8 items across 3 categories with >= 2 each: 2/2/2 guaranteed plus
  // 2 more drawn from the whole pool
  const picked = [
    byBin.recyclables[0], byBin.recyclables[1],
    byBin.food[0], byBin.food[1],
    byBin.other[0], byBin.other[1],
  ];
  const rest = shuffled(POOL.filter((p) => !picked.includes(p)));
  picked.push(rest[0], rest[1]);
  return shuffled(picked);
}

/**
 * Scatter the drawn items across the campsite floor at randomised,
 * non-overlapping positions. Uses a coarse grid of candidate spots
 * (3 rows above the bin row) and shuffles it, keeping a minimum
 * separation between used spots.
 */
const SCATTER_SLOTS = (() => {
  const slots = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      // keep away from the very edges and the banner at the top
      slots.push({
        left: (12 + col * 24) + (Math.random() * 6 - 3),
        top: (36 + row * 15) + (Math.random() * 4 - 2),
      });
    }
  }
  return slots;
})();

function positionsFor(count) {
  return shuffled(SCATTER_SLOTS).slice(0, count);
}

/** 3 bin drop-zones along the scene bottom, colour-coded. */
const BINS = [
  { id: 'recyclables', label: 'Recyclables', icon: '🗑️', color: 'var(--c-green)', pos: '14%', hint: 'Cups, cans and bags can become new things!' },
  { id: 'food', label: 'Food waste', icon: '🗑️', color: 'var(--c-orange)', pos: '50%', hint: 'Food scraps rot into compost for the soil!' },
  { id: 'other', label: 'Other rubbish', icon: '🗑️', color: 'var(--c-teal)', pos: '86%', hint: 'Balloons and batteries go in the rubbish bin!' },
];

export function mission1({ chapterId, missionIndex, onComplete }) {
  let sortedCount = 0;
  let picked = null;      // item selected by tap (no-drag fallback)
  let pickedEl = null;

  // per-playthrough random draw + randomised scatter positions
  const litter = drawLitter();
  const slots = positionsFor(litter.length);

  const root = h('div', { class: 'hr-body' });

  whenAttached(root, () => {
    const scene = attachScene(root, SCENE_URL);
    if (!scene) return;
    const { overlay } = scene;

    const speech = sceneSpeech('Drag the rubbish into the right bin!');
    overlay.append(speech);

    for (const bin of BINS) {
      overlay.append(
        h('button', {
          class: 'hr-bin',
          style: { left: bin.pos, '--bin-color': bin.color },
          'aria-label': `${bin.label} bin`,
          onclick: () => binTapped(bin),
        },
          h('span', { class: 'hr-bin__emoji' }, bin.icon),
          h('span', { class: 'hr-bin__label' }, bin.label)
        )
      );
    }

    function binTapped(bin) {
      if (!picked) return;
      emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: picked.bin === bin.id });
      attemptSort(picked, pickedEl, bin);
      picked = null;
      pickedEl = null;
      overlay.querySelectorAll('.hr-bin').forEach((b) => b.classList.remove('is-open'));
    }

    litter.forEach((item, i) => {
      const slot = slots[i];
      const el = h('button', {
        class: 'hr-litter',
        style: { left: `${slot.left}%`, top: `${slot.top}%` },
        'aria-label': item.label,
        onclick: () => {
          // tap-to-pick: highlight the item, the bins open up
          emit(Topics.MissionStarted, { chapterId, missionIndex });
          overlay.querySelectorAll('.hr-litter').forEach((b) => b.classList.remove('is-picked'));
          picked = item;
          pickedEl = el;
          el.classList.add('is-picked');
          overlay.querySelectorAll('.hr-bin').forEach((b) => b.classList.add('is-open'));
          say(speech, `${item.label} in hand — tap or drag to a bin!`);
        },
      },
        h('span', { class: 'hr-litter__icon' }, item.icon)
      );
      overlay.append(el);

      makeDraggable({
        item: el,
        overlay,
        dropzones: () => [...overlay.querySelectorAll('.hr-bin')],
        onDrop: (dragged, zone) => {
          const draggedItem = litter.find((it) => it.label === dragged.getAttribute('aria-label'));
          if (!draggedItem) return;
          if (zone) {
            const bin = BINS.find((b) => b.label === zone.getAttribute('aria-label').replace(' bin', ''));
            emit(Topics.MissionStarted, { chapterId, missionIndex });
            emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: draggedItem.bin === bin.id });
            attemptSort(draggedItem, dragged, bin);
          } else {
            // released nowhere: gentle snap-back home
            say(speech, 'Almost! Try dropping it right in a bin!');
          }
          overlay.querySelectorAll('.hr-litter').forEach((b) => b.classList.remove('is-picked'));
          overlay.querySelectorAll('.hr-bin').forEach((b) => b.classList.remove('is-open'));
          picked = null;
          pickedEl = null;
        },
      });
    });

    function attemptSort(item, el, bin) {
      if (!el.isConnected) return; // already sorted
      if (item.bin === bin.id) {
        sortedCount += 1;
        el.remove();
        zoneFlash(bin);
        const pop = h('div', { class: 'hr-pop' },
          h('span', { class: 'hr-pop__emoji' }, item.icon),
          h('p', { class: 'hr-pop__text' }, `${item.label} — ${bin.hint}`)
        );
        overlay.querySelector('.hr-pop')?.remove();
        overlay.append(pop);
        setTimeout(() => pop.remove(), 2600);
        if (sortedCount === litter.length) {
          say(speech, 'All clean! Clean Forest Star! ⭐');
          setTimeout(() => {
            overlay.remove();
            finish();
          }, 1700);
        } else {
          say(speech, `Great job! ${litter.length - sortedCount} more to go!`);
        }
      } else {
        // wrong bin: snap back with a gentle hint
        say(speech, `Oops — ${item.label} doesn't go in ${bin.label.toLowerCase()}! Try again!`);
        wiggle(el);
      }
    }

    function zoneFlash(bin) {
      const zone = overlay.querySelector(`[aria-label="${bin.label} bin"]`);
      zone?.classList.remove('is-fed');
      void zone?.offsetWidth;
      zone?.classList.add('is-fed');
      setTimeout(() => zone?.classList.remove('is-fed'), 800);
    }

    function finish() {
      root.replaceChildren(
        h('div', { class: 'hr-done' },
          h('span', { class: 'hr-done__star', role: 'img', 'aria-label': 'Clean Forest Star earned' }, '⭐'),
          h('h2', { class: 'hr-done__title' }, 'Clean Forest Star!'),
          h('p', { class: 'hr-done__text' }, 'You kept Hutan Rimba safe for every animal!'),
          h('button', { class: 'btn btn--primary btn--big', onclick: () => onComplete() }, 'Continue ▶')
        )
      );
    }
  });

  return root;
}
