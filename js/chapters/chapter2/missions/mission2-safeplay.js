/**
 * mission2-safeplay.js — Mission 2: Safe Camping Adventures
 * Tapak Perkhemahan · The Safety Scouts (Pengakap Bijak)
 *
 * Three sequential situations, each with two phases inside one 16:9
 * stage frame. Phase 1 (Spot Danger): the unsafe scene is shown and
 * the player taps the hidden danger hotspot — misses pulse a radar
 * ring with a look-closer hint. Phase 2 (2-Step Plan): two numbered
 * sequence slots plus three shuffled action cards (two correct steps
 * in order, one trap). Cards fill slots by drag-and-drop OR tap.
 * Correct step 1 then step 2 crossfades the scene to the safe version
 * and shows the success tip with a Next/Complete button. Single
 * screen (100vh, overflow hidden, zero scroll at 100% zoom).
 *
 * NOTE: h() from dom.js has no `ref` prop support (unknown props fall
 * through to setAttribute), so element references are captured by
 * constructing nodes first or from the click event target.
 */

import { h } from '/js/game/core/dom.js';
import { toast } from '/js/game/components/feedback.js';

const IMG = '/assets/img/chapters/chapter2';

const SITUATIONS = [
  {
    id: 'storm',
    title: 'Thunderstorm at Camp',
    unsafeBg: `${IMG}/m2-sit1-unsafe.png`,
    safeBg: `${IMG}/m2-sit1-safe.png`,
    spotPrompt: 'Heavy rain and lightning just started! Tap the danger in the scene.',
    hotspot: { x: 50, y: 38, r: 18 }, // percent of stage
    steps: [
      { id: 'leave-tree', icon: '⚡', label: 'Move away from tall trees' },
      { id: 'pavilion', icon: '🛖', label: 'Shelter in the wooden pavilion' },
    ],
    trap: {
      id: 'tent-pole', icon: '⛺', label: 'Hold onto metal tent poles',
      trapReason: 'Metal tent poles and tall trees attract lightning! Shelter in the wooden pavilion instead.',
    },
    successTip: 'Great job! Staying away from tall trees and sheltering in the wooden pavilion keeps Pengakap & Pandu Puteri safe.',
  },
  {
    id: 'snake',
    title: 'Snake on the Trail',
    unsafeBg: `${IMG}/m2-sit2-unsafe.png`,
    safeBg: `${IMG}/m2-sit2-safe.png`,
    spotPrompt: 'Something dangerous is blocking the trail! Tap the hazard.',
    hotspot: { x: 78, y: 74, r: 15 },
    steps: [
      { id: 'freeze-back', icon: '👣', label: 'Freeze & step back slowly' },
      { id: 'tell-leader', icon: '🗣️', label: 'Alert the Scout Leader calmly' },
    ],
    trap: {
      id: 'poke-stick', icon: '🪵', label: 'Poke it away with a stick',
      trapReason: 'Never panic, jump, or poke a snake! Freezing and backing away slowly keeps everyone safe.',
    },
    successTip: 'Awesome! Staying calm, stepping back slowly, and telling the Scout Leader lets the snake slither away safely.',
  },
  {
    id: 'lost',
    title: 'Separated Near Hutan Rimba',
    unsafeBg: `${IMG}/m2-sit3-unsafe.png`,
    safeBg: `${IMG}/m2-sit3-safe.png`,
    spotPrompt: 'We got separated near Hutan Rimba! Tap the risky path.',
    hotspot: { x: 52, y: 45, r: 18 },
    steps: [
      { id: 'stop-stay', icon: '🛑', label: 'Stop & stay in an open spot' },
      { id: 'blow-whistle', icon: '📯', label: 'Blow the emergency whistle (S.O.S)' },
    ],
    trap: {
      id: 'run-jungle', icon: '🏃', label: 'Run deeper into the dark woods',
      trapReason: 'Running deeper into Hutan Rimba makes it harder for leaders to find you! Stop and blow your whistle.',
    },
    successTip: 'Smart thinking! Stopping in a clear spot and blowing your whistle helped the Scout Leader find you right away!',
  },
];

const LOOK_CLOSER = 'Look closer at what could hurt Pengakap & Pandu Puteri!';
const ORDER_HINT = 'Almost! Think about what you must do FIRST before that step.';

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

