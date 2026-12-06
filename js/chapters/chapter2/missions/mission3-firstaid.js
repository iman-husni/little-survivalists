/**
 * mission3-firstaid.js — Mission 3: Emergency Aid & Gear Check
 * Tapak Perkhemahan · The Safety Scouts (Pengakap Bijak)
 *
 * Single-screen (100vh, overflow hidden, zero scroll) three-task
 * safety mission, in the same compact shell as Missions 1 & 2:
 *
 *   💧 Task 1 — Scraped Knee First Aid: use Clean Water, Antiseptic
 *      Cream and the Plaster on Pandu Puteri's scraped knee in order
 *      (drag or tap), with traps to avoid.
 *   🔥 Task 2 — Cold-Out Ashes Check: press & HOLD "Stir & Splash"
 *      until the campfire temperature gauge drops from 85°C to 20°C,
 *      with a synthesized cooling-hiss sound.
 *   🪢 Task 3 — Secure Loose Gear & Lashings Check: on the packed-up
 *      campsite, tap the 3 highlighted lashing knots on the tripod
 *      stand and gear rack to secure them (red → green) with a crisp
 *      synthesized rope-tightening sound.
 *
 * Finishing all three awards the final Mission 3 star and shows the
 * "Chapter 2 Complete — Master Safety Scout!" summary badge with
 * "Play Again ↻" and "Back to Chapter Map 🗺️". Sounds are synthesized
 * via the Web Audio API (no assets needed).
 *
 * NOTE: h() from dom.js has no `ref` prop support (unknown props fall
 * through to setAttribute), so element references are captured by
 * constructing nodes first or from the click event target.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { completeMission, completeChapter } from '/js/game/core/state.js';

const IMG = '/assets/img/chapters/chapter2';

/* ---- shared synthesized sounds ------------------------------------- */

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

/* cooling hiss: rising filtered white-noise (steam off hot ashes) */
function playHissSound() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      data[i] = (Math.random() * 2 - 1) * (0.4 + 0.6 * t) * (1 - t * 0.5);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3000, now);
    bp.frequency.exponentialRampToValueAtTime(6500, now + 0.45);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    noise.connect(bp).connect(gain).connect(ctx.destination);
    noise.start(now);
    setTimeout(() => ctx.close(), 700);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

/* crisp rope-tightening creak: fast rising creak + snap */
function playRopeSound() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    // creak: sawtooth rising with a wobble
    const creak = ctx.createOscillator();
    const creakGain = ctx.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(90, now);
    creak.frequency.exponentialRampToValueAtTime(260, now + 0.22);
    creakGain.gain.setValueAtTime(0.12, now);
    creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    creak.connect(creakGain).connect(ctx.destination);
    creak.start(now);
    creak.stop(now + 0.26);

    // tight snap at the end
    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(880, now + 0.2);
    snapGain.gain.setValueAtTime(0.0001, now);
    snapGain.gain.setValueAtTime(0.16, now + 0.2);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    snap.connect(snapGain).connect(ctx.destination);
    snap.start(now);
    snap.stop(now + 0.34);

    setTimeout(() => ctx.close(), 600);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

/* ---- first-aid step definitions (Task 1) ---------------------------- */

const STEPS = [
  {
    id: 'water',
    src: `${IMG}/item-water.png`,
    alt: 'Clean water',
    label: 'Clean Water',
    tip: 'Rinsing with clean water washes away dirt and germs before treating the scrape.',
  },
  {
    id: 'cream',
    src: `${IMG}/item-cream.png`,
    alt: 'Antiseptic cream',
    label: 'Antiseptic Cream',
    tip: 'Antiseptic cream prevents infection and helps the skin heal faster.',
  },
  {
    id: 'bandage',
    src: `${IMG}/item-bandage.png`,
    alt: 'Sterile bandage',
    label: 'Plaster',
    tip: 'Covering the scrape with a clean plaster keeps dirt out while hiking.',
  },
];

