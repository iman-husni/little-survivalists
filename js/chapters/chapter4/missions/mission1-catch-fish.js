/**
 * mission1-catch-fish.js — Chapter 4, Mission 1: Catch Fish for Cooking
 *
 * Dapur Rimba needs fresh fish for the camping meal! Momo the Kitchen
 * Monkey takes the little survivor down to the river:
 *
 *   1. Story beat  — why we need fish today.
 *   2. Equipment   — pick the right fishing gear (gentle try-again).
 *   3. Minigame    — "steady hands" bar: hold anywhere on the bar to
 *                    keep the bobber inside the moving golden fish
 *                    zone. Fill the catch meter to land the fish.
 *   4. Success     — caught-fish card, "Play Again ↻" / "Next Mission ▶"
 *                    (seals the star and jumps straight into Mission 2,
 *                    the same completion pattern as chapter 2's missions).
 *
 * Everything is inline-styled because chapters own their mission look;
 * shared CSS/classes (btn, mission-feedback, mission-path) are reused
 * where they already exist so the card visually matches the shell.
 */

import { h, clear } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { completeMission } from '/js/game/core/state.js';
import { emit, Topics } from '/js/game/core/events.js';
import { toast, confetti } from '/js/game/components/feedback.js';
import { SFX } from '/js/game/sfx.js';
import { ensureC4MissionLayout } from './c4-mission-layout.js';

/* ------------------------------------------------------------------ */
/* Tuning — kept easy for age 5+                                       */
/* ------------------------------------------------------------------ */

const RULES = {
  MINIGAME: {
    ZONE_WIDTH: 0.30,         // golden fish zone: 30% of the bar (easy for age 5+)
    ZONE_SPEED: 0.08,         // zone drifts: 8% of the bar per second (slower = easier)
    DRIFT_SPEED: 0.34,        // indicator drift speed while waiting
    BITE_WINDOW_MS: 4200,     // how long the bite lasts before the fish leaves
  },
};

/* ------------------------------------------------------------------ */
/* Tuning — kept easy for age 5+                                       */
/* ------------------------------------------------------------------ */

const FISH_OPTIONS = [
  {
    icon: '🎣',
    label: 'Fishing rod',
    correct: true,
    praise: 'Perfect choice! A rod with a line and a hook helps us catch a fish gently.',
    lesson: 'Fishing fact: the wiggly bait on the hook looks like a yummy snack, so the fish swims right to it!',
  },
  {
    icon: '🪣',
    label: 'Empty bucket',
    correct: false,
    praise: 'Ooh — a bucket is super useful… but we can\'t catch the fish with it yet!',
    lesson: 'The bucket is for carrying our fish AFTER we catch it. First we need a rod!',
  },
  {
    icon: '🧤',
    label: 'Kitchen gloves',
    correct: false,
    praise: 'Gloves keep hands clean in the kitchen — but they won\'t help in the river!',
    lesson: 'We wear gloves later, when we wash and prepare the fish at Dapur Rimba!',
  },
];

/* The sandwich gathering table: 5 correct ingredients + 4 treat-tricksters,
   all shown together on ONE screen. */
const FOODS = [
  { icon: '🍞', label: 'Bread',       correct: true,  lesson: 'Bread gives us energy for adventures!' },
  { icon: '🥒', label: 'Cucumber',    correct: true,  lesson: 'Cucumber is crunchy and full of water — so refreshing!' },
  { icon: '🍅', label: 'Tomato',      correct: true,  lesson: 'Tomatoes keep our skin happy and glowing!' },
  { icon: '🥬', label: 'Salad',       correct: true,  lesson: 'Leafy greens make us strong like jungle vines!' },
  { icon: '🥚', label: 'Egg',         correct: true,  lesson: 'Eggs help our muscles grow big and strong!' },
  { icon: '🍬', label: 'Candy',       correct: false, lesson: 'Candy is a sometimes-treat — too much sugar is not healthy!' },
  { icon: '🍟', label: 'Potato chips', correct: false, lesson: 'Chips are too salty — they make us thirsty, not strong!' },
  { icon: '🍫', label: 'Chocolate',   correct: false, lesson: 'Chocolate is yummy but it melts in the basket — save it for home!' },
  { icon: '🥤', label: 'Fizzy drinks', correct: false, lesson: 'Fizzy drinks are sugary bubbles — water is the explorer\'s drink!' },
];

