/**
 * mission3-firstaid.js — Mission 3: First-Aid Friends
 * Tapak Perkhemahan · The Safety Scouts (Pengakap Bijak)
 *
 * Single-screen two-column layout. LEFT: Pandu Puteri's scraped knee
 * featured large on the grassy trail, with floating effect badges over
 * her knee. RIGHT: compact Scout Leader + First-Aid Kit on top (tap
 * either to pop the kit open and unlock the tray), and the 3-step
 * pill tracker directly above the three medical items below. Items
 * must be used in the exact right order — Clean Water/Wipe, Antiseptic
 * Cream, then Adhesive Plaster — after which Pandu Puteri is healed
 * and the mission completes.
 *
 * NOTE: h() from dom.js has no `ref` prop support (unknown props fall
 * through to setAttribute), so element references are captured by
 * constructing nodes first or from the click event target.
 */

import { h } from '/js/game/core/dom.js';
import { toast } from '/js/game/components/feedback.js';

const IMG = '/assets/img/chapters/chapter2';

const STEPS = [
  {
    id: 'water',
    src: `${IMG}/item-water.png`,
    alt: 'Clean water and wipe',
    label: 'Clean Water / Wipe',
    pill: '1. Clean',
    badge: '💧 Clean!',
    line: 'First we clean the scrape gently with clean water and a soft wipe.',
  },
  {
    id: 'cream',
    src: `${IMG}/item-cream.png`,
    alt: 'Antiseptic cream',
    label: 'Antiseptic Cream',
    pill: '2. Cream',
    badge: '🧴 Cream applied!',
    line: 'Next a little antiseptic cream keeps the germs away.',
  },
  {
    id: 'bandage',
    src: `${IMG}/item-bandage.png`,
    alt: 'Adhesive plaster',
    label: 'Adhesive Plaster',
    pill: '3. Plaster',
    badge: '🩹 Plastered!',
    line: 'Last, the plaster covers the knee like a tiny shield!',
  },
];

