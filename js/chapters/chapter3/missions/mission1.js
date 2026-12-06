/**
 * mission1.js — Chapter 3 · Mission 1: "Clean Up the Jungle"
 * Reward: Clean Forest Star
 *
 * Two-stage campsite cleanup played INSIDE the campsite scene:
 *
 * Stage 1 — Rubbish sorting: each playthrough draws 8 random rubbish
 * emojis (at least 2 per category) from an 18-item pool, scattered at
 * randomised non-overlapping spots on the forest floor; 3 white
 * rounded-square bin cards line the bottom. Drag or tap-to-pick then
 * tap-a-bin; wrong bins snap back with one encouraging sentence. A
 * streak badge counts consecutive right sorts.
 *
 * Stage 2 — "Leave No Trace" mud wash: once all 8 items are sorted,
 * 3 muddy spill spots appear near the tent and riverbank. The cursor
 * becomes a 🧽 Water Sponge; each spot takes 3 taps, shrinking with a
 * bubbly pop + blue 💧 droplet burst, until the campsite is spotless
 * and the star is awarded.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { SFX } from '/js/game/sfx.js';
import { whenAttached, attachScene, sceneSpeech, say, wiggle, makeDraggable, completionModal, storyIntro } from './scene.js';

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

/** Stage 2: 3 muddy spill spots near the tent and riverbank. */
const MUD_SPOTS = [
  { left: '30%', top: '58%', label: 'Muddy spill near the tent' },
  { left: '58%', top: '66%', label: 'Muddy puddle by the path' },
  { left: '80%', top: '56%', label: 'Muddy splash by the riverbank' },
];

