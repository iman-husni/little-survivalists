/**
 * mission2-clean-prepare.js — Chapter 4, Mission 2: Clean and Prepare Ingredients
 *
 * Fish caught, basket filled — now Momo teaches kitchen hygiene before
 * the big cook. Three activities in one continuous mission:
 *
 *   1. Story        — why we prepare food cleanly.
 *   2. Wash hands   — drag-and-drop in the right order: water to wet,
 *                     soap to clean, water again to rinse, tissue to
 *                     dry; the hands picture changes after each step.
 *   3. Wash veggies — drag (or tap) cucumber, tomato and lettuce to the
 *                     basin; each gets a sparkle-clean animation.
 *   4. Chop board   — drag each ingredient onto the big board, tap the
 *                     board to chop with the grown-up, and the chopped
 *                     pieces hop onto the plate before the next one.
 *   5. Success      — star + "Play Again ↻" / "Next Mission ▶" (seals the
 *                     star and jumps straight into Mission 3, the same
 *                     completion pattern as chapter 2's missions).
 *
 * Same shell as the other chapter missions: inline styles over shared
 * design tokens, pebble choices, retry + continue on the final screen.
 */

import { h, clear } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { completeMission } from '/js/game/core/state.js';
import { emit, Topics } from '/js/game/core/events.js';
import { toast, confetti } from '/js/game/components/feedback.js';
import { SFX } from '/js/game/sfx.js';
import { ensureC4MissionLayout } from './c4-mission-layout.js';

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

/* Activity 1 is a drag-and-drop routine in strict order: drag the water
   to wet the hands, the soap to clean them, the water again to rinse,
   and the tissue to dry them. The hands illustration changes after each
   step to show the progress. */
const WASH_STEPS = [
  {
    icon: '💧',
    label: 'Water',
    phase: 'wet',
    wrong: 'Oops! Start with the water — wet those muddy hands! 💧',
    done: 'Splash! The hands are all wet! 💧',
  },
  {
    icon: '🧼',
    label: 'Soap',
    phase: 'soapy',
    wrong: 'Not yet! Wet the hands with water first — soap loves wet hands! 💧',
    done: 'Scrub-a-dub! Bubbles are cleaning the hands! 🫧',
  },
  {
    icon: '💧',
    label: 'Water again',
    phase: 'rinsed',
    wrong: 'Water comes after the soap — scrub with bubbles first! 🧼',
    done: 'Rinse, rinse — all the bubbles are gone! 💦',
  },
  {
    icon: '🧻',
    label: 'Tissue',
    phase: 'clean',
    wrong: 'Pat, pat — wait! Rinse the bubbles away before drying! 💦',
    done: 'Pat, pat… all dry and squeaky clean! ✨',
  },
];

/* Illustration for each hand state — the four supplied images in order:
   hand1 (muddy) at the start and after the first water (water alone
   doesn't clean mud), hand_soapy after the soap, hand_wet after the
   rinse, and hand2 (clean, dry hands) after the tissue. */
const HAND_IMAGES = {
  dirty:   { url: 'url("/assets/img/hand-dirty.png")', label: 'Muddy hands that need washing' },
  wet:     { url: 'url("/assets/img/hand-dirty.png")', label: 'Wet muddy hands' },
  soapy:   { url: 'url("/assets/img/hand-soapy.png")', label: 'Soapy hands covered in bubbles' },
  rinsed:  { url: 'url("/assets/img/hand-wet.png")', label: 'Rinsed hands, bubbles washed away' },
  clean:   { url: 'url("/assets/img/hand-clean.png")', label: 'Clean dry hands' },
};

const VEGGIES = [
  { icon: '🥒', label: 'Cucumber', img: '/assets/img/cucumber.png' },
  { icon: '🍅', label: 'Tomato', img: '/assets/img/tomato.png' },
  { icon: '🥬', label: 'Lettuce', img: '/assets/img/lettuce.png' },
];

/* The chopping board gets three ingredients (no lettuce — it goes
   straight into the sandwich later). Tapping an item places the whole
   ingredient on the board, then a grown-up chop turns it into the
   chopped version. */
const BOARD_ITEMS = [
  { icon: '🥒', label: 'Cucumber', img: '/assets/img/cucumber.png', chopped: '/assets/img/cucumber_chopped.png' },
  { icon: '🍅', label: 'Tomato', img: '/assets/img/tomato.png', chopped: '/assets/img/tomato_chopped.png' },
  { icon: '🥚', label: 'Egg', img: '/assets/img/egg.png', chopped: '/assets/img/egg_chopped.png' },
];

/* ================================================================== */
/* Mission module                                                      */
/* ================================================================== */

/**
 * Render Mission 2.
 * @param {Object} opts
 * @param {string} opts.chapterId
 * @param {number} opts.missionIndex 0-based
 * @param {() => void} opts.onComplete called when the mission finishes
 */