/* ================================================================== */
/* Mission module                                                      */
/* ================================================================== */

/**
 * Render Mission 1.
 * @param {Object} opts
 * @param {string} opts.chapterId
 * @param {number} opts.missionIndex 0-based
 * @param {() => void} opts.onComplete called when the mission finishes
 */
export function catchFishMission({ chapterId, missionIndex, onComplete }) {
  ensureC4MissionLayout();

  // the mission opens ON the sea: story + gear-picking ride over the
  // laut.jpg backdrop; once the fishing starts the shell background
  // returns to the (white-washed) dapur rimba environment
  const root = h('section', {
    class: 'mission-shell__placeholder c4-mission',
    style: { gap: '0' },
    'aria-label': 'Catch Fish for Cooking',
  });

  root.append(storyScreen());
  return root;

  /* ---------------- 1. story ---------------- */

  function storyScreen() {
    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'A fish for our feast!'),
      h('p', { style: styles.storyBody },
        'Momo claps his hands: "Ooh-ooh! Tonight we cook at ' +
        'Dapur Rimba, and every yummy jungle meal needs one more thing… ' +
        'a fresh fish from the river!"'
      ),
      h('p', { style: styles.storyBody },
        '"Grab your gear, little survivalist — let\'s catch dinner!" 🐟'
      ),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => {
          SFX.playPop();
          emit(Topics.MissionStarted, { chapterId, missionIndex });
          swap(equipmentScreen());
        },
      }, 'Let\'s go fishing! 🎣')
    );
  }

  /* ---------------- 2. equipment ---------------- */

  function equipmentScreen() {
    return panel(
      { mascot: '🐒' },
      h('p', { style: styles.askLine },
        h('em', {}, 'Momo asks: "Which one helps us catch a fish?"')
      ),
      h('div', { class: 'mission-paths' },
        FISH_OPTIONS.map((option) =>
          h('button', {
            class: 'mission-path',
            onclick: () => chooseGear(option),
            'aria-label': option.label,
          },
            h('span', { class: 'mission-path__pebble', 'aria-hidden': 'true' },
              h('span', { class: 'mission-path__icon' }, option.icon)
            ),
            h('p', { class: 'mission-path__label' }, option.label)
          )
        )
      )
    );
  }

  function chooseGear(option) {
    emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: option.correct });

    if (option.correct) {
      SFX.playSuccess();
      swap(minigameScreen());
      return;
    }

    // gentle feedback + same screen stays, so the child simply tries again
    SFX.playError();
    toast('Almost! Try another one 🐟');
  }

  /* ---------------- 3. fishing minigame ---------------- */

  function minigameScreen() {
    /* Full-screen fishing scene: the approved laut.jpg illustration is the
       backdrop (cover-cropped, never stretched). An animated rod overlay
       (drawn with CSS, not part of the image) bobs gently while waiting;
       on a bite it shakes; a big tap-zone + timing bar decide the catch. */

    // --- full-screen scene ---
    const scene = h('div', {
      class: 'fish-scene',
      style: styles.scene,
      role: 'img',
      'aria-label': 'Fishing scene with sky, ocean and fish',
    });

    // --- animated rod overlay (arm + line), pure CSS on top of the image ---
    const rodLine = h('div', { class: 'fish-rodline', style: styles.rodLine });
    const rod = h('div', { class: 'fish-rod', style: styles.rod }, rodLine);
    scene.append(rod);

    // --- splash ripples where the line enters the water ---
    const ripples = h('div', { class: 'fish-ripples', style: styles.ripples });
    scene.append(ripples);

    // --- hint text ---
    const hint = h('p', { style: styles.sceneHint }, 'Watch the rod… tap when the fish bites!');

    // --- timing bar: moving indicator + golden target zone ---
    const zoneEl = h('div', { class: 'fishzone', style: styles.zoneEl });
    const bobberEl = h('div', { class: 'fishbob', style: styles.bobberEl }, '🟡');
    const bar = h('div', {
      class: 'fishbar',
      style: styles.barEl,
      role: 'slider',
      'aria-label': 'Fishing timing bar — tap when the yellow bobber is inside the golden zone',
      'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '50',
    }, zoneEl, bobberEl);

    // --- tap zone: a huge button layered over the whole scene ---
    const tapZone = h('button', {
      class: 'fish-tap',
      style: styles.tapZone,
      'aria-label': 'Tap to catch the fish',
    });
    scene.append(tapZone);

    /* ---------------- state ---------------- */

    let bob = 0.5;        // 0..1 indicator position on the bar
    let zone = 0.12;      // 0..1 left edge of target zone
    let zoneDir = 1;
    let phase = 'wait';   // wait -> bite -> caught | missed
    let biteAt = 0;       // performance.now() when the bite started
    let done = false;
    let raf = null;
    let last = performance.now();

    /* ---------------- input (tap only) ---------------- */

    const tap = () => {
      if (done) return;
      if (phase === 'wait') {
        // an early tap: gentle nudge, keep waiting
        SFX.playError();
        toast('Not yet — wait for the wiggle! 🐟');
        return;
      }
      if (phase !== 'bite') return;

      const inZone = bob >= zone && bob <= zone + RULES.MINIGAME.ZONE_WIDTH;
      if (inZone) {
        fishCaught();
      } else {
        fishEscaped();
      }
    };

    tapZone.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
    tapZone.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(); }
    });

    /* ---------------- game loop ---------------- */

    function scheduleBite() {
      // wait 1.6–3s, then the fish bites
      const waitMs = 1600 + Math.random() * 1400;
      setTimeout(() => {
        if (done || phase !== 'wait') return;
        phase = 'bite';
        biteAt = performance.now();
        rod.classList.add('is-bite');
        ripples.classList.add('is-bite');
        hint.textContent = 'A fish is biting! Tap when 🟡 is in the 🐟 zone!';
        bar.style.background = 'linear-gradient(90deg, #4cc9e8, #2a6f97)';
        emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: false });
      }, waitMs);
    }

    function loop(now) {
      if (done) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      // the target zone swims back and forth (slower & easier during a bite)
      const speed = phase === 'bite' ? RULES.MINIGAME.ZONE_SPEED : RULES.MINIGAME.ZONE_SPEED * 1.6;
      zone += speed * dt * zoneDir;
      if (zone < 0) { zone = 0; zoneDir = 1; }
      if (zone > 1 - RULES.MINIGAME.ZONE_WIDTH) { zone = 1 - RULES.MINIGAME.ZONE_WIDTH; zoneDir = -1; }

      // the indicator drifts; during a bite it wiggles around the middle
      if (phase === 'bite') {
        bob = 0.5 + Math.sin((now - biteAt) / 260) * 0.32;
      } else {
        bob += (bob < 0.5 ? 1 : -1) * RULES.MINIGAME.DRIFT_SPEED * dt;
      }
      bob = Math.max(0, Math.min(1, bob));

      // a bite window expires -> fish leaves, back to waiting (gentle, no fail)
      if (phase === 'bite' && now - biteAt > RULES.MINIGAME.BITE_WINDOW_MS) {
        phase = 'wait';
        rod.classList.remove('is-bite');
        ripples.classList.remove('is-bite');
        hint.textContent = 'Ooh, it got away — another one will come! 🐟';
        bar.style.background = 'linear-gradient(90deg, #9fd8e8, #7fc4dd)';
        scheduleBite();
      }

      bar.setAttribute('aria-valuenow', String(Math.round(bob * 100)));
      zoneEl.style.left = `${zone * 100}%`;
      bobberEl.style.left = `${bob * 100}%`;
      raf = requestAnimationFrame(loop);
    }

    function fishEscaped() {
      done = true;
      cancelAnimationFrame(raf);
      rod.classList.remove('is-bite', 'is-pull');
      SFX.playError();
      emit(Topics.MissionFailed, { chapterId, missionIndex, reason: 'fish-escaped' });
      toast('So close! The fish wiggled away — let\'s try again! 💦');
      setTimeout(() => swap(retryScreen()), 900);
    }

    function fishCaught() {
      done = true;
      cancelAnimationFrame(raf);
      rod.classList.remove('is-bite');
      rod.classList.add('is-pull');
      const flyingFish = h('div', {
        style: styles.caughtFish,
        role: 'img',
        'aria-label': 'Fish caught on the line',
      });
      scene.append(flyingFish);
      SFX.playSuccess();
      confetti(30);
      toast('You caught a fish! 🎣✨');
      setTimeout(() => swap(fishCaughtScreen()), 1600);
    }

    scheduleBite();
    last = performance.now();
    raf = requestAnimationFrame(loop);

    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Catch the fish!'),
      h('p', { style: styles.storyBody },
        'When the rod wiggles, a fish is biting! Tap anywhere on the picture ' +
        'when the 🟡 bobber is inside the 🐟 golden zone.'
      ),
      scene,
      hint,
      bar
    );
  }

  function retryScreen() {
    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Whoopsie — splash!'),
      h('p', { style: styles.storyBody },
        'Momo giggles: "That fish is a slippery one! Even grown-up fishermen ' +
        'miss sometimes. Shake your hands and let\'s try again!"'
      ),
      h('p', { style: styles.toolLine },
        h('small', {}, 'Remember: wait for the rod to wiggle, then tap when the 🟡 bobber is inside the golden 🐟 zone!')
      ),
      h('button', {
        class: 'btn btn--secondary btn--big',
        onclick: () => { SFX.playPop(); swap(minigameScreen()); },
      }, 'Try again 🎣')
    );
  }

  /* ---------------- 4. fish caught (part 1 done) ---------------- */

  function fishCaughtScreen() {
    return panel(
      { mascot: '🐒' },
      h('div', {
        style: styles.fishCrest,
        role: 'img',
        'aria-label': 'Fresh fish caught',
      }),
      h('h2', { style: styles.storyTitle }, 'You caught a fish!'),
      h('p', { style: styles.rewardLine }, '🎉 Great catch!'),
      h('p', { style: styles.storyBody },
        'Momo does a happy dance: "Ooh-ooh-AHH! A big, fresh fish for our ' +
        'camping meal! But a fish alone is not a feast…"'
      ),
      h('p', { style: styles.storyBody },
        '"Let\'s take it back to Dapur Rimba and find yummy, healthy things ' +
        'to go with it!"'
      ),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => { SFX.playPop(); swap(kitchenIntroScreen()); },
      }, 'Return to Kitchen 🏡')
    );
  }

  /* ---------------- 5. kitchen intro (part 2) ---------------- */

  function kitchenIntroScreen() {
    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Back at Dapur Rimba!'),
      h('p', { style: styles.storyBody },
        'The fish is resting in the cool basket. Momo claps: "Our camping ' +
        'meal needs a crunchy, healthy sandwich too!"'
      ),
      h('p', { style: styles.storyBody },
        '"Drag the FIVE sandwich ingredients into the basket — watch out ' +
        'for the treat-tricksters!" 🧺'
      ),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => { SFX.playPop(); swap(gatherScreen()); },
      }, 'Let\'s gather! 🧺')
    );
  }

  /* ---------------- 6. gather ingredients (part 3, ONE screen) ---------------- */

  function gatherScreen() {
    const REQUIRED = ['Bread', 'Cucumber', 'Tomato', 'Salad', 'Egg'];

    // shuffle the tray so the correct answers are never clustered together —
    // children must actually look at each food, not just pick the top row
    const trayFoods = [...FOODS];
    for (let i = trayFoods.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [trayFoods[i], trayFoods[j]] = [trayFoods[j], trayFoods[i]];
    }

    const collected = new Set();
    const basketIcons = h('div', { style: styles.basketIcons, 'aria-label': 'Basket contents' });
    const progressFill = h('div', { style: styles.progressFill });
    const progressLabel = h('span', { style: styles.progressLabel }, '0/5');

    function updateProgress() {
      const n = collected.size;
      progressFill.style.width = `${(n / REQUIRED.length) * 100}%`;
      progressLabel.textContent = `${n}/${REQUIRED.length}`;
    }

    function addToBasket(food) {
      collected.add(food.label);
      basketIcons.append(h('span', { style: styles.basketFood }, food.icon));
      updateProgress();
      if (collected.size >= REQUIRED.length) {
        setTimeout(() => swap(completedBasketScreen()), 900);
      }
    }

    // the single gathering surface: food pebbles on the left, basket on the right,
    // everything visible together — no rounds, no scrolling
    const foodTray = h('div', { style: styles.foodTray },
      trayFoods.map((food) => {
        const pebble = h('button', {
          class: 'mission-path',
          style: styles.foodItem,
          'aria-label': `${food.label} — ${food.correct ? 'needed for the sandwich' : 'not for our sandwich'}`,
          draggable: 'true',
          onclick: () => tapFood(food, pebble),
        },
          h('span', { class: 'mission-path__pebble', 'aria-hidden': 'true' },
            h('span', { class: 'mission-path__icon' }, food.icon)
          ),
          h('p', { class: 'mission-path__label' }, food.label)
        );

        // drag & drop + tap both collect
        pebble.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/plain', food.label);
          e.dataTransfer.effectAllowed = 'copy';
        });

        return pebble;
      })
    );

    const basket = h('div', {
      style: styles.basket,
      role: 'region',
      'aria-label': 'Sandwich basket — drop ingredients here',
    },
      h('div', { style: styles.basketEmoji, 'aria-hidden': 'true' }, '🧺'),
      basketIcons
    );

    basket.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      basket.style.transform = 'scale(1.05)';
    });
    basket.addEventListener('dragleave', () => {
      basket.style.transform = 'scale(1)';
    });
    basket.addEventListener('drop', (e) => {
      e.preventDefault();
      basket.style.transform = 'scale(1)';
      const label = e.dataTransfer.getData('text/plain');
      const food = FOODS.find((f) => f.label === label);
      const pebble = foodTray.querySelector(`[aria-label^="${label}"]`);
      if (food) tapFood(food, pebble);
    });

    function tapFood(food, pebble) {
      if (pebble?.dataset.collected === '1') return;

      emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: food.correct });

      if (food.correct) {
        SFX.playSuccess();
        toast(`${food.label} — into the basket! ✅ ${food.lesson}`);
        addToBasket(food);
        if (pebble) {
          pebble.dataset.collected = '1';
          pebble.style.opacity = '0.35';
          pebble.setAttribute('aria-label', `${food.label} — already in the basket!`);
        }
      } else {
        SFX.playError();
        toast(`${food.label}? ${food.lesson}`);
      }
    }

    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Fill the sandwich basket!'),
      h('p', { style: styles.askLine },
        h('em', {}, 'Drag or tap the 5 sandwich ingredients — skip the treat-tricksters!')
      ),
      h('div', { style: styles.gatherRow },
        foodTray,
        h('div', { style: styles.basketCol },
          basket,
          h('div', { style: styles.progressTrack }, progressFill),
          progressLabel
        )
      )
    );
  }

  /* ---------------- 7. completed basket + mission complete (part 4) ---------------- */

  function completedBasketScreen() {
    confetti(30);
    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'A perfect sandwich basket!'),
      h('div', { style: styles.basketRow },
        h('span', { style: styles.basketBig, 'aria-hidden': 'true' }, '🧺'),
        h('ul', { style: styles.basketList, 'aria-label': 'Collected sandwich ingredients' },
          FOODS.filter((f) => f.correct).map((food) =>
            h('li', { style: styles.basketItem },
              h('span', { style: styles.basketItemIcon, 'aria-hidden': 'true' }, food.icon),
              ` ${food.label}`
            )
          )
        )
      ),
      h('p', { style: styles.storyBody },
        'Momo peeks inside: "Bread, cucumber, tomato, salad and egg — all the ' +
        'yummy, healthy things! In the cooking activity we\'ll stack them ' +
        'into a scrumptious sandwich!"'
      ),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => { SFX.playFanfare(); swap(successScreen()); },
      }, 'Next ▶')
    );
  }

  /* ---------------- 8. mission complete ---------------- */

  function successScreen() {
    confetti(40);
    return panel(
      { mascot: '🐒' },
      h('div', {
        style: styles.rewardCrest,
        role: 'img',
        'aria-label': 'Mission complete star',
      }, '⭐'),
      h('h2', { style: styles.storyTitle }, 'Fish caught, basket filled!'),
      h('p', { style: styles.rewardLine }, '⭐ Mission complete!'),
      h('p', { style: styles.storyBody },
        '"A fresh fish from the river and a basket full of healthy ' +
        'ingredients — our camping meal is off to a yummy start!"'
      ),
      h('p', { style: styles.toolLine },
        h('small', {}, 'Next: we cook! Fish on the grill and a stacked sandwich — that\'s Mission 2! 🍳')
      ),
      h('div', { style: styles.buttonRow },
        h('button', {
          class: 'btn btn--secondary btn--big',
          onclick: () => { SFX.playPop(); swap(storyScreen()); },
        }, '↻ Play Again'),
        h('button', {
          class: 'btn btn--primary btn--big',
          // seal the star first, then jump straight into Mission 2
          // (same pattern as chapter 2's missions)
          onclick: () => {
            SFX.playFanfare();
            completeMission('chapter4', 0);
            go('mission', { chapterId: 'chapter4', missionIndex: 1 });
          },
        }, 'Next Mission ▶')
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

  /* --- fishing scene minigame --- */

  scene: {
    position: 'relative',
    width: '100%',
    height: 'clamp(260px, 44vh, 460px)',
    borderRadius: 'var(--r-lg)',
    overflow: 'hidden',
    border: '5px solid rgba(255, 253, 247, 0.95)',
    boxShadow: 'var(--sh-card)',
    // the approved laut.jpg fishing illustration: cover = crop, never stretch
    backgroundImage: 'url("/assets/img/environments/laut.jpg")',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    userSelect: 'none',
    WebkitUserSelect: 'none',
  },

  rod: {
    position: 'absolute',
    bottom: '6%',
    right: '8%',
    width: 'clamp(150px, 22vw, 260px)',
    height: 'clamp(120px, 18vh, 190px)',
    pointerEvents: 'none',
    transformOrigin: '100% 100%', // pivot at the handle (bottom-right)
    // gentle idle bob; the .is-bite/.is-pull classes swap the animation
    animation: 'rod-idle 3.2s ease-in-out infinite',
  },

  rodLine: {
    position: 'absolute',
    top: '2%',
    right: '2%',
    width: '3px',
    height: '78%',
    background: 'rgba(20, 40, 60, 0.65)',
    borderRadius: '2px',
    transformOrigin: 'top center',
    animation: 'rodline-sway 2.6s ease-in-out infinite',
  },

  ripples: {
    position: 'absolute',
    left: '34%',
    top: '58%',
    width: 'clamp(70px, 10vw, 120px)',
    height: 'clamp(70px, 10vw, 120px)',
    transform: 'translate(-50%, -50%)',
    pointerEvents: 'none',
    borderRadius: '50%',
    border: '3px solid rgba(255, 255, 255, 0.55)',
    boxShadow: '0 0 0 8px rgba(255, 255, 255, 0.18)',
    opacity: 0.6,
    animation: 'ripple-pulse 2.4s ease-out infinite',
  },

  tapZone: {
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

  sceneHint: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    color: 'var(--c-text-title)',
    fontSize: 'var(--fs-lg)',
  },

  caughtFish: {
    position: 'absolute',
    left: '42%',
    top: '34%',
    width: 'clamp(120px, 20vw, 220px)',
    aspectRatio: '1.6',
    backgroundImage: 'url("/assets/img/fish.png")',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    filter: 'drop-shadow(0 4px 6px rgba(7,59,76,0.35))',
    pointerEvents: 'none',
    animation: 'fish-fly 1.5s var(--ease-bounce) both',
  },

  /* --- part 1 catch screen --- */

  fishCrest: {
    width: 'clamp(130px, 22vw, 230px)',
    aspectRatio: '1.6',
    borderRadius: 'var(--r-lg)',
    backgroundImage: 'url("/assets/img/fish.png")',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    filter: 'drop-shadow(0 4px 6px rgba(7,59,76,0.35))',
    animation: 'fish-flop 1.6s ease-in-out infinite',
  },

  /* --- part 3 gather screen (one screen, everything visible) --- */

  gatherRow: {
    display: 'flex',
    gap: 'var(--sp-4)',
    width: '100%',
    alignItems: 'flex-start',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },

  foodTray: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))',
    gap: 'var(--sp-2)',
    flex: '1 1 380px',
    maxWidth: '560px',
    justifyContent: 'center',
  },

  foodItem: {
    padding: '4px',
    margin: 0,
  },

  basketCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 'var(--sp-2)',
    flex: '0 1 220px',
  },

  basket: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '2px',
    width: 'clamp(150px, 20vw, 210px)',
    padding: 'var(--sp-3) var(--sp-2)',
    borderRadius: 'var(--r-lg)',
    background: 'var(--c-c4-soft)',
    border: '4px dashed var(--c-c4)',
    transition: 'transform 200ms var(--ease-bounce)',
    minHeight: '110px',
  },

  basketEmoji: {
    fontSize: 'clamp(2.6rem, 4.5vw, 3.6rem)',
    lineHeight: 1,
  },

  basketIcons: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px',
    justifyContent: 'center',
    maxWidth: '160px',
  },

  basketFood: {
    fontSize: '1.8rem',
    lineHeight: 1,
    animation: 'layer-drop 320ms var(--ease-bounce) both',
  },

  progressTrack: {
    width: '100%',
    height: 'clamp(18px, 3vh, 26px)',
    borderRadius: 'var(--r-pill)',
    background: 'var(--c-c4-soft)',
    border: '3px solid var(--c-c4)',
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    width: '0%',
    borderRadius: 'var(--r-pill)',
    background: 'linear-gradient(90deg, var(--c-green-soft), var(--c-green))',
    transition: 'width 300ms var(--ease-bounce)',
  },

  progressLabel: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 'var(--fs-lg)',
    color: 'var(--c-green-deep)',
  },

  /* --- part 4 completed basket --- */

  basketRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--sp-4)',
    flexWrap: 'wrap',
    width: '100%',
  },

  basketBig: {
    fontSize: 'clamp(4.5rem, 9vw, 7rem)',
    lineHeight: 1,
    filter: 'drop-shadow(0 4px 6px rgba(7,59,76,0.25))',
    animation: 'fish-flop 1.6s ease-in-out infinite',
  },

  basketList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    textAlign: 'left',
  },

  basketItem: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 'var(--fs-lg)',
    color: 'var(--c-text-title)',
    background: 'var(--c-c4-soft)',
    border: '3px solid var(--c-c4)',
    borderRadius: 'var(--r-pill)',
    padding: '8px 20px',
  },

  basketItemIcon: {
    fontSize: 'clamp(1.3rem, 2.2vw, 1.8rem)',
  },

  barEl: {
    position: 'relative',
    width: 'min(70%, 560px)',
    height: 'clamp(52px, 8vh, 76px)',
    borderRadius: 'var(--r-pill)',
    background: 'linear-gradient(90deg, #9fd8e8, #7fc4dd)',
    border: '4px solid rgba(255, 253, 247, 0.95)',
    boxShadow: 'var(--sh-card)',
    overflow: 'hidden',
    touchAction: 'manipulation',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    transition: 'background 200ms ease',
  },

  zoneEl: {
    position: 'absolute',
    top: '4px',
    height: 'calc(100% - 8px)',
    width: '30%',
    borderRadius: 'var(--r-md)',
    background: 'repeating-linear-gradient(45deg, rgba(255, 209, 102, 0.85) 0 12px, rgba(255, 224, 130, 0.85) 12px 24px)',
    border: '3px solid var(--c-yellow)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 'clamp(1.5rem, 2.4vw, 2.1rem)',
    pointerEvents: 'none',
    left: '12%',
    transition: 'none',
  },

  bobberEl: {
    position: 'absolute',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    fontSize: 'clamp(1.7rem, 2.8vw, 2.5rem)',
    lineHeight: 1,
    filter: 'drop-shadow(0 2px 3px rgba(7,59,76,0.3))',
    pointerEvents: 'none',
    left: '50%',
    willChange: 'left',
  },

  fishReveal: {
    fontSize: 'clamp(4.5rem, 9vw, 7rem)',
    lineHeight: 1,
    animation: 'fish-flop 1.2s ease-in-out infinite',
  },

  rewardCrest: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 'clamp(96px, 14vw, 140px)',
    height: 'clamp(96px, 14vw, 140px)',
    borderRadius: '50%',
    fontSize: 'clamp(3rem, 5vw, 4.4rem)',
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

