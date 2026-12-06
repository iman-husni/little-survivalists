/**
 * mission1-hazards.js — Mission 1: Camp Safety Detectives
 * Tapak Perkhemahan · The Safety Scouts (Pengakap Bijak)
 *
 * Spot-and-fix Scout challenge. Four invisible hotspots sit over the
 * hazards in the messy campsite (scene-mission1-hazards.png, with
 * scene-mission2-unsafe.png as fallback). Clicking one opens a Scout
 * Hazard Card explaining why it is dangerous with two fix choices —
 * one correct Scout action and one trap. The correct fix marks the
 * hazard fixed, chimes, and lights up its badge in the top status
 * bar. Fixing all four crossfades to the tidy campsite
 * (tapak-perkhemahan-safe.png) with Pengakap & Pandu Puteri
 * celebrating, Play Again ↻ and Next Mission ▶. Single screen
 * (100vh, overflow hidden, zero scroll at 100% zoom).
 *
 * NOTE: h() from dom.js has no `ref` prop support (unknown props fall
 * through to setAttribute), so element references are captured by
 * constructing nodes first or from the click event target.
 */

import { h } from '/js/game/core/dom.js';

const IMG = '/assets/img/chapters/chapter2';

const UNSAFE_SCENE = `${IMG}/scene-mission1-hazards.png`;
const UNSAFE_FALLBACK = `${IMG}/scene-mission2-unsafe.png`;
const SAFE_SCENE = `${IMG}/tapak-perkhemahan-safe.png`;

const HAZARDS = [
  {
    id: 'campfire',
    icon: '🔥',
    badge: 'Campfire',
    label: 'Unattended Campfire',
    hot: { left: '46%', top: '47%', width: '11%', height: '14%' },
    danger: 'An unattended fire can send sparks onto dry leaves and tents, starting a dangerous forest fire!',
    correct: '💧 Douse with water & stir the ashes',
    trap: '🪵 Add more dry wood so it stays lit',
    trapFeedback: 'Adding wood makes the fire bigger! Always put out an unattended campfire completely.',
  },
  {
    id: 'ropes',
    icon: '🪢',
    badge: 'Tent Ropes',
    label: 'Tangled Tent Guy-Lines & Pegs',
    hot: { left: '58%', top: '48%', width: '11%', height: '13%' },
    danger: 'Loose ropes and sharp metal pegs across walkways can trip campers and cause serious falls!',
    correct: '🚩 Tighten ropes & mark pegs brightly',
    trap: '🍃 Cover the ropes with dry leaves',
    trapFeedback: 'Hiding ropes under leaves makes them even harder to see and easier to trip over!',
  },
  {
    id: 'axe',
    icon: '🪓',
    badge: 'Sharp Axe',
    label: 'Sharp Axe & Scattered Logs',
    hot: { left: '40%', top: '64%', width: '11%', height: '12%' },
    danger: 'A sharp axe and loose logs left on the ground can cut feet or make someone trip!',
    correct: '🧰 Sheathe the axe & stack logs neatly',
    trap: '🥾 Kick the logs aside near the tent',
    trapFeedback: 'Kicking logs around leaves a sharp axe exposed. Always store tools safely!',
  },
  {
    id: 'mud',
    icon: '💧',
    badge: 'Slippery Mud',
    label: 'Slippery Muddy Path & Loose Rocks',
    hot: { left: '34%', top: '75%', width: '13%', height: '12%' },
    danger: 'Wet mud and slippery moss on the main path can make campers slip and sprain an ankle!',
    correct: '🧹 Clear debris & cover mud with dry gravel',
    trap: '🏃 Run quickly across the muddy spot',
    trapFeedback: 'Running on wet mud causes slips! Clear the path so everyone can walk safely.',
  },
];

