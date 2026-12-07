/**
 * mission3-prepare-meal.js — Chapter 4, Mission 3: Prepare the Camping Meal
 *
 * Fish caught, basket full — time to cook! Momo guides two activities:
 *
 *   1. Story beat  — we're ready to cook the camping meal.
 *   2. Grill fish  — timing bar: tap when the sizzle marker is in the
 *                    golden zone; early = raw, late = burnt, in the zone
 *                    = perfectly grilled.
 *   3. Sandwich    — bread, lettuce, chopped tomato, chopped cucumber,
 *                    chopped egg, bread — stacked layer by layer.
 *   4. Final meal  — grilled fish + sandwich together, then the chapter
 *                    finale: completeMission + completeChapter seal the
 *                    star and the Camping Kitchen badge, with "Play
 *                    Again ↻" / "Back to Chapter Map 🗺️" (the same finale
 *                    pattern as chapter 2's mission 3).
 *
 * Same shell as Missions 1 & 2: inline styles over shared tokens, shared
 * btn / mission-path pebble classes, retry + continue buttons on success.
 */

import { h, clear } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { completeMission, completeChapter } from '/js/game/core/state.js';
import { emit, Topics } from '/js/game/core/events.js';
import { toast, confetti } from '/js/game/components/feedback.js';
import { SFX } from '/js/game/sfx.js';
import { ensureC4MissionLayout } from './c4-mission-layout.js';

/* The Camping Kitchen merit badge shown on the chapter finale (matches
   the badge artwork used by the shared completion screen). */
const CHAPTER4_BADGE_SRC = '/assets/img/badges/module-camping-kitchen.png';

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

/* The fish artwork: raw when it goes on the grill, grilled when the child
   taps at the perfect moment. */
const FISH_IMAGES = {
  raw: '/assets/img/fish_raw.png',
  grilled: '/assets/img/fish_grilled.png',
};

const SANDWICH_STEPS = [
  { icon: '🍞', label: 'Bread',             img: null, stepImg: '/assets/img/sandwich/step1.png', lesson: 'Wholemeal bread gives us energy for adventures.' },
  { icon: '🥬', label: 'Lettuce',           img: '/assets/img/lettuce.png', stepImg: '/assets/img/sandwich/step2.png', lesson: 'Crispy lettuce adds vitamins and a yummy crunch.' },
  { icon: '🍅', label: 'Chopped tomato',    img: '/assets/img/tomato_chopped.png', stepImg: '/assets/img/sandwich/step3.png', lesson: 'Juicy tomato slices keep our skin happy.' },
  { icon: '🥒', label: 'Chopped cucumber',  img: '/assets/img/cucumber_chopped.png', stepImg: '/assets/img/sandwich/step4.png', lesson: 'Cool cucumber makes the sandwich extra crunchy.' },
  { icon: '🥚', label: 'Chopped egg',       img: '/assets/img/egg_chopped.png', stepImg: '/assets/img/sandwich/step5.png', lesson: 'Chopped egg helps our muscles grow strong.' },
  { icon: '🍞', label: 'Bread',             img: null, stepImg: '/assets/img/sandwich/step6.png', lesson: 'A bread lid on top keeps everything snug.' },
];

const GRILL_RULES = {
  SWEEP_MS: 2600,          // one full left→right sweep of the marker
  ZONE_WIDTH: 0.28,        // golden zone covers 28% of the bar (easy for age 5+)
  ZONE_START: 0.62,        // zone sits in the "perfectly grilled" range
  RAW_BEFORE: 0.62,        // tap before the zone = raw, late = burnt
};

/* ================================================================== */
/* Mission module                                                      */
/* ================================================================== */

/**
 * Render Mission 3.
 * @param {Object} opts
 * @param {string} opts.chapterId
 * @param {number} opts.missionIndex 0-based
 * @param {() => void} opts.onComplete called when the mission finishes
 */