// keyframes + animation state classes for the fishing scene (injected once)
if (!document.getElementById('ls-mission1-keyframes')) {
  const keyframes = document.createElement('style');
  keyframes.id = 'ls-mission1-keyframes';
  keyframes.textContent = `
@keyframes fish-flop {
  0%, 100% { transform: rotate(-6deg) scale(1); }
  50%      { transform: rotate(6deg) scale(1.08); }
}

@keyframes layer-drop {
  from { opacity: 0; transform: translateY(-18px) scale(0.8); }
  to   { opacity: 1; transform: none; }
}

/* --- fishing scene animations --- */

/* rod idles: gentle up-down while waiting */
@keyframes rod-idle {
  0%, 100% { transform: rotate(2deg) translateY(0); }
  50%      { transform: rotate(4deg) translateY(-8px); }
}

/* line sways naturally */
@keyframes rodline-sway {
  0%, 100% { transform: rotate(-3deg); }
  50%      { transform: rotate(3deg); }
}

/* ripples pulse where the line meets the water */
@keyframes ripple-pulse {
  0%   { transform: translate(-50%, -50%) scale(0.5); opacity: 0.7; }
  100% { transform: translate(-50%, -50%) scale(1.5); opacity: 0; }
}

/* a fish bites: the rod shakes noticeably */
.fish-rod.is-bite {
  animation: rod-bite 0.28s ease-in-out infinite !important;
}
@keyframes rod-bite {
  0%, 100% { transform: rotate(0deg) translateY(4px); }
  25%      { transform: rotate(-7deg) translateY(-2px); }
  75%      { transform: rotate(7deg) translateY(6px); }
}
.fish-rod.is-bite .fish-rodline {
  animation: rodline-bite 0.28s ease-in-out infinite !important;
}
@keyframes rodline-bite {
  0%, 100% { transform: rotate(-6deg); }
  50%      { transform: rotate(8deg); }
}
.fish-ripples.is-bite {
  animation: ripple-bite 0.5s ease-out infinite !important;
  opacity: 1 !important;
}
@keyframes ripple-bite {
  0%   { transform: translate(-50%, -50%) scale(0.4); opacity: 0.95; }
  100% { transform: translate(-50%, -50%) scale(1.8); opacity: 0; }
}

/* catch: the rod pulls sharply upward */
.fish-rod.is-pull {
  animation: rod-pull 1.4s var(--ease-bounce) both !important;
}
@keyframes rod-pull {
  0%   { transform: rotate(4deg) translateY(0); }
  30%  { transform: rotate(-26deg) translateY(-30px); }
  100% { transform: rotate(-20deg) translateY(-22px); }
}

/* the caught fish flies up out of the water */
@keyframes fish-fly {
  0%   { transform: translate(-50%, 90px) scale(0.4) rotate(30deg); opacity: 0; }
  35%  { transform: translate(-50%, -30px) scale(1.15) rotate(-12deg); opacity: 1; }
  70%  { transform: translate(-50%, -10px) scale(1) rotate(8deg); opacity: 1; }
  100% { transform: translate(-50%, -26px) scale(1) rotate(-4deg); opacity: 1; }
}
`;
  document.head.append(keyframes);
}
