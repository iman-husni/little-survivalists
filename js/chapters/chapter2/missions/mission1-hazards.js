/**
 * mission1-hazards.js — Mission 1: Camp Safety Detectives
 * Tapak Perkhemahan · The Safety Scouts (Pengakap Bijak)
 *
 * A 4-hotspot campsite cleanup challenge. The messy camp
 * (scene-mission2-unsafe.png) fills an interactive 16:9 stage; four
 * invisible percentage-positioned hotspots sit over the hazards:
 * unattended campfire, tent guy-lines across the walkway, sharp
 * axe/logs left out, and slippery muddy puddles & wet debris. Each
 * click plays a cheerful chime, pops a green ✅ badge, bumps the
 * "X / 4 Hazards Fixed" counter and explains the safety rule in the
 * bottom bar. Fixing all four crossfades the stage to the tidy camp
 * (scene-mission2-safe.png) where Pengakap and Pandu Puteri celebrate
 * beside a Next Mission button. Tuned to fit one 100vh screen.
 *
 * NOTE: h() from dom.js has no `ref` prop support (unknown props fall
 * through to setAttribute), so element references are captured by
 * constructing nodes first or from the click event target.
 */

import { h } from '/js/game/core/dom.js';
import { toast } from '/js/game/components/feedback.js';

const IMG = '/assets/img/chapters/chapter2';
const UNSAFE_SCENE = `${IMG}/scene-mission2-unsafe.png`;
const SAFE_SCENE = `${IMG}/scene-mission2-safe.png`;

const HAZARDS = [
  {
    id: 'campfire',
    label: 'Unattended Campfire',
    hot: { left: '64%', top: '63%', width: '12%', height: '15%' },
    tip: 'Never leave a campfire burning unattended — always douse it with water or sand!',
  },
  {
    id: 'guylines',
    label: 'Tent Guy-Lines Across Walkway',
    hot: { left: '39%', top: '65%', width: '13%', height: '16%' },
    tip: 'Mark tent ropes and pegs clearly so campers don\'t trip and fall!',
  },
  {
    id: 'axe',
    label: 'Sharp Axe / Logs Left Out',
    hot: { left: '51%', top: '56%', width: '10%', height: '12%' },
    tip: 'Store sharp tools and scattered firewood safely away from play paths!',
  },
  {
    id: 'puddles',
    label: 'Slippery Muddy Puddles & Wet Debris',
    hot: { left: '48%', top: '82%', width: '14%', height: '12%' },
    tip: 'Keep walkways clear and dry to prevent slips and injuries!',
  },
];

/* cheerful two-note chime via WebAudio (no asset needed) */
function playChime() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    [[659.25, 0], [880, 0.12]].forEach(([freq, delay]) => {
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
    setTimeout(() => ctx.close(), 600);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

export function renderMission1({ onComplete } = {}) {
  // replay safety: every mount starts from a clean slate (per-module
  // locals are recreated on each render, so nothing persists)
  let fixed = 0;
  let done = false;
  let replayBtn = null;

  /* ---- live elements, built up front ------------------------------- */

  const counterText = h('strong', {}, '0 / 4');
  const counter = h('span', { class: 'm1-detective__counter' },
    'Hazards Fixed: ', counterText);

  const tipEl = h('p', {
    class: 'm1-detective__tip',
    'aria-live': 'polite',
  }, 'You are a Camp Safety Detective! Spot and fix the 4 dangers around the campsite!');

  const sceneImg = h('img', {
    class: 'm1-detective__scene-img',
    src: UNSAFE_SCENE,
    alt: 'Messy campsite with an unattended campfire, tent ropes, a sharp axe and muddy puddles',
  });

  const stageFrame = h('div', {
    class: 'm1-detective__stage',
    role: 'group',
    'aria-label': 'Messy campsite with four dangers to find and fix',
  },
    sceneImg,
    h('div', { class: 'm1-detective__safe-scene', 'aria-hidden': 'true' }),
    counter,
    ...HAZARDS.map(hotspot),
  );

  function hotspot(hz) {
    return h('button', {
      type: 'button',
      class: 'm1-detective__spot',
      style: hz.hot,
      'aria-label': `Inspect and fix: ${hz.label}`,
      title: hz.label,
      onclick: (event) => fixHazard(hz, event.currentTarget),
    });
  }

  function fixHazard(hz, spot) {
    if (spot.dataset.fixed) return;
    spot.dataset.fixed = 'true';
    spot.classList.add('is-fixed');

    playChime();
    fixed += 1;
    counterText.textContent = `${fixed} / 4`;
    tipEl.textContent = hz.tip;
    toast('Great detective work! 🔍');

    if (fixed >= 4 && !done) {
      done = true;
      setTimeout(() => celebrate(), 700);
    }
  }

  function celebrate() {
    stageFrame.classList.add('is-safe');
    tipEl.textContent = 'Case closed! The campsite is safe — a real Safety Detective job!';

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
      h('span', { class: 'm1-detective__banner' }, 'Campsite Safe!'),
      h('button', {
        class: 'btn btn--primary m1-detective__next',
        onclick: () => onComplete?.(),
      }, 'Next Mission ▶'),
      h('button', {
        class: 'btn btn--secondary m1-detective__replay',
        onclick: () => replayMission(),
      }, 'Play Again ↻')
    );
    stageFrame.append(celebrateRow);
    toast('Campsite Safe! 🏕️✨');
  }

  /** Replay: re-run this mission from scratch (completion flags stay saved). */
  function replayMission() {
    fixed = 0;
    done = false;
    replayBtn?.remove();
    replayBtn = null;
    stageFrame.classList.remove('is-safe');
    stageFrame.querySelectorAll('.m1-detective__celebrate').forEach((el) => el.remove());
    stageFrame.querySelectorAll('.m1-detective__spot').forEach((spot) => {
      delete spot.dataset.fixed;
      spot.classList.remove('is-fixed');
      spot.style.pointerEvents = '';
    });
    counterText.textContent = '0 / 4';
    tipEl.textContent = 'You are a Camp Safety Detective! Spot and fix the 4 dangers around the campsite!';
    toast('Detective round two! 🔍');
  }

  return h('div', { class: 'mission chapter2-mission m1-detective' },
    stageFrame,
    tipEl,
  );
}