export function prepareMealMission({ chapterId, missionIndex, onComplete }) {
  ensureC4MissionLayout();

  // chapter completion is sealed once, on the first victory screen —
  // replays never re-award (completeMission/completeChapter no-op anyway,
  // but this also guards the celebration copy between replays)
  let chapterDone = false;

  const root = h('section', {
    class: 'mission-shell__placeholder c4-mission',
    style: { gap: '0' },
    'aria-label': 'Prepare the Camping Meal',
  });

  root.append(storyScreen());
  return root;

  /* ---------------- 1. story ---------------- */

  function storyScreen() {
    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Time to cook!'),
      h('p', { style: styles.storyBody },
        'Momo rubs his tummy: "Ooh-ooh! We have our fish and a basket full ' +
        'of healthy foods. Now the best part — cooking our camping meal!"'
      ),
      h('p', { style: styles.storyBody },
        '"The grown-up has the fire ready — let\'s grill our fish, and we\'ll ' +
        'make a yummy sandwich too!" 🔥'
      ),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => {
          SFX.playPop();
          emit(Topics.MissionStarted, { chapterId, missionIndex });
          swap(grillScreen());
        },
      }, 'Let\'s cook! 🔥')
    );
  }

  /* ---------------- 2. grill the fish (timing bar minigame) ---------------- */

  function grillScreen() {
    /* Tap when the sizzle marker is inside the golden zone to take the
       fish off the grill at the perfect moment. Tap too early → the fish
       is still raw; too late (past the zone) → burnt. Gentle retries. */

    const fish = h('div', {
      style: styles.grillFish,
      role: 'img',
      'aria-label': 'Raw fish on the grill',
    });
    fish.style.backgroundImage = `url("${FISH_IMAGES.raw}")`;

    /* The MARKER always starts at the far LEFT of the bar and sweeps
       right. What gets randomized is the GOLDEN ZONE's position — drawn
       fresh on each grill attempt within the LATTER HALF of the bar
       (never early), capped so the full zone width stays on the bar. */
    const zoneStart = 0.5 + Math.random() * (0.9 - GRILL_RULES.ZONE_WIDTH - 0.5);

    // the timing bar: golden target zone + a marker sweeping left→right
    const zone = h('div', {
      style: { ...styles.grillZone, left: `${zoneStart * 100}%` },
      'aria-hidden': 'true',
    }, '🐟');
    const marker = h('div', { style: styles.grillMarker, 'aria-hidden': 'true' });
    const bar = h('div', {
      style: styles.grillTrack,
      role: 'slider',
      'aria-label': 'Grill timing bar — tap when the sizzle marker is inside the golden zone',
      'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0',
    }, zone, marker);

    const state = h('p', { style: styles.grillState }, 'Sizzle sizzle… tap when the marker is in the 🐟 zone!');

    let pos = 0;         // marker starts at the far left, sweeps right
    let phase = 'count'; // count -> cook -> done (count = pre-start cue)
    let raf = null;
    let last = performance.now();

    /* ---- pre-start countdown: a big 3-2-1 cue over the grill so the
       child is watching the bar before the marker starts moving. Taps
       during the countdown are ignored (the marker has not started). */
    const countdown = h('div', {
      style: styles.grillCountdown,
      role: 'timer',
      'aria-label': 'Get ready, the fish is about to sizzle',
    }, '3');
    countdown.style.pointerEvents = 'none';

    function grillSceneReady() {
      let n = 3;
      state.textContent = 'Get ready… watch the bar! 👀';
      SFX.playPop();
      countdown.classList.add('is-count-pop');
      const tick = setInterval(() => {
        n -= 1;
        if (n <= 0) {
          clearInterval(tick);
          countdown.remove();
          startCooking();
          return;
        }
        // restart the pop animation for each new number
        countdown.classList.remove('is-count-pop');
        void countdown.offsetWidth;
        countdown.textContent = String(n);
        countdown.classList.add('is-count-pop');
        SFX.playPop();
      }, 800);
    }

    function startCooking() {
      if (phase !== 'count') return;
      phase = 'cook';
      state.textContent = 'Sizzle sizzle… tap when the marker is in the 🐟 zone!';
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }

    function loop(now) {
      if (phase !== 'cook') return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      pos += dt * 1000 / GRILL_RULES.SWEEP_MS;
      if (pos >= 1) {
        // the marker ran past the end: the fish burnt on the fire
        pos = 1;
        updateBar();
        burntFish();
        return;
      }
      updateBar();
      raf = requestAnimationFrame(loop);
    }

    function updateBar() {
      marker.style.left = `${pos * 100}%`;
      bar.setAttribute('aria-valuenow', String(Math.round(pos * 100)));
    }

    function tap() {
      if (phase !== 'cook') return; // taps before the sweep starts are ignored
      const zoneEnd = zoneStart + GRILL_RULES.ZONE_WIDTH;

      if (pos < zoneStart) {
        rawFish();
      } else if (pos <= zoneEnd) {
        cookedFish();
      } else {
        burntFish();
      }
    }

    // a huge tap zone over the whole grill scene
    const tapZone = h('button', {
      style: styles.grillTapZone,
      'aria-label': 'Tap to take the fish off the grill',
    });
    tapZone.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });

    const grillScene = h('div', { style: styles.grillScene },
      h('div', { style: styles.grillFire, 'aria-hidden': 'true' }, '🔥'),
      fish,
      h('div', { style: styles.grillFire, 'aria-hidden': 'true' }, '🔥'),
    );
    grillScene.append(tapZone);
    grillScene.append(countdown);
    grillSceneReady();

    function rawFish() {
      phase = 'done';
      cancelAnimationFrame(raf);
      fish.setAttribute('aria-label', 'Raw fish');
      SFX.playError();
      emit(Topics.MissionFailed, { chapterId, missionIndex, reason: 'fish-raw' });
      toast('Too early — it\'s still raw! Wait for the golden zone! 🐟');
      setTimeout(() => swap(grillRetryScreen('raw')), 900);
    }

    function burntFish() {
      phase = 'done';
      cancelAnimationFrame(raf);
      fish.style.filter = 'grayscale(0.8) brightness(0.6)';
      fish.setAttribute('aria-label', 'Burnt fish');
      SFX.playError();
      emit(Topics.MissionFailed, { chapterId, missionIndex, reason: 'fish-burnt' });
      toast('Oh no — too toasty! Let\'s try another fish 🐟');
      setTimeout(() => swap(grillRetryScreen('burnt')), 900);
    }

    function cookedFish() {
      phase = 'done';
      cancelAnimationFrame(raf);
      fish.style.backgroundImage = `url("${FISH_IMAGES.grilled}")`;
      fish.setAttribute('aria-label', 'Grilled fish');
      fish.classList.add('is-grilled');
      SFX.playSuccess();
      toast('Perfectly grilled! Golden and yum! ✅');
      setTimeout(() => swap(sandwichScreen()), 1200);
    }

    // the sweep auto-starts via startCooking() after the countdown

    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Grill the fish'),
      h('p', { style: styles.storyBody },
        'The fish is sizzling! Tap anywhere on the grill when the sizzle ' +
        'marker reaches the golden 🐟 zone — too early and it\'s raw, ' +
        'too late and it burns!'
      ),
      grillScene,
      bar,
      state,
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: tap,
      }, 'Take it off the grill! 🍽️')
    );
  }

  function grillRetryScreen(failReason) {
    const isRaw = failReason === 'raw';
    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, isRaw ? 'Still wiggly!' : 'Extra toasty!'),
      h('p', { style: styles.storyBody },
        isRaw
          ? 'Momo peeks at the fish: "Ooh — it\'s still raw inside! We must ' +
            'wait until the sizzle marker reaches the golden zone before ' +
            'taking it off!"'
          : 'Momo fans the smoke: "Ooh! That one got extra crispy. Grown-ups say ' +
            'practice makes perfect — let\'s grill another!"'
      ),
      h('p', { style: styles.toolLine },
        h('small', {}, 'Tip: watch the marker — tap only when it is inside the golden 🐟 zone!')
      ),
      h('button', {
        class: 'btn btn--secondary btn--big',
        onclick: () => { SFX.playPop(); swap(grillScreen()); },
      }, 'Try again 🐟')
    );
  }

  /* ---------------- 3. sandwich builder ---------------- */

  function sandwichScreen() {
    /* Drag-and-drop interaction: the child drags an ingredient from the
       tray onto the sandwich (a large ghost follows the finger/cursor,
       the sandwich highlights on hover). Drop it on the sandwich to
       place it. A plain tap on a tray item still "holds" it for a
       two-tap fallback. ALL tray items are always interactive — the
       expected next one is highlighted, and an out-of-order drop is
       bounced back with a gentle nudge. The stack picture starts empty
       and shows each step illustration only after that layer is placed. */

    let step = 0;        // index into SANDWICH_STEPS: next layer to place
    let held = null;     // tray item currently held (tap fallback)
    let lastHintAt = 0;  // last hint toast (throttled)
    let suppressTapUntil = 0; // brief no-tap window right after a drag
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // the stack starts EMPTY: no picture until the first bread is placed,
    // then each placement swaps in that step's illustration
    const stackImg = h('div', {
      style: styles.sandwichStepImg,
      role: 'img',
      'aria-label': 'Empty plate — start with the bread',
    });

    const stack = h('div', {
      class: 'sandwich-drop',
      style: styles.sandwichStackTap,
      role: 'button',
      tabindex: '0',
      'aria-label': 'Drop ingredient on the sandwich',
    }, stackImg);

    /* ---- progress indicator: N/6 layers placed, updated after each
       correct placement ---- */
    const progressLabel = h('span', { style: styles.sandwichProgress }, `0/${SANDWICH_STEPS.length}`);
    const progress = h('div', {
      style: styles.sandwichProgressWrap,
      role: 'status',
      'aria-label': 'Sandwich progress',
    },
      h('div', { style: styles.sandwichProgressTrack },
        h('div', { style: styles.sandwichProgressFill })
      ),
      progressLabel,
    );
    const progressFill = progress.querySelector('div > div');

    function updateProgress() {
      const n = step;
      progressLabel.textContent = `${n}/${SANDWICH_STEPS.length}`;
      progress.setAttribute('aria-label', `Sandwich progress: ${n} of ${SANDWICH_STEPS.length} layers`);
      if (progressFill) progressFill.style.width = `${(n / SANDWICH_STEPS.length) * 100}%`;
    }
    updateProgress();

    /* ---- placement (shared by drag-drop and tap fallback) ---- */

    /** True when the ingredient is already part of the sandwich. */
    function isPlaced(item) {
      const idx = SANDWICH_STEPS.indexOf(item);
      return idx !== -1 && idx < step;
    }

    /** Friendly nudge when the child picks an ingredient that is already
        on the sandwich — never re-selects, re-holds or re-places it. */
    function nudgeAlreadyAdded() {
      SFX.playPop();
      const now = performance.now();
      if (now - lastHintAt > 1500) {
        toast('Already added! Pick the next ingredient. 🥪');
        lastHintAt = now;
      }
    }

    function tryPlace(item) {
      if (step >= SANDWICH_STEPS.length) return false;
      if (!item) return false;
      if (isPlaced(item)) {
        // already part of the sandwich: message only, progress unchanged
        nudgeAlreadyAdded();
        return false;
      }
      if (item !== SANDWICH_STEPS[step]) {
        // out of order: bounce it back and nudge toward the right one
        SFX.playError();
        const now = performance.now();
        if (now - lastHintAt > 1500) {
          toast(`Not yet! Next is the ${SANDWICH_STEPS[step].label} 🥪`);
          lastHintAt = now;
        }
        return false;
      }

      // swap the stack picture to this step's illustration with a pop
      stackImg.classList.remove('is-step-pop'); // reset so the pop can re-run
      stackImg.style.backgroundImage = `url("${item.stepImg}")`;
      stackImg.setAttribute('aria-label', `Sandwich with ${step + 1} layers`);
      if (!reduceMotion) {
        // force reflow so the animation restarts on every step
        void stackImg.offsetWidth;
        stackImg.classList.add('is-step-pop');
      }

      SFX.playSuccess();
      toast(`${item.label}: ${item.lesson}`);
      step += 1;
      held = null;
      refreshTray();
      updateProgress();

      if (step >= SANDWICH_STEPS.length) {
        trayButtons.forEach((b) => { b.disabled = true; });
        if (!reduceMotion) stack.classList.add('is-complete');
        setTimeout(() => swap(mealScreen()), 1000);
      }
      return true;
    }

    // tap on the stack places whatever is held (tap fallback path)
    stack.addEventListener('pointerdown', (e) => { e.preventDefault(); placeHeld(); });
    stack.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); placeHeld(); }
    });

    function placeHeld() {
      if (step >= SANDWICH_STEPS.length) return;
      if (!held) {
        // gentle nudge, throttled so rapid stack taps don't spam toasts
        const now = performance.now();
        if (now - lastHintAt > 1500) {
          toast('Pick an ingredient from the tray first! 🥪');
          lastHintAt = now;
        }
        return;
      }
      tryPlace(held);
    }

    /* ---- drag & drop: a large ghost ingredient follows the pointer ---- */

    const dragGhost = h('div', {
      class: 'sandwich-drag-ghost',
      'aria-hidden': 'true',
    });

    let dragItem = null; // ingredient being dragged

    function isOverStack(x, y) {
      const r = stack.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }

    function endDrag() {
      dragGhost.style.display = 'none';
      dragGhost.style.backgroundImage = 'none';
      dragGhost.textContent = '';
      stack.classList.remove('is-drop-hover');
      trayButtons.forEach((b) => b.classList.remove('is-dragging'));
    }

    function startDrag(e, btn, item) {
      if (step >= SANDWICH_STEPS.length) return;
      if (isPlaced(item)) {
        // already on the sandwich: no ghost, no drag — just the nudge
        nudgeAlreadyAdded();
        return;
      }
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;

      // the ghost shows the ingredient picture (or its emoji)
      if (item.img) {
        dragGhost.style.backgroundImage = `url("${item.img}")`;
      } else {
        dragGhost.textContent = item.icon;
      }
      dragGhost.style.display = 'block';
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
      if (!document.body.contains(dragGhost)) document.body.append(dragGhost);

      btn.classList.add('is-dragging');
      btn.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) moved = true;
        dragGhost.style.left = `${ev.clientX}px`;
        dragGhost.style.top = `${ev.clientY}px`;
        stack.classList.toggle('is-drop-hover', isOverStack(ev.clientX, ev.clientY));
      };

      const onUp = (ev) => {
        btn.removeEventListener('pointermove', onMove);
        btn.removeEventListener('pointerup', onUp);
        btn.removeEventListener('pointercancel', onCancel);
        endDrag();
        if (!moved) {
          // a plain tap: let the trailing click do the hold/deselect
          dragItem = null;
          return;
        }
        // a real drag: swallow the trailing click, then drop
        suppressTapUntil = performance.now() + 400;
        dragItem = null;
        if (isOverStack(ev.clientX, ev.clientY)) {
          tryPlace(item);
        }
      };

      const onCancel = () => {
        btn.removeEventListener('pointermove', onMove);
        btn.removeEventListener('pointerup', onUp);
        btn.removeEventListener('pointercancel', onCancel);
        endDrag();
        dragItem = null;
      };

      dragItem = item;
      btn.addEventListener('pointermove', onMove);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointercancel', onCancel);
    }

    /* ---- tray: every ingredient is always interactive; the expected
       next one is highlighted; tap to hold (fallback), drag onto the
       sandwich to place ---- */

    const trayButtons = SANDWICH_STEPS.map((item) => {
      const btn = h('button', {
        style: styles.trayItem,
        'aria-label': `Add ${item.label}`,
        'aria-pressed': 'false',
        onclick: () => {
          if (step >= SANDWICH_STEPS.length) return;
          if (performance.now() < suppressTapUntil) return; // just dragged
          if (isPlaced(item)) {
            nudgeAlreadyAdded(); // already on the sandwich — no re-hold
            return;
          }
          SFX.playPop();
          held = held === item ? null : item;
          refreshTray();
        },
      },
        item.img
          ? h('span', {
              style: { ...styles.trayIcon, backgroundImage: `url("${item.img}")` },
              role: 'img',
              'aria-hidden': 'true',
            })
          : h('span', { style: styles.trayEmoji, 'aria-hidden': 'true' }, item.icon)
      );
      btn.addEventListener('pointerdown', (e) => startDrag(e, btn, item));
      // keyboard: Enter/Space holds like a tap
      btn.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (isPlaced(item)) {
            nudgeAlreadyAdded();
            return;
          }
          held = held === item ? null : item;
          refreshTray();
        }
      });
      return btn;
    });

    function refreshTray() {
      trayButtons.forEach((btn, i) => {
        const item = SANDWICH_STEPS[i];
        const isNext = i === step && step < SANDWICH_STEPS.length;
        const isHeld = held === item;
        btn.setAttribute('aria-pressed', isHeld ? 'true' : 'false');
        Object.assign(
          btn.style,
          styles.trayItem,
          isNext ? styles.trayItemNext : {},
          isHeld ? styles.trayItemSelected : {}
        );
      });
    }

    const tray = h('div', { style: styles.ingredientTray }, ...trayButtons);
    refreshTray();

    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Make a sandwich'),
      h('p', { style: styles.storyBody },
        'One meal is never enough for hungry explorers! Drag each healthy ' +
        'layer onto the sandwich — bread first, then the toppings!'
      ),
      progress,
      stack,
      tray,
      h('p', { style: styles.toolLine },
        h('small', {}, 'Drag an ingredient onto the sandwich — or tap it, then tap the sandwich!')
      )
    );
  }

  /* ---------------- 4. the final meal + medal ---------------- */

  function mealScreen() {
    confetti(30);
    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Our camping meal is ready!'),
      h('div', { style: styles.mealRow },
        h('div', { style: styles.mealItem },
          h('div', {
            style: { ...styles.mealIcon, backgroundImage: `url("${FISH_IMAGES.grilled}")` },
            role: 'img',
            'aria-label': 'Grilled fish',
          }),
          h('p', { style: styles.mealLabel }, 'Grilled fish')
        ),
        h('div', { style: styles.mealPlus, 'aria-hidden': 'true' }, '+'),
        h('div', { style: styles.mealItem },
          h('div', { style: styles.mealIcon, role: 'img', 'aria-label': 'Fresh sandwich' }, '🥪'),
          h('p', { style: styles.mealLabel }, 'Healthy sandwich')
        )
      ),
      h('p', { style: styles.storyBody },
        'Momo cheers: "Ooh-ooh-AHH! A warm grilled fish and a crunchy ' +
        'sandwich — cooked safely, with healthy food and a grown-up\'s help!"'
      ),
      h('p', { style: styles.toolLine },
        h('small', {}, 'Campfire checklist: a small fire, dry wood, a grown-up watching, and water nearby to put it out!')
      ),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => { SFX.playFanfare(); swap(successScreen()); },
      }, 'Next ▶')
    );
  }

  /* ---------------- 5. success: the chapter finale ---------------- */

  function successScreen() {
    if (!chapterDone) {
      chapterDone = true;
      // seal the star AND the chapter medal (badge + 3-star bonus), then
      // route back to the hub — same finale pattern as chapter 2's
      // mission 3
      completeMission('chapter4', 2);
      completeChapter('chapter4');
      SFX.playFanfare();
    }
    confetti(40);
    return panel(
      { mascot: '🐒' },
      h('img', {
        style: styles.medalBadgeImg,
        src: CHAPTER4_BADGE_SRC,
        alt: 'Camping Kitchen Badge',
      }),
      h('h2', { style: styles.storyTitle }, 'Chapter 4 Complete — Camping Kitchen!'),
      h('p', { style: styles.rewardLine }, '⭐ Mission complete! 🏅 Chapter finished!'),
      h('p', { style: styles.storyBody },
        '"Three stars — fish caught, basket filled, meal cooked! You are a ' +
        'real little survivalist chef! Ooh-ooh-AHH!"'
      ),
      h('div', { style: styles.buttonRow },
        h('button', {
          class: 'btn btn--secondary btn--big',
          // replay the whole mission from the story — progress stays saved
          onclick: () => {
            SFX.playPop();
            chapterDone = false;
            swap(storyScreen());
          },
        }, '↻ Play Again'),
        h('button', {
          class: 'btn btn--primary btn--big',
          onclick: () => { SFX.playPop(); go('chapter-intro', { chapterId: 'chapter4' }); },
        }, 'Back to Chapter Map 🗺️')
      )
    );
  }

  /* ---------------- shared shell helpers ---------------- */

  function swap(nextScreen) {
    clear(root);
    root.append(nextScreen);
  }

  function panel({ mascot }, ...children) {
    return h('div', {
      class: 'mission-panel',
      style: styles.panel,
    },
      h('div', { style: styles.mascotRow },
        h('span', { style: styles.mascot, 'aria-hidden': 'true' }, mascot.trim()),
        children.shift()
      ),
      ...children
    );
  }
}

