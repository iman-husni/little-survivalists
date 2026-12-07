/**
 * mission2.js — Chapter 3 · Mission 2: "The Jungle Trail Adventure"
 * Reward: Jungle Navigator Star
 *
 * Left/Right fork navigation through 5 fork scenes. The first four
 * encounters are shuffled at the start of every playthrough; fork 5
 * (brush vs waterfall) is always the fixed finale leading to the
 * waterfall.
 *
 * The base scene is the misty trail-path artwork — hazards and clue
 * details are hidden at 1x view. The 🔭 Scout Binoculars lens reveals
 * the ACTIVE fork artwork (with its clue markers) zoomed 2x inside the
 * circular lens mask, so the player must scout to spot the dangers.
 *
 * Other scout tools & feedback:
 *   - Correct choice: sparkle transition (SFX + zoom + golden
 *     particles) cross-fades into the next fork.
 *   - Wrong choice: red warning vignette + banner shake + SFX error.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { SFX } from '/js/game/sfx.js';
import { getState } from '/js/game/core/state.js';
import { explorer } from '/js/game/components/explorer.js';
import { whenAttached, attachScene, sceneSpeech, say, wiggle, completionModal, storyIntro } from './scene.js';

/** Misty base trail — the fork details hide in the haze at 1x. */
const BASE_TRAIL_URL = '/assets/img/hutan-rimba/trail-path.jpg';

/** The first four encounters get shuffled each playthrough. */
const EARLY_FORKS = [
  {
    url: '/assets/img/hutan-rimba/fork1_bridge_vs_vines.jpg',
    safe: 'left',
    safeLine: 'Left across the sturdy bridge — well done! 🌉',
    hazard: 'right',
    hazardLine: 'Those tangled vines are too thick — take the bridge on the left!',
    clues: {
      left: 'Fresh bootprints on the sturdy bridge — a safe crossing! 🌉',
      right: 'Tangled thick vines block the whole path! 🌿',
    },
  },
  {
    url: '/assets/img/hutan-rimba/fork2_clear_vs_hornets.jpg',
    safe: 'left',
    safeLine: 'Left on the clear path — smart choice! ✅',
    hazard: 'right',
    hazardLine: 'Buzz buzz — hornets live on that side! Try the clear path on the left!',
    clues: {
      left: 'A clear, well-worn trail — easy walking! 👣',
      right: 'Buzzing hornet nest in the bushes! 🐝',
    },
  },
  {
    url: '/assets/img/hutan-rimba/fork3_rapids_vs_clear.jpg',
    safe: 'right',
    safeLine: 'Right on the clear trail — let\'s keep going! ✅',
    hazard: 'left',
    hazardLine: 'Those rapids are way too fast! Take the clear path on the right!',
    clues: {
      left: 'Foaming white rapids — way too fast to cross! 🌊',
      right: 'A clear, dry trail ahead — safe steps! 👣',
    },
  },
  {
    url: '/assets/img/hutan-rimba/fork4_clear_vs_landslide.jpg',
    safe: 'left',
    safeLine: 'Left past the landslide — good eye, Ranger! ✅',
    hazard: 'right',
    hazardLine: 'Careful — that hillside could slide! The clear path is on the left!',
    clues: {
      left: 'A clear, firm path — solid ground! 👣',
      right: 'Loose rocks & cracked mud overhang — it could slide! ⚠️',
    },
  },
];

/** The finale is always fork 5: brush vs the waterfall trail. */
const FINAL_FORK = {
  url: '/assets/img/hutan-rimba/fork5_brush_vs_waterfall.jpg',
  safe: 'right',
  safeLine: 'Right toward the waterfall — you did it! 💦',
  hazard: 'left',
  hazardLine: 'That brush is too scratchy! The waterfall trail is on the right!',
  clues: {
    left: 'Dense scratchy brush — too thick to pass! 🌵',
    right: 'You can hear the waterfall down this trail! 💦',
  },
};