const TRAPS = [
  {
    id: 'candle',
    src: `${IMG}/obj-candle.png`,
    alt: 'Wax candle',
    label: 'Wax Candle',
    trapReason: 'Never put hot wax near a wound! Always rinse a scrape with clean water first.',
  },
  {
    id: 'knife',
    src: `${IMG}/obj-knife.png`,
    alt: 'Pocket knife',
    label: 'Pocket Knife',
    trapReason: 'Unsafe! Sharp tools do not belong on a wound. Only use clean first-aid items.',
  },
];

const ORDER_HINT = 'Almost! Check the 1 → 2 → 3 order first (clean before cream, cream before plaster).';

/* ---- task 3: lashing knots on the packed-up camp structures ---------- */

const KNOTS = [
  { id: 'tripod-top', label: 'Tripod Sheer Lashing', x: 23, y: 24 },
  { id: 'rack-top', label: 'Rack Square Lashing', x: 82, y: 39 },
  { id: 'rack-base', label: 'Ground Anchor Knot', x: 82, y: 63 },
];

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Preload the completion badge on mission init so it renders
// instantaneously with zero decode delay when Task 3 finishes.
const BADGE_SRC = '/assets/img/badges/chapter2-badge.png';
const badgePreload = new Image();
badgePreload.src = BADGE_SRC;