/* ------------------------------------------------------------------ */
/* Inline styles (chapter-owned, uses shared design tokens)            */
/* ------------------------------------------------------------------ */

const styles = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: 'var(--sp-3)',
    width: '100%',
    maxWidth: '860px',
    margin: '0 auto',
    padding: 'var(--sp-4) var(--sp-5)',
    borderRadius: 'var(--r-xl)',
    background: 'var(--c-card)',
    border: '4px solid var(--c-c4)',
    boxShadow: 'var(--sh-pop)',
    animation: 'feedback-pop 380ms var(--ease-bounce) both',
  },

  mascotRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--sp-2)',
    width: '100%',
  },

  mascot: {
    fontSize: 'clamp(2.2rem, 3.5vw, 3rem)',
    lineHeight: 1,
    filter: 'drop-shadow(0 3px 4px rgba(7,59,76,0.25))',
  },

  storyTitle: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontSize: 'var(--fs-xl)',
    color: 'var(--c-text-title)',
    textAlign: 'left',
    flex: 1,
  },

  storyBody: {
    margin: 0,
    color: 'var(--c-text-body)',
    fontSize: 'var(--fs-lg)',
    lineHeight: 1.55,
    textAlign: 'center',
  },

  askLine: {
    margin: 0,
    color: 'var(--c-text-body)',
    fontSize: 'var(--fs-lg)',
  },

  toolLine: {
    margin: 0,
    color: 'var(--c-ink-soft)',
    fontSize: 'var(--fs-md)',
    textAlign: 'center',
  },

  /* --- grill (timing bar minigame) --- */

  grillScene: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--sp-4)',
    width: '100%',
    padding: 'var(--sp-4) var(--sp-3)',
    borderRadius: 'var(--r-lg)',
    background: 'linear-gradient(180deg, #ffe9c7 0%, #f7c87a 55%, #e8934a 100%)',
    boxShadow: 'var(--sh-card)',
    overflow: 'hidden',
    userSelect: 'none',
    WebkitUserSelect: 'none',
  },

  grillTapZone: {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    background: 'transparent',
    border: 'none',
    padding: '0',
    margin: '0',
    cursor: 'pointer',
    font: 'inherit',
    color: 'inherit',
    touchAction: 'manipulation',
    WebkitTapHighlightColor: 'transparent',
  },

  grillFire: {
    fontSize: 'clamp(2.6rem, 4.5vw, 4rem)',
    lineHeight: 1,
    animation: 'fish-flop 0.9s ease-in-out infinite',
    pointerEvents: 'none',
  },

  grillFish: {
    width: 'clamp(140px, 22vw, 230px)',
    aspectRatio: '1.6',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    lineHeight: 1,
    filter: 'drop-shadow(0 4px 8px rgba(7,59,76,0.4))',
    transition: 'background-image 200ms ease',
    pointerEvents: 'none',
  },

  grillTrack: {
    position: 'relative',
    width: 'min(56%, 340px)',
    height: 'clamp(22px, 4vh, 34px)',
    borderRadius: 'var(--r-pill)',
    background: 'linear-gradient(90deg, #f3e2c3, #e8c68a)',
    border: '3px solid rgba(255, 253, 247, 0.95)',
    boxShadow: 'var(--sh-card)',
    overflow: 'hidden',
    touchAction: 'manipulation',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    alignSelf: 'center',
  },

  grillZone: {
    position: 'absolute',
    top: '2px',
    height: 'calc(100% - 4px)',
    width: '28%',
    left: '62%',
    borderRadius: 'var(--r-md)',
    background: 'repeating-linear-gradient(45deg, rgba(255, 209, 102, 0.85) 0 12px, rgba(255, 224, 130, 0.85) 12px 24px)',
    border: '2px solid var(--c-yellow)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 'clamp(0.85rem, 1.4vw, 1.15rem)',
    pointerEvents: 'none',
  },

  grillMarker: {
    position: 'absolute',
    top: '50%',
    left: '0%',
    width: '5px',
    height: 'calc(100% - 10px)',
    transform: 'translate(-50%, -50%)',
    borderRadius: 'var(--r-pill)',
    background: 'linear-gradient(180deg, #ff6b4a, #d23c20)',
    boxShadow: '0 0 0 1.5px rgba(255, 253, 247, 0.9), 0 2px 4px rgba(7,59,76,0.3)',
    pointerEvents: 'none',
    willChange: 'left',
  },

  grillFill: {
    height: '100%',
    width: '0%',
    borderRadius: 'var(--r-pill)',
    background: 'linear-gradient(90deg, var(--c-orange), var(--c-orange-deep))',
    transition: 'width 120ms linear',
  },

  grillState: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    color: 'var(--c-text-title)',
    fontSize: 'var(--fs-lg)',
  },

  /* the big 3-2-1 cue over the grill before the marker starts moving */
  grillCountdown: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    zIndex: '5',
    width: 'clamp(72px, 11vh, 104px)',
    height: 'clamp(72px, 11vh, 104px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    fontFamily: 'var(--font-display)',
    fontWeight: 800,
    fontSize: 'clamp(2.4rem, 5vh, 3.6rem)',
    color: 'var(--c-text-title)',
    background: 'radial-gradient(circle at 32% 26%, #fffef8, rgba(255, 255, 255, 0.92) 78%)',
    border: '4px solid var(--c-c4)',
    boxShadow: '0 8px 18px rgba(7,59,76,0.3)',
  },

  /* --- sandwich tray (tap ingredient, then tap the stack) --- */

  ingredientTray: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 'var(--sp-2)',
    padding: 'var(--sp-2)',
    width: '100%',
  },

  trayItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    minWidth: 'clamp(84px, 12vw, 124px)',
    minHeight: 'clamp(84px, 12vw, 124px)',
    padding: 'var(--sp-2)',
    borderRadius: 'var(--r-md)',
    border: '3px solid transparent',
    background: 'var(--c-card)',
    boxShadow: 'var(--sh-card)',
    cursor: 'pointer',
    transition: 'transform 140ms var(--ease-bounce), border-color 140ms ease, opacity 140ms ease',
  },

  /* the expected next ingredient glows softly so the child knows where
     to go, while every option stays fully tappable */
  trayItemNext: {
    borderColor: 'rgba(255, 179, 0, 0.55)',
    boxShadow: '0 0 0 4px rgba(255, 224, 130, 0.35), var(--sh-card)',
  },

  trayItemSelected: {
    borderColor: 'var(--c-c4)',
    transform: 'scale(1.12)',
  },

  trayIcon: {
    width: 'clamp(52px, 7.5vw, 84px)',
    aspectRatio: '1.5',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
  },

  trayEmoji: {
    fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)',
    lineHeight: 1,
  },

  /* --- sandwich progress indicator (N/6 layers placed) --- */

  sandwichProgressWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--sp-2)',
    width: 'min(100%, 340px)',
  },

  sandwichProgressTrack: {
    flex: '1 1 auto',
    height: 'clamp(16px, 2.6vh, 24px)',
    borderRadius: 'var(--r-pill)',
    background: 'var(--c-c4-soft)',
    border: '3px solid var(--c-c4)',
    overflow: 'hidden',
  },

  sandwichProgressFill: {
    height: '100%',
    width: '0%',
    borderRadius: 'var(--r-pill)',
    background: 'linear-gradient(90deg, var(--c-green-soft), var(--c-green))',
    transition: 'width 300ms var(--ease-bounce)',
  },

  sandwichProgress: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 'var(--fs-lg)',
    color: 'var(--c-green-deep)',
    minWidth: '3ch',
    textAlign: 'center',
  },

  sandwichStackTap: {
    display: 'flex',
    flexDirection: 'column-reverse', // stack upward as layers are added
    alignItems: 'center',
    gap: '2px',
    padding: 'var(--sp-2)',
    minHeight: 'clamp(160px, 24vh, 230px)',
    justifyContent: 'flex-start',
    cursor: 'pointer',
    minWidth: 'clamp(220px, 34vw, 360px)',
    borderRadius: 'var(--r-lg)',
    outline: '2px dashed rgba(7,59,76,0.15)',
  },

  /* the full-sandwich illustration shown for the current step */
  sandwichStepImg: {
    width: 'clamp(240px, 38vw, 400px)',
    aspectRatio: '1258 / 848',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    borderRadius: 'var(--r-lg)',
    filter: 'drop-shadow(0 4px 8px rgba(7,59,76,0.3))',
    transition: 'background-image 200ms ease',
    pointerEvents: 'none',
  },

  /* --- final meal --- */

  mealRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--sp-4)',
    flexWrap: 'wrap',
    width: '100%',
  },

  mealItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
  },

  mealIcon: {
    width: 'clamp(110px, 16vw, 170px)',
    aspectRatio: '1.6',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    fontSize: 'clamp(4rem, 8vw, 6.5rem)',
    lineHeight: 1,
    filter: 'drop-shadow(0 4px 6px rgba(7,59,76,0.25))',
    animation: 'fish-flop 1.6s ease-in-out infinite',
  },

  mealLabel: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 'var(--fs-lg)',
    color: 'var(--c-text-title)',
  },

  mealPlus: {
    fontSize: 'clamp(2.2rem, 4vw, 3.2rem)',
    fontWeight: 700,
    color: 'var(--c-c4)',
    fontFamily: 'var(--font-display)',
  },

  /* --- success --- */

  /* the Camping Kitchen badge artwork on the chapter finale */
  medalBadgeImg: {
    width: 'clamp(140px, 20vw, 200px)',
    aspectRatio: '1 / 1',
    objectFit: 'contain',
    filter: 'drop-shadow(0 6px 14px rgba(255, 179, 0, 0.45))',
    animation: 'fish-flop 1.6s ease-in-out infinite',
  },

  medalCrest: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 'clamp(110px, 16vw, 160px)',
    height: 'clamp(110px, 16vw, 160px)',
    borderRadius: '50%',
    fontSize: 'clamp(3.4rem, 5.5vw, 5rem)',
    lineHeight: 1,
    background: 'radial-gradient(circle at 32% 26%, #fffef8, var(--c-c4-soft) 78%)',
    border: '5px solid var(--c-c4)',
    boxShadow: '0 6px 14px rgba(7,59,76,0.25)',
    animation: 'fish-flop 1.6s ease-in-out infinite',
  },

  rewardLine: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 'var(--fs-lg)',
    color: 'var(--c-green-deep)',
  },

  buttonRow: {
    display: 'flex',
    gap: 'var(--sp-3)',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 'var(--sp-2)',
  },
};

