/**
 * mission2.js — Chapter 3 · Mission 2: "The Jungle Trail Adventure"
 * Reward: Jungle Navigator Star
 *
 * Directional navigation played INSIDE the trail-fork scene: big
 * direction buttons (Left, Right, Forward, Stop) float on the scene
 * around the signpost. Correct choices pulse the scene forward to
 * the next landmark; the final correct choice swaps the wallpaper to
 * the waterfall. Wrong choices wiggle with one friendly sentence —
 * real rangers stay on the marked trail with a grown-up.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { whenAttached, attachScene, sceneSpeech, say, pulseScene, wiggle } from './scene.js';

const TRAIL_URL = '/assets/img/hutan-rimba/hutan-trail-fork-blank.jpg';
const WATERFALL_URL = '/assets/img/hutan-rimba/hutan-waterfall-empty.jpg';

const DIRECTIONS = [
  { id: 'left', label: 'Left', icon: '⬅️', pos: { left: '12%', top: '46%' } },
  { id: 'right', label: 'Right', icon: '➡️', pos: { left: '88%', top: '46%' } },
  { id: 'forward', label: 'Forward', icon: '⬆️', pos: { left: '50%', top: '20%' } },
  { id: 'stop', label: 'Stop', icon: '✋', pos: { left: '50%', top: '84%' } },
];

const JUNCTIONS = [
  {
    sign: '🪧',
    clue: 'The sign says: Waterfall straight past the fig tree! Which way?',
    answer: 'forward',
    yes: 'Forward it is — on past the fig tree! 🌳',
  },
  {
    sign: '🦋',
    clue: 'Butterflies fly right towards splashing water! Which way?',
    answer: 'right',
    yes: 'Right we go — I hear the waterfall! 👂',
  },
  {
    sign: '⚠️',
    clue: 'A warning ribbon hangs on the left path. Which way is safe?',
    answer: 'right',
    yes: 'Right on the marked trail — smart ranger! ✅',
  },
  {
    sign: '🌉',
    clue: 'A wobbly bridge is ahead with no grown-up. What do we do?',
    answer: 'stop',
    yes: 'STOP is right — we never cross wobbly bridges alone! 🛑',
  },
  {
    sign: '🦜',
    clue: 'A hornbill flies left; a log blocks the right. Which way?',
    answer: 'left',
    yes: 'Left past the ferns — the log can\'t stop us! 🪵',
  },
  {
    sign: '💦',
    clue: 'The waterfall is close! Tap the way to go!',
    answer: 'forward',
    yes: 'Straight on — here comes the waterfall! 💦',
  },
];

export function mission2({ chapterId, missionIndex, onComplete }) {
  let junction = 0;

  const root = h('div', { class: 'hr-body' });

  whenAttached(root, () => {
    const scene = attachScene(root, TRAIL_URL);
    if (!scene) return;
    const { frame, overlay } = scene;

    const speech = sceneSpeech('Tap a direction to follow the trail! 🧭');
    overlay.append(speech);

    // the wooden signpost carries the junction's clue emoji
    const sign = h('span', { class: 'hr-sign', role: 'img', 'aria-label': 'Trail sign' }, JUNCTIONS[0].sign);
    overlay.append(sign);

    const dots = h('div', { class: 'hr-trail-dots', 'aria-label': 'Trail progress' });
    overlay.append(dots);
    renderDots();

    let done = false;

    for (const d of DIRECTIONS) {
      overlay.append(
        h('button', {
          class: 'hr-dir',
          style: { left: d.pos.left, top: d.pos.top },
          'aria-label': d.label,
          onclick: (e) => {
            e.stopPropagation();
            if (done) return;
            const j = JUNCTIONS[junction];
            const correct = d.id === j.answer;
            emit(Topics.MissionStarted, { chapterId, missionIndex });
            emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct });

            if (correct) {
              say(speech, j.yes);
              pulseScene(frame);
              junction += 1;
              if (junction < JUNCTIONS.length) {
                sign.replaceChildren(JUNCTIONS[junction].sign);
                renderDots();
              } else {
                done = true;
                say(speech, 'You found the waterfall! Jungle Navigator Star! ⭐');
                frame.style.backgroundImage = `url("${WATERFALL_URL}")`;
                pulseScene(frame);
                overlay.querySelectorAll('.hr-dir').forEach((b) => b.remove());
                sign.remove();
                dots.remove();
                setTimeout(() => {
                  overlay.remove();
                  finish();
                }, 1800);
              }
            } else {
              say(speech, 'Let\'s look again — rangers stay on the marked trail!');
              wiggle(e.currentTarget);
            }
          },
        },
          h('span', { class: 'hr-dir__icon' }, d.icon),
          h('span', { class: 'hr-dir__label' }, d.label)
        )
      );
    }

    function renderDots() {
      dots.replaceChildren(
        ...JUNCTIONS.map((_, i) =>
          h('span', { class: i < junction ? 'is-done' : i === junction ? 'is-current' : '' })
        )
      );
    }

    function finish() {
      root.replaceChildren(
        h('div', { class: 'hr-done' },
          h('span', { class: 'hr-done__star', role: 'img', 'aria-label': 'Jungle Navigator Star earned' }, '⭐'),
          h('h2', { class: 'hr-done__title' }, 'Jungle Navigator Star!'),
          h('p', { class: 'hr-done__text' }, 'You read every sign and found the waterfall!'),
          h('button', { class: 'btn btn--primary btn--big', onclick: () => onComplete() }, 'Continue ▶')
        )
      );
    }
  });

  return root;
}
