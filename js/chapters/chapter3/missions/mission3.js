/**
 * mission3.js — Chapter 3 · Mission 3: "Who Lives in Hutan Rimba?"
 * Reward: Wildlife Discovery Star
 *
 * The waterfall clearing scene with three real wildlife sprites as
 * drop targets:
 *   - Malayan Tapir    (/assets/img/hutan-rimba/tapir-m3.png)   eats 🌿 (Herbivore)
 *   - Malayan Tiger    (/assets/img/hutan-rimba/harimau-m3.png) eats 🥩 (Carnivore)
 *   - Malayan Sun Bear (/assets/img/hutan-rimba/sunbear-m3.png) eats 🍯 (Omnivore)
 *
 * A clean food tray sits along the bottom edge of the scene (outside
 * the animals' space) holding the three food emojis in randomized
 * order each playthrough. Tapping an animal shows a short intro
 * bubble with a diet hint; dragging the matching food onto it feeds
 * it with a celebration. Feeding all three completes the mission and
 * triggers the chapter completion flow.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { whenAttached, attachScene, sceneSpeech, say, wiggle, makeDraggable } from './scene.js';

const SCENE_URL = '/assets/img/hutan-rimba/hutan-waterfall-empty.jpg';

const ANIMALS = [
  {
    id: 'tapir', name: 'Malayan Tapir', image: '/assets/img/hutan-rimba/tapir-m3.png',
    group: 'Herbivore', foodId: 'leaves', foodIcon: '🌿',
    pos: { left: '17%', top: '46%' },
    intro: 'This is the Malayan Tapir! It only eats plants — can you find its leaves?',
  },
  {
    id: 'tiger', name: 'Malayan Tiger', image: '/assets/img/hutan-rimba/harimau-m3.png',
    group: 'Carnivore', foodId: 'meat', foodIcon: '🥩',
    pos: { left: '50%', top: '50%' },
    intro: 'This is the Malayan Tiger! It hunts for its food — it needs meat!',
  },
  {
    id: 'sunbear', name: 'Malayan Sun Bear', image: '/assets/img/hutan-rimba/sunbear-m3.png',
    group: 'Omnivore', foodId: 'honey', foodIcon: '🍯',
    pos: { left: '82%', top: '46%' },
    intro: 'This is the Malayan Sun Bear! It eats plants AND animals — sweet honey please!',
  },
];

const FOODS = [
  { id: 'leaves', icon: '🌿', label: 'Leaves' },
  { id: 'meat', icon: '🥩', label: 'Meat' },
  { id: 'honey', icon: '🍯', label: 'Honey' },
];

/** Randomize tray order each playthrough. */
function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function mission3({ chapterId, missionIndex, onComplete }) {
  let fedCount = 0;

  const root = h('div', { class: 'hr-body' });

  whenAttached(root, () => {
    const scene = attachScene(root, SCENE_URL);
    if (!scene) return;
    const { overlay } = scene;

    const speech = sceneSpeech('Tap an animal to meet it, then feed it from the tray! 🐾');
    overlay.append(speech);

    // look-up from a drop-zone element to its animal record
    const animalForZone = new Map();

    // animal sprites: tappable info + drag drop-targets
    for (const a of ANIMALS) {
      const btn = h('button', {
        class: 'hr-animal hr-animal--sprite',
        style: { left: a.pos.left, top: a.pos.top },
        'aria-label': `Meet the ${a.name}`,
        onclick: () => {
          emit(Topics.MissionStarted, { chapterId, missionIndex });
          if (btn.classList.contains('is-fed')) {
            say(speech, `${a.name} is full and happy! 😋`);
            return;
          }
          say(speech, a.intro);
        },
      },
        h('img', {
          class: 'hr-animal__sprite',
          src: a.image,
          alt: '',
          draggable: 'false',
        }),
        h('span', { class: 'hr-animal__name' }, a.name),
        h('span', { class: 'hr-animal__badge' }, a.group)
      );
      animalForZone.set(btn, a);
      overlay.append(btn);
    }

    // bottom food tray — centered along the scene's bottom edge, never
    // overlapping the animal sprites; randomized order each playthrough
    const tray = h('div', { class: 'hr-tray', role: 'region', 'aria-label': 'Food tray' },
      h('span', { class: 'hr-tray__label' }, '🧺 Food tray'),
      shuffled(FOODS).map((f) =>
        h('button', {
          class: 'hr-food',
          'aria-label': f.label,
          onclick: () => {
            say(speech, `${f.label} picked — drag it onto the hungry animal!`);
          },
        },
          h('span', { class: 'hr-food__icon' }, f.icon)
        )
      )
    );
    overlay.append(tray);

    // drag each tray food onto the animal sprites
    for (const foodBtn of tray.querySelectorAll('.hr-food')) {
      makeDraggable({
        item: foodBtn,
        overlay,
        dropzones: () => [...overlay.querySelectorAll('.hr-animal--sprite')],
        onDrop: (dragged, zone) => {
          if (!zone) {
            say(speech, 'Almost! Drop the food right on an animal!');
            return;
          }
          const food = FOODS.find((f) => f.label === dragged.getAttribute('aria-label'));
          const animal = animalForZone.get(zone);
          if (!food || !animal) return;

          emit(Topics.MissionStarted, { chapterId, missionIndex });
          const correct = food.id === animal.foodId;
          emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct });

          if (correct) {
            if (zone.classList.contains('is-fed')) {
              say(speech, `${animal.name} is already full! 😋`);
              return;
            }
            fedCount += 1;
            zone.classList.add('is-fed');
            dragged.remove();
            celebrate(animal);
            say(speech, `Yum! ${animal.name} loves that! 😋`);
            if (fedCount === ANIMALS.length) {
              say(speech, 'All fed — Wildlife Discovery Star! ⭐');
              setTimeout(() => {
                overlay.remove();
                finish();
              }, 1800);
            }
          } else {
            say(speech, `${animal.name} doesn't eat that — try another animal!`);
            wiggle(zone);
          }
        },
      });
    }

    function celebrate(animal) {
      const pop = h('div', { class: 'hr-pop' },
        h('span', { class: 'hr-pop__emoji' }, animal.foodIcon),
        h('p', { class: 'hr-pop__text' }, `${animal.name} is fed — ${animal.group}! 🎉`)
      );
      overlay.querySelector('.hr-pop')?.remove();
      overlay.append(pop);
      setTimeout(() => pop.remove(), 2400);
    }

    function finish() {
      root.replaceChildren(
        h('div', { class: 'hr-done' },
          h('span', { class: 'hr-done__star', role: 'img', 'aria-label': 'Wildlife Discovery Star earned' }, '⭐'),
          h('h2', { class: 'hr-done__title' }, 'Wildlife Discovery Star!'),
          h('p', { class: 'hr-done__text' }, 'You fed every friend and learned their diets!'),
          h('button', { class: 'btn btn--primary btn--big', onclick: () => onComplete() }, 'Continue ▶')
        )
      );
    }
  });

  return root;
}
