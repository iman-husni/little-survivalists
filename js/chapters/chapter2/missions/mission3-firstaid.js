/**
 * mission3-firstaid.js — Mission 3: My Safety Team
 * Tapak Perkhemahan · The Safety Scouts (Pengakap Bijak)
 *
 * Interactive first-aid challenge on a rich forest trail stage
 * (scene-mission3-firstaid.png). Pandu Puteri's scraped knee is the
 * drop-zone target with a healing progress bar (0 -> 33 -> 67 -> 100).
 * Step 0: tap the Scout Leader or the closed kit to open the kit and
 * reveal 5 shuffled items — 3 correct steps (Clean Water, Antiseptic
 * Cream, Sterile Bandage) and 2 traps (Wax Candle, Pocket Knife).
 * Items are used by dragging onto the knee or one-tap. Traps shake
 * red with their trapReason; out-of-order steps get an order hint.
 * Completing all 3 swaps to the healed sprite with sparkles and the
 * victory row. Single screen (100vh, overflow hidden, zero scroll).
 *
 * NOTE: h() from dom.js has no `ref` prop support (unknown props fall
 * through to setAttribute), so element references are captured by
 * constructing nodes first or from the click event target.
 */

import { h } from '/js/game/core/dom.js';
import { getChapter } from '/js/game/core/registry.js';

const IMG = '/assets/img/chapters/chapter2';
const STAGE_BG = `${IMG}/scene-mission3-firstaid.png`;
const CHAPTER_ENV_DEFAULT = `${IMG}/tapak-perkhemahan-safe.png`;

/**
 * Point the shared mission-screen stage banner at Mission 3's own
 * scene while this mission is mounted, then restore the chapter
 * default on unmount. The registry entry is a live object, so this
 * swaps what stage(ch.scene) renders without touching js/game/.
 */
function swapStageBanner(on) {
  const scene = getChapter('chapter2')?.scene;
  if (!scene) return;
  scene.environment = on ? STAGE_BG : CHAPTER_ENV_DEFAULT;
}

const STEPS = [
  {
    id: 'water',
    src: `${IMG}/item-water.png`,
    alt: 'Clean water',
    label: 'Clean Water',
    pill: '1. Clean',
    tip: 'Step 1 Complete! Rinsing with clean water washes away dirt and germs before treating the scrape.',
  },
  {
    id: 'cream',
    src: `${IMG}/item-cream.png`,
    alt: 'Antiseptic cream',
    label: 'Antiseptic Cream',
    pill: '2. Cream',
    tip: 'Step 2 Complete! Antiseptic cream prevents infection and helps the skin heal faster.',
  },
  {
    id: 'bandage',
    src: `${IMG}/item-bandage.png`,
    alt: 'Sterile bandage',
    label: 'Sterile Bandage',
    pill: '3. Plaster',
    tip: 'Step 3 Complete! Covering the scrape with a clean bandage keeps dirt out while hiking.',
  },
];

const TRAPS = [
  {
    id: 'candle',
    src: `${IMG}/obj-candle.png`,
    alt: 'Wax candle',
    label: 'Wax Candle',
    trapReason: 'Never put hot wax or candles near a wound! Always rinse a scrape with clean water first.',
  },
  {
    id: 'knife',
    src: `${IMG}/obj-knife.png`,
    alt: 'Pocket knife',
    label: 'Pocket Knife',
    trapReason: 'Unsafe! Sharp tools do not belong on a wound. Only use clean first-aid items.',
  },
];

const ORDER_HINT = 'Almost! Check the 1 -> 2 -> 3 order first (clean before cream, cream before bandage).';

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