export function renderMission2({ onComplete } = {}) {
  let sitIndex = 0;
  let phase = 1;
  let slotIndex = 0; // next open slot in phase 2
  let selectedCard = null;
  let done = false;
  let nextBtn = null;

  /* ---- live elements, built up front ------------------------------- */

  const counterText = h('strong', {}, '1 / 3');
  const counter = h('span', { class: 'm2-adv__counter' }, 'Situation ', counterText);

  const tipEl = h('p', { class: 'm2-adv__tip', 'aria-live': 'polite' });

  const sceneImg = h('img', { class: 'm2-adv__scene-img', alt: '' });

  const safeOverlay = h('div', { class: 'm2-adv__safe-scene', 'aria-hidden': 'true' });

  const radar = h('div', { class: 'm2-adv__radar', 'aria-hidden': 'true' });

  const targetBadge = h('span', { class: 'm2-adv__target', 'aria-hidden': 'true' }, '🎯');

  const promptEl = h('p', { class: 'm2-adv__prompt' });

  const slotRow = h('div', { class: 'm2-adv__slots' });

  const cardRow = h('div', { class: 'm2-adv__cards' });

  const stageFrame = h('div', {
    class: 'm2-adv__stage',
    role: 'group',
    'aria-label': 'Campsite situation scene',
  },
    sceneImg,
    safeOverlay,
    radar,
    counter,
  );

  /* ---- phase 1 ------------------------------------------------------ */

  function showSituation() {
    phase = 1;
    slotIndex = 0;
    selectedCard = null;
    nextBtn?.remove();
    nextBtn = null;
    const sit = SITUATIONS[sitIndex];

    counterText.textContent = `${sitIndex + 1} / 3`;
    safeOverlay.style.backgroundImage = `url('${sit.safeBg}')`;
    safeOverlay.classList.remove('is-visible');
    stageFrame.classList.remove('is-safe');
    sceneImg.src = sit.unsafeBg;
    sceneImg.alt = sit.title;
    targetBadge.remove();
    promptEl.textContent = sit.spotPrompt;
    tipEl.textContent = 'Phase 1: Spot the danger!';
    slotRow.replaceChildren();
    cardRow.replaceChildren();

    // hotspot button centered on (x, y) with 2r diameter
    const hot = h('button', {
      type: 'button',
      class: 'm2-adv__hotspot',
      style: {
        left: `${sit.hotspot.x - sit.hotspot.r}%`,
        top: `${sit.hotspot.y - sit.hotspot.r}%`,
        width: `${sit.hotspot.r * 2}%`,
        height: `${sit.hotspot.r * 2}%`,
      },
      'aria-label': 'Tap the danger here',
      onclick: (event) => {
        event.stopPropagation();
        spotDanger();
      },
    });

    stageFrame.append(hot);

    // frame background catches misses
    stageFrame.onclick = () => missPulse();
  }

  function missPulse() {
    if (phase !== 1) return;
    radar.classList.remove('is-pulsing');
    void radar.offsetWidth;
    radar.classList.add('is-pulsing');
    tipEl.textContent = LOOK_CLOSER;
    toast('Keep looking, little detective! 🔍');
  }

  function spotDanger() {
    if (phase !== 1) return;
    phase = 2;
    playChime();

    stageFrame.querySelector('.m2-adv__hotspot')?.remove();
    stageFrame.onclick = null;
    targetBadge.style.left = `${SITUATIONS[sitIndex].hotspot.x}%`;
    targetBadge.style.top = `${SITUATIONS[sitIndex].hotspot.y}%`;
    stageFrame.append(targetBadge);

    promptEl.textContent = 'Phase 2: What is the safe 2-step plan? Fill the actions in order!';
    buildPhase2();
  }

  /* ---- phase 2 ------------------------------------------------------ */

  function buildPhase2() {
    const sit = SITUATIONS[sitIndex];
    slotRow.replaceChildren(
      ...sit.steps.map((_, i) =>
        h('div', { class: `m2-adv__slot${i === 0 ? ' is-open' : ''}`, dataset: { slot: String(i) } },
          h('span', { class: 'm2-adv__slot-num' }, `${i + 1}.`),
          h('span', { class: 'm2-adv__slot-text' }, i === 0 ? 'First Action' : 'Next Action')
        )
      )
    );
    cardRow.replaceChildren(...shuffle([sit.trap, ...sit.steps]).map(actionCard));
  }

  function actionCard(action) {
    return h('button', {
      type: 'button',
      class: 'm2-adv__card',
      draggable: 'true',
      'aria-label': `Action: ${action.label}`,
      title: action.label,
      dataset: { action: action.id },
      onclick: (event) => pickCard(action, event.currentTarget),
      ondragstart: (event) => {
        selectedCard = action;
        event.dataTransfer?.setData('text/plain', action.id);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      },
    },
      h('span', { class: 'm2-adv__card-icon', 'aria-hidden': 'true' }, action.icon),
      h('span', { class: 'm2-adv__card-label' }, action.label)
    );
  }

  function pickCard(action, cardEl) {
    if (slotIndex >= 2) return;
    selectedCard = action;
    // one-tap flow: fill the next open slot immediately
    fillSlot(action, cardEl);
  }

  function fillSlot(action, cardEl) {
    if (slotIndex >= 2) return;
    const sit = SITUATIONS[sitIndex];
    const expected = sit.steps[slotIndex];

    if (action.id === sit.trap.id) {
      // trap: horizontal shake + red flash + reason
      cardEl?.classList.remove('is-selected');
      if (cardEl) {
        cardEl.classList.remove('is-trap');
        void cardEl.offsetWidth;
        cardEl.classList.add('is-trap');
      }
      tipEl.textContent = sit.trap.trapReason;
      toast('Oops! That is not safe. 🚫');
      return;
    }

    if (action.id !== expected.id) {
      // a correct-kind action picked in the wrong order
      cardEl?.classList.remove('is-selected');
      tipEl.textContent = ORDER_HINT;
      toast('Think about the order! 🤔');
      return;
    }

    // correct: lock into the next open slot
    cardEl?.classList.add('is-used');
    if (cardEl) cardEl.style.pointerEvents = 'none';
    selectedCard = null;

    const slot = slotRow.querySelector(`[data-slot="${slotIndex}"]`);
    slot?.classList.remove('is-open');
    slot?.replaceChildren(
      h('span', { class: 'm2-adv__slot-num' }, `${slotIndex + 1}.`),
      h('span', { class: 'm2-adv__slot-icon', 'aria-hidden': 'true' }, action.icon),
      h('span', { class: 'm2-adv__slot-text' }, action.label)
    );
    slot?.classList.add('is-filled');
    slotIndex += 1;

    if (slotIndex === 1) {
      playChime();
      tipEl.textContent = `Step 1 done: ${action.label}. Now what comes next?`;
      slotRow.querySelector('[data-slot="1"]')?.classList.add('is-open');
    } else {
      completeSituation(sit);
    }
  }

  function completeSituation(sit) {
    playChime(true);
    stageFrame.classList.add('is-safe'); // crossfade unsafe -> safe
    tipEl.textContent = sit.successTip;
    toast('Situation solved! 🌟');

    nextBtn = h('div', { class: 'm2-adv__next-row' },
      h('button', {
        class: 'btn btn--primary m2-adv__next',
        onclick: () => {
          if (sitIndex + 1 >= SITUATIONS.length) {
            if (!done) {
              done = true;
              onComplete?.();
            }
          } else {
            sitIndex += 1;
            showSituation();
          }
        },
      }, sitIndex + 1 >= SITUATIONS.length ? 'Complete Mission 2 ▶' : 'Next Situation ▶'),
      h('button', {
        class: 'btn btn--secondary m2-adv__replay',
        onclick: () => replayMission(),
      }, 'Play Again ↻')
    );

    tipEl.after(nextBtn);
  }

  /** Replay: re-run all 3 situations from scratch (completion flags stay saved). */
  function replayMission() {
    sitIndex = 0;
    nextBtn?.remove();
    nextBtn = null;
    showSituation();
    toast('Round two, Safety Scout! 🏕️');
  }

  /* ---- assembly ------------------------------------------------------ */

  showSituation();

  return h('div', { class: 'mission chapter2-mission m2-adv' },
    stageFrame,
    promptEl,
    slotRow,
    cardRow,
    tipEl,
  );
}
