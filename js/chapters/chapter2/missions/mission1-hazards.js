/**
 * mission1-hazards.js — Mission 1: Camp Safety Detectives
 * Tapak Perkhemahan · The Safety Scouts (Pengakap Bijak)
 *
 * Spot-and-fix Scout challenge. Four invisible hotspots sit over the
 * hazards in the messy campsite (scene-mission1-hazards.png, with
 * scene-mission2-unsafe.png as fallback). Clicking one opens a compact
 * Scout Action overlay with the "Why It's Dangerous" explanation plus
 * a hands-on mini-game — no text-only choice buttons:
 *
 *   🔥 Campfire   → Hold to Douse!       (hold bucket 1.5s to fill the bar)
 *   🪢 Tent Ropes → Tap 4× Hammer Peg!  (tap 1/4 → 4/4 with bounce)
 *   🪓 Sharp Axe  → Drag to Safety Box! (drag axe into the crate; tap
 *                                        the axe then tap the crate as
 *                                        an easy-play fallback)
 *   💧 Slippery Mud → Scrub Mud Clean!   (swipe back & forth, 100%→0%)
 *
 * Fixing all four crossfades to the tidy campsite
 * (tapak-perkhemahan-safe.png) with Pengakap & Pandu Puteri
 * celebrating, Play Again ↻ and Next Mission ▶. Single screen
 * (100vh, overflow hidden, zero scroll at 100% zoom): the shared
 * shell banner is hidden via CSS and the mission keeps a compact
 * in-stage top bar (4 hazard badges + Hazards Fixed counter).
 *
 * NOTE: h() from dom.js has no `ref` prop support (unknown props fall
 * through to setAttribute), so element references are captured by
 * constructing nodes first or from the click event target.
 */

import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { completeMission } from '/js/game/core/state.js';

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
    hot: { left: '61%', top: '47%', width: '14%', height: '22%' },
    danger: 'An unattended fire can send sparks onto dry leaves and tents, starting a dangerous forest fire!',
    action: 'Hold to Douse!',
    hint: 'Press and HOLD the water bucket until the bar is full.',
    minigame: 'hold',
  },
  {
    id: 'ropes',
    icon: '🪢',
    badge: 'Tent Ropes',
    label: 'Tangled Tent Guy-Lines & Pegs',
    hot: { left: '27%', top: '58%', width: '22%', height: '16%' },
    danger: 'Loose ropes and sharp metal pegs across walkways can trip campers and cause serious falls!',
    action: 'Hammer Peg on the Green!',
    hint: 'Strike when the marker is inside the green zone — 4 good hits secure the guy-lines.',
    minigame: 'tap',
  },
  {
    id: 'axe',
    icon: '🪓',
    badge: 'Sharp Axe',
    label: 'Sharp Axe & Scattered Logs',
    hot: { left: '58%', top: '28%', width: '10%', height: '14%' },
    danger: 'A sharp axe and loose logs left on the ground can cut feet or make someone trip!',
    action: 'Sheath & Store the Axe!',
    hint: 'Step 1: drag the leather sheath onto the axe blade. Step 2: drag the sheathed axe into the Scout Tool Crate.',
    minigame: 'drag',
  },
  {
    id: 'mud',
    icon: '💧',
    badge: 'Slippery Mud',
    label: 'Slippery Muddy Path & Loose Rocks',
    hot: { left: '38%', top: '75%', width: '24%', height: '20%' },
    danger: 'Wet mud and slippery moss on the main path can make campers slip and sprain an ankle!',
    action: 'Scrub Clean, then Rinse with Water!',
    hint: 'Scrub the mud away, then tap 3 times to rinse with clean water!',
    minigame: 'scrub',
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

/* crisp high-pitched metallic clank: hammer striking a tent peg */
function playHammerSound() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    // bright metallic ping (two detuned square partials)
    [[2400, 0.10], [3600, 0.05]].forEach(([freq, vol]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.12);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    });

    // low wooden thud underneath
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(180, now);
    thud.frequency.exponentialRampToValueAtTime(70, now + 0.1);
    thudGain.gain.setValueAtTime(0.22, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    thud.connect(thudGain).connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.14);

    setTimeout(() => ctx.close(), 400);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

