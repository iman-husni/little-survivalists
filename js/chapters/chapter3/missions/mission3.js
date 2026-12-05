/**
 * mission3.js — Chapter 3 · Mission 3: "Who Lives in Hutan Rimba?"
 * Reward: Wildlife Discovery Star
 *
 * The three Malaysian rainforest animals stand INSIDE the waterfall
 * clearing scene as big tappable overlays:
 *   1. Tap an animal → a friendly info card shows its name, diet
 *      group and simple food icons.
 *   2. Feed — big food icons float in the scene; tap one, then tap
 *      the hungry animal it feeds (retry-friendly).
 *   3. Sort — big diet-group pebb appear below the animals; tap an
 *      animal, then tap its diet group (Herbivore / Carnivore /
 *      Omnivore).
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { whenAttached, attachScene, sceneSpeech, say, wiggle } from './scene.js';

const SCENE_URL = '/assets/img/hutan-rimba/hutan-waterfall-empty.jpg';

const ANIMALS = [
  {
    id: 'tapir', name: 'Malayan Tapir', emoji: '🦛', group: 'herbivore',
    foodId: 'leaves',
    pos: { left: '16%', top: '52%' },
    food: 'Leaves, shoots and fruits',
    foodIcons: '🍃🌿🍎',
    fact: 'Tapirs are herbivores — they munch soft leaves all day!',
  },
  {
    id: 'tiger', name: 'Malayan Tiger', emoji: '🐯', group: 'carnivore',
    foodId: 'meat',
    pos: { left: '50%', top: '58%' },
    food: 'Meat and fish',
    foodIcons: '🍖🐟',
    fact: 'Tigers are carnivores — they hunt for their dinner!',
  },
  {
    id: 'sunbear', name: 'Malayan Sun Bear', emoji: '🐻', group: 'omnivore',
    foodId: 'honey',
    pos: { left: '82%', top: '52%' },
    food: 'Fruits, honey and insects',
    foodIcons: '🍯🐝🍎',
    fact: 'Sun bears are omnivores — they eat plants AND animals!',
  },
];

const FOODS = [
  { id: 'leaves', icon: '🍃', label: 'Leaves', pos: { left: '14%', top: '24%' } },
  { id: 'meat', icon: '🍖', label: 'Meat', pos: { left: '50%', top: '30%' } },
  { id: 'honey', icon: '🍯', label: 'Honey', pos: { left: '84%', top: '24%' } },
];

const GROUPS = [
  { id: 'herbivore', label: 'Herbivore', icon: '🌿', color: 'var(--c-green)', pos: '16%' },
  { id: 'carnivore', label: 'Carnivore', icon: '🍖', color: 'var(--c-red)', pos: '50%' },
  { id: 'omnivore', label: 'Omnivore', icon: '🍽️', color: 'var(--c-orange)', pos: '84%' },
];

export function mission3({ chapterId, missionIndex, onComplete }) {
  let phase = 'feed'; // 'feed' | 'sort'
  let fedCount = 0;
  let sortedCount = 0;
  let pickedFood = null;
  let pickedFoodBtn = null;
  let pickedAnimal = null;
  let pickedAnimalBtn = null;
  let infoCard = null;

  const root = h('div', { class: 'hr-body' });

  whenAttached(root, () => {
    const scene = attachScene(root, SCENE_URL);
    if (!scene) return;
    const { overlay } = scene;

    const speech = sceneSpeech('Tap an animal to meet them! 🐾');
    overlay.append(speech);

    const foodLayer = h('div', { class: 'hr-layer hr-layer--food' });
    const groupLayer = h('div', { class: 'hr-layer hr-layer--groups' });
    overlay.append(foodLayer, groupLayer);

    for (const a of ANIMALS) {
      overlay.append(
        h('button', {
          class: 'hr-animal',
          style: { left: a.pos.left, top: a.pos.top },
          'aria-label': `Meet the ${a.name}`,
          onclick: (e) => {
            e.stopPropagation();
            emit(Topics.MissionStarted, { chapterId, missionIndex });
            handleAnimalTap(a, e.currentTarget);
          },
        },
          h('span', { class: 'hr-animal__emoji' }, a.emoji),
          h('span', { class: 'hr-animal__name' }, a.name),
          h('span', { class: 'hr-animal__badge' }, a.group === 'herbivore' ? '🌿' : a.group === 'carnivore' ? '🍖' : '🍽️')
        )
      );
    }

    function handleAnimalTap(a, btn) {
      if (phase === 'feed') {
        if (!pickedFood) {
          // no food in hand: tapping an animal just shows its info card
          showInfoCard(a);
          say(speech, `${a.name}! ${a.fact}`);
          return;
        }
        const correct = pickedFood.id === a.foodId;
        emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct });
        if (correct) {
          fedCount += 1;
          btn.classList.add('is-fed');
          pickedFoodBtn?.remove();
          pickedFood = null;
          pickedFoodBtn = null;
          say(speech, `Yum! ${a.name} loves that! 😋 Tap the next food!`);
          if (fedCount === ANIMALS.length) {
            setTimeout(startSorting, 1600);
          }
        } else {
          const foodName = pickedFood.label.toLowerCase();
          say(speech, `${a.name} doesn't eat ${foodName} — try another animal!`);
          wiggle(btn);
        }
      } else {
        // sorting phase: tapping an animal selects it for sorting
        overlay.querySelectorAll('.hr-animal').forEach((b) => b.classList.remove('is-picked'));
        if (btn.classList.contains('is-sorted')) {
          say(speech, `${a.name} is already sorted! 🎉`);
          return;
        }
        pickedAnimal = a;
        pickedAnimalBtn = btn;
        btn.classList.add('is-picked');
        groupLayer.querySelectorAll('.hr-group').forEach((b) => b.classList.add('is-open'));
        say(speech, `${a.name} — tap the right diet group!`);
      }
    }

    function showInfoCard(a) {
      hideInfoCard();
      infoCard = h('div', { class: 'hr-card', role: 'dialog', 'aria-label': `${a.name} info` },
        h('span', { class: 'hr-card__emoji' }, a.emoji),
        h('h3', { class: 'hr-card__name' }, a.name),
        h('p', { class: 'hr-card__diet' }, `${a.group[0].toUpperCase() + a.group.slice(1)} ${a.foodIcons}`),
        h('p', { class: 'hr-card__food' }, a.food),
        h('button', {
          class: 'btn btn--secondary hr-card__close',
          'aria-label': 'Close info card',
          onclick: (e) => { e.stopPropagation(); hideInfoCard(); },
        }, 'OK 👍')
      );
      overlay.append(infoCard);
    }

    function hideInfoCard() {
      infoCard?.remove();
      infoCard = null;
    }

    // Stage 1: food icons
    for (const f of FOODS) {
      foodLayer.append(
        h('button', {
          class: 'hr-food',
          style: { left: f.pos.left, top: f.pos.top },
          'aria-label': f.label,
          onclick: (e) => {
            e.stopPropagation();
            if (phase !== 'feed') return;
            emit(Topics.MissionStarted, { chapterId, missionIndex });
            pickedFood = f;
            pickedFoodBtn = e.currentTarget;
            foodLayer.querySelectorAll('.hr-food').forEach((b) => b.classList.remove('is-picked'));
            pickedFoodBtn.classList.add('is-picked');
            say(speech, `${f.label} picked — tap the hungry animal!`);
          },
        },
          h('span', { class: 'hr-food__icon' }, f.icon)
        )
      );
    }

    function startSorting() {
      phase = 'sort';
      foodLayer.remove();
      say(speech, 'Now tap an animal, then its diet group! 🌿🍖🍽️');
      for (const g of GROUPS) {
        groupLayer.append(
          h('button', {
            class: 'hr-group',
            style: { left: g.pos, '--grp-color': g.color },
            'aria-label': g.label,
            onclick: (e) => {
              e.stopPropagation();
              if (phase !== 'sort' || !pickedAnimal) {
                say(speech, 'Tap an animal first! 🐾');
                wiggle(e.currentTarget);
                return;
              }
              const correct = g.id === pickedAnimal.group;
              emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct });
              if (correct) {
                sortedCount += 1;
                pickedAnimalBtn.classList.remove('is-picked');
                pickedAnimalBtn.classList.add('is-sorted');
                pickedAnimalBtn.querySelector('.hr-animal__badge')?.replaceChildren(`${g.label} ${g.icon}`);
                groupLayer.querySelectorAll('.hr-group').forEach((b) => b.classList.remove('is-open'));
                say(speech, `Yes! ${pickedAnimal.name} is a ${g.label.toLowerCase()}! 🎉`);
                pickedAnimal = null;
                pickedAnimalBtn = null;
                if (sortedCount === ANIMALS.length) {
                  say(speech, 'All sorted — Wildlife Discovery Star! ⭐');
                  setTimeout(() => {
                    overlay.remove();
                    finish();
                  }, 1700);
                }
              } else {
                say(speech, `${pickedAnimal.name} eats ${pickedAnimal.food.toLowerCase()} — try again!`);
                wiggle(e.currentTarget);
              }
            },
          },
            h('span', { class: 'hr-group__icon' }, g.icon),
            h('span', { class: 'hr-group__label' }, g.label)
          )
        );
      }
    }

    function finish() {
      root.replaceChildren(
        h('div', { class: 'hr-done' },
          h('span', { class: 'hr-done__star', role: 'img', 'aria-label': 'Wildlife Discovery Star earned' }, '⭐'),
          h('h2', { class: 'hr-done__title' }, 'Wildlife Discovery Star!'),
          h('p', { class: 'hr-done__text' }, 'You fed every friend and named their diets!'),
          h('button', { class: 'btn btn--primary btn--big', onclick: () => onComplete() }, 'Continue ▶')
        )
      );
    }
  });

  return root;
}