/* cheerful chime via WebAudio (no asset needed) — shared convention */
function playChime(celebratory = false) {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const notes = celebratory
      ? [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.36]]
      : [[659.25, 0], [880, 0.12]];
    notes.forEach(([freq, delay]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.18, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.32);
    });
    setTimeout(() => ctx.close(), 900);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function renderMission1({ onComplete } = {}) {
  // every mount starts from a clean slate (replay-safe)
  let fixed = 0;
  let done = false;
  let openCard = null; // hazard whose card is currently open
  let activeHotspot = null;

  /* ---- live elements, built up front ------------------------------- */

  // probe which unsafe scene actually exists: prefer hazards scene,
  // fall back to the mission2 unsafe scene on error
  const probe = new Image();
  let unsafeSrc = UNSAFE_FALLBACK; // pessimistic default
  probe.onload = () => { unsafeSrc = UNSAFE_SCENE; sceneImg.src = unsafeSrc; };
  probe.onerror = () => { unsafeSrc = UNSAFE_FALLBACK; };
  probe.src = UNSAFE_SCENE;

  const counterText = h('strong', {}, '0 / 4');

  const statusBar = h('div', { class: 'm1-detective__statusbar' },
    h('span', { class: 'm1-detective__count' }, 'Hazards Fixed: ', counterText),
    ...HAZARDS.map((hz) =>
      h('span', { class: 'm1-detective__badge', dataset: { hazard: hz.id } },
        h('span', { class: 'm1-detective__badge-icon', 'aria-hidden': 'true' }, hz.icon),
        hz.badge
      )
    )
  );

  const tipEl = h('p', {
    class: 'm1-detective__tip',
    'aria-live': 'polite',
  }, 'You are a Camp Safety Detective! Tap the 4 dangers to inspect and fix them!');

  const sceneImg = h('img', {
    class: 'm1-detective__scene-img',
    src: UNSAFE_FALLBACK,
    alt: 'Messy campsite with an unattended campfire, tangled tent ropes, a sharp axe and muddy puddles',
  });

  const safeOverlay = h('div', {
    class: 'm1-detective__safe-scene',
    'aria-hidden': 'true',
    style: { backgroundImage: `url('${SAFE_SCENE}')` },
  });

  const stageFrame = h('div', {
    class: 'm1-detective__stage',
    role: 'group',
    'aria-label': 'Messy campsite with four dangers to inspect and fix',
  },
    sceneImg,
    safeOverlay,
    statusBar,
    ...HAZARDS.map(hotspot),
  );

  function hotspot(hz) {
    return h('button', {
      type: 'button',
      class: 'm1-detective__spot',
      style: hz.hot,
      'aria-label': `Inspect: ${hz.label}`,
      title: hz.label,
      dataset: { hazard: hz.id },
      onclick: (event) => openHazardCard(hz, event.currentTarget),
    });
  }

  /* ---- Scout Hazard Card ------------------------------------------- */

  function openHazardCard(hz, spot) {
    if (done || spot.dataset.fixed) return;
    playChime();
    openCard = hz;
    activeHotspot = spot;

    const card = h('div', {
      class: 'm1-detective__overlay',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': `Hazard: ${hz.label}`,
      onclick: (event) => {
        if (event.target === card) closeCard();
      },
    },
      h('div', { class: 'm1-detective__hazard-card' },
        h('h3', { class: 'm1-detective__card-title' },
          h('span', { class: 'm1-detective__card-icon', 'aria-hidden': 'true' }, hz.icon),
          hz.label
        ),
        h('p', { class: 'm1-detective__card-danger' },
          h('strong', {}, 'Why It\'s Dangerous: '),
          hz.danger
        ),
        h('p', { class: 'm1-detective__card-question' }, 'How should we fix it?'),
        h('div', { class: 'm1-detective__card-choices' },
          // shuffled so the correct fix isn't always in the same spot;
          // both buttons are neutral at rest — color only reveals on click
          ...shuffle([
            { text: hz.correct, correct: true },
            { text: hz.trap, correct: false },
          ]).map((choice) =>
            h('button', {
              class: 'm1-detective__choice',
              onclick: (event) => chooseFix(hz, event.currentTarget, choice.correct),
            }, choice.text)
          )
        ),
        h('p', { class: 'm1-detective__card-feedback', 'aria-live': 'polite' }),
        h('button', {
          class: 'm1-detective__card-close',
          'aria-label': 'Close hazard card',
          onclick: () => closeCard(),
        }, '✕')
      )
    );

    document.body.append(card);
  }

  function closeCard() {
    document.querySelectorAll('.m1-detective__overlay').forEach((el) => el.remove());
    openCard = null;
  }

  function chooseFix(hz, choiceBtn, isCorrect) {
    const cardEl = choiceBtn.closest('.m1-detective__hazard-card');
    const feedback = cardEl?.querySelector('.m1-detective__card-feedback');

    if (!isCorrect) {
      // trap: flash the clicked button red, shake the card, show hint
      choiceBtn.classList.add('is-wrong');
      cardEl?.classList.remove('is-shaking');
      void cardEl?.offsetWidth;
      cardEl?.classList.add('is-shaking');
      if (feedback) feedback.textContent = hz.trapFeedback;
      return;
    }

    // correct fix: light the button green, then close and mark fixed
    choiceBtn.classList.add('is-right');
    playChime(true);
    setTimeout(() => {
      closeCard();

      if (activeHotspot) {
        activeHotspot.dataset.fixed = 'true';
        activeHotspot.classList.add('is-fixed');
      }
      statusBar.querySelector(`[data-hazard="${hz.id}"]`)?.classList.add('is-lit');

      fixed += 1;
      counterText.textContent = `${fixed} / 4`;
      tipEl.textContent = `Great fix! ${hz.danger.split('!')[0]} — hazard solved. Keep going!`;

      if (fixed >= 4 && !done) {
        done = true;
        setTimeout(() => celebrate(), 700);
      }
    }, 550);
  }

  /* ---- completion ---------------------------------------------------- */

  function celebrate() {
    stageFrame.classList.add('is-safe');

    // hide hotspot boxes completely so the safe scene shows cleanly
    stageFrame.querySelectorAll('.m1-detective__spot').forEach((spot) => {
      spot.style.display = 'none';
    });

    tipEl.textContent = 'Case closed! The campsite is 100% safe — outstanding detective work!';

    const celebrateRow = h('div', { class: 'm1-detective__celebrate' },
      h('img', {
        class: 'm1-detective__celebrate-char',
        src: `${IMG}/char-pengakap-point.png`,
        alt: 'Pengakap scout smiling proudly',
      }),
      h('img', {
        class: 'm1-detective__celebrate-char',
        src: `${IMG}/char-puteri-healed.png`,
        alt: 'Pandu Puteri smiling',
      }),
      h('span', { class: 'm1-detective__banner' }, 'Campsite 100% Safe!'),
      h('div', { class: 'm1-detective__next-row' },
        h('button', {
          class: 'btn btn--secondary m1-detective__replay',
          onclick: () => replayMission(),
        }, 'Play Again ↻'),
        h('button', {
          class: 'btn btn--primary m1-detective__next',
          onclick: () => onComplete?.(),
        }, 'Next Mission ▶')
      )
    );
    stageFrame.append(celebrateRow);
  }

  /** Replay: reset everything without touching saved completion flags. */
  function replayMission() {
    fixed = 0;
    done = false;
    openCard = null;
    activeHotspot = null;

    stageFrame.classList.remove('is-safe');
    stageFrame.querySelectorAll('.m1-detective__celebrate').forEach((el) => el.remove());

    // restore hotspots
    stageFrame.querySelectorAll('.m1-detective__spot').forEach((spot) => {
      spot.style.display = '';
      delete spot.dataset.fixed;
      spot.classList.remove('is-fixed');
    });

    // reset status bar badges
    statusBar.querySelectorAll('.m1-detective__badge').forEach((badge) => {
      badge.classList.remove('is-lit');
    });
    counterText.textContent = '0 / 4';
    tipEl.textContent = 'Round two, Detective! Tap the 4 dangers to inspect and fix them!';
  }

  return h('div', { class: 'mission chapter2-mission m1-detective' },
    stageFrame,
    tipEl,
  );
}
