/**
 * mission2-camping.js — Mission 2: Safe Camping Adventures (reflex edition)
 * Tapak Perkhemahan · The Safety Scouts (Pengakap Bijak)
 *
 * Three sequential Scout reflex scenarios, each backed by a live 12s
 * countdown bar (time out → friendly tip + scenario reset for retry):
 *
 *   ⚡ Scenario 1 — Sudden Thunderstorm: drag (or tap-move) the Scout
 *      icon out of the tall-tree danger zone into the low-ground shelter.
 *   🐍 Scenario 2 — Snake on the Trail: HOLD "Freeze & Step Back Slowly"
 *      for 2.0s (0→100%); releasing early resets the progress.
 *   🧭 Scenario 3 — Lost on the Trail (S.T.O.P.): tap the Scout
 *      Whistle/Flashlight 3 times (1/3 → 3/3) with a synthesized Web
 *      Audio whistle blow to signal the Scout Leader while staying put.
 *
 * Each scenario shows clear English safety feedback, crossfades to its
 * safe scene, and the finale offers "Play Again ↻" + "Next Mission ▶"
 * (which seals the star and launches Mission 3). Single screen
 * (100vh, overflow hidden, zero scroll at 100% zoom): the shared shell
 * banner is hidden via CSS and the mission keeps a compact in-stage
 * top bar (3 scenario pills + Scenarios Solved counter).
 *
 * NOTE: h() from dom.js has no `ref` prop support (unknown props fall
 * through to setAttribute), so element references are captured by
 * constructing nodes first or from the click event target.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { completeMission } from '/js/game/core/state.js';

const IMG = '/assets/img/chapters/chapter2';

const SCENARIOS = [
  {
    id: 'storm',
    icon: '⚡',
    pill: 'Thunderstorm',
    title: 'Sudden Thunderstorm',
    unsafeBg: `${IMG}/mission2-stormy-trail.png`,
    safeBg: `${IMG}/m2-sit1-safe.png`,
    prompt: 'Lightning struck the tall tree! Drag the Scouts along the winding dirt trail — right, through the bottom, then up-left to the shelter.',
    minigame: 'trail',
    timeLimitS: 25, // longer countdown for the winding trail walk
    feedback: 'You led the Scouts along the winding dirt trail to the low-ground shelter — staying on the path keeps everyone clear of falling branches and away from the tall tree!',
  },
  {
    id: 'snake',
    icon: '🐍',
    pill: 'Snake',
    title: 'Snake on the Trail',
    unsafeBg: `${IMG}/m2-sit2-unsafe.png`,
    safeBg: `${IMG}/m2-sit2-safe.png`,
    prompt: 'A snake is blocking the trail! HOLD the button to freeze and step back slowly.',
    minigame: 'hold',
    feedback: 'You froze and backed away slowly — snakes only strike when startled, so calm slow steps keep everyone safe.',
  },
  {
    id: 'lost',
    icon: '🧭',
    pill: 'Lost (S.T.O.P.)',
    title: 'Lost on the Trail — S.T.O.P.',
    unsafeBg: `${IMG}/m2-sit3-unsafe.png`,
    safeBg: `${IMG}/m2-sit3-safe.png`,
    prompt: 'You are lost! Stay put and blow the Scout whistle 3 times to signal the Scout Leader.',
    minigame: 'tap',
    feedback: 'S.T.O.P. — Stop, Think, Observe, Plan. Staying put and blowing your whistle 3 times helped the Scout Leader find you fast!',
  },
];

const TIME_LIMIT_S = 12; // Scout Reflex countdown per scenario (default)
const HOLD_MS = 2000; // snake freeze-and-step-back hold duration
const WHISTLE_TAPS = 3;

const TIME_OUT_TIPS = [
  'Time\'s up, Scout — but every great scout practices! Take a breath and try again.',
  'The moment passed — a real scout stays calm and retries. You can do it!',
  'Almost! Remember your training and go again — the campsite is counting on you!',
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

/* rustling brush error sound: low filtered noise shuffle (off-trail) */
function playRustleSound() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // two quick rustle swells
      const t = i / len;
      const env = Math.max(0, Math.sin(t * Math.PI * 2)) * (1 - t);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    noise.connect(lp).connect(gain).connect(ctx.destination);
    noise.start(now);

    setTimeout(() => ctx.close(), 600);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