export function mission1({ chapterId, missionIndex, onComplete }) {
  let sortedCount = 0;
  let streak = 0;        // consecutive right sorts
  let picked = null;      // item selected by tap (no-drag fallback)
  let pickedEl = null;
  let checking = false;  // hazard mini-check open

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

    // streak badge for consecutive right sorts
    const streakBadge = h('span', {
      class: 'hr-streak',
      role: 'status',
      'aria-label': 'Consecutive correct sorts',
      hidden: true,
    }, '🔥 Combo x2');

    function startGameplay() {
      overlay.append(streakBadge);
    }

    // pre-mission storybook intro over a dimmed backdrop
    overlay.append(storyIntro({
      missionTitle: 'Clean Up the Jungle',
      story: 'Oh no! Careless campers left rubbish and muddy footprints along the Hutan Rimba riverbank. Help sort the trash into the right bins and wash the campsite clean so forest animals stay safe!',
      onStart: startGameplay,
    }));

    function bumpStreak() {
      streak += 1;
      if (streak >= 2) {
        streakBadge.hidden = false;
        streakBadge.replaceChildren(`🔥 Combo x${streak}`);
      }
    }

    function resetStreak() {
      streak = 0;
      streakBadge.hidden = true;
    }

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
      if (!picked || checking) return;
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
          if (checking) return;
          // tap-to-pick: highlight the item, the bins open up
          emit(Topics.MissionStarted, { chapterId, missionIndex });
          SFX.playPop();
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
          if (checking) return;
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
      if (!el.isConnected || checking) return; // already sorted
      if (item.bin === bin.id) {
        completeSort(item, el, bin);
      } else {
        // wrong bin: snap back with a gentle hint
        SFX.playError();
        resetStreak();
        say(speech, `Oops — ${item.label} doesn't go in ${bin.label.toLowerCase()}! Try again!`);
        wiggle(el);
      }
    }

    function completeSort(item, el, bin) {
      sortedCount += 1;
      el.remove();
      SFX.playSuccess();
      bumpStreak();
      zoneFlash(bin);
      const pop = h('div', { class: 'hr-pop' },
        h('span', { class: 'hr-pop__emoji' }, item.icon),
        h('p', { class: 'hr-pop__text' }, `${item.label} — ${bin.hint}`)
      );
      overlay.querySelector('.hr-pop')?.remove();
      overlay.append(pop);
      setTimeout(() => pop.remove(), 2600);
      if (sortedCount === litter.length) {
        // stage 1 complete: start the mud scrub
        setTimeout(startMudScrub, 1500);
      } else {
        say(speech, `Great job! ${litter.length - sortedCount} more to go!`);
      }
    }

    /* --- Stage 2: "Leave No Trace" mud scrub ---------------------- */

    /**
     * Spawn 3 muddy spill spots, switch to the 🧽 Water Sponge cursor
     * and prompt for 3 taps per spot. Each tap shrinks the stain with
     * a bubbly pop + sparkle burst; all clean -> award the star.
     */
    function startMudScrub() {
      checking = true; // block stage-1 interactions
      let cleanedSpots = 0;

      // hide the bins and the streak badge — the sorting is done
      overlay.querySelectorAll('.hr-bin').forEach((b) => b.remove());
      streakBadge.hidden = true;

      // leaf-sponge cursor over the play field
      overlay.classList.add('is-scrubbing');
      say(speech, 'Almost done! Grab the sponge — tap each muddy spot 3 times to wash the campsite spotless! 💦🧽');

      for (const spot of MUD_SPOTS) {
        let tapsLeft = 3;
        const el = h('button', {
          class: 'hr-mud',
          style: { left: spot.left, top: spot.top },
          'aria-label': spot.label,
          onclick: () => {
            emit(Topics.MissionStarted, { chapterId, missionIndex });
            tapsLeft -= 1;
            SFX.playPop(); // bubbly water-scrub pop
            waterBurst(el);
            if (tapsLeft > 0) {
              el.style.setProperty('--mud-scale', String(0.55 + 0.15 * tapsLeft));
              say(speech, `Splash-splash! ${tapsLeft} more wash${tapsLeft > 1 ? 'es' : ''} on this spot! 💦`);
              emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: true });
            } else {
              el.remove();
              cleanedSpots += 1;
              SFX.playSuccess();
              emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: true });
              if (cleanedSpots === MUD_SPOTS.length) {
                overlay.classList.remove('is-scrubbing');
                say(speech, 'Spotless! Clean Forest Star! ⭐');
                setTimeout(() => {
                  overlay.remove();
                  finish();
                }, 1400);
              } else {
                say(speech, `One mud spot washed away — ${MUD_SPOTS.length - cleanedSpots} to go! 🧽`);
              }
            }
          },
        });
        el.style.setProperty('--mud-scale', '1');
        overlay.append(el);
      }
    }

    /** Blue water droplets + sparkles burst at a washed spot. */
    function waterBurst(el) {
      const rect = el.getBoundingClientRect();
      const overlayRect = overlay.getBoundingClientRect();
      const cx = rect.left - overlayRect.left + rect.width / 2;
      const cy = rect.top - overlayRect.top + rect.height / 2;
      // droplets 💧 (mostly) with a few sparkles ✨
      for (let i = 0; i < 6; i++) {
        const s = h('span', {
          class: 'hr-sparkle hr-scrub-bubble',
          'aria-hidden': 'true',
        }, Math.random() < 0.7 ? '💧' : '✨');
        s.style.left = `${cx + (Math.random() * 64 - 32)}px`;
        s.style.top = `${cy + (Math.random() * 26 - 34)}px`;
        s.style.fontSize = `${14 + Math.random() * 14}px`;
        overlay.append(s);
        setTimeout(() => s.remove(), 900);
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
      SFX.playFanfare();
      root.replaceChildren(
        completionModal({
          starLabel: 'Clean Forest Star earned',
          title: 'Jungle All Cleaned Up!',
          story: 'Every scrap sorted into the right bin and every mud spot washed away — the Hutan Rimba riverbank is spotless again, and the forest animals are safe!',
          nextTeaser: 'Next: the jungle trail — read the fork signs and find the Hidden Waterfall! 🧭',
          chapterId,
          missionIndex,
          onComplete,
        })
      );
    }
  });

  return root;
}
