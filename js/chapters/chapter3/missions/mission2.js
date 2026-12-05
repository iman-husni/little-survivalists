/**
 * mission2.js — Chapter 3 · Mission 2: "The Jungle Trail Adventure"
 * Reward: Jungle Navigator Star
 *
 * Left/Right fork navigation through 5 fork scenes. The first four
 * encounters are shuffled at the start of every playthrough; fork 5
 * (brush vs waterfall) is always the fixed finale leading to the
 * waterfall. The player taps the LEFT or RIGHT path — either on the
 * picture's left/right path zones directly, or the big Left/Right
 * choice buttons. Picking the hazard side (hornets, rapids,
 * landslide, ...) shows a gentle warning and lets them choose again;
 * picking the safe side transitions to the next fork. After fork 5
 * the scene swaps to the waterfall and the mission completes.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { whenAttached, attachScene, sceneSpeech, say, pulseScene, wiggle } from './scene.js';

/** The first four encounters get shuffled each playthrough. */
const EARLY_FORKS = [
  {
    url: '/assets/img/hutan-rimba/fork1_bridge_vs_vines.jpg',
    safe: 'left',
    safeLine: 'Left across the sturdy bridge — well done! 🌉',
    hazard: 'right',
    hazardLine: 'Those tangled vines are too thick — take the bridge on the left!',
  },
  {
    url: '/assets/img/hutan-rimba/fork2_clear_vs_hornets.jpg',
    safe: 'left',
    safeLine: 'Left on the clear path — smart choice! ✅',
    hazard: 'right',
    hazardLine: 'Buzz buzz — hornets live on that side! Try the clear path on the left!',
  },
  {
    url: '/assets/img/hutan-rimba/fork3_rapids_vs_clear.jpg',
    safe: 'right',
    safeLine: 'Right on the clear trail — let\'s keep going! ✅',
    hazard: 'left',
    hazardLine: 'Those rapids are way too fast! Take the clear path on the right!',
  },
  {
    url: '/assets/img/hutan-rimba/fork4_clear_vs_landslide.jpg',
    safe: 'left',
    safeLine: 'Left past the landslide — good eye, Ranger! ✅',
    hazard: 'right',
    hazardLine: 'Careful — that hillside could slide! The clear path is on the left!',
  },
];

/** The finale is always fork 5: brush vs the waterfall trail. */
const FINAL_FORK = {
  url: '/assets/img/hutan-rimba/fork5_brush_vs_waterfall.jpg',
  safe: 'right',
  safeLine: 'Right toward the waterfall — you did it! 💦',
  hazard: 'left',
  hazardLine: 'That brush is too scratchy! The waterfall trail is on the right!',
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

  // randomised encounter order, finale fixed
  const FORKS = [...shuffled(EARLY_FORKS), FINAL_FORK];

  const root = h('div', { class: 'hr-body' });

  whenAttached(root, () => {
    const scene = attachScene(root, FORKS[0].url);
    if (!scene) return;
    const { frame, overlay } = scene;

    const speech = sceneSpeech('Tap the LEFT or RIGHT path to follow the trail! 🧭');
    overlay.append(speech);

    // trail progress dots live INSIDE the speech banner (below the
    // narrator line) so the two never overlap
    const dots = h('div', { class: 'hr-trail-dots', 'aria-label': 'Trail progress' });
    speech.append(dots);
    renderDots();

    // clickable left/right path zones directly on the fork image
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

    // big clear Left/Right choice buttons
    const btnL = h('button', {
      class: 'hr-dir hr-dir--left',
      'aria-label': 'Left',
      onclick: () => choose('left', btnL),
    },
      h('span', { class: 'hr-dir__icon' }, '⬅️'),
      h('span', { class: 'hr-dir__label' }, 'Left')
    );
    const btnR = h('button', {
      class: 'hr-dir hr-dir--right',
      'aria-label': 'Right',
      onclick: () => choose('right', btnR),
    },
      h('span', { class: 'hr-dir__icon' }, '➡️'),
      h('span', { class: 'hr-dir__label' }, 'Right')
    );
    overlay.append(btnL, btnR);

    let done = false;

    function choose(dir, el) {
      if (done) return;
      const f = FORKS[fork];
      const correct = dir === f.safe;
      emit(Topics.MissionStarted, { chapterId, missionIndex });
      emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct });

      if (correct) {
        say(speech, f.safeLine);
        pulseScene(frame);
        fork += 1;
        if (fork < FORKS.length) {
          frame.style.backgroundImage = `url("${FORKS[fork].url}")`;
          renderDots();
        } else {
          done = true;
          say(speech, 'You reached the waterfall! Jungle Navigator Star! ⭐');
          frame.style.backgroundImage = `url("${WATERFALL_URL}")`;
          pulseScene(frame);
          [zoneL, zoneR, btnL, btnR, dots].forEach((n) => n.remove());
          setTimeout(() => {
            overlay.remove();
            finish();
          }, 1800);
        }
      } else {
        say(speech, f.hazardLine);
        wiggle(el);
      }
    }

    function renderDots() {
      dots.replaceChildren(
        ...FORKS.map((_, i) =>
          h('span', { class: i < fork ? 'is-done' : i === fork ? 'is-current' : '' })
        )
      );
    }

    function finish() {
      root.replaceChildren(
        h('div', { class: 'hr-done' },
          h('span', { class: 'hr-done__star', role: 'img', 'aria-label': 'Jungle Navigator Star earned' }, '⭐'),
          h('h2', { class: 'hr-done__title' }, 'Jungle Navigator Star!'),
          h('p', { class: 'hr-done__text' }, 'You read every fork and found the waterfall!'),
          h('button', { class: 'btn btn--primary btn--big', onclick: () => onComplete() }, 'Continue ▶')
        )
      );
    }
  });

  return root;
}