// fish-flop is injected by mission1; layer-drop + grilled pop are mission3's own:
if (!document.getElementById('ls-mission3-keyframes')) {
  const keyframes = document.createElement('style');
  keyframes.id = 'ls-mission3-keyframes';
  keyframes.textContent = `@keyframes layer-drop {
  from { opacity: 0; transform: translateY(-18px) scale(0.8); }
  to   { opacity: 1; transform: none; }
}

/* the fish pops when it turns from raw to grilled */
.is-grilled {
  animation: grilled-pop 600ms var(--ease-bounce) both;
}
@keyframes grilled-pop {
  0%   { transform: scale(0.85) rotate(-4deg); }
  40%  { transform: scale(1.15) rotate(3deg); }
  70%  { transform: scale(0.97) rotate(-1deg); }
  100% { transform: scale(1) rotate(0deg); }
}

/* each countdown number pops in over the grill */
.is-count-pop {
  animation: count-pop 700ms var(--ease-bounce) both;
}
@keyframes count-pop {
  0%   { transform: translate(-50%, -50%) scale(0.4); opacity: 0; }
  45%  { transform: translate(-50%, -50%) scale(1.25); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(1); opacity: 0.95; }
}

/* the sandwich squishes happily when all 6 layers are placed */
.is-complete {
  animation: sandwich-squish 520ms var(--ease-bounce) both;
}
@keyframes sandwich-squish {
  0%   { transform: scale(1); }
  35%  { transform: scale(1.06, 0.9); }
  70%  { transform: scale(0.97, 1.04); }
  100% { transform: scale(1); }
}

/* each new step illustration pops in as it swaps */
.is-step-pop {
  animation: step-pop 360ms var(--ease-bounce) both;
}
@keyframes step-pop {
  0%   { transform: scale(0.94); opacity: 0.4; }
  50%  { transform: scale(1.04); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

/* --- sandwich drag & drop --- */

/* a large ghost ingredient following the finger while dragging */
.sandwich-drag-ghost {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 9999;
  display: none;
  width: clamp(84px, 12vw, 124px);
  height: clamp(84px, 12vw, 124px);
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  transform: translate(-50%, -50%) scale(1.15);
  pointer-events: none;
  filter: drop-shadow(0 10px 12px rgba(7,59,76,0.4));
  animation: ghost-pop 220ms var(--ease-bounce) both;
  font-size: clamp(2.4rem, 4vw, 3.4rem);
  line-height: clamp(84px, 12vw, 124px);
  text-align: center;
}

/* the ghost pops into view under the finger/cursor (self-contained copy:
   mission2 defines the same name but may not be loaded) */
@keyframes ghost-pop {
  from { transform: translate(-50%, -50%) scale(0.5); opacity: 0; }
  to   { transform: translate(-50%, -50%) scale(1.15); opacity: 1; }
}

/* the tray item being dragged lifts slightly */
.mission-panel .is-dragging {
  opacity: 0.5;
  transform: scale(0.9);
}

/* the sandwich stack glows while an ingredient hovers over it */
.sandwich-drop.is-drop-hover {
  filter: brightness(1.05);
  transform: scale(1.02);
  outline-color: rgba(7,59,76,0.35);
}`;
  document.head.append(keyframes);
}