export function renderMission3({ onComplete } = {}) {
  let kitOpened = false;
  let stepIndex = 0;
  let healed = false;
  let done = false;

  /* ---- live elements, built up front (no `ref` needed) ------------ */

  const patient = h('img', {
    class: 'mission3-firstaid__patient',
    src: `${IMG}/char-puteri-hurt.png`,
    alt: 'Pandu Puteri with a scraped knee',
  });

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
    onclick: (event) => openKit(event.currentTarget),
  },
    h('img', { src: `${IMG}/char-scout-leader.png`, alt: 'Scout Leader ready to help' }),
    h('span', { class: 'mission3-firstaid__item-label' }, 'Scout Leader'),
    h('span', { class: 'mission3-firstaid__bubble', 'aria-hidden': 'true' },
      'Tap me to open the First-Aid Kit!')
  );

  const tray = h('div', { class: 'mission3-firstaid__tray' },
    ...STEPS.map((step, index) => itemButton(step, index))
  );

  const pills = h('div', { class: 'mission3-firstaid__pills', role: 'progressbar', 'aria-label': 'Treatment steps' },
    ...STEPS.map((step) => h('span', { class: 'mission3-firstaid__pill', dataset: { step: step.id } }, step.pill))
  );

  const statusEl = h('p', {
    class: 'mission3-firstaid__status',
    'aria-live': 'polite',
  }, 'Pandu Puteri scraped her knee! Tap the Scout Leader to open the First-Aid Kit.');

  /* ---- left column: large patient focus ---------------------------- */

  const patientCard = h('div', { class: 'mission3-firstaid__stage' },
    patient,
    h('div', { class: 'mission3-firstaid__badges', 'aria-hidden': 'true' }),
    h('div', { class: 'mission3-firstaid__victory-slot', 'aria-live': 'polite' })
  );

  /* ---- right column: compact helper + tracker + tray --------------- */

  const helperCard = h('div', { class: 'mission3-firstaid__helper' },
    h('div', { class: 'mission3-firstaid__helper-row' },
      leaderBtn,
      kitBtn
    ),
    pills,
    tray,
    statusEl
  );

  /* ---- behaviour ---------------------------------------------------- */

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function setNextHighlight() {
    [...tray.children].forEach((btn, i) => {
      btn.classList.toggle('is-next', !healed && i === stepIndex);
    });
  }

  function floatBadge(text) {
    const badgeLayer = patientCard.querySelector('.mission3-firstaid__badges');
    if (!badgeLayer) return;
    const badge = h('span', { class: 'mission3-firstaid__badge' }, text);
    badgeLayer.append(badge);
    setTimeout(() => badge.remove(), 1400);
  }

  function bouncePatient() {
    patient.classList.remove('is-bounce');
    void patient.offsetWidth; // restart the animation
    patient.classList.add('is-bounce');
  }

  function openKit(fromLeader) {
    if (kitOpened) return;
    kitOpened = true;

    kitImg.src = `${IMG}/obj-kit-open.png`;
    kitImg.alt = 'Open first-aid kit with supplies';
    kitBtn.classList.add('is-open');
    kitBtn.style.pointerEvents = 'none';
    (fromLeader ?? leaderBtn).classList.add('is-used');

    tray.classList.add('is-revealed');
    setNextHighlight();
    toast('The First-Aid Kit is open! 🧰');
    setStatus('Great! Now use the items in the right order: Clean → Cream → Plaster.');
  }

  function useItem(step, btn) {
    if (healed) return;

    if (!kitOpened) {
      toast('Open the First-Aid Kit first! Tap the Scout Leader. 🎒');
      return;
    }

    const expected = STEPS[stepIndex];
    if (step.id !== expected.id) {
      toast(`Not yet! First we need the ${expected.label}. 🤔`);
      return;
    }

    btn.classList.remove('is-next');
    btn.classList.add('is-used');
    btn.style.pointerEvents = 'none';
    stepIndex += 1;

    // light up the matching pill
    const pill = pills.querySelector(`[data-step="${step.id}"]`);
    pill?.classList.add('is-done');
    pills.querySelector('.is-current')?.classList.remove('is-current');

    // knee-care feedback
    floatBadge(step.badge);
    bouncePatient();

    if (stepIndex >= STEPS.length) {
      heal();
    } else {
      const next = STEPS[stepIndex];
      setNextHighlight();
      pills.querySelector(`[data-step="${next.id}"]`)?.classList.add('is-current');
      setStatus(`${step.line} Next: ${next.label}.`);
      toast(`Good job! ${step.line}`);
    }
  }

  function heal() {
    healed = true;
    patient.src = `${IMG}/char-puteri-healed.png`;
    patient.alt = 'Pandu Puteri with a big smile, all better';
    patient.classList.add('is-healed');
    bouncePatient();
    setNextHighlight();

    floatBadge('💖 All better!');

    const victorySlot = patientCard.querySelector('.mission3-firstaid__victory-slot');
    victorySlot?.replaceChildren(
      h('div', { class: 'mission3-firstaid__victory', role: 'status' },
        '🎉 All better! Terima kasih! 🎉'
      )
    );

    setStatus('All better! Pandu Puteri says terima kasih! 💖');

    // replay affordance on the victory card
    patientCard.querySelector('.mission3-firstaid__victory-slot')?.append(
      h('button', {
        class: 'btn btn--secondary mission3-firstaid__replay',
        onclick: () => replayMission(),
      }, 'Play Again ↻')
    );

    if (!done) {
      done = true;
      setTimeout(() => onComplete?.(), 1600);
    }
  }

  /** Replay: re-run the first-aid treatment from scratch (flags stay saved). */
  function replayMission() {
    kitOpened = false;
    stepIndex = 0;
    healed = false;
    done = false;

    // reset patient
    patient.src = `${IMG}/char-puteri-hurt.png`;
    patient.alt = 'Pandu Puteri with a scraped knee';
    patient.classList.remove('is-healed');

    // reset kit
    kitImg.src = `${IMG}/obj-kit-closed.png`;
    kitImg.alt = 'Closed first-aid kit';
    kitBtn.classList.remove('is-open');
    kitBtn.style.pointerEvents = '';
    leaderBtn.classList.remove('is-used');

    // reset tray + pills
    tray.classList.remove('is-revealed');
    [...tray.children].forEach((btn) => {
      btn.classList.remove('is-used', 'is-next');
      btn.style.pointerEvents = '';
    });
    pills.querySelectorAll('.mission3-firstaid__pill').forEach((pill) => {
      pill.classList.remove('is-done', 'is-current');
    });

    // clear victory banner
    patientCard.querySelector('.mission3-firstaid__victory-slot')?.replaceChildren();

    setStatus('Pandu Puteri scraped her knee! Tap the Scout Leader to open the First-Aid Kit.');
    toast('Another brave rescue! 🩹');
  }

  function itemButton(step, index) {
    return h('button', {
      class: 'mission3-firstaid__item',
      'aria-label': `Use ${step.label}`,
      style: { animationDelay: `${index * 0.12}s` }, // stagger tray reveal
      onclick: (event) => useItem(step, event.currentTarget),
    },
      h('img', { src: step.src, alt: step.alt }),
      h('span', { class: 'mission3-firstaid__item-label' }, step.label)
    );
  }

  return h('div', { class: 'mission chapter2-mission mission3-firstaid' },
    h('p', { class: 'mission__intro' },
      'Oh no — Pandu Puteri scraped her knee on the trail! Treat her scrape the right way.'
    ),

    h('div', { class: 'mission3-firstaid__layout' },
      patientCard,
      helperCard
    ),
  );
}