export function cleanPrepareMission({ chapterId, missionIndex, onComplete }) {
  ensureC4MissionLayout();

  const root = h('section', {
    class: 'mission-shell__placeholder c4-mission',
    style: { gap: '0' },
    'aria-label': 'Clean and Prepare Ingredients',
  });

  root.append(storyScreen());
  return root;

  /* ---------------- 1. story ---------------- */

  function storyScreen() {
    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Clean hands, yummy food!'),
      h('p', { style: styles.storyBody },
        'Momo holds up the basket: "Ooh-ooh! Before we cook, every little ' +
        'chef must get squeaky clean — dirty hands make tummies ache!"'
      ),
      h('p', { style: styles.storyBody },
        '"Let\'s wash our hands, rinse our veggies, and lay everything out ' +
        'ready for cooking!" 🧼'
      ),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => {
          SFX.playPop();
          emit(Topics.MissionStarted, { chapterId, missionIndex });
          swap(washHandsScreen());
        },
      }, 'Let\'s get clean! 🧼')
    );
  }

  /* ---------------- 2. wash hands (drag & drop: water → soap → water → tissue) ---------------- */

  function washHandsScreen() {
    /* Drag-and-drop in strict order: the water wets the muddy hands, the
       soap cleans them, the water again rinses the bubbles away, and the
       tissue dries them. The big illustration sits on the left (the drop
       target) and the plain draggable icons sit on the right — everything
       visible on one screen. The illustration changes state after each
       step (wet → soapy → rinsed → clean). */

    let step = 0;        // index into WASH_STEPS: which item is next
    let busy = false;    // true while a step animation is playing

    // --- left: the hands illustration (the drop target) ---
    const hands = h('div', {
      class: 'wash-dropzone',
      style: styles.handImage,
      role: 'region',
      'aria-label': 'Drop zone — muddy hands that need washing',
    });

    // the emoji "ghost" that follows the pointer while dragging
    const dragGhost = h('div', {
      class: 'wash-drag-ghost',
      style: styles.dragGhost,
      'aria-hidden': 'true',
    });

    // --- right: the plain draggable icons (no boxes), in order ---
    const itemIcons = WASH_STEPS.map((item, i) => {
      const icon = h('div', {
        class: 'wash-drag-item',
        style: styles.washIcon,
        role: 'button',
        tabindex: '0',
        'aria-label': `${item.label} — drag onto the hands`,
        onclick: () => applyItem(i), // tap fallback for touch screens
      }, item.icon);

      // pointer-based drag: an emoji ghost follows the finger/cursor,
      // dropping over the hands applies the item
      icon.addEventListener('pointerdown', (e) => {
        if (busy || icon.dataset.done === '1') return;
        e.preventDefault();
        startDrag(e, icon, item);
      });
      // keyboard fallback: Enter/Space applies like a tap
      icon.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); applyItem(i); }
      });

      return icon;
    });

    /* ---- pointer drag: ghost follows the pointer, hands are the target ---- */

    let drag = null; // { icon, item, x, y }

    function startDrag(e, icon, item) {
      drag = { icon, item, x: e.clientX, y: e.clientY };

      dragGhost.textContent = item.icon;
      dragGhost.style.display = 'block';
      moveGhost(e.clientX, e.clientY);
      if (!document.body.contains(dragGhost)) document.body.append(dragGhost);

      icon.classList.add('is-dragging');
      icon.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        if (!drag) return;
        drag.x = ev.clientX;
        drag.y = ev.clientY;
        moveGhost(ev.clientX, ev.clientY);
        hands.classList.toggle('is-drop-hover', isOverHands(ev.clientX, ev.clientY));
      };

      const onUp = (ev) => {
        icon.removeEventListener('pointermove', onMove);
        icon.removeEventListener('pointerup', onUp);
        icon.removeEventListener('pointercancel', onCancel);
        endDrag();
        if (drag) {
          const dropped = isOverHands(ev.clientX, ev.clientY);
          const itemIndex = WASH_STEPS.findIndex((s) => s.label === drag.item.label);
          drag = null;
          if (dropped) applyItem(itemIndex);
        }
      };

      const onCancel = () => {
        icon.removeEventListener('pointermove', onMove);
        icon.removeEventListener('pointerup', onUp);
        icon.removeEventListener('pointercancel', onCancel);
        drag = null;
        endDrag();
      };

      icon.addEventListener('pointermove', onMove);
      icon.addEventListener('pointerup', onUp);
      icon.addEventListener('pointercancel', onCancel);
    }

    function endDrag() {
      dragGhost.style.display = 'none';
      itemIcons.forEach((p) => p.classList.remove('is-dragging'));
      hands.classList.remove('is-drop-hover');
    }

    function moveGhost(x, y) {
      dragGhost.style.left = `${x}px`;
      dragGhost.style.top = `${y}px`;
    }

    function isOverHands(x, y) {
      const r = hands.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }

    const stepLabel = h('p', { style: styles.stepLabel }, 'Step 1 of 4: Water');
    let hint = h('p', { style: styles.sceneHint }, 'Drag the 💧 Water onto the muddy hands!');

    function applyItem(i) {
      if (busy) return;
      const icon = itemIcons[i];

      if (icon.dataset.done === '1') {
        SFX.playPop();
        toast(`${WASH_STEPS[i].label} is already used! ✅`);
        return;
      }
      if (i !== step) {
        // gentle feedback: wrong order, same screen, simply try again
        SFX.playError();
        emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: false });
        toast(WASH_STEPS[i].wrong);
        return;
      }

      const item = WASH_STEPS[i];
      SFX.playSuccess();
      emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: true });
      busy = true;
      icon.dataset.done = '1';
      icon.style.opacity = '0.35';
      icon.setAttribute('aria-label', `${item.label} — used!`);
      toast(item.done);

      playStepAnimation(item.phase, () => {
        step += 1;
        busy = false;
        advanceUI();
      });
    }

    /* ---- each step swaps the hands illustration + a burst of effects ---- */

    function playStepAnimation(nextPhase, done) {
      // the real artwork carries the state change (dirty → wet → soapy → rinsed → clean)
      hands.style.backgroundImage = HAND_IMAGES[nextPhase].url;
      hands.setAttribute('aria-label', HAND_IMAGES[nextPhase].label);

      if (nextPhase === 'wet' || nextPhase === 'rinsed') {
        spawnOverlays(hands, styles.waterDrop, ['💧', '💦', '💧', '💦', '💧', '💦', '💧', '💦']);
        setTimeout(done, 1400);
      } else if (nextPhase === 'soapy') {
        spawnOverlays(hands, styles.foamBubble, ['🫧', '🧼', '🫧', '🫧', '🫧', '🫧', '🫧', '🫧'], 22);
        setTimeout(done, 1600);
      } else {
        spawnOverlays(hands, styles.drySparkle, ['✨', '✨', '✨', '✨', '✨', '✨'], 30);
        setTimeout(done, 1300);
      }
    }

    function spawnOverlays(container, style, icons, topPct) {
      icons.forEach((icon, k) => {
        const s = h('span', { style, 'aria-hidden': 'true' }, icon);
        s.style.left = `${10 + (80 * (k + 0.5)) / icons.length}%`;
        if (topPct != null) s.style.top = `${topPct + ((k * 37) % 55)}%`;
        s.style.animationDelay = `${(k % 3) * 90}ms`;
        container.append(s);
        setTimeout(() => s.remove(), 1300);
      });
    }

    function advanceUI() {
      // clear the highlight from the item that was just used
      itemIcons.forEach((p) => { p.style.boxShadow = ''; });

      if (step >= WASH_STEPS.length) {
        stepLabel.textContent = 'All four steps done!';
        const doneMsg = h('p', { style: styles.washDone }, 'Great job! Your hands are clean! ✨');
        hint.replaceWith(doneMsg);
        hint = doneMsg;
        confetti(20);
        toast('Squeaky clean! ✨🙌');
        setTimeout(() => swap(washVeggiesScreen()), 2000);
        return;
      }

      const item = WASH_STEPS[step];
      stepLabel.textContent = `Step ${step + 1} of 4: ${item.label}`;
      hint.textContent = `Drag the ${item.icon} ${item.label} onto the hands!`;
      itemIcons[step].style.boxShadow = '0 0 0 6px rgba(255, 224, 130, 0.9)';
    }

    // highlight the first item to grab
    itemIcons[0].style.boxShadow = '0 0 0 6px rgba(255, 224, 130, 0.9)';

    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Wash your hands!'),
      h('p', { style: styles.askLine },
        h('em', {}, 'Momo gasps: "Ooh-ooh! Muddy hands! Water, soap, water again, then tissue — in the right order!"')
      ),
      h('div', { style: styles.washRow },
        hands,
        h('div', { style: styles.washItems }, ...itemIcons)
      ),
      stepLabel,
      hint
    );
  }

  /* ---------------- 3. wash vegetables ---------------- */

  function washVeggiesScreen() {
    /* Big veggies on top, a big water basin below. Drag one over the basin
       (a large ghost follows the finger, the basin puffs up) and drop it in,
       or simply tap a veggie and it hops into the basin by itself. Either
       way: droplets splash, a sparkly washed copy lands in the basin. */

    const washed = new Set();

    const basin = h('div', {
      class: 'wash-basin',
      style: styles.basin,
      role: 'region',
      'aria-label': 'Washing basin — drag vegetables here',
    },
      h('div', { style: styles.basinWater, 'aria-hidden': 'true' }, '💦'),
      h('div', { style: styles.basinTray, 'aria-label': 'Washed vegetables' })
    );

    const tray = basin.querySelector('[aria-label="Washed vegetables"]');

    /* splash droplets burst out of the basin on every wash */
    function spawnSplash(container) {
      for (let k = 0; k < 8; k++) {
        const drop = h('span', {
          class: 'splash-drop',
          'aria-hidden': 'true',
        }, '💦');
        // spread the droplets across the basin, staggered in time
        drop.style.left = `${8 + (84 * (k + 0.5)) / 8}%`;
        drop.style.top = `${34 + ((k * 37) % 30)}%`;
        drop.style.animationDelay = `${(k % 3) * 70}ms`;
        container.append(drop);
        setTimeout(() => drop.remove(), 1100);
      }
    }

    function wash(veggie, pebble) {
      if (washed.has(veggie.label)) return;
      SFX.playSuccess();
      emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: true });

      washed.add(veggie.label);
      pebble.dataset.washed = '1';
      pebble.style.opacity = '0.35';
      pebble.setAttribute('aria-label', `${veggie.label} — washed and sparkling!`);

      // splash + the basin celebrates
      spawnSplash(basin);
      basin.classList.add('is-washing');
      setTimeout(() => basin.classList.remove('is-washing'), 600);

      // a washed copy appears in the basin, twinkling
      tray.append(
        h('span', { style: styles.washedVeggie, role: 'img', 'aria-label': `${veggie.label} washed` },
          h('span', {
            style: {
              ...styles.vegImg,
              width: 'clamp(84px, 12vw, 118px)',
              height: 'clamp(84px, 12vw, 118px)',
              backgroundImage: `url("${veggie.img}")`,
            },
            'aria-hidden': 'true',
          }),
          h('span', { style: styles.washSparkle, 'aria-hidden': 'true' }, '✨')
        )
      );
      toast(`${veggie.label} is sparkling clean! 💦`);

      if (washed.size >= VEGGIES.length) {
        setTimeout(() => {
          toast('All the veggies are clean!');
          setTimeout(() => swap(chopBoardScreen()), 800);
        }, 600);
      }
    }

    /* ---- pointer drag: a large ghost veggie follows the finger ---- */

    const dragGhost = h('div', {
      class: 'veggie-drag-ghost',
      'aria-hidden': 'true',
    });

    let suppressTapUntil = 0; // brief no-tap window right after a drag

    function isOverBasin(x, y) {
      const r = basin.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }

    function endDrag() {
      dragGhost.style.display = 'none';
      dragGhost.style.backgroundImage = 'none';
      basin.classList.remove('is-drop-hover');
      vegPebbles.forEach((p) => p.classList.remove('is-dragging'));
    }

    function startDrag(e, pebble, veggie) {
      if (washed.has(veggie.label)) return;
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;

      dragGhost.style.backgroundImage = `url("${veggie.img}")`;
      dragGhost.style.display = 'block';
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
      if (!document.body.contains(dragGhost)) document.body.append(dragGhost);

      pebble.classList.add('is-dragging');
      pebble.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) moved = true;
        dragGhost.style.left = `${ev.clientX}px`;
        dragGhost.style.top = `${ev.clientY}px`;
        basin.classList.toggle('is-drop-hover', isOverBasin(ev.clientX, ev.clientY));
      };

      const onUp = (ev) => {
        pebble.removeEventListener('pointermove', onMove);
        pebble.removeEventListener('pointerup', onUp);
        pebble.removeEventListener('pointercancel', onCancel);
        endDrag();
        if (moved) {
          // a real drag: drop over the basin washes the veggie
          suppressTapUntil = performance.now() + 400;
          if (isOverBasin(ev.clientX, ev.clientY)) {
            wash(veggie, pebble);
          }
        }
      };

      const onCancel = () => {
        pebble.removeEventListener('pointermove', onMove);
        pebble.removeEventListener('pointerup', onUp);
        pebble.removeEventListener('pointercancel', onCancel);
        endDrag();
      };

      pebble.addEventListener('pointermove', onMove);
      pebble.addEventListener('pointerup', onUp);
      pebble.addEventListener('pointercancel', onCancel);
    }

    /* ---- tap fallback: the veggie hops into the basin by itself ---- */

    function tapWash(veggie, pebble) {
      if (washed.has(veggie.label)) return;
      if (performance.now() < suppressTapUntil) return; // just finished a drag

      // the pebble jumps up, shrinks and fades — then the basin takes over
      pebble.classList.add('is-hopping');
      setTimeout(() => {
        wash(veggie, pebble);
        pebble.classList.remove('is-hopping');
        pebble.style.opacity = '0.35';
      }, 480);
    }

    const vegPebbles = VEGGIES.map((v) => {
      const pebble = h('button', {
        class: 'mission-path veggie-pebble',
        'aria-label': `${v.label} — needs washing`,
        onclick: () => tapWash(v, pebble),
      },
        h('span', { class: 'mission-path__pebble', 'aria-hidden': 'true' },
          h('span', {
            style: { ...styles.vegImg, backgroundImage: `url("${v.img}")` },
            role: 'img',
          })
        ),
        h('p', { class: 'mission-path__label' }, v.label)
      );
      pebble.addEventListener('pointerdown', (e) => {
        if (washed.has(v.label)) return;
        startDrag(e, pebble, v);
      });
      // keyboard: Enter/Space washes like a tap
      pebble.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tapWash(v, pebble); }
      });
      return pebble;
    });

    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Wash the vegetables!'),
      h('p', { style: styles.askLine },
        h('em', {}, 'Drag or tap each veggie into the basin — splash, splash!')
      ),
      h('div', { class: 'mission-paths', style: styles.vegRow }, vegPebbles),
      basin
    );
  }

  /* ---------------- 4. chopping board ---------------- */

  function chopBoardScreen() {
    /* Two-column layout: ingredients on the left, the big board on the
       right. Drag (or tap) one ingredient onto the board — it lands whole
       and waits. Then tap the board (the grown-up helps) to chop it: the
       pieces wiggle with a chop-shake and hop over to the plate below.
       Only after an ingredient is plated can the next one be dragged. */

    const placed = new Set();  // labels already plated (chopped + on plate)
    let chopping = false;      // true while a chop animation is playing
    let waitingPebble = null;  // pebble of the ingredient waiting on the board
    let suppressClickUntil = 0; // brief no-click window right after a drag
    let dragMoved = false;     // did the current drag move at all?

    // --- right: the big board with a plate below it ---
    const boardTray = h('div', {
      style: styles.boardTray,
      'aria-label': 'The ingredient waiting on the board',
      role: 'region',
    });

    const chopHint = h('p', {
      style: styles.chopHint,
      role: 'button',
      tabindex: '0',
      'aria-label': 'Tap the board to chop with the grown-up',
    }, '🔪 Tap the board to chop!');

    const board = h('div', {
      class: 'chop-board',
      style: styles.board,
      role: 'button',
      tabindex: '0',
      'aria-label': 'Big chopping board — drag an ingredient here, then tap to chop',
    },
      h('span', { style: styles.boardGrownup, role: 'img', 'aria-label': 'Grown-up watching' }, '🧑‍🍳'),
      boardTray,
      chopHint,
    );

    // --- the plate collects the chopped pieces ---
    const plate = h('div', {
      style: styles.plate,
      role: 'region',
      'aria-label': 'Plate of chopped ingredients',
    },
      h('span', { style: styles.plateEmoji, 'aria-hidden': 'true' }, '🍽️'),
      h('div', { style: styles.plateTray, 'aria-label': 'Chopped ingredients on the plate' })
    );
    const plateTray = plate.querySelector('[aria-label="Chopped ingredients on the plate"]');

    const chopBtn = () => {
      const waiting = board.dataset.waiting;
      if (!waiting || chopping) return;
      chopItem(waiting);
    };
    board.addEventListener('pointerdown', (e) => { e.preventDefault(); chopBtn(); });
    board.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); chopBtn(); }
    });
    chopHint.addEventListener('pointerdown', (e) => { e.preventDefault(); chopBtn(); });

    function setBoardState() {
      const remaining = BOARD_ITEMS.filter((item) => !placed.has(item.label)).length;
      const waiting = board.dataset.waiting;
      board.classList.toggle('is-ready', !!waiting);
      board.classList.toggle('is-empty', !waiting);
      chopHint.style.display = waiting ? 'block' : 'none';
      if (!waiting && remaining === 0) {
        chopHint.textContent = 'All chopped and plated! 🎉';
        chopHint.style.display = 'block';
        chopHint.onclick = null;
        chopHint.style.cursor = 'default';
      }
    }

    /* ---- drag & drop: ingredients (left) onto the board (right) ---- */

    // the emoji ghost that follows the pointer while dragging
    const dragGhost = h('div', {
      class: 'wash-drag-ghost',
      style: styles.chopGhost,
      'aria-hidden': 'true',
    });

    function isOverBoard(x, y) {
      const r = board.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }

    function startDrag(e, pebble, item) {
      if (placed.has(item.label) || chopping) return;
      dragMoved = false;
      const startX = e.clientX;
      const startY = e.clientY;

      dragGhost.textContent = item.icon;
      dragGhost.style.display = 'block';
      dragGhost.style.backgroundImage = `url("${item.img}")`;
      moveGhost(e.clientX, e.clientY);
      if (!document.body.contains(dragGhost)) document.body.append(dragGhost);

      pebble.classList.add('is-dragging');
      pebble.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) dragMoved = true;
        moveGhost(ev.clientX, ev.clientY);
        board.classList.toggle('is-drop-hover', isOverBoard(ev.clientX, ev.clientY));
      };

      const onUp = (ev) => {
        pebble.removeEventListener('pointermove', onMove);
        pebble.removeEventListener('pointerup', onUp);
        pebble.removeEventListener('pointercancel', onCancel);
        dragGhost.style.display = 'none';
        dragGhost.style.backgroundImage = 'none';
        pebble.classList.remove('is-dragging');
        board.classList.remove('is-drop-hover');
        if (!dragMoved) {
          // a plain tap: let the trailing click do the placement
          drag = null;
          return;
        }
        // a real drag ends outside the pebble: swallow the trailing click
        suppressClickUntil = performance.now() + 400;
        if (isOverBoard(ev.clientX, ev.clientY)) {
          placeOnBoard(item, pebble);
        }
        drag = null;
      };

      const onCancel = () => {
        pebble.removeEventListener('pointermove', onMove);
        pebble.removeEventListener('pointerup', onUp);
        pebble.removeEventListener('pointercancel', onCancel);
        dragGhost.style.display = 'none';
        dragGhost.style.backgroundImage = 'none';
        pebble.classList.remove('is-dragging');
        board.classList.remove('is-drop-hover');
        drag = null;
      };

      drag = { item, pebble };
      pebble.addEventListener('pointermove', onMove);
      pebble.addEventListener('pointerup', onUp);
      pebble.addEventListener('pointercancel', onCancel);
    }

    let drag = null;

    function moveGhost(x, y) {
      dragGhost.style.left = `${x}px`;
      dragGhost.style.top = `${y}px`;
    }

    function placeOnBoard(item, pebble) {
      if (board.dataset.waiting) {
        SFX.playError();
        toast('Chop this one first! Tap the board! 🔪');
        return;
      }

      SFX.playPop();
      emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: true });
      board.dataset.waiting = item.label;
      waitingPebble = pebble;
      pebble.dataset.onBoard = '1';
      pebble.style.opacity = '0.35';
      pebble.setAttribute('aria-label', `${item.label} — on the board, waiting to be chopped`);
      setBoardState();

      // the whole ingredient lands on the board, ready to chop
      boardTray.append(
        h('span', {
          style: { ...styles.boardItem, backgroundImage: `url("${item.img}")` },
          role: 'img',
          'aria-label': `${item.label} waiting to be chopped`,
        })
      );
      toast(`${item.label} is on the board — tap to chop! 🪵`);
    }

    function chopItem(label) {
      const item = BOARD_ITEMS.find((i) => i.label === label);
      if (!item) return;
      chopping = true;
      SFX.playSuccess();

      const boardItemEl = boardTray.firstElementChild;

      // chop with the grown-up: quick chop-shake + swap to chopped image
      boardItemEl.style.backgroundImage = `url("${item.chopped}")`;
      boardItemEl.setAttribute('aria-label', `${item.label} chopped`);
      boardItemEl.classList.add('is-chopped');
      emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: true });
      toast(`Chop chop! ${item.label} sliced and ready! 🔪`);

      // after a beat, the chopped pieces hop onto the plate
      setTimeout(() => {
        if (!boardTray.contains(boardItemEl)) return;

        plateTray.append(
          h('span', {
            style: { ...styles.plateItem, backgroundImage: `url("${item.chopped}")` },
            role: 'img',
            'aria-label': `${item.label} chopped`,
          })
        );
        boardItemEl.remove();
        delete board.dataset.waiting;
        placed.add(item.label);
        if (waitingPebble) {
          waitingPebble.style.opacity = '0.35';
          waitingPebble.setAttribute('aria-label', `${item.label} — chopped and plated! ✅`);
          waitingPebble.disabled = true;
          waitingPebble = null;
        }
        chopping = false;
        setBoardState();

        if (placed.size >= BOARD_ITEMS.length) {
          setTimeout(() => swap(completeScreen()), 1200);
        } else {
          toast('Now drag the next ingredient onto the board! 🥒');
        }
      }, 900);
    }

    // --- left: the ingredients, drag or tap to place ---
    const itemPebbles = BOARD_ITEMS.map((item) => {
      const pebble = h('button', {
        class: 'mission-path',
        'aria-label': `${item.label} — drag onto the chopping board`,
        draggable: 'true',
        style: styles.foodItemPebble,
        onclick: () => {
          if (performance.now() < suppressClickUntil) return; // just finished a drag
          if (drag) return;
          if (placed.has(item.label)) return;
          if (pebble.dataset.onBoard === '1') return;
          if (board.dataset.waiting) {
            toast('Chop this one first! Tap the board! 🔪');
            return;
          }
          placeOnBoard(item, pebble);
        },
      },
        h('span', { class: 'mission-path__pebble', 'aria-hidden': 'true' },
          h('span', {
            style: { ...styles.vegImg, backgroundImage: `url("${item.img}")` },
            role: 'img',
          })
        ),
        h('p', { class: 'mission-path__label' }, item.label)
      );
      pebble.addEventListener('dragstart', (e) => {
        if (placed.has(item.label) || pebble.dataset.onBoard === '1') {
          e.preventDefault();
          return;
        }
        e.dataTransfer.setData('text/plain', item.label);
        e.dataTransfer.effectAllowed = 'copy';
      });
      pebble.addEventListener('pointerdown', (e) => {
        if (placed.has(item.label) || pebble.dataset.onBoard === '1') return;
        startDrag(e, pebble, item);
      });
      return pebble;
    });

    board.addEventListener('dragover', (e) => {
      if (board.dataset.waiting) { e.preventDefault(); return; }
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      board.classList.add('is-drop-hover');
    });
    board.addEventListener('dragleave', () => {
      board.classList.remove('is-drop-hover');
    });
    board.addEventListener('drop', (e) => {
      e.preventDefault();
      board.classList.remove('is-drop-hover');
      if (board.dataset.waiting) {
        toast('Chop this one first! Tap the board! 🔪');
        return;
      }
      const label = e.dataTransfer.getData('text/plain');
      const item = BOARD_ITEMS.find((i) => i.label === label);
      const pebble = itemPebbles.find((p) => p.getAttribute('aria-label')?.startsWith(label));
      if (item && pebble && !placed.has(label)) placeOnBoard(item, pebble);
    });

    setBoardState();

    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Chop, chop on the big board!'),
      h('p', { style: styles.askLine },
        h('em', {}, 'Drag an ingredient onto the board, then tap the board to chop — the pieces hop onto the plate!')
      ),
      // one centered column: ingredient row on top, board below, plate last
      h('div', { style: styles.chopCol },
        h('div', { style: styles.chopIngredients, role: 'list', 'aria-label': 'Ingredients to chop' },
          ...itemPebbles
        ),
        board,
        plate,
      ),
      h('p', { style: styles.toolLine },
        h('small', {}, 'Kitchen rule: chopping needs a grown-up helper — never chop alone!')
      )
    );
  }

  /* ---------------- 5. completion ---------------- */

  function completeScreen() {
    confetti(30);
    return panel(
      { mascot: '🐒' },
      h('h2', { style: styles.storyTitle }, 'Everything is clean and ready!'),
      h('div', { style: styles.prepRow },
        h('span', { style: styles.prepIcon, role: 'img', 'aria-label': 'Squeaky clean hands' }, '🙌'),
        h('span', { style: styles.prepIcon, role: 'img', 'aria-label': 'Washed vegetables' }, '🥒🍅'),
        h('span', { style: styles.prepIcon, role: 'img', 'aria-label': 'Chopped ingredients on the board' }, '🔪🥚')
      ),
      h('p', { style: styles.storyBody },
        '"Clean hands, sparkly veggies and a tidy board — now we can cook ' +
        'safely! Next we grill our fish and build a scrumptious sandwich!"'
      ),
      h('p', { style: styles.toolLine },
        h('small', {}, 'Next: Mission 3 — grill the fish and stack the sandwich! 🍳')
      ),
      h('button', {
        class: 'btn btn--primary btn--big',
        onclick: () => { SFX.playFanfare(); swap(successScreen()); },
      }, 'Next ▶')
    );
  }

  function successScreen() {
    confetti(40);
    return panel(
      { mascot: '🐒' },
      h('div', {
        style: styles.rewardCrest,
        role: 'img',
        'aria-label': 'Mission complete star',
      }, '⭐'),
      h('h2', { style: styles.storyTitle }, 'Clean and ready to cook!'),
      h('p', { style: styles.rewardLine }, '⭐ Mission complete!'),
      h('p', { style: styles.storyBody },
        '"Hands washed, veggies rinsed, board ready — you are a proper ' +
        'little chef! Ooh-ooh-AHH!"'
      ),
      h('p', { style: styles.toolLine },
        h('small', {}, 'Next: cook the camping meal in Mission 3! 🍳')
      ),
      h('div', { style: styles.buttonRow },
        h('button', {
          class: 'btn btn--secondary btn--big',
          onclick: () => { SFX.playPop(); swap(storyScreen()); },
        }, '↻ Play Again'),
        h('button', {
          class: 'btn btn--primary btn--big',
          // seal the star first, then jump straight into Mission 3
          // (same pattern as chapter 2's missions)
          onclick: () => {
            SFX.playFanfare();
            completeMission('chapter4', 1);
            go('mission', { chapterId: 'chapter4', missionIndex: 2 });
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
  gap: '8px',
  width: '100%',
  maxWidth: '860px',
  margin: '0 auto',
  padding: '10px 16px',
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

  sceneHint: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    color: 'var(--c-text-title)',
    fontSize: 'var(--fs-lg)',
  },

  stepLabel: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    color: 'var(--c-green-deep)',
    fontSize: 'var(--fs-lg)',
  },

  /* --- wash hands (drag water → soap → tissue onto the hands) --- */

 
 handImage: {
  position: 'relative',
  flex: '0 0 auto',
  width: 'min(65vw, 700px)',
  maxWidth: '700px',
  height: 'clamp(280px, 42vh, 380px)',
  aspectRatio: '1.7',
  borderRadius: 'var(--r-lg)',
  backgroundImage: 'url("/assets/img/hand-dirty.png")',
  backgroundSize: 'contain',
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'center',
  backgroundColor: '#fdf6e9',
  border: '5px solid rgba(255, 253, 247, 0.95)',
  boxShadow: 'var(--sh-card)',
  overflow: 'hidden',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  transition: 'background-image 300ms ease, filter 300ms ease',
},

  washRow: {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '16px',
  flexWrap: 'nowrap',
  width: '100%',
},

washItems: {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  flex: '0 0 auto',
  alignItems: 'center',
},

  washIcon: {
  fontSize: 'clamp(2.6rem, 5vw, 4rem)',
  lineHeight: 1,
  margin: 0,
  padding: '4px',
  background: 'none',
  border: 'none',
  borderRadius: '50%',
  cursor: 'grab',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  touchAction: 'none',
  WebkitTapHighlightColor: 'transparent',
  filter: 'drop-shadow(0 4px 6px rgba(7,59,76,0.3))',
  transition: 'opacity 200ms ease, transform 200ms var(--ease-bounce)',
},

  dragGhost: {
    position: 'fixed',
    left: '0',
    top: '0',
    zIndex: '9999',
    display: 'none',
    fontSize: 'clamp(3.2rem, 6vw, 4.8rem)',
    lineHeight: 1,
    transform: 'translate(-50%, -50%) scale(1.1)',
    pointerEvents: 'none',
    filter: 'drop-shadow(0 8px 10px rgba(7,59,76,0.4))',
    animation: 'ghost-pop 220ms var(--ease-bounce) both',
  },

  waterDrop: {
    position: 'absolute',
    top: '-10%',
    fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)',
    lineHeight: 1,
    transform: 'translateX(-50%)',
    pointerEvents: 'none',
    animation: 'water-fall 1.1s ease-in both',
  },

  foamBubble: {
    position: 'absolute',
    fontSize: 'clamp(1.6rem, 3.2vw, 2.6rem)',
    lineHeight: 1,
    transform: 'translate(-50%, -50%)',
    pointerEvents: 'none',
    animation: 'foam-pop 1.2s ease-out both',
  },

  drySparkle: {
    position: 'absolute',
    fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)',
    lineHeight: 1,
    transform: 'translate(-50%, -50%)',
    pointerEvents: 'none',
    animation: 'sparkle-shine 1.1s ease-out both',
  },

  washDone: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 'var(--fs-xl)',
    color: 'var(--c-green-deep)',
    animation: 'feedback-pop 380ms var(--ease-bounce) both',
  },

  /* --- wash veggies --- */

  vegRow: {
    display: 'flex',
    gap: 'var(--sp-3)',
    flexWrap: 'wrap',
    justifyContent: 'center',
    width: '100%',
  },

  basin: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 'var(--sp-2)',
    width: 'min(100%, 600px)', // Wider
    minHeight: '220px',        // Taller
    padding: 'var(--sp-4) var(--sp-3)',
    borderRadius: 'var(--r-xl)',
    background: 'linear-gradient(180deg, #d4eef7, #7ad1eb)', // Brighter water
    border: '6px dashed var(--c-teal-deep)', // Thicker border
    boxShadow: 'var(--sh-card)',
    overflow: 'hidden',
    position: 'relative',
    transition: 'transform 200ms var(--ease-bounce), border-color 200ms ease',
  },

  basinWater: {
    fontSize: 'clamp(2rem, 4vw, 3rem)',
    lineHeight: 1,
    animation: 'fish-flop 1.6s ease-in-out infinite',
  },

  basinTray: {
    display: 'flex',
    gap: 'var(--sp-2)',
    flexWrap: 'wrap',
    justifyContent: 'center',
    minHeight: '60px',
  },

  washedVeggie: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    animation: 'layer-drop 320ms var(--ease-bounce) both',
  },

  vegImg: {
    display: 'block',
    width: 'clamp(140px, 22vw, 190px)', // Significantly larger
    height: 'clamp(140px, 22vw, 190px)',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    filter: 'drop-shadow(0 6px 10px rgba(7,59,76,0.3))', // Deeper shadow
  },

  washSparkle: {
    position: 'absolute',
    right: '-6px',
    top: '-6px',
    fontSize: '1.6rem',
    lineHeight: 1,
    animation: 'sparkle-shine 1.1s ease-out both',
    pointerEvents: 'none',
  },

  /* --- chopping board (drag → tap to chop → plate) --- */

  /* one centered column: ingredients (row) above, board, then plate —
     everything sized to share the viewport with zero scrolling */
  chopCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 'var(--sp-2)',
    width: '100%',
    flex: '1 1 auto',
    minHeight: '0',
    maxWidth: '640px',
    margin: '0 auto',
  },

  /* the three ingredients side by side in one horizontal row */
  chopIngredients: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 'var(--sp-3)',
    flex: '0 0 auto',
    width: '100%',
  },

  board: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--sp-1)',
    width: '100%',
    minHeight: 'clamp(120px, 18vh, 190px)',
    padding: 'var(--sp-2) var(--sp-3)',
    borderRadius: 'var(--r-lg)',
    backgroundImage: 'url("/assets/img/chopping_board.png")',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    backgroundColor: '#fdf6e9',
    boxShadow: 'var(--sh-card)',
    overflow: 'hidden',
    cursor: 'pointer',
    touchAction: 'manipulation',
    WebkitTapHighlightColor: 'transparent',
    transition: 'transform 200ms var(--ease-bounce), filter 200ms ease',
  },

  boardGrownup: {
    position: 'absolute',
    top: '-24px',
    right: '10px',
    fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)',
    lineHeight: 1,
    filter: 'drop-shadow(0 2px 3px rgba(7,59,76,0.3))',
    animation: 'fish-flop 2s ease-in-out infinite',
    zIndex: '2',
  },

  boardTray: {
    display: 'flex',
    gap: 'var(--sp-2)',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'flex-end',
    minHeight: 'clamp(64px, 10vh, 104px)',
    minWidth: 'clamp(120px, 20vw, 200px)',
    paddingTop: 'clamp(6px, 1vh, 12px)',
    paddingBottom: 'clamp(4px, 0.8vh, 10px)',
  },

  boardItem: {
    display: 'block',
    width: 'clamp(72px, 11vw, 108px)',
    height: 'clamp(72px, 11vw, 108px)',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    filter: 'drop-shadow(0 4px 6px rgba(7,59,76,0.35))',
    animation: 'layer-drop 320ms var(--ease-bounce) both',
    transition: 'background-image 200ms ease',
  },

  chopHint: {
    margin: 0,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 'var(--fs-md)',
    color: 'var(--c-c4)',
    cursor: 'pointer',
    animation: 'chop-hint-pulse 1.2s ease-in-out infinite',
  },

  /* --- plate below the board --- */

  plate: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--sp-2)',
    width: 'min(100%, 320px)',
    padding: 'var(--sp-1) var(--sp-2)',
    borderRadius: 'var(--r-pill)',
    background: 'linear-gradient(180deg, #ffffff, #f1f5f9)',
    border: '3px solid #d7dee6',
    boxShadow: 'var(--sh-card)',
    minHeight: 'clamp(48px, 7vh, 72px)',
    flex: '0 0 auto',
  },

  plateEmoji: {
    fontSize: 'clamp(1.6rem, 3vw, 2.4rem)',
    lineHeight: 1,
    filter: 'drop-shadow(0 2px 3px rgba(7,59,76,0.25))',
  },

  plateTray: {
    display: 'flex',
    gap: 'var(--sp-2)',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    minHeight: 'clamp(40px, 6vh, 56px)',
  },

  plateItem: {
    display: 'block',
    width: 'clamp(44px, 7vw, 64px)',
    height: 'clamp(44px, 7vw, 64px)',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    filter: 'drop-shadow(0 3px 4px rgba(7,59,76,0.2))',
    animation: 'plate-hop 520ms var(--ease-bounce) both',
  },

  chopGhost: {
    position: 'fixed',
    left: '0',
    top: '0',
    zIndex: '9999',
    display: 'none',
    width: 'clamp(80px, 12vw, 120px)',
    height: 'clamp(80px, 12vw, 120px)',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    transform: 'translate(-50%, -50%) scale(1.1)',
    pointerEvents: 'none',
    filter: 'drop-shadow(0 8px 10px rgba(7,59,76,0.4))',
    animation: 'ghost-pop 220ms var(--ease-bounce) both',
  },

  foodItemPebble: {
    padding: '4px',
    margin: 0,
  },

  /* --- completion --- */

  prepRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--sp-4)',
    flexWrap: 'wrap',
    width: '100%',
  },

  prepIcon: {
    fontSize: 'clamp(2rem, 5vw, 3.4rem)',
    lineHeight: 1.2,
    animation: 'fish-flop 1.6s ease-in-out infinite',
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

// mission-specific keyframes (fish-flop / layer-drop / pebble-bob come from shared sheets)
if (!document.getElementById('ls-mission2clean-keyframes')) {
  const keyframes = document.createElement('style');
  keyframes.id = 'ls-mission2clean-keyframes';
  keyframes.textContent = `
/* --- hands drop zone states (drag & drop activity 1) --- */

/* the plain icon being dragged lifts slightly */
.wash-drag-item.is-dragging {
  opacity: 0.5;
  transform: scale(0.9);
}

/* hovering the water/soap/tissue over the hands */
.wash-dropzone.is-drop-hover {
  filter: brightness(1.06) saturate(1.15);
  border-color: var(--c-teal-deep) !important;
  transform: scale(1.02);
}

/* the emoji ghost pops into view under the finger/cursor */
@keyframes ghost-pop {
  from { transform: translate(-50%, -50%) scale(0.5); opacity: 0; }
  to   { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
}

/* water drops falling from above onto the hands */
@keyframes water-fall {
  0%   { transform: translateX(-50%) translateY(-40px) scale(0.7); opacity: 0; }
  35%  { opacity: 1; }
  100% { transform: translateX(-50%) translateY(140px) scale(1); opacity: 0; }
}

/* soap foam popping over the hands */
@keyframes foam-pop {
  0%   { transform: translate(-50%, -50%) scale(0.3); opacity: 0; }
  40%  { transform: translate(-50%, -50%) scale(1.25); opacity: 1; }
  100% { transform: translate(-50%, -80%) scale(0.9); opacity: 0; }
}

/* sparkles when the tissue reveals clean dry hands */
@keyframes sparkle-shine {
  0%   { transform: translate(-50%, -50%) scale(0.2) rotate(0deg); opacity: 0; }
  45%  { transform: translate(-50%, -50%) scale(1.35) rotate(25deg); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(0.7) rotate(45deg); opacity: 0; }
}

/* the ingredient gets chopped on the board: a quick chop-shake */
.is-chopped {
  animation: chop-shake 380ms var(--ease-bounce) both !important;
}
@keyframes chop-shake {
  0%   { transform: rotate(0deg) scale(1); }
  25%  { transform: rotate(-8deg) scale(1.12); }
  50%  { transform: rotate(6deg) scale(0.96); }
  75%  { transform: rotate(-4deg) scale(1.06); }
  100% { transform: rotate(0deg) scale(1); }
}

/* chopped pieces hop off the board onto the plate */
@keyframes plate-hop {
  0%   { transform: translateY(0) scale(0.7); opacity: 0; }
  45%  { transform: translateY(-22px) scale(1.1); opacity: 1; }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}

/* the "tap to chop" hint pulses while an ingredient waits */
@keyframes chop-hint-pulse {
  0%, 100% { transform: scale(1); opacity: 0.85; }
  50%      { transform: scale(1.06); opacity: 1; }
}

/* board states: waiting for an ingredient, and ready to chop */
.chop-board.is-empty {
  filter: saturate(0.85);
}
.chop-board.is-ready {
  filter: brightness(1.04);
  transform: scale(1.01);
}
.chop-board.is-drop-hover {
  filter: brightness(1.07) saturate(1.12);
  border-color: var(--c-c4) !important;
  transform: scale(1.03);
}
.chop-board.is-ready .chop-board__tray { cursor: pointer; }

/* an ingredient placed on the board pebble being dragged */
.c4-mission .mission-path.is-dragging {
  opacity: 0.5;
  transform: scale(0.9);
}

/* bigger pebbles so the illustrated veggies are big and easy to grab
   (overrides the short-screen rule in c4-mission-layout) */
.c4-mission .mission-paths .mission-path .mission-path__pebble {
  width: clamp(120px, 17vw, 164px) !important;
  height: clamp(120px, 17vw, 164px) !important;
}
.c4-mission .mission-path__icon {
  font-size: clamp(52px, 8vw, 72px);
}

/* --- wash veggies: drag ghost, tap hop, splash --- */

/* A large ghost following the finger when dragging veggies */
.veggie-drag-ghost {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 9999;
  display: none;
  width: clamp(140px, 22vw, 190px);
  height: clamp(140px, 22vw, 190px);
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  transform: translate(-50%, -50%) scale(1.1);
  pointer-events: none;
  filter: drop-shadow(0 10px 12px rgba(7,59,76,0.4));
  animation: ghost-pop 220ms var(--ease-bounce) both;
}

/* the veggie pebble being dragged lifts slightly */
.mission-path.is-dragging {
  opacity: 0.5;
  transform: scale(0.9);
}

/* the basin puffs up and glows while a veggie hovers over it */
.wash-basin.is-drop-hover {
  transform: scale(1.05);
  border-color: var(--c-teal-deep) !important;
  filter: brightness(1.04);
}

/* Veggie jumping into the basin if tapped */
.veggie-pebble.is-hopping {
  animation: veggie-hop 480ms var(--ease-bounce) both !important;
}
@keyframes veggie-hop {
  0%   { transform: translateY(0) scale(1); opacity: 1; }
  50%  { transform: translateY(-40px) scale(1.1); opacity: 1; }
  100% { transform: translateY(0) scale(0); opacity: 0; }
}

/* the basin celebrates while washing */
.wash-basin.is-washing {
  animation: basin-bounce 600ms var(--ease-bounce) both;
}
@keyframes basin-bounce {
  0%   { transform: scale(1); }
  35%  { transform: scale(1.06); }
  70%  { transform: scale(0.98); }
  100% { transform: scale(1); }
}

/* Splash droplets jumping out of the basin */
.splash-drop {
  position: absolute;
  font-size: clamp(1.6rem, 3vw, 2.4rem);
  line-height: 1;
  pointer-events: none;
  transform: translateX(-50%);
  animation: splash-up 900ms ease-out both;
}
@keyframes splash-up {
  0%   { transform: translateY(0) scale(0.5); opacity: 0; }
  40%  { transform: translateY(-40px) scale(1.2); opacity: 1; }
  100% { transform: translateY(10px) scale(0.8); opacity: 0; }
}
`;
  document.head.append(keyframes);
}