/* soft footstep tick: checkpoint reached along the trail */
function playFootstepSound() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.08);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
    setTimeout(() => ctx.close(), 300);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

/* low thunder rumble: filtered noise swell + deep sine roll */
function playThunderSound() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 1.4);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.min(1, t * 6) * Math.pow(1 - t, 1.6);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 180;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    noise.connect(lp).connect(gain).connect(ctx.destination);
    noise.start(now);

    // deep rolling sine underneath
    const roll = ctx.createOscillator();
    const rollGain = ctx.createGain();
    roll.type = 'sine';
    roll.frequency.setValueAtTime(55, now);
    roll.frequency.exponentialRampToValueAtTime(35, now + 1.2);
    rollGain.gain.setValueAtTime(0.25, now);
    rollGain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
    roll.connect(rollGain).connect(ctx.destination);
    roll.start(now);
    roll.stop(now + 1.35);

    setTimeout(() => ctx.close(), 1800);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

/* brief water splash: high-passed noise burst (puddle) */
function playSplashSound() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.3);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    noise.connect(hp).connect(gain).connect(ctx.destination);
    noise.start(now);
    setTimeout(() => ctx.close(), 500);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

/* synthesized Scout whistle blow: bright trilled sine burst */
function playWhistleSound() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2200, now);
    // classic pea-whistle warble
    for (let i = 0; i < 6; i++) {
      osc.frequency.setValueAtTime(2200, now + i * 0.06);
      osc.frequency.setValueAtTime(1900, now + i * 0.06 + 0.03);
    }
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.setValueAtTime(0.14, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.42);

    // breathy noise layer
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.08, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    noise.connect(bp).connect(ng).connect(ctx.destination);
    noise.start(now);

    setTimeout(() => ctx.close(), 700);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