const WATERFALL_URL = '/assets/img/hutan-rimba/hutan-waterfall-empty.jpg';

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function mission2({ chapterId, missionIndex, onComplete }) {
  let fork = 0;
  let done = false;
  let binocularsOn = false;

  // randomised encounter order, finale fixed
  const FORKS = [...shuffled(EARLY_FORKS), FINAL_FORK];

  const root = h('div', { class: 'hr-body' });

  whenAttached(root, () => {
    // the base scene is the misty trail; the ACTIVE fork image is only
    // revealed inside the binocular lens (see onBinoMove)
    const scene = attachScene(root, BASE_TRAIL_URL);
    if (!scene) return;
    const { frame, overlay } = scene;

    const speech = sceneSpeech('The trail is misty ahead — use your Scout Binoculars to inspect both paths! 🔭');
    overlay.append(speech);

    // trail progress dots live INSIDE the speech banner (below the
    // narrator line) so the two never overlap
    const dots = h('div', { class: 'hr-trail-dots', 'aria-label': 'Trail progress' });

    // the chosen scout character stands at the fork, facing the two
    // paths; fades out while looking through the binoculars
    const scout = h('div', {
      class: 'hr-scout',
      'aria-hidden': 'true',
    },
      explorer(getState().characterId, { size: 100, showName: false, frameless: true })
    );

    function startGameplay() {
      speech.append(dots);
      renderDots();
      overlay.append(scout);
      // opening hint: the misty paths hide their dangers — scout first!
      say(speech, 'The trail is misty ahead — use your Scout Binoculars to inspect both paths! 🔭');
    }

    // pre-mission storybook intro over a dimmed backdrop
    overlay.append(storyIntro({
      missionTitle: 'The Jungle Trail Adventure',
      story: 'Deep in Hutan Rimba, the jungle trail splits into tricky paths! Use your Scout Binoculars to check for hidden dangers and guide your scout safely to the Hidden Waterfall.',
      onStart: startGameplay,
    }));

    // clickable left/right path zones directly on the fork image —
    // fully transparent (no border, tint or shadow)
    const zoneL = h('button', {
      class: 'hr-zone hr-zone--left',
      'aria-label': 'Take the left path',
      onclick: () => choose('left', zoneL),
    });
    const zoneR = h('button', {
      class: 'hr-zone hr-zone--right',
      'aria-label': 'Take the right path',
      onclick: () => choose('right', zoneR),
    });
    overlay.append(zoneL, zoneR);

    // larger circular Left/Right arrow badges at the bottom corners
    const btnL = h('button', {
      class: 'hr-dir-sm hr-dir-sm--left',
      'aria-label': 'Go left',
      title: 'Left',
      onclick: () => choose('left', btnL),
    }, '⬅');
    const btnR = h('button', {
      class: 'hr-dir-sm hr-dir-sm--right',
      'aria-label': 'Go right',
      title: 'Right',
      onclick: () => choose('right', btnR),
    }, '➡');
    overlay.append(btnL, btnR);

    /* --- 🔭 Scout Binoculars ------------------------------------- */

    // dual-circle lens overlay: darkened vignette outside, the ACTIVE
    // fork artwork revealed at 2x inside the lenses (the misty base
    // scene keeps the hazards hidden until scouted). The scout clue
    // pill lives OUTSIDE the overflow:hidden lens mask (as a sibling)
    // so it is never clipped. The whole overlay is pointer-events:
    // none so the bottom controls stay clickable while scouting.
    // lens dimensions mirror the CSS .hr-bino__lens box so the zoom
    // centering math stays exact
    const LENS_W = 440;
    const LENS_H = 245;
    const LENS_RADIUS = LENS_H / 2;
    const ZOOM = 2;

    const clue = h('p', { class: 'hr-bino__clue', 'aria-hidden': 'true' });
    const lens = h('div', { class: 'hr-bino', 'aria-hidden': 'true' },
      h('div', { class: 'hr-bino__vignette' }),
      h('div', { class: 'hr-bino__lens' },
        h('div', { class: 'hr-bino__zoom' })
      ),
      // clue pill rendered below the lenses, following their position
      clue
    );

    /** Turn binocular mode on/off from any entry point. */
    function setBinoculars(on) {
      binocularsOn = on;
      binoBtn.setAttribute('aria-pressed', String(on));
      binoBtn.textContent = on ? '✕ Exit Binoculars' : '🔭 Scout Binoculars';
      binoBtn.classList.toggle('is-active', on);
      SFX.playPop();
      // the attention pulse stops once the button has been used
      binoBtn.classList.remove('is-attention');
      // first-person view: the scout fades out while scouting
      scout.classList.toggle('is-hidden', on);
      if (on) {
        overlay.append(lens);
        say(speech, '🔭 Binoculars on! Move over each path to scout for clues!');
      } else {
        lens.remove();
        say(speech, 'Binoculars off — choose your path! 🧭');
      }
    }

    const binoBtn = h('button', {
      class: 'btn hr-bino-toggle is-attention',
      'aria-label': 'Toggle scout binoculars',
      'aria-pressed': 'false',
      title: 'Scout Binoculars',
      onclick: () => setBinoculars(!binocularsOn),
    }, '🔭 Scout Binoculars');
    overlay.append(binoBtn);

    // pressing Escape exits binocular mode
    const onKeydown = (e) => {
      if (e.key === 'Escape' && binocularsOn) setBinoculars(false);
    };
    window.addEventListener('keydown', onKeydown);

    // move the lenses with the pointer; reveal clues over a path
    function onBinoMove(e) {
      if (!binocularsOn) return;
      const rect = frame.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;

      // centre the lens box on the pointer
      const lensEl = lens.querySelector('.hr-bino__lens');
      lensEl.style.left = `${relX - LENS_W / 2}px`;
      lensEl.style.top = `${relY - LENS_H / 2}px`;

      // the clue pill tracks the same spot, floating below the lenses
      // (it lives outside the overflow-hidden lens mask)
      clue.style.left = `${relX}px`;
      clue.style.top = `${relY}px`;

      // the zoomed layer shows the ACTIVE fork artwork at 2x — the
      // hazards/clue markers are hidden in the mist of the 1x base
      // scene and only visible through the lens
      const zoom = lens.querySelector('.hr-bino__zoom');
      zoom.style.backgroundImage = `url("${FORKS[fork].url}")`;
      zoom.style.backgroundSize = `${rect.width * ZOOM}px ${rect.height * ZOOM}px`;
      zoom.style.backgroundPosition = `${-(relX * ZOOM - LENS_RADIUS)}px ${-(relY * ZOOM - LENS_RADIUS)}px`;

      // scout clue: left half of the scene vs right half (0.48 split)
      const f = FORKS[fork];
      const side = relX < rect.width * 0.48 ? 'left' : 'right';
      const arrow = side === 'left' ? '⬅' : '➡';
      const trail = side === 'left' ? 'Left trail' : 'Right trail';
      clue.replaceChildren(`${arrow} ${trail}: ${f.clues[side]}`);
      clue.classList.toggle('is-left', side === 'left');
    }

    frame.addEventListener('pointermove', onBinoMove);
    frame.addEventListener('mousemove', onBinoMove);

    /* --- choosing a path ------------------------------------------ */

    function choose(dir, el) {
      if (done) return;
      const f = FORKS[fork];
      const correct = dir === f.safe;
      emit(Topics.MissionStarted, { chapterId, missionIndex });
      emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct });

      // picking either arrow exits binocular mode automatically
      if (binocularsOn) setBinoculars(false);

      if (correct) {
        say(speech, f.safeLine);
        fork += 1;
        if (fork < FORKS.length) {
          // base stays the misty trail; the new fork is revealed via
          // the lens (FORKS[fork].url) on the next scouting pass
          travelTo(BASE_TRAIL_URL, renderDots);
        } else {
          done = true;
          say(speech, 'You reached the waterfall! Jungle Navigator Star! ⭐');
          travelTo(WATERFALL_URL, () => {
            [zoneL, zoneR, btnL, btnR, binoBtn, lens, dots, scout].forEach((n) => n.remove());
            window.removeEventListener('keydown', onKeydown);
            // the waterfall's rushing water greets the arrival
            SFX.playWaterfall();
            setTimeout(() => {
              overlay.remove();
              finish();
            }, 1600);
          });
        }
      } else {
        SFX.playError();
        say(speech, f.hazardLine, true);
        redWarning();
        wiggle(el);
      }
    }

    /** Sparkle + zoom transition into the next encounter. The base
     *  scene stays the misty trail — only the lens-revealed fork
     *  image (FORKS[fork].url) changes; the waterfall finale swaps
     *  the base outright. */
    function travelTo(url, after) {
      SFX.playSparkleTransition();
      // zoom the current background while sparkles rain, then swap
      frame.classList.add('is-traveling');
      spawnSparkles();
      setTimeout(() => {
        frame.style.backgroundImage = `url("${url}")`;
        frame.classList.remove('is-traveling');
        after?.();
      }, 650);
    }

    /** 14-18 golden sparkle particles across the trail. */
    function spawnSparkles() {
      const count = 14 + Math.floor(Math.random() * 5); // 14..18
      for (let i = 0; i < count; i++) {
        const s = h('span', { class: 'hr-sparkle', 'aria-hidden': 'true' }, '✨');
        s.style.left = `${8 + Math.random() * 84}%`;
        s.style.top = `${15 + Math.random() * 65}%`;
        s.style.animationDelay = `${Math.random() * 0.4}s`;
        s.style.fontSize = `${16 + Math.random() * 16}px`;
        overlay.append(s);
        setTimeout(() => s.remove(), 1400);
      }
    }

    /** Pulsing red vignette + banner shake on a wrong choice. */
    function redWarning() {
      frame.classList.remove('is-danger');
      void frame.offsetWidth;
      frame.classList.add('is-danger');
      setTimeout(() => frame.classList.remove('is-danger'), 700);

      speech.classList.remove('is-shaking');
      void speech.offsetWidth;
      speech.classList.add('is-shaking');
      setTimeout(() => speech.classList.remove('is-shaking'), 600);
    }

    function renderDots() {
      dots.replaceChildren(
        ...FORKS.map((_, i) =>
          h('span', { class: i < fork ? 'is-done' : i === fork ? 'is-current' : '' })
        )
      );
    }

    function finish() {
      SFX.playFanfare();
      root.replaceChildren(
        completionModal({
          starLabel: 'Jungle Navigator Star earned',
          title: 'Trail Blazed to the Waterfall!',
          story: 'You scouted every fork with your binoculars, chose the safe path each time, and followed the trail all the way to the Hidden Waterfall!',
          nextTeaser: 'Next: the waterfall clearing — three hungry rainforest friends are waiting for their favourite foods! 🐾',
          chapterId,
          missionIndex,
          onComplete,
        })
      );
    }
  });

  return root;
}