export function renderMission3({ onComplete } = {}) {
  // replay-safe state
  let activeTask = 0; // 0 = First Aid, 1 = Cold Ashes, 2 = Secure Gear
  let tasksDone = 0;
  let done = false;

  // task-1 state
  let kitOpened = false;
  let stepIndex = 0;
  let selected = null;

  // task-2 state
  let temp = 85;
  let cooling = false;

  // task-3 state
  let knotsTied = 0;

  /* ---- shared chrome --------------------------------------------------- */

  const counterText = h('strong', {}, '0 / 3');
  const statusBar = h('div', { class: 'm3-task__statusbar' },
    h('span', { class: 'm3-task__pill', dataset: { task: 'aid' } }, '1. First Aid'),
    h('span', { class: 'm3-task__pill', dataset: { task: 'ashes' } }, '2. Cold Ashes'),
    h('span', { class: 'm3-task__pill', dataset: { task: 'gear' } }, '3. Secure Gear'),
    h('span', { class: 'm3-task__count' }, 'Tasks Done: ', counterText)
  );

  const tipEl = h('p', { class: 'm3-task__tip', 'aria-live': 'polite' },
    'Three last Scout checks before we leave! Lead the way, Safety Scout.');

  const taskArea = h('div', { class: 'm3-task__area' });

  const stageFrame = h('div', {
    class: 'm3-task__stage',
    role: 'group',
    'aria-label': 'Emergency aid and gear check tasks',
  },
    statusBar,
    taskArea
  );

  /* ---- task switching --------------------------------------------------- */

  function lightPill(taskId) {
    statusBar.querySelector(`[data-task="${taskId}"]`)?.classList.add('is-lit');
  }

  function nextTask() {
    tasksDone += 1;
    counterText.textContent = `${tasksDone} / 3`;
    activeTask += 1;
    taskArea.replaceChildren();
    mountTask();
  }

  function finishChapter() {
    if (done) return;
    done = true;
    counterText.textContent = '3 / 3'; // all tasks are complete now
    completeMission('chapter2', 2);
    completeChapter('chapter2');
    playChime(true);
    // strip every Task 2 steam/water particle and lingering overlay in one
    // sweep so only the clean completion card remains
    stageFrame.querySelectorAll(
      '.m3-task__splash-drop, .m3-task__splash-ripple, .m3-task__splash-steam, .m3-task__splash-layer, .m3-task__rain'
    ).forEach((el) => el.remove());
    taskArea.replaceChildren(
      h('div', { class: 'm3-task__complete' },
        h('img', {
          class: 'm3-task__complete-badge',
          src: BADGE_SRC, // preloaded at mission init — zero decode delay
          alt: 'Safety Scout Badge',
        }),
        h('h2', { class: 'm3-task__complete-title' }, 'Chapter 2 Complete — Master Safety Scout!'),
        h('p', { class: 'm3-task__complete-text' },
          'You treated a scraped knee, cooled out the campfire ashes, and secured every lashing. Tapak Perkhemahan is fully safe — congratulations, Master Safety Scout! 🏅'),
        h('div', { class: 'm3-task__complete-actions' },
          h('button', {
            class: 'btn btn--secondary',
            onclick: () => replayMission(),
          }, 'Play Again ↻'),
          h('button', {
            class: 'btn btn--primary',
            onclick: () => go('chapter-intro', { chapterId: 'chapter2' }),
          }, 'Back to Chapter Map 🗺️')
        )
      )
    );
  }

  function mountTask() {
    if (activeTask === 0) mountFirstAid();
    else if (activeTask === 1) mountColdAshes();
    else mountSecureGear();
  }

  /* ---- Task 1: 💧 Scraped Knee First Aid -------------------------------- */

  function mountFirstAid() {
    kitOpened = false;
    stepIndex = 0;
    selected = null;

    // Full-bleed scene: the original trail illustration of Pandu Puteri
    // sitting on the trail holding her scraped knee. The healed version
    // crossfades in on completion.
    const patient = h('div', {
      class: 'm3-task__patient',
      role: 'img',
      'aria-label': 'Pandu Puteri with a scraped knee on the trail',
    });

    const dropZone = h('div', {
      class: 'm3-task__dropzone m3-task__dropzone--knee',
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
        if (item) useItem(item);
      },
    });

    const tray = h('div', { class: 'm3-task__tray' });
    const pills = h('div', { class: 'm3-task__step-pills' },
      ...STEPS.map((step) => h('span', { class: 'm3-task__step-pill', dataset: { step: step.id } },
        `${STEPS.indexOf(step) + 1}. ${step.label}`))
    );

    function openKit() {
      if (kitOpened) return;
      kitOpened = true;
      playChime();
      tray.classList.add('is-revealed');
      const items = shuffle([...STEPS, ...TRAPS]);
      tray._order = items.map((it) => (STEPS.includes(it) ? STEPS.indexOf(it) : -1));
      tray.replaceChildren(...items.map((it) => itemButton(it)));
      setNextHighlight();
      tipEl.textContent = 'The kit is open! Use the items in order: Clean → Cream → Plaster. Watch out for unsafe items!';
    }

    function itemButton(item) {
      return h('button', {
        type: 'button',
        class: 'm3-task__item',
        'aria-label': `Use ${item.label}`,
        title: item.label,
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
        h('span', { class: 'm3-task__item-label' }, item.label)
      );
    }

    function setNextHighlight() {
      const order = tray._order ?? [];
      [...tray.children].forEach((btn) => {
        btn.classList.toggle('is-next', order[stepIndex] !== -1 && order.indexOf(order[stepIndex]) === [...tray.children].indexOf(btn));
      });
    }

    function useSelected() {
      if (!selected) {
        tipEl.textContent = kitOpened
          ? 'Now tap an item in the kit, or drag one onto the knee!'
          : 'Tap the First-Aid Kit to open it first!';
        return;
      }
      useItem(selected, tray.querySelector(`[data-item="${selected.id}"]`));
    }

    function useItem(item, btn) {
      if (stepIndex >= STEPS.length) return;
      if (!kitOpened) {
        tipEl.textContent = 'Open the First-Aid Kit first! Tap the kit box. 🎒';
        return;
      }
      if (item.trapReason) {
        btn?.classList.remove('is-trap');
        void btn?.offsetWidth;
        btn?.classList.add('is-trap');
        tipEl.textContent = item.trapReason;
        return;
      }
      const expected = STEPS[stepIndex];
      if (item.id !== expected.id) {
        tipEl.textContent = ORDER_HINT;
        return;
      }
      btn?.classList.add('is-used');
      if (btn) btn.style.pointerEvents = 'none';
      stepIndex += 1;
      playChime();
      pills.querySelector(`[data-step="${item.id}"]`)?.classList.add('is-done');

      if (stepIndex >= STEPS.length) {
        patient.classList.add('is-healed');
        patient.classList.add('is-bounce');
        dropZone.classList.add('is-done');
        tipEl.textContent = 'All better! Pandu Puteri says terima kasih! 💖 Task 1 complete.';
        lightPill('aid');
        nextBtn.classList.add('is-visible'); // only now may they advance
        setTimeout(nextTask, 1500);
      } else {
        const next = STEPS[stepIndex];
        tipEl.textContent = `${item.label} done! ${item.tip} Next: ${next.label}.`;
        setNextHighlight();
      }
    }

    // hidden until Task 1 is actually completed
    const nextBtn = h('button', {
      class: 'btn btn--primary m3-task__next m3-task__next--hidden',
      onclick: () => {
        if (stepIndex >= STEPS.length) nextTask();
        else tipEl.textContent = 'Finish treating the scrape first!';
      },
    }, 'Next Task ▶');

    taskArea.replaceChildren(
      h('div', { class: 'm3-task__task m3-task__task--aid' },
        // full-bleed scene: Pandu Puteri sitting on the trail holding her knee
        h('div', { class: 'm3-task__scene m3-task__scene--aid' },
          patient,
          dropZone,
          // compact sleek kit dock on the right of the artwork
          h('div', { class: 'm3-task__kit-dock' },
            h('button', {
              class: 'm3-task__kit-btn',
              type: 'button',
              'aria-label': 'Tap the First-Aid Kit to open it',
              onclick: () => openKit(),
            },
              h('img', { src: `${IMG}/obj-kit-closed.png`, alt: 'Closed first-aid kit' }),
              'Open Kit'),
            pills,
            tray
          )
        ),
        nextBtn
      )
    );
    tipEl.textContent = '💧 Task 1: Pandu Puteri scraped her knee! Tap the First-Aid Kit, then use the items in order.';
  }

  /* ---- Task 2: 🔥 Cold-Out Ashes Check ----------------------------------- */

  function mountColdAshes() {
    temp = 85;
    cooling = false;

    // full-stage smoldering firepit scene, controls docked along the bottom
    const scene = h('div', { class: 'm3-task__scene m3-task__scene--ashes' });

    const gaugeFill = h('div', { class: 'm3-task__gauge-fill' });
    const gaugeText = h('span', { class: 'm3-task__gauge-text' }, '85°C');
    const gauge = h('div', { class: 'm3-task__gauge' },
      h('span', { class: 'm3-task__gauge-label' }, 'Ash Temperature'),
      h('div', { class: 'm3-task__gauge-track' },
        h('div', { class: 'm3-task__gauge-track-inner' }, gaugeFill)
      ),
      gaugeText
    );

    const steam = h('div', { class: 'm3-task__steam', 'aria-hidden': 'true' });

    const stick = h('button', {
      class: 'm3-task__hold-btn',
      type: 'button',
      'aria-label': 'Hold to stir and splash water on the campfire ashes',
    }, '🥄 Stir & Splash');

    // semi-transparent dark backdrop dock: gauge + hint + button stay
    // readable without covering the smoldering firepit in the centre
    const dock = h('div', { class: 'm3-task__ashes-dock' },
      gauge,
      steam,
      stick
    );

    let raf = 0;
    let lastTick = 0;

    // animated water splash droplets + rising steam puffs over the firepit
    const FIREPIT = { left: '50%', top: '48%' };
    const effects = h('div', {
      class: 'm3-task__splash-layer',
      'aria-hidden': 'true',
      style: { left: FIREPIT.left, top: FIREPIT.top },
    });

    function burst() {
      // water droplets
      for (let i = 0; i < 3; i++) {
        const drop = h('span', {
          class: 'm3-task__splash-drop',
          style: {
            left: `${(Math.random() - 0.5) * 90}px`,
            animationDelay: `${i * 0.05}s`,
          },
        }, '💧');
        effects.append(drop);
        setTimeout(() => drop.remove(), 900);
      }
      // expanding ripple ring
      const ripple = h('span', { class: 'm3-task__splash-ripple' });
      effects.append(ripple);
      setTimeout(() => ripple.remove(), 800);
      // rising steam puff
      const puff = h('span', {
        class: 'm3-task__splash-steam',
        style: { left: `${(Math.random() - 0.5) * 60}px` },
      });
      effects.append(puff);
      setTimeout(() => puff.remove(), 1300);
    }

    const render = () => {
      const pct = ((temp - 20) / (85 - 20)) * 100;
      gaugeFill.style.width = `${pct}%`;
      gaugeText.textContent = `${Math.round(temp)}°C`;
      gauge.classList.toggle('is-cool', temp <= 20);
      // wet dark-ash overlay dims the glowing embers proportionally
      scene.style.setProperty('--ash-wet', `${Math.round(((85 - temp) / 65) * 100)}%`);
      scene.classList.toggle('is-cooled', temp <= 20);
    };

    const tick = (now) => {
      if (!cooling) return;
      const dt = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;
      temp = Math.max(20, temp - 22 * dt); // ~3s of holding
      if (Math.random() < dt * 6) playHissSound(); // crackly hisses while cooling
      if (Math.random() < dt * 14) burst(); // splashes + steam while stirring
      render();
      if (temp <= 20) {
        cooling = false;
        cancelAnimationFrame(raf);
        playChime(true);
        tipEl.textContent = 'Cold to Touch ✓ — the ashes are 20°C, safe to leave. 🔥✅ Task 2 complete.';
        lightPill('ashes');
        stick.classList.add('is-solved');
        stick.style.pointerEvents = 'none';
        scene.style.setProperty('--ash-wet', '100%');
        setTimeout(nextTask, 1600);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const start = (event) => {
      if (temp <= 20) return;
      event.preventDefault();
      cooling = true;
      stick.classList.add('is-holding');
      lastTick = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cooling = false;
      stick.classList.remove('is-holding');
      cancelAnimationFrame(raf);
    };

    stick.addEventListener('pointerdown', start);
    stick.addEventListener('mousedown', start);
    stick.addEventListener('touchstart', start, { passive: false });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'mouseup', 'mouseleave', 'touchend', 'touchcancel']) {
      stick.addEventListener(ev, stop);
    }

    render();

    taskArea.replaceChildren(
      h('div', { class: 'm3-task__task m3-task__task--ashes' },
        scene,
        effects,
        dock
      )
    );
    tipEl.textContent = '🔥 Task 2: The campfire is out but the ashes are 85°C! HOLD "Stir & Splash" until the gauge reads 20°C.';
  }

  /* ---- Task 3: 🪢 Secure Loose Gear & Lashings Check --------------------- */

  function mountSecureGear() {
    knotsTied = 0;

    // full-stage packed-up campsite artwork; pulsing rings sit over the
    // actual rope lashing joints on the tripod and gear rack
    const scene = h('div', { class: 'm3-task__scene m3-task__scene--gear' });

    const knots = KNOTS.map((knot) => {
      const el = h('button', {
        type: 'button',
        class: 'm3-task__knot',
        style: { left: `${knot.x}%`, top: `${knot.y}%` },
        'aria-label': `Tighten the ${knot.label}`,
        title: knot.label,
        onclick: (event) => tieKnot(knot, event.currentTarget),
      }, '🪢');
      return el;
    });

    function tieKnot(knot, el) {
      if (el.classList.contains('is-tied')) return;
      el.classList.add('is-tied');
      playRopeSound();
      knotsTied += 1;
      tipEl.textContent = `${knot.label} tightened! ${knotsTied} of 3 lashings secure.`;
      if (knotsTied >= KNOTS.length) {
        playChime(true);
        lightPill('gear');
        tipEl.textContent = 'Every lashing is tight and the gear is secure — the campsite is packed up safely! 🪢✅';
        // crisp 350ms beat, then the preloaded badge pops straight in
        setTimeout(finishChapter, 350);
      }
    }

    taskArea.replaceChildren(
      h('div', { class: 'm3-task__task m3-task__task--gear' },
        scene,
        ...knots
      )
    );
    tipEl.textContent = '🪢 Task 3: Tents are packed! Tap the 3 red-highlighted lashing knots on the tripod stand and gear rack to secure them.';
  }

  /** Replay: everything from scratch (saved completion flags untouched). */
  function replayMission() {
    tasksDone = 0;
    activeTask = 0;
    done = false;
    counterText.textContent = '0 / 3';
    statusBar.querySelectorAll('.m3-task__pill').forEach((pill) => pill.classList.remove('is-lit'));
    taskArea.replaceChildren();
    mountTask();
    tipEl.textContent = 'Round two, Safety Scout! Three checks to master.';
  }

  /* ---- assembly ----------------------------------------------------------- */

  mountTask();

  return h('div', { class: 'mission chapter2-mission m3-task' },
    stageFrame,
    tipEl,
  );
}