export function renderMission2({ onComplete } = {}) {
  let sitIndex = 0;
  let solved = 0;
  let done = false;
  let timerRaf = 0;
  let deadline = 0;
  let running = false;

  /* ---- live elements, built up front ------------------------------- */

  const counterText = h('strong', {}, '0 / 3');

  // compact in-stage top bar (replaces the big shell hero banner)
  const statusBar = h('div', { class: 'm2-adv__statusbar' },
    ...SCENARIOS.map((sit) =>
      h('span', { class: 'm2-adv__pill', dataset: { scenario: sit.id } },
        h('span', { 'aria-hidden': 'true' }, sit.icon),
        sit.pill
      )
    ),
    h('span', { class: 'm2-adv__count' }, 'Scenarios Solved: ', counterText)
  );

  // 12s Scout Reflex countdown bar
  const timerFill = h('div', { class: 'm2-adv__timer-fill' });
  const timerBar = h('div', { class: 'm2-adv__timer', role: 'timer', 'aria-label': 'Scout reflex countdown' },
    timerFill
  );

  const promptEl = h('p', { class: 'm2-adv__prompt', 'aria-live': 'polite' });

  const tipEl = h('p', { class: 'm2-adv__tip', 'aria-live': 'polite' });

  const sceneImg = h('img', { class: 'm2-adv__scene-img', alt: '' });

  const safeOverlay = h('div', { class: 'm2-adv__safe-scene', 'aria-hidden': 'true' });

  const stageFrame = h('div', {
    class: 'm2-adv__stage m2-adv__stage--reflex',
    role: 'group',
    'aria-label': 'Camping reflex scenario scene',
  },
    sceneImg,
    safeOverlay,
    statusBar,
    timerBar,
  );

  /* ---- 12s reflex timer ---------------------------------------------- */

  function startTimer(seconds) {
    const limitS = seconds ?? TIME_LIMIT_S;
    cancelAnimationFrame(timerRaf);
    deadline = performance.now() + limitS * 1000;
    running = true;
    timerBar.classList.remove('is-low');
    const tick = (now) => {
      if (!running) return;
      const left = Math.max(0, deadline - now);
      const pct = (left / (limitS * 1000)) * 100;
      timerFill.style.width = `${pct}%`;
      timerBar.classList.toggle('is-low', pct < 30);
      if (left <= 0) {
        running = false;
        onTimeOut();
        return;
      }
      timerRaf = requestAnimationFrame(tick);
    };
    timerRaf = requestAnimationFrame(tick);
  }

  function stopTimer() {
    running = false;
    cancelAnimationFrame(timerRaf);
    timerFill.style.width = '100%';
    timerBar.classList.remove('is-low');
  }

  function onTimeOut() {
    playChime();
    stopStormEffects?.(); // rain/thunder must never leak past the scenario
    tipEl.textContent = TIME_OUT_TIPS[sitIndex % TIME_OUT_TIPS.length];
    promptEl.textContent = `${SCENARIOS[sitIndex].title} — try again!`;
    // friendly reset of the current scenario
    setTimeout(() => {
      if (done) return;
      mountScenario();
    }, 1400);
  }

  /* ---- scenario flow -------------------------------------------------- */

  // Storm-effect kill switch, set by the trail mini-game while the
  // Thunderstorm scenario is live. Called on timeout/switch so rain,
  // lightning flashes and the thunder interval never leak into
  // Scenario 2 (Snake) or Scenario 3 (Lost S.T.O.P.).
  let stopStormEffects = null;

  function showScenario() {
    stopTimer();
    stopStormEffects?.(); // clear any lingering storm from the previous run
    stageFrame.querySelector('.m2-adv__next-row')?.remove();
    stageFrame.classList.remove('is-safe');
    safeOverlay.classList.remove('is-visible');
    tipEl.textContent = 'Scout Reflex challenge — act before the timer runs out!';
    mountScenario();
  }

  function mountScenario() {
    const sit = SCENARIOS[sitIndex];
    promptEl.textContent = sit.prompt;
    safeOverlay.style.backgroundImage = `url('${sit.safeBg}')`;
    sceneImg.src = sit.unsafeBg;
    sceneImg.alt = sit.title;
    stageFrame.querySelectorAll('.m2-adv__minigame-layer').forEach((el) => el.remove());
    stageFrame.querySelectorAll('.m2-adv__rain').forEach((el) => el.remove());
    stopStormEffects = null;
    stageFrame.append(h('div', { class: 'm2-adv__minigame-layer' },
      MINIGAMES[sit.minigame](sit, () => solveScenario(sit))
    ));
    startTimer(sit.timeLimitS);
  }

  function solveScenario(sit) {
    if (running) stopTimer();
    stopStormEffects?.(); // Scenario 1 finished: dry the scene at once
    stopStormEffects = null;
    playChime(true);
    stageFrame.classList.add('is-safe');
    safeOverlay.classList.add('is-visible');
    promptEl.textContent = `${sit.title} — safe!`;
    tipEl.textContent = sit.feedback;

    statusBar.querySelector(`[data-scenario="${sit.id}"]`)?.classList.add('is-lit');
    solved += 1;
    counterText.textContent = `${solved} / 3`;

    const nextRow = h('div', { class: 'm2-adv__next-row m2-adv__next-row--overlay' },
      h('button', {
        class: 'btn btn--secondary',
        onclick: () => replayMission(),
      }, 'Play Again ↻'),
      h('button', {
        class: 'btn btn--primary',
        onclick: () => nextScenario(),
      }, solved >= SCENARIOS.length ? 'Next Mission ▶' : 'Next Scenario ▶')
    );
    stageFrame.append(nextRow);
  }

  function nextScenario() {
    if (solved >= SCENARIOS.length) {
      if (!done) {
        done = true;
        completeMission('chapter2', 1);
        go('mission', { chapterId: 'chapter2', missionIndex: 2 });
      }
      return;
    }
    sitIndex += 1;
    showScenario();
  }

  /** Replay: re-run all 3 scenarios from scratch (progress flags stay saved). */
  function replayMission() {
    sitIndex = 0;
    solved = 0;
    counterText.textContent = '0 / 3';
    statusBar.querySelectorAll('.m2-adv__pill').forEach((pill) => pill.classList.remove('is-lit'));
    showScenario();
  }

  /* ---- the three reflex mini-games ------------------------------------ */

  const MINIGAMES = {
    /** ⚡ Thunderstorm trail walk (cinematic): the Scout duo starts under
        the struck tree and follows a glowing dashed SVG trail hugging the
        dirt path in the artwork. Off-trail drags rustle + snap back,
        puddles splash with a warning, completed segments leave glowing
        👣 footprints, a "Shelter Distance" HUD shows progress, periodic
        lightning flashes roll low thunder, and animated rain falls.
        On completion every overlay is removed so the safe scene is clean. */
    trail(sit, onSolved) {
      // Trail waypoints in % of stage, hugging the winding dirt path in
      // mission2-stormy-trail.png (down near the fallen log, up into
      // the shelter entrance).
      const TRAIL_PATH = [
        { x: 63, y: 61 }, // start: the Scout duo under the tree
        { x: 69, y: 73 },
        { x: 61, y: 82 }, // dips down near the puddles
        { x: 48, y: 84 },
        { x: 34, y: 79 },
        { x: 25, y: 67 },
        { x: 21, y: 53 }, // shelter doorway (win)
      ];
      const TRAIL_HALF_WIDTH = 8; // % distance allowed from the polyline
      const WIN_RADIUS = 6; // % distance to the doorway to win
      const Puddles = [{ x: 45, y: 83 }, { x: 30, y: 75 }]; // on the lower dirt path
      const PUDDLE_RADIUS = 5; // % splash radius
      const FLASH_MS = 5000; // lightning interval
      const FLASH_LEN = 350;
      const START = TRAIL_PATH[0];
      const GOAL = TRAIL_PATH[TRAIL_PATH.length - 1];

      let solved = false;
      let dragging = false;
      let lastValid = { ...START };
      let reached = 0; // checkpoints turned green
      let inPuddle = false;
      let flashTimer = 0;

      // "Shelter Distance" HUD (live % as the scouts near safety)
      const hudText = h('strong', {}, '100%');
      const distHud = h('div', { class: 'm2-adv__distance-hud', 'aria-live': 'polite' },
        '🛡️ Shelter Distance: ', hudText);

      // Official Pengakap & Pandu Puteri portraits side-by-side inside
      // the circular "Drag Us!" badge (same art as the character picker)
      const scout = h('span', {
        class: 'm2-adv__scout-token m2-adv__scout-token--group',
        id: 'scout-character-group',
        role: 'button',
        tabindex: '0',
        'aria-label': 'The Scout group — drag me along the glowing dirt trail to the shelter',
        style: { left: `${START.x}%`, top: `${START.y}%` },
      },
        h('img', {
          class: 'm2-adv__scout-portrait',
          src: '/assets/img/characters/pengakap.png',
          alt: '',
          draggable: 'false',
        }),
        h('img', {
          class: 'm2-adv__scout-portrait',
          src: '/assets/img/characters/pandu-puteri.png',
          alt: '',
          draggable: 'false',
        }),
        h('span', { class: 'm2-adv__drag-ring', 'aria-hidden': 'true' }, 'Drag Us!'));

      // glowing green target zone inside the shelter doorway
      const shelterZone = h('div', {
        class: 'm2-adv__shelter-zone',
        'aria-label': 'Shelter doorway — bring the Scouts here',
        style: { left: `${GOAL.x - 5}%`, top: `${GOAL.y - 9}%`, width: '14%', height: '18%' },
      });

      // puddle zones (visual + hazard)
      const puddleEls = Puddles.map((p) => h('div', {
        class: 'm2-adv__puddle',
        'aria-hidden': 'true',
        style: { left: `${p.x}%`, top: `${p.y}%` },
      }, '💦'));

      // smooth SVG dashed trail (amber at first, emerald per checkpoint)
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'm2-adv__trail-svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      const segments = [];
      for (let i = 0; i < TRAIL_PATH.length - 1; i++) {
        const line = document.createElementNS(NS, 'line');
        line.setAttribute('x1', TRAIL_PATH[i].x);
        line.setAttribute('y1', TRAIL_PATH[i].y);
        line.setAttribute('x2', TRAIL_PATH[i + 1].x);
        line.setAttribute('y2', TRAIL_PATH[i + 1].y);
        line.setAttribute('class', 'm2-adv__trail-seg');
        svg.append(line);
        segments.push(line);
      }
      // checkpoint dots on top of the line
      const dots = TRAIL_PATH.map((p, i) => {
        const dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('cx', p.x);
        dot.setAttribute('cy', p.y);
        dot.setAttribute('r', i === 0 ? 0 : 1.6);
        dot.setAttribute('class', `m2-adv__trail-dot-svg${i === TRAIL_PATH.length - 1 ? ' is-goal' : ''}`);
        svg.append(dot);
        return dot;
      });

      /** Squared distance from point to segment (in % units). */
      function distToSegment(px, py, a, b) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const lenSq = dx * dx + dy * dy || 1;
        let t = ((px - a.x) * dx + (py - a.y) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
      }

      const onTrail = (x, y) =>
        TRAIL_PATH.some((p, i) =>
          i < TRAIL_PATH.length - 1 &&
          distToSegment(x, y, TRAIL_PATH[i], TRAIL_PATH[i + 1]) <= TRAIL_HALF_WIDTH
        );

      const moveScout = (x, y) => {
        scout.style.left = `${x}%`;
        scout.style.top = `${y}%`;
      };

      const warnOffTrail = () => {
        playRustleSound();
        scout.classList.remove('is-slipping');
        void scout.offsetWidth;
        scout.classList.add('is-slipping');
        moveScout(lastValid.x, lastValid.y); // gently slide back on-trail
      };

      let puddleLock = false; // brief slowdown while splashing

      const splash = () => {
        if (inPuddle) return;
        inPuddle = true;
        puddleLock = true; // subtle slowdown: ignore moves for a beat
        playSplashSound();
        scout.classList.remove('is-splashing');
        void scout.offsetWidth;
        scout.classList.add('is-splashing');
        promptEl.textContent = 'Slippery puddle! Steer around it!';
        setTimeout(() => { puddleLock = false; }, 260);
        setTimeout(() => { inPuddle = false; }, 700);
      };

      // total trail length (for the distance HUD)
      const totalLen = TRAIL_PATH.reduce((sum, p, i) =>
        i === 0 ? 0 : sum + Math.hypot(p.x - TRAIL_PATH[i - 1].x, p.y - TRAIL_PATH[i - 1].y), 0);

      const updateDistanceHud = (x, y) => {
        // remaining distance from the scout to the doorway, as % of the
        // straight-line start→goal span (reads naturally as "closer = lower")
        const totalSpan = Math.hypot(GOAL.x - START.x, GOAL.y - START.y);
        const remaining = Math.hypot(x - GOAL.x, y - GOAL.y);
        const pct = Math.max(0, Math.min(100, Math.round((remaining / totalSpan) * 100)));
        hudText.textContent = `${pct}%`;
        distHud.classList.toggle('is-close', pct <= 30);
      };

      // glowing 👣 footprints left behind on completed segments
      const leaveFootprints = (a, b) => {
        for (let s = 1; s <= 3; s++) {
          const step = h('span', {
            class: 'm2-adv__footprint',
            'aria-hidden': 'true',
            style: {
              left: `${a.x + ((b.x - a.x) * s) / 4}%`,
              top: `${a.y + ((b.y - a.y) * s) / 4}%`,
              animationDelay: `${s * 0.08}s`,
            },
          }, s % 2 ? '👣' : '👣');
          layer.append(step);
        }
      };

      const update = (clientX, clientY) => {
        if (solved || !dragging) return;
        if (puddleLock) return; // splash slowdown: token briefly lags
        const rect = stageFrame.getBoundingClientRect();
        const x = ((clientX - rect.left) / rect.width) * 100;
        const y = ((clientY - rect.top) / rect.height) * 100;
        if (onTrail(x, y)) {
          moveScout(x, y);
          lastValid = { x, y };
          scout.classList.remove('is-slipping');
          updateDistanceHud(x, y);
          // checkpoint progress: green up segments already passed
          const goal = TRAIL_PATH[reached + 1];
          if (goal && Math.hypot(x - goal.x, y - goal.y) <= TRAIL_HALF_WIDTH) {
            segments[reached]?.classList.add('is-done');
            dots[reached + 1]?.classList.add('is-done');
            leaveFootprints(TRAIL_PATH[reached], goal);
            reached += 1;
            playFootstepSound();
          }
          // puddle hazard
          if (Puddles.some((p) => Math.hypot(x - p.x, y - p.y) <= PUDDLE_RADIUS)) splash();
        } else {
          warnOffTrail();
        }
        // win: shelter doorway reached
        if (Math.hypot(x - GOAL.x, y - GOAL.y) <= WIN_RADIUS) {
          solved = true;
          dragging = false;
          moveScout(GOAL.x, GOAL.y);
          endStormEffects(); // stop rain + lightning/thunder for this scenario
          updateDistanceHud(GOAL.x, GOAL.y);
          hudText.textContent = '0%';
          // fade the scout "inside" the shelter, then strip every overlay
          // so the safe scene shows 100% clean
          scout.classList.add('is-sheltered');
          setTimeout(() => {
            svg.remove();
            shelterZone.remove();
            puddleEls.forEach((el) => el.remove());
            distHud.remove();
            scout.remove();
            layer.remove();
            onSolved();
          }, 900);
          playChime(true);
        }
      };

      // pointer-based drag (mouse + touch + pen)
      scout.addEventListener('pointerdown', (e) => {
        if (solved) return;
        e.preventDefault();
        dragging = true;
        scout.classList.add('is-picked');
        scout.setPointerCapture?.(e.pointerId);
        update(e.clientX, e.clientY);
      });
      scout.addEventListener('pointermove', (e) => update(e.clientX, e.clientY));
      for (const ev of ['pointerup', 'pointercancel']) {
        scout.addEventListener(ev, () => {
          dragging = false;
          scout.classList.remove('is-picked');
        });
      }
      // touch fallback
      scout.addEventListener('touchmove', (e) => {
        if (e.touches[0]) { e.preventDefault(); update(e.touches[0].clientX, e.touches[0].clientY); }
      }, { passive: false });

      // periodic lightning flash + low thunder (storm atmosphere).
      // Scoped strictly to this Thunderstorm scenario: `endStormEffects`
      // (also wired below for timeout/switch paths) clears the interval,
      // kills any pending flash, and removes the rain overlay element so
      // Scenarios 2 & 3 run on a completely clear, dry scene.
      const rainEl = h('div', { class: 'm2-adv__rain', 'aria-hidden': 'true' });
      let flashTimeout = 0;

      const flash = () => {
        stageFrame.classList.add('is-flash');
        playThunderSound();
        flashTimeout = setTimeout(() => stageFrame.classList.remove('is-flash'), FLASH_LEN);
      };

      function endStormEffects() {
        clearInterval(flashTimer);
        clearTimeout(flashTimeout);
        stageFrame.classList.remove('is-flash');
        rainEl.remove(); // strip the rain overlay immediately
      }

      flashTimer = setInterval(flash, FLASH_MS);
      stageFrame.append(rainEl);
      // expose the kill switch so the mission shell can stop the storm on
      // scenario end, timeout, or switch to Scenarios 2/3
      stopStormEffects = endStormEffects;

      // wrapper layer: removed wholesale on completion so nothing lingers
      const layer = h('div', { class: 'm2-adv__reflex' },
        svg,
        shelterZone,
        ...puddleEls,
        distHud,
        scout
      );
      return layer;
    },

    /** 🐍 Snake: HOLD to freeze & step back for 2s; early release resets. */
    hold(sit, onSolved) {
      const fill = h('div', { class: 'm2-adv__hold-fill' });
      const btn = h('button', {
        class: 'm2-adv__hold-btn',
        type: 'button',
        'aria-label': 'Hold to freeze and step back slowly',
      }, '🥶 Freeze & Step Back Slowly');

      let raf = 0;
      let pct = 0;
      let lastTick = 0;
      let holding = false;
      let solved = false;

      const tick = (now) => {
        if (solved) return;
        const dt = Math.min(0.1, (now - lastTick) / 1000);
        lastTick = now;
        pct = holding ? Math.min(100, pct + (dt / (HOLD_MS / 1000)) * 100) : 0; // release = reset
        fill.style.width = `${pct}%`;
        if (pct >= 100) {
          solved = true;
          cancelAnimationFrame(raf);
          btn.classList.add('is-solved');
          playChime();
          onSolved();
          return;
        }
        raf = requestAnimationFrame(tick);
      };

      const start = (event) => {
        if (solved) return;
        event.preventDefault();
        holding = true;
        btn.classList.add('is-holding');
        lastTick = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
      };
      const stop = () => {
        if (solved) return;
        holding = false;
        btn.classList.remove('is-holding');
        pct = 0; // released early: progress resets
        fill.style.width = '0%';
        cancelAnimationFrame(raf);
      };

      btn.addEventListener('pointerdown', start);
      btn.addEventListener('mousedown', start);
      btn.addEventListener('touchstart', start, { passive: false });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'mouseup', 'mouseleave', 'touchend', 'touchcancel']) {
        btn.addEventListener(ev, stop);
      }

      return h('div', { class: 'm2-adv__reflex m2-adv__reflex--center' },
        btn,
        h('div', { class: 'm2-adv__bar' }, fill)
      );
    },

    /** 🧭 S.T.O.P.: tap the whistle 3 times with a synthesized blow. */
    tap(sit, onSolved) {
      const btn = h('button', {
        class: 'm2-adv__hold-btn m2-adv__whistle-btn',
        type: 'button',
        'aria-label': 'Blow the Scout whistle to signal the leader',
      }, '📯 Blow Scout Whistle');
      const count = h('span', { class: 'm2-adv__tap-count' }, '0 / 3');

      let taps = 0;
      let solved = false;
      btn.addEventListener('click', () => {
        if (solved) return;
        taps += 1;
        playWhistleSound();
        count.textContent = `${taps} / 3`;
        btn.classList.remove('is-blowing');
        void btn.offsetWidth;
        btn.classList.add('is-blowing');
        if (taps >= WHISTLE_TAPS) {
          solved = true;
          btn.classList.add('is-solved');
          onSolved();
        }
      });

      return h('div', { class: 'm2-adv__reflex m2-adv__reflex--center' },
        h('div', { class: 'm2-adv__mg-row' }, btn, count)
      );
    },
  };

  /* ---- assembly -------------------------------------------------------- */

  showScenario();

  return h('div', { class: 'mission chapter2-mission m2-adv m2-adv--reflex' },
    stageFrame,
    promptEl,
    tipEl,
  );
}