/* water sizzle / hiss: filtered white-noise burst for dousing the fire */
function playWaterSizzle() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    const length = Math.floor(ctx.sampleRate * 0.7);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    // band-pass around the "sizzle" range with a crackly high-pass tail
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 4200;
    band.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    noise.connect(band).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.75);

    setTimeout(() => ctx.close(), 1000);
  } catch { /* audio is a nice-to-have; never block the mission */ }
}

export function renderMission1({ onComplete } = {}) {
  // every mount starts from a clean slate (replay-safe)
  let fixed = 0;
  let done = false;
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

  // compact in-stage top bar (replaces the big shell hero banner)
  const statusBar = h('div', { class: 'm1-detective__statusbar' },
    ...HAZARDS.map((hz) =>
      h('span', { class: 'm1-detective__badge', dataset: { hazard: hz.id } },
        h('span', { class: 'm1-detective__badge-icon', 'aria-hidden': 'true' }, hz.icon),
        hz.badge
      )
    ),
    h('span', { class: 'm1-detective__count' }, 'Hazards Fixed: ', counterText)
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

  /* ---- Scout Action overlay + mini-games ----------------------------- */

  function openHazardCard(hz, spot) {
    if (done || spot.dataset.fixed) return;
    playChime();
    activeHotspot = spot;

    const title = h('h3', { class: 'm1-detective__card-title' },
      h('span', { class: 'm1-detective__card-icon', 'aria-hidden': 'true' }, hz.icon),
      hz.label
    );
    const danger = h('p', { class: 'm1-detective__card-danger' },
      h('strong', {}, 'Why It\'s Dangerous: '),
      hz.danger
    );
    const feedback = h('p', { class: 'm1-detective__card-feedback', 'aria-live': 'polite' }, hz.hint);

    const actionArea = h('div', { class: 'm1-detective__card-actions' },
      MINIGAMES[hz.minigame](hz, () => finishFix(hz, actionArea, feedback))
    );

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
        title,
        danger,
        h('p', { class: 'm1-detective__card-question' }, hz.action),
        actionArea,
        feedback,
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
  }

  /** Mini-game succeeded: celebrate, then close and mark the hazard fixed. */
  function finishFix(hz, actionArea, feedback) {
    playChime(true);
    feedback.textContent = 'Great Scout work! Hazard fixed! ✅';
    actionArea.classList.add('is-solved');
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
    }, 700);
  }

  /* ---- the four mini-games ------------------------------------------- */

  const MINIGAMES = {
    /** 🔥 Campfire: hold the bucket to fill the bar; releasing early lets
        the embers flare back up (-15%/sec) until held through to 100%. */
    hold(hz, onSolved) {
      const FILL_MS = 1500;
      const FLARE_PER_SEC = 15; // % per second the fire regains when free
      const fill = h('div', { class: 'm1-detective__bar-fill' });
      const flame = h('span', { class: 'm1-detective__flame', 'aria-hidden': 'true' }, '🔥');
      const btn = h('button', {
        class: 'm1-detective__mg-btn',
        type: 'button',
        'aria-label': 'Hold to pour water on the campfire',
      }, h('span', { class: 'm1-detective__mg-icon', 'aria-hidden': 'true' }, '🪣'));

      let raf = 0;
      let pct = 0;
      let lastTick = 0;
      let holding = false;
      let solved = false;

      const render = () => {
        fill.style.width = `${pct}%`;
        // flame shrinks as the bar fills; flare-up mini flame grows back
        flame.style.opacity = String(0.35 + (pct / 100) * 0.65);
        flame.style.transform = `scale(${1 - (pct / 100) * 0.55})`;
      };

      const tick = (now) => {
        if (solved) return;
        const dt = Math.min(0.1, (now - lastTick) / 1000);
        lastTick = now;
        if (holding) {
          pct = Math.min(100, pct + (dt / (FILL_MS / 1000)) * 100);
        } else if (pct > 0) {
          pct = Math.max(0, pct - FLARE_PER_SEC * dt); // embers flare back up
        }
        render();
        if (pct >= 100) {
          solved = true;
          stopLoop();
          btn.classList.add('is-solved');
          playWaterSizzle();
          onSolved();
          return;
        }
        raf = requestAnimationFrame(tick);
      };

      const startLoop = () => {
        lastTick = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
      };
      const stopLoop = () => cancelAnimationFrame(raf);

      const start = (event) => {
        if (solved) return;
        event.preventDefault();
        holding = true;
        btn.classList.add('is-holding');
        startLoop();
      };
      const stop = () => {
        if (solved) return;
        holding = false;
        btn.classList.remove('is-holding');
        startLoop(); // keep looping so the flare-up decay animates
      };

      // pointer + mouse + touch fallbacks (covers all browsers)
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('mousedown', start);
      btn.addEventListener('touchstart', start, { passive: false });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'mouseup', 'mouseleave', 'touchend', 'touchcancel']) {
        btn.addEventListener(ev, stop);
      }

      return h('div', { class: 'm1-detective__mg' },
        h('div', { class: 'm1-detective__mg-row' }, btn, flame),
        h('div', { class: 'm1-detective__bar' }, fill)
      );
    },

    /** 🪢 Tent ropes: hammer the peg inside the green sweet-spot of the
        oscillating timing bar (4 good hits, with metallic clanks). */
    tap(hz, onSolved) {
      const NEEDED = 4;
      const peg = h('button', {
        class: 'm1-detective__mg-btn',
        type: 'button',
        'aria-label': 'Strike when the marker is in the green zone to hammer the tent peg',
      }, h('span', { class: 'm1-detective__mg-icon', 'aria-hidden': 'true' }, '🔨'));
      const count = h('span', { class: 'm1-detective__tap-count' }, '0 / 4');
      // peg sinks deeper into the grass with each good hit
      const pegs = h('div', { class: 'm1-detective__peg-row', 'aria-hidden': 'true' },
        ...Array.from({ length: NEEDED }, () => h('span', { class: 'm1-detective__peg' }, '📍')));

      // oscillating timing bar with a green sweet-spot in the middle
      const marker = h('span', { class: 'm1-detective__timing-marker', 'aria-hidden': 'true' });
      const timingBar = h('div', { class: 'm1-detective__timing-bar', 'aria-hidden': 'true' },
        h('span', { class: 'm1-detective__timing-sweetspot' }),
        marker
      );

      let taps = 0;
      let solved = false;
      let raf = 0;
      let t0 = performance.now();
      const SWEEP_MS = 1400; // full left→right→left sweep

      const oscillate = (now) => {
        const phase = ((now - t0) % SWEEP_MS) / SWEEP_MS; // 0..1
        // triangle wave: 0→1→0 across the sweep
        const pos = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
        marker.style.left = `${pos * 100}%`;
        raf = requestAnimationFrame(oscillate);
      };
      raf = requestAnimationFrame(oscillate);

      peg.addEventListener('click', () => {
        if (solved) return;
        const pos = parseFloat(marker.style.left) / 100;
        const inSweet = Math.abs(pos - 0.5) <= 0.12; // green centre zone

        peg.classList.remove('is-hammering', 'is-miss');
        void peg.offsetWidth;
        peg.classList.add(inSweet ? 'is-hammering' : 'is-miss');

        if (inSweet) {
          playHammerSound();
          taps += 1;
          count.textContent = `${taps} / 4`;
          const pegEls = pegs.querySelectorAll('.m1-detective__peg');
          pegEls[taps - 1]?.classList.add('is-in');
          pegs.style.setProperty('--peg-sink', `${taps * 4}px`);
          if (taps >= NEEDED) {
            solved = true;
            cancelAnimationFrame(raf);
            peg.classList.add('is-solved');
            onSolved();
          }
        }
      });

      return h('div', { class: 'm1-detective__mg' },
        timingBar,
        h('div', { class: 'm1-detective__mg-row' }, peg, count),
        pegs
      );
    },

    /** 🪓 Sharp axe, 2 steps: sheath the blade first, then store the
        sheathed axe in the wooden Scout Tool Crate. Both steps accept
        drag or tap-then-tap. */
    drag(hz, onSolved) {
      const axe = h('span', {
        class: 'm1-detective__mg-draggable',
        tabindex: '0',
        role: 'button',
        'aria-label': 'The sharp axe — drag the sheath onto me first',
      }, '🪓');
      const sheath = h('span', {
        class: 'm1-detective__mg-draggable m1-detective__mg-sheath',
        tabindex: '0',
        role: 'button',
        'aria-label': 'Leather axe sheath — drag me onto the axe blade',
      }, '🛡️');
      const crate = h('div', {
        class: 'm1-detective__mg-target',
        role: 'button',
        'aria-label': 'Scout Tool Crate — store the sheathed axe here',
      }, '🧰');

      let sheathed = false; // step 1 done
      let solved = false;

      /** Wire one draggable token to its drop target (drag or tap-tap). */
      function wireDrop(token, target, onDrop) {
        token.draggable = true;
        token.addEventListener('dragstart', (e) => e.dataTransfer?.setData('text/plain', 'token'));
        target.addEventListener('dragover', (e) => { e.preventDefault(); target.classList.add('is-over'); });
        target.addEventListener('dragleave', () => target.classList.remove('is-over'));
        target.addEventListener('drop', (e) => {
          e.preventDefault();
          target.classList.remove('is-over');
          onDrop();
        });
        // easy-play fallback: tap token → tap target
        token.addEventListener('click', () => {
          if (!token.classList.contains('is-selected')) {
            token.classList.add('is-selected');
            target.classList.add('is-awaiting');
          }
        });
        target.addEventListener('click', () => {
          if (token.classList.contains('is-selected')) onDrop();
        });
      }

      // Step 1: sheath onto the blade
      wireDrop(sheath, axe, () => {
        if (sheathed || solved) return;
        sheathed = true;
        sheath.classList.remove('is-selected');
        sheath.style.visibility = 'hidden';
        axe.classList.remove('is-selected');
        axe.classList.add('is-sheathed');
        axe.setAttribute('aria-label', 'The sheathed axe — drag me into the Scout Tool Crate');
        playChime();
      });

      // Step 2: sheathed axe into the crate
      wireDrop(axe, crate, () => {
        if (!sheathed || solved) return;
        solved = true;
        axe.classList.add('is-dropped');
        axe.setAttribute('aria-hidden', 'true');
        crate.classList.add('is-solved');
        playChime();
        onSolved();
      });

      return h('div', { class: 'm1-detective__mg' },
        h('div', { class: 'm1-detective__mg-dragzone' }, sheath, axe, h('span', { 'aria-hidden': 'true' }, '➡️'), crate)
      );
    },

    /** 💧 Mud, 2 phases on ONE blue progress bar: scrub the mud away
        (bar fills 0% → 100%), then the bar resets to 0% and 3 taps
        rinse the path with clean water (33% → 66% → 100%). */
    scrub(hz, onSolved) {
      const PATCH_W = 260; // px, matches the CSS scrub zone width
      const TOTAL_SWIPE = 6; // full left↔right passes needed
      const RINSE_TAPS = 3; // 33% → 66% → 100%

      const fill = h('div', { class: 'm1-detective__bar-fill m1-detective__bar-fill--blue' });
      const zone = h('div', {
        class: 'm1-detective__mg-scrub',
        'aria-label': 'Scrub the muddy patch clean by moving back and forth',
      }, h('span', { class: 'm1-detective__scrub-mud', 'aria-hidden': 'true' }, '💩'));

      let progress = 0; // 0 → TOTAL_SWIPE (phase 1)
      let taps = 0; // 0 → RINSE_TAPS (phase 2)
      let lastX = null;
      let scrubbing = false; // true in phase 1
      let solved = false;

      // phase 1: bar = scrubbing progress; phase 2: bar = rinse taps
      const setFill = (pct) => { fill.style.width = `${Math.min(100, Math.max(0, pct))}%`; };

      const setDirt = () => {
        const pct = Math.max(0, 100 - (progress / TOTAL_SWIPE) * 100);
        zone.style.setProperty('--scrub-clean', `${100 - pct}%`);
      };
      setDirt();
      setFill(0);

      const endPhase1 = () => {
        scrubbing = false;
        zone.classList.remove('is-scrubbing');
        zone.classList.add('is-scrubbed');
        zone.replaceChildren(h('span', { class: 'm1-detective__scrub-wet', 'aria-hidden': 'true' }, '💦'));
        zone.setAttribute('aria-label', 'Tap 3 times to rinse the path with clean water');
        setFill(0); // reset the same blue bar for the rinse phase
        playChime();
      };

      // ---- phase 1: scrub/wipe ----
      const move = (clientX) => {
        if (solved || !scrubbing) return;
        if (lastX !== null && Math.abs(clientX - lastX) > 6) {
          progress += Math.abs(clientX - lastX) / (PATCH_W / TOTAL_SWIPE);
          setDirt();
          setFill((progress / TOTAL_SWIPE) * 100);
          zone.classList.toggle('is-scrubbing', true);
        }
        lastX = clientX;
        if (progress >= TOTAL_SWIPE) endPhase1();
      };

      const pointerDown = (e) => {
        if (solved) return;
        const x = e.clientX ?? e.touches?.[0]?.clientX;
        if (x == null) return;
        e.preventDefault();
        lastX = x;
        if (scrubbing || progress < TOTAL_SWIPE) scrubbing = progress < TOTAL_SWIPE ? true : scrubbing;
        if (scrubbing) move(x);
      };
      // in phase 2 any click/tap on the patch pours clean water
      const rinseTap = () => {
        if (solved || progress < TOTAL_SWIPE) return;
        taps += 1;
        setFill((taps / RINSE_TAPS) * 100);
        // clean water splash only: droplets + ripple inside the box
        zone.append(h('span', {
          class: 'm1-detective__splash-drop',
          'aria-hidden': 'true',
          style: { left: `${20 + Math.random() * 60}%`, animationDelay: '0s' },
        }, '💧'));
        zone.append(h('span', { class: 'm1-detective__splash-ripple', 'aria-hidden': 'true',
          style: { left: `${30 + Math.random() * 40}%`, top: `${40 + Math.random() * 30}%` } }));
        playChime();
        if (taps >= RINSE_TAPS) {
          solved = true;
          zone.classList.add('is-solved');
          onSolved();
        }
      };

      zone.addEventListener('pointermove', (e) => move(e.clientX));
      zone.addEventListener('touchmove', (e) => {
        if (e.touches[0]) { e.preventDefault(); move(e.touches[0].clientX); }
      }, { passive: false });
      for (const ev of ['pointerdown', 'mousedown', 'touchstart']) {
        zone.addEventListener(ev, pointerDown, { passive: false });
      }
      zone.addEventListener('click', rinseTap);
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'mouseup', 'mouseleave', 'touchend']) {
        zone.addEventListener(ev, () => { lastX = null; zone.classList.remove('is-scrubbing'); });
      }

      return h('div', { class: 'm1-detective__mg' },
        zone,
        h('div', { class: 'm1-detective__bar' }, fill)
      );
    },
  };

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
          // seal the star/progress first, then jump straight into Mission 2
          onclick: () => {
            completeMission('chapter2', 0);
            go('mission', { chapterId: 'chapter2', missionIndex: 1 });
          },
        }, 'Next Mission ▶')
      )
    );
    stageFrame.append(celebrateRow);
  }

  /** Replay: reset everything without touching saved completion flags. */
  function replayMission() {
    fixed = 0;
    done = false;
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
