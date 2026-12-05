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
 *   4. Final meal  — grilled fish + sandwich together, chapter medal, then
 *                    onComplete().
 *
 * Same shell as Missions 1 & 2: inline styles over shared tokens, shared
 * btn / mission-path pebble classes, retry + continue buttons on success.
 */

import { h, clear } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { toast, confetti } from '/js/game/components/feedback.js';
import { ensureC4MissionLayout } from './c4-mission-layout.js';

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
  { icon: '🍞', label: 'Bread',             img: null, lesson: 'Wholemeal bread gives us energy for adventures.' },
  { icon: '🥬', label: 'Lettuce',           img: '/assets/img/lettuce.png', lesson: 'Crispy lettuce adds vitamins and a yummy crunch.' },
  { icon: '🍅', label: 'Chopped tomato',    img: '/assets/img/tomato_chopped.png', lesson: 'Juicy tomato slices keep our skin happy.' },
  { icon: '🥒', label: 'Chopped cucumber',  img: '/assets/img/cucumber_chopped.png', lesson: 'Cool cucumber makes the sandwich extra crunchy.' },
  { icon: '🥚', label: 'Chopped egg',       img: '/assets/img/egg_chopped.png', lesson: 'Chopped egg helps our muscles grow strong.' },
  { icon: '🍞', label: 'Bread',             img: null, lesson: 'A bread lid on top keeps everything snug.' },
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

    // the timing bar: golden target zone + a marker sweeping left→right
    const zone = h('div', { style: styles.grillZone, 'aria-hidden': 'true' }, '🐟');
    const marker = h('div', { style: styles.grillMarker, 'aria-hidden': 'true' });
    const bar = h('div', {
      style: styles.grillTrack,
      role: 'slider',
      'aria-label': 'Grill timing bar — tap when the sizzle marker is inside the golden zone',
      'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0',
    }, zone, marker);

    const state = h('p', { style: styles.grillState }, 'Sizzle sizzle… tap when the marker is in the 🐟 zone!');

    let pos = 0;         // 0..1 marker position on the bar
    let phase = 'cook';  // cook -> done
    let raf = null;
    let last = performance.now();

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
      if (phase !== 'cook') return;
      const zoneStart = GRILL_RULES.ZONE_START;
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

    function rawFish() {
      phase = 'done';
      cancelAnimationFrame(raf);
      fish.setAttribute('aria-label', 'Raw fish');
      emit(Topics.MissionFailed, { chapterId, missionIndex, reason: 'fish-raw' });
      toast('Too early — it\'s still raw! Wait for the golden zone! 🐟');
      setTimeout(() => swap(grillRetryScreen('raw')), 900);
    }

    function burntFish() {
      phase = 'done';
      cancelAnimationFrame(raf);
      fish.style.filter = 'grayscale(0.8) brightness(0.6)';
      fish.setAttribute('aria-label', 'Burnt fish');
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
      toast('Perfectly grilled! Golden and yum! ✅');
      setTimeout(() => swap(sandwichScreen()), 1200);
    }

    raf = requestAnimationFrame(loop);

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
        onclick: () => swap(grillScreen()),
      }, 'Try again 🐟')
    );
  }

  /* ---------------- 3. sandwich builder ---------------- */

  function sandwichScreen() {
    let step = 0;
    const stack = h('div', { style: styles.sandwichStack, 'aria-label': 'Sandwich being built' });

    const nextBtn = h('button', {
      class: 'btn btn--primary btn--big',
      onclick: addLayer,
    }, `Add: ${SANDWICH_STEPS[0].label} ${SANDWICH_STEPS[0].icon}`);

    function addLayer() {
      if (step >= SANDWICH_STEPS.length) return;
      const item = SANDWICH_STEPS[step];

      // illustrated ingredients use their image; the rest stay emoji
      const layer = item.img
        ? h('span', {
            style: { ...styles.sandwichLayer(item), backgroundImage: `url("${item.img}")` },
            role: 'img',
            'aria-label': item.label,
          })
        : h('span', { style: styles.sandwichLayer(item) }, item.icon);
      stack.append(layer);

      toast(`${item.label}: ${item.lesson}`);
      step += 1;

      if (step >= SANDWICH_STEPS.length) {
        nextBtn.textContent = 'Finished! ✅';
        nextBtn.disabled = true;
        setTimeout(() => swap(mealScreen()), 900);
      } else {
        nextBtn.textContent = `Add: ${SANDWICH_STEPS[step].label} ${SANDWICH_STEPS[step].icon}`;
      }
    }

    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Make a sandwich'),
      h('p', { style: styles.storyBody },
        'One meal is never enough for hungry explorers! Tap the button to ' +
        'stack each healthy layer onto our sandwich.'
      ),
      h('div', { style: styles.sandwichRow },
        stack,
        h('div', { style: styles.sandwichGuide }, '🥪')
      ),
      nextBtn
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
        onclick: () => swap(successScreen()),
      }, 'Next ▶')
    );
  }

  /* ---------------- 5. success ---------------- */

  function successScreen() {
    confetti(40);
    return panel(
      { mascot: '🐒' },
      h('div', {
        style: styles.medalCrest,
        role: 'img',
        'aria-label': 'Dapur Rimba chapter medal',
      }, '🏅'),
      h('h2', { style: styles.storyTitle }, 'You cooked the camping meal!'),
      h('p', { style: styles.rewardLine }, '⭐ Mission complete! 🏅 Chapter finished!'),
      h('p', { style: styles.storyBody },
        '"Three stars — fish caught, basket filled, meal cooked! You are a ' +
        'real little survivalist chef! Ooh-ooh-AHH!"'
      ),
      h('p', { style: styles.toolLine },
        h('small', {}, 'Press Continue to collect your medal and finish Dapur Rimba!')
      ),
      h('div', { style: styles.buttonRow },
        h('button', {
          class: 'btn btn--secondary btn--big',
          onclick: () => swap(storyScreen()),
        }, '↻ Retry Mission'),
        h('button', {
          class: 'btn btn--primary btn--big',
          onclick: onComplete,
        }, 'Continue ▶')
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
    width: '100%',
    height: 'clamp(52px, 8vh, 76px)',
    borderRadius: 'var(--r-pill)',
    background: 'linear-gradient(90deg, #f3e2c3, #e8c68a)',
    border: '4px solid rgba(255, 253, 247, 0.95)',
    boxShadow: 'var(--sh-card)',
    overflow: 'hidden',
    touchAction: 'manipulation',
    userSelect: 'none',
    WebkitUserSelect: 'none',
  },

  grillZone: {
    position: 'absolute',
    top: '4px',
    height: 'calc(100% - 8px)',
    width: '28%',
    left: '62%',
    borderRadius: 'var(--r-md)',
    background: 'repeating-linear-gradient(45deg, rgba(255, 209, 102, 0.85) 0 12px, rgba(255, 224, 130, 0.85) 12px 24px)',
    border: '3px solid var(--c-yellow)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 'clamp(1.5rem, 2.4vw, 2.1rem)',
    pointerEvents: 'none',
  },

  grillMarker: {
    position: 'absolute',
    top: '50%',
    left: '0%',
    width: '14px',
    height: 'calc(100% - 10px)',
    transform: 'translate(-50%, -50%)',
    borderRadius: 'var(--r-pill)',
    background: 'linear-gradient(180deg, #ff6b4a, #d23c20)',
    boxShadow: '0 0 0 3px rgba(255, 253, 247, 0.9), 0 4px 8px rgba(7,59,76,0.35)',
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

  /* --- sandwich --- */

  sandwichRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--sp-5)',
    width: '100%',
    minHeight: 'clamp(200px, 30vh, 280px)',
  },

  sandwichStack: {
    display: 'flex',
    flexDirection: 'column-reverse', // stack upward as layers are added
    alignItems: 'center',
    gap: '2px',
    padding: 'var(--sp-2)',
    minHeight: 'clamp(160px, 24vh, 230px)',
    justifyContent: 'flex-start',
  },

  sandwichLayer: (item) => ({
    // illustrated layers get a box + background; emoji layers keep font-size
    ...(item.img
      ? {
          width: item.label === 'Fish' ? 'clamp(84px, 13vw, 128px)' : 'clamp(76px, 11vw, 112px)',
          aspectRatio: '1.5',
          backgroundSize: 'contain',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
        }
      : {
          fontSize: item.label === 'Bread' ? 'clamp(2.6rem, 4.5vw, 3.8rem)' : 'clamp(2.2rem, 3.8vw, 3.2rem)',
        }),
    lineHeight: 1.15,
    filter: 'drop-shadow(0 2px 3px rgba(7,59,76,0.25))',
    animation: 'layer-drop 320ms var(--ease-bounce) both',
  }),

  sandwichGuide: {
    fontSize: 'clamp(3.4rem, 6vw, 5.5rem)',
    lineHeight: 1,
    opacity: 0.35,
    filter: 'grayscale(0.3)',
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
}`;
  document.head.append(keyframes);
}