export function renderMission3({ onComplete } = {}) {
  // every mount starts from a clean slate (replay-safe)
  let kitOpened = false;
  let stepIndex = 0; // 0-2 correct steps completed
  let healed = false;
  let done = false;

  /* ---- live elements, built up front ------------------------------- */

  const statusEl = h('p', {
    class: 'mission3-firstaid__status',
    'aria-live': 'polite',
  }, 'Pandu Puteri scraped her knee on the trail! Tap the Scout Leader to open the First-Aid Kit.');

  const patient = h('img', {
    class: 'mission3-firstaid__patient',
    src: `${IMG}/char-puteri-hurt.png`,
    alt: 'Pandu Puteri with a scraped knee on the trail',
  });

  // knee drop-zone ring
  const dropZone = h('div', {
    class: 'mission3-firstaid__dropzone',
    role: 'button',
    tabindex: '0',
    'aria-label': "Pandu Puteri's scraped knee — drop or tap an item here",
    onclick: () => useSelected(),
    onkeydown: (event) => {
      if (event.key === 'Enter' || event.key === ' ') useSelected();
    },
    ondragover: (event) => { event.preventDefault(); dropZone.classList.add('is-dragover'); },
    ondragleave: () => dropZone.classList.remove('is-dragover'),
    ondrop: (event) => {
      event.preventDefault();
      dropZone.classList.remove('is-dragover');
      const id = event.dataTransfer?.getData('text/plain');
      const item = [...TRAPS, ...STEPS].find((s) => s.id === id);
      if (item) useItem(item, null);
    },
  });

  const stageCard = h('div', { class: 'mission3-firstaid__stage' },
    patient,
    dropZone,
    h('div', { class: 'mission3-firstaid__sparkles', 'aria-hidden': 'true' })
  );

  // healing progress bar
  const progressFill = h('div', { class: 'mission3-firstaid__progress-fill' });
  const progressBar = h('div', { class: 'mission3-firstaid__progress' },
    h('span', { class: 'mission3-firstaid__progress-label' }, 'Healing Progress'),
    h('div', { class: 'mission3-firstaid__progress-track' }, progressFill)
  );

  const kitImg = h('img', {
    class: 'mission3-firstaid__kit',
    src: `${IMG}/obj-kit-closed.png`,
    alt: 'Closed first-aid kit',
  });

  const kitBtn = h('button', {
    class: 'mission3-firstaid__kit-btn',
    'aria-label': 'Tap the First-Aid Kit to open it',
    onclick: () => openKit(),
  }, kitImg);

  const leaderBtn = h('button', {
    class: 'mission3-firstaid__leader',
    'aria-label': 'Tap the Scout Leader to open the first-aid kit',
    onclick: () => openKit(),
  },
    h('img', { src: `${IMG}/char-scout-leader.png`, alt: 'Scout Leader ready to help' }),
    h('span', { class: 'mission3-firstaid__item-label' }, 'Scout Leader'),
    h('span', { class: 'mission3-firstaid__bubble', 'aria-hidden': 'true' },
      'Tap me to open the First-Aid Kit!')
  );

  const pills = h('div', { class: 'mission3-firstaid__pills', role: 'progressbar', 'aria-label': 'Treatment steps' },
    ...STEPS.map((step) => h('span', { class: 'mission3-firstaid__pill', dataset: { step: step.id } }, step.pill))
  );

  const tray = h('div', { class: 'mission3-firstaid__tray' });

  const victorySlot = h('div', { class: 'mission3-firstaid__victory-slot', 'aria-live': 'polite' });

  /* ---- behaviour ------------------------------------------------------ */

  let selected = null; // item awaiting one-tap use

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function setProgress() {
    progressFill.style.width = `${Math.round((stepIndex / STEPS.length) * 100)}%`;
  }

  function setNextHighlight() {
    [...tray.children].forEach((btn, i) => {
      btn.classList.toggle('is-next', !healed && kitOpened && i === itemOrder()[stepIndex]);
    });
  }

  // tray children indexes in shuffled order -> which one is the current step
  function itemOrder() {
    return tray._order ?? [];
  }

  function sparkle() {
    const layer = stageCard.querySelector('.mission3-firstaid__sparkles');
    if (!layer) return;
    const spark = h('span', { class: 'mission3-firstaid__sparkle is-burst' }, '✨');
    layer.append(spark);
    setTimeout(() => spark.remove(), 1200);
  }

  function openKit() {
    if (kitOpened) return;
    kitOpened = true;
    playChime();

    kitImg.src = `${IMG}/obj-kit-open.png`;
    kitImg.alt = 'Open first-aid kit with supplies';
    kitBtn.classList.add('is-open');
    kitBtn.style.pointerEvents = 'none';
    leaderBtn.classList.add('is-used');

    // 5 shuffled items: 3 correct steps + 2 traps
    const items = shuffle([...STEPS, ...TRAPS]);
    tray._order = items.map((it) => (STEPS.includes(it) ? STEPS.indexOf(it) : -1));
    tray.replaceChildren(...items.map((it, i) => itemButton(it, i)));
    tray.classList.add('is-revealed');
    setNextHighlight();

    setStatus('The kit is open! Use the items in the right order: Clean -> Cream -> Bandage. Watch out for unsafe items!');
  }

  function itemButton(item, index) {
    return h('button', {
      type: 'button',
      class: `mission3-firstaid__item${item.trapReason ? ' is-trap-item' : ''}`,
      'aria-label': `Use ${item.label}`,
      title: item.label,
      style: { animationDelay: `${index * 0.08}s` }, // stagger tray reveal
      draggable: 'true',
      dataset: { item: item.id },
      onclick: (event) => useItem(item, event.currentTarget),
      ondragstart: (event) => {
        selected = item;
        event.dataTransfer?.setData('text/plain', item.id);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      },
    },
      h('img', { src: item.src, alt: item.alt }),
      h('span', { class: 'mission3-firstaid__item-label' }, item.label)
    );
  }

  /** one-tap flow: remember the tapped item, then apply to the knee */
  function useSelected() {
    if (!selected) {
      setStatus(kitOpened
        ? 'Now tap an item in the kit, or drag one onto the knee!'
        : 'Tap the Scout Leader to open the First-Aid Kit first!');
      return;
    }
    const item = selected;
    const btn = tray.querySelector(`[data-item="${item.id}"]`);
    useItem(item, btn);
  }

  function useItem(item, btn) {
    if (healed) return;

    if (!kitOpened) {
      setStatus('Open the First-Aid Kit first! Tap the Scout Leader. 🎒');
      return;
    }

    // trap: shake tray card red + show trapReason
    if (item.trapReason) {
      btn?.classList.remove('is-trap');
      void btn?.offsetWidth;
      btn?.classList.add('is-trap');
      setStatus(item.trapReason);
      return;
    }

    const expected = STEPS[stepIndex];
    if (item.id !== expected.id) {
      // correct-kind item used out of order
      setStatus(ORDER_HINT);
      return;
    }

    // correct step: consume the item, light the pill, progress the knee
    btn?.classList.add('is-used');
    if (btn) btn.style.pointerEvents = 'none';
    stepIndex += 1;
    setProgress();
    sparkle();

    const pill = pills.querySelector(`[data-step="${item.id}"]`);
    pill?.classList.add('is-done');
    pills.querySelector('.is-current')?.classList.remove('is-current');

    if (stepIndex >= STEPS.length) {
      heal();
    } else {
      const next = STEPS[stepIndex];
      setNextHighlight();
      pills.querySelector(`[data-step="${next.id}"]`)?.classList.add('is-current');
      setStatus(`${item.tip} Next: ${next.label}.`);
    }
  }

  function heal() {
    healed = true;
    playChime(true);
    setNextHighlight();
    setProgress();

    // celebratory sparkle burst + smooth swap to the healed sprite
    for (let i = 0; i < 5; i++) {
      setTimeout(() => sparkle(), i * 180);
    }
    setTimeout(() => {
      patient.src = `${IMG}/char-puteri-healed.png`;
      patient.alt = 'Pandu Puteri with a big smile, all better';
      patient.classList.add('is-healed');
      patient.classList.add('is-bounce');
    }, 450);

    // victory row on the stage card
    victorySlot.replaceChildren(
      h('div', { class: 'mission3-firstaid__victory' },
        h('span', { class: 'mission3-firstaid__victory-title' }, '🎉 Pandu Puteri is All Better! 🎉'),
        h('div', { class: 'mission3-firstaid__victory-actions' },
          h('button', {
            class: 'btn btn--secondary mission3-firstaid__replay',
            onclick: () => replayMission(),
          }, 'Play Again ↻'),
          h('button', {
            class: 'btn btn--primary mission3-firstaid__finish',
            onclick: () => onComplete?.(),
          }, 'Finish Chapter ▶')
        )
      )
    );

    setStatus('All better! Pandu Puteri says terima kasih! 💖');
  }

  /** Replay: reset everything without touching saved completion flags. */
  function replayMission() {
    kitOpened = false;
    stepIndex = 0;
    healed = false;
    done = false;
    selected = null;

    patient.src = `${IMG}/char-puteri-hurt.png`;
    patient.alt = 'Pandu Puteri with a scraped knee on the trail';
    patient.classList.remove('is-healed', 'is-bounce');

    kitImg.src = `${IMG}/obj-kit-closed.png`;
    kitImg.alt = 'Closed first-aid kit';
    kitBtn.classList.remove('is-open');
    kitBtn.style.pointerEvents = '';
    leaderBtn.classList.remove('is-used');

    tray.classList.remove('is-revealed');
    tray.replaceChildren();
    tray._order = [];

    [...pills.children].forEach((pill) => pill.classList.remove('is-done', 'is-current'));
    setProgress();
    victorySlot.replaceChildren();

    setStatus('Pandu Puteri scraped her knee on the trail! Tap the Scout Leader to open the First-Aid Kit.');
  }

  /* ---- assembly -------------------------------------------------------- */

  swapStageBanner(true); // hero banner: this mission's forest scene
  window.addEventListener('popstate', onLeaveSwap, { once: true });

  setProgress();

  return h('div', {
    class: 'mission chapter2-mission mission3-firstaid',
    // restore the chapter banner when the screen is torn down
    ondisconnect: () => {
      swapStageBanner(false);
      window.removeEventListener('popstate', onLeaveSwap);
    },
  },
    h('p', { class: 'mission__intro' },
      'Oh no — Pandu Puteri scraped her knee on the trail! Treat her scrape the right way.'
    ),

    h('div', { class: 'mission3-firstaid__layout' },
      h('div', { class: 'mission3-firstaid__left' },
        stageCard,
        progressBar
      ),
      h('div', { class: 'mission3-firstaid__helper' },
        h('div', { class: 'mission3-firstaid__helper-row' },
          leaderBtn,
          kitBtn
        ),
        pills,
        tray,
        statusEl
      ),
      victorySlot
    ),
  );
}

/** Route changes bypass disconnection of detached nodes — restore then. */
function onLeaveSwap() {
  swapStageBanner(false);
}
