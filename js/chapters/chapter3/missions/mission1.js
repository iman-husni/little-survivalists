/**
 * mission1.js — Chapter 3 · Mission 1: "Clean Up the Jungle"
 * Reward: Clean Forest Star
 *
 * All gameplay lives INSIDE the campsite scene: 6 big rubbish items
 * are scattered on the ground; 3 large colourful bins (Recyclables,
 * Food waste, Other rubbish) sit at the bottom of the scene. Kids
 * tap a piece of rubbish to pick it up, then tap the matching bin to
 * drop it in — one short encouraging sentence of feedback each time,
 * with friendly retry on wrong bins.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { whenAttached, attachScene, sceneSpeech, say, wiggle } from './scene.js';

const SCENE_URL = '/assets/img/hutan-rimba/hutan-campsite-clean.jpg';

/** 6 big rubbish items scattered on the campsite ground. */
const LITTER = [
  { icon: '🥤', label: 'Juice box', bin: 'recyclables', pos: { left: '10%', top: '38%' }, why: 'Paper boxes go in Recyclables to become new boxes!' },
  { icon: '🥫', label: 'Tin can', bin: 'recyclables', pos: { left: '40%', top: '58%' }, why: 'Cans are recycled into shiny new cans!' },
  { icon: '🍌', label: 'Banana peel', bin: 'food', pos: { left: '68%', top: '40%' }, why: 'Fruit peels rot into food for the forest soil!' },
  { icon: '🍎', label: 'Apple core', bin: 'food', pos: { left: '22%', top: '66%' }, why: 'Apple cores become compost for the plants!' },
  { icon: '🛍️', label: 'Plastic bag', bin: 'other', pos: { left: '56%', top: '70%' }, why: 'Bags can tangle animals — safely binned now!' },
  { icon: '🎈', label: 'Broken balloon', bin: 'other', pos: { left: '84%', top: '62%' }, why: 'Animals might eat balloons — the bin keeps them safe!' },
];

/** 3 large colourful bins at the bottom of the scene. */
const BINS = [
  { id: 'recyclables', label: 'Recyclables', icon: '♻️', bin: '🗑️', color: 'var(--c-green)', pos: '13%' },
  { id: 'food', label: 'Food waste', icon: '🍎', bin: '🥪', color: 'var(--c-orange)', pos: '50%' },
  { id: 'other', label: 'Other rubbish', icon: '🚮', bin: '🚮', color: 'var(--c-teal)', pos: '87%' },
];

export function mission1({ chapterId, missionIndex, onComplete }) {
  let picked = null;
  let pickedBtn = null;
  let sortedCount = 0;

  const root = h('div', { class: 'hr-body' });

  whenAttached(root, () => {
    const scene = attachScene(root, SCENE_URL);
    if (!scene) return;
    const { frame, overlay } = scene;

    const speech = sceneSpeech('Tap the rubbish to pick it up! 🎒');
    overlay.append(speech);

    let lastBinTouched = null;

    for (const item of LITTER) {
      overlay.append(
        h('button', {
          class: 'hr-item',
          style: { left: item.pos.left, top: item.pos.top },
          'aria-label': `Pick up ${item.label}`,
          onclick: (e) => {
            e.stopPropagation();
            emit(Topics.MissionStarted, { chapterId, missionIndex });
            picked = item;
            pickedBtn = e.currentTarget;
            overlay.querySelectorAll('.hr-item').forEach((b) => b.classList.remove('is-picked'));
            overlay.querySelectorAll('.hr-bin').forEach((b) => b.classList.add('is-open'));
            pickedBtn.classList.add('is-picked');
            say(speech, `${item.label} in hand — tap the right bin!`);
            wiggle(pickedBtn);
          },
        },
          h('span', { class: 'hr-item__icon' }, item.icon)
        )
      );
    }

    for (const bin of BINS) {
      overlay.append(
        h('button', {
          class: 'hr-bin',
          style: { left: bin.pos, '--bin-color': bin.color },
          'aria-label': `Drop in ${bin.label} bin`,
          onclick: (e) => {
            e.stopPropagation();
            if (!picked) {
              say(speech, 'Tap a piece of rubbish first! 👆');
              wiggle(e.currentTarget);
              return;
            }
            const correct = bin.id === picked.bin;
            emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct });
            lastBinTouched = e.currentTarget;

            if (correct) {
              sortedCount += 1;
              pickedBtn?.remove();
              const fb = h('div', { class: 'hr-pop' },
                h('span', { class: 'hr-pop__emoji' }, bin.icon),
                h('p', { class: 'hr-pop__text' }, `${picked.label}: ${picked.why}`)
              );
              overlay.querySelector('.hr-pop')?.remove();
              overlay.append(fb);
              setTimeout(() => fb.remove(), 2600);
              overlay.querySelectorAll('.hr-bin').forEach((b) => b.classList.remove('is-open'));
              if (sortedCount === LITTER.length) {
                say(speech, 'All clean! Clean Forest Star! ⭐');
                setTimeout(() => {
                  cleanup();
                  finish();
                }, 1600);
              } else {
                say(speech, 'Great job! Tap the next rubbish! 🎒');
              }
              picked = null;
              pickedBtn = null;
            } else {
              say(speech, `Oops — ${picked.label} goes in a different bin! Try again!`);
              wiggle(e.currentTarget);
            }
          },
        },
          h('span', { class: 'hr-bin__emoji' }, bin.bin),
          h('span', { class: 'hr-bin__label' }, bin.label)
        )
      );
    }

    function cleanup() {
      overlay.remove();
    }

    function finish() {
      root.replaceChildren(
        h('div', { class: 'hr-done' },
          h('span', { class: 'hr-done__star', role: 'img', 'aria-label': 'Clean Forest Star earned' }, '⭐'),
          h('h2', { class: 'hr-done__title' }, 'Clean Forest Star!'),
          h('p', { class: 'hr-done__text' }, 'You kept Hutan Rimba safe for every animal!'),
          h('button', { class: 'btn btn--primary btn--big', onclick: () => onComplete() }, 'Continue ▶')
        )
      );
    }
  });

  return root;
}
