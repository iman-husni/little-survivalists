/**
 * mission3.js — Chapter 3 · Mission 3: "Who Lives in Hutan Rimba?"
 * Reward: Wildlife Discovery Star
 *
 * The waterfall clearing scene with three real wildlife sprites:
 *   - Malayan Tapir    (tapir-m3.png)    Herbivore
 *   - Malayan Tiger    (harimau-m3.png)  Carnivore
 *   - Malayan Sun Bear (sunbear-m3.png)  Omnivore
 *
 * Each animal needs 2 foods. The tray spawns 6 randomized food items
 * (2 drawn per animal from their diet pools, shuffled). Feeding works
 * BOTH by drag-and-drop onto a sprite and by tap-to-select (glowing
 * ring) then tap-the-animal. Two slot pips under each animal's name
 * show its feeding progress (○ ○ → ✅ ✅).
 *
 * Once all three animals are fed, a Wildlife Diet Quiz overlay asks
 * 3 easy questions with 2 big answer buttons each; wrong answers get
 * a gentle retry. Completing the quiz triggers the fanfare and the
 * mission completion modal.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { SFX } from '/js/game/sfx.js';
import { whenAttached, attachScene, sceneSpeech, say, wiggle, makeDraggable, completionModal, storyIntro } from './scene.js';

const SCENE_URL = '/assets/img/hutan-rimba/hutan-waterfall-empty.jpg';

const ANIMALS = [
  {
    id: 'tapir', name: 'Malayan Tapir', image: '/assets/img/hutan-rimba/tapir-m3.png',
    group: 'Herbivore',
    pos: { left: '17%', top: '46%' },
    intro: 'This is the Malayan Tapir! It only eats plants — pick its plant foods!',
    foods: [
      { id: 'jungle-leaves', icon: '🌿', label: 'Jungle Leaves' },
      { id: 'wild-watermelon', icon: '🍉', label: 'Wild Watermelon' },
      { id: 'young-shoots', icon: '🌱', label: 'Young Shoots' },
      { id: 'hibiscus', icon: '🌺', label: 'Hibiscus' },
    ],
  },
  {
    id: 'tiger', name: 'Malayan Tiger', image: '/assets/img/hutan-rimba/harimau-m3.png',
    group: 'Carnivore',
    // raised so the tiger stands clear of the bottom food tray
    pos: { left: '50%', top: '40%' },
    intro: 'This is the Malayan Tiger! It hunts for its food — it needs meat!',
    foods: [
      { id: 'raw-meat', icon: '🥩', label: 'Raw Meat' },
      { id: 'river-fish', icon: '🐟', label: 'River Fish' },
      { id: 'wild-fowl', icon: '🍗', label: 'Wild Fowl' },
    ],
  },
  {
    id: 'sunbear', name: 'Malayan Sun Bear', image: '/assets/img/hutan-rimba/sunbear-m3.png',
    group: 'Omnivore',
    pos: { left: '82%', top: '46%' },
    intro: 'This is the Malayan Sun Bear! It eats plants AND animals — sweet honey please!',
    foods: [
      { id: 'wild-honey', icon: '🍯', label: 'Wild Honey' },
      { id: 'forest-banana', icon: '🍌', label: 'Forest Banana' },
      { id: 'wild-mango', icon: '🥭', label: 'Wild Mango' },
      { id: 'forest-insects', icon: '🐛', label: 'Forest Insects' },
    ],
  },
];

/** The diet quiz shown after all animals are fed. */
const QUIZ = [
  {
    question: 'The Malayan Tapir eats leaves, shoots, and wild fruit. What kind of eater is it?',
    choices: [
      { text: 'Herbivore (Plant-eater)', correct: true },
      { text: 'Carnivore (Meat-eater)', correct: false },
    ],
    wrongHint: 'Tapirs only eat plants — try again!',
  },
  {
    question: 'The Malayan Tiger uses sharp teeth to eat meat and river fish. What kind of eater is it?',
    choices: [
      { text: 'Carnivore (Meat-eater)', correct: true },
      { text: 'Herbivore (Plant-eater)', correct: false },
    ],
    wrongHint: 'Tigers hunt animals for food — try again!',
  },
  {
    question: 'The Malayan Sun Bear loves BOTH sweet honey and forest insects! What kind of eater is it?',
    choices: [
      { text: 'Omnivore (Plants & animals)', correct: true },
      { text: 'Herbivore (Only plants)', correct: false },
    ],
    wrongHint: 'Sun bears eat honey AND insects — both! Try again!',
  },
];

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Draw 2 random foods per animal (6 total), then shuffle the tray order. */
function drawTray() {
  const drawn = ANIMALS.flatMap((a) => shuffled(a.foods).slice(0, 2));
  return shuffled(drawn);
}

export function mission3({ chapterId, missionIndex, onComplete }) {
  // which animal each tray food belongs to + remaining food count
  const foods = drawTray();
  const remaining = new Map(ANIMALS.map((a) => [a.id, 2]));

  let pickedFoodBtn = null; // tap-to-select fallback
  let quizOpen = false;

  const root = h('div', { class: 'hr-body' });

  whenAttached(root, () => {
    const scene = attachScene(root, SCENE_URL);
    if (!scene) return;
    const { overlay } = scene;

    const speech = sceneSpeech('Tap a food, then tap the animal that eats it! 🐾');

    const animalForZone = new Map();
    const pipsFor = new Map();

    // pre-mission storybook intro over a dimmed backdrop; the animals
    // and tray appear only once the mission starts
    overlay.append(storyIntro({
      missionTitle: 'Who Lives in Hutan Rimba?',
      story: 'You reached the waterfall clearing! Three rare Malayan rainforest animals are hungry after exploring. Feed each animal two of its favorite foods, then test your ranger knowledge!',
      onStart: () => {
        overlay.append(speech);
        for (const node of gameplayNodes) overlay.append(node);
      },
    }));

    // gameplay nodes (animals + tray) held back until Start Mission
    const gameplayNodes = [];

    // animal sprites: tappable info + drag drop-targets with generous
    // hit padding around the sprite image
    for (const a of ANIMALS) {
      const pips = h('span', { class: 'hr-pips', 'aria-label': `${a.name} food slots` },
        h('span', { class: 'hr-pip' }, '○'),
        h('span', { class: 'hr-pip' }, '○')
      );
      pipsFor.set(a.id, pips);

      const btn = h('button', {
        class: 'hr-animal hr-animal--sprite',
        style: { left: a.pos.left, top: a.pos.top },
        'aria-label': `Feed the ${a.name}`,
        onclick: () => {
          if (quizOpen) return;
          emit(Topics.MissionStarted, { chapterId, missionIndex });
          if (pickedFoodBtn) {
            // tap-to-select then tap-animal feeding
            dropFoodOn(pickedFoodBtn, btn, a);
            return;
          }
          const left = remaining.get(a.id) ?? 0;
          if (left === 0) {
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
        h('span', { class: 'hr-animal__badge' }, a.group),
        pips
      );
      animalForZone.set(btn, a);
      gameplayNodes.push(btn);
    }

    // bottom food tray — 6 randomized foods, fully interactive
    const tray = h('div', { class: 'hr-tray', role: 'region', 'aria-label': 'Food tray' },
      h('span', { class: 'hr-tray__label' }, '🧺 Foods'),
      foods.map((f) =>
        h('button', {
          class: 'hr-food',
          'aria-label': f.label,
          onclick: (e) => {
            if (quizOpen) return;
            SFX.playPop();
            // tap-to-select with a glowing ring; clicking the same
            // food again deselects it
            tray.querySelectorAll('.hr-food').forEach((b) => b.classList.remove('is-picked'));
            if (pickedFoodBtn === e.currentTarget) {
              pickedFoodBtn = null;
              return;
            }
            pickedFoodBtn = e.currentTarget;
            pickedFoodBtn.classList.add('is-picked');
            say(speech, `${f.icon} ${f.label} picked — tap the hungry animal!`);
          },
        },
          h('span', { class: 'hr-food__icon' }, f.icon)
        )
      )
    );
    gameplayNodes.push(tray);

    // drag each tray food onto the animal sprites
    for (const foodBtn of tray.querySelectorAll('.hr-food')) {
      makeDraggable({
        item: foodBtn,
        overlay,
        dropzones: () => [...overlay.querySelectorAll('.hr-animal--sprite')],
        onDrop: (dragged, zone) => {
          if (quizOpen) return;
          if (!zone) {
            say(speech, 'Almost! Drop the food right on an animal!');
            return;
          }
          dropFoodOn(dragged, zone, animalForZone.get(zone));
        },
      });
    }

    /** Shared feeding logic for drag-drop and tap-tap. */
    function dropFoodOn(foodBtn, zone, animal) {
      if (!foodBtn || !zone || !animal) return;
      const label = foodBtn.getAttribute('aria-label');
      const food = foods.find((f) => f.label === label);
      if (!food) return;

      // clear tap-selection
      pickedFoodBtn = null;
      tray.querySelectorAll('.hr-food').forEach((b) => b.classList.remove('is-picked'));

      const correct = animal.foods.some((fd) => fd.id === food.id);
      emit(Topics.MissionStarted, { chapterId, missionIndex });
      emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct });

      const left = remaining.get(animal.id) ?? 0;
      if (correct && left > 0) {
        remaining.set(animal.id, left - 1);
        foodBtn.remove();
        SFX.playSuccess();
        celebrate(animal, food);
        updatePips(animal);
        if (remaining.get(animal.id) === 0) {
          say(speech, `${animal.name} is full — two foods eaten! 😋`);
        } else {
          say(speech, `Yum! One more food for ${animal.name}!`);
        }
        if ([...remaining.values()].every((n) => n === 0)) {
          say(speech, 'All fed! Time for the Wildlife Diet Quiz! 🧠');
          setTimeout(startQuiz, 1400);
        }
      } else if (correct) {
        say(speech, `${animal.name} is already full! 😋`);
      } else {
        SFX.playError();
        say(speech, `${animal.name} doesn't eat ${food.label.toLowerCase()} — try another animal!`);
        wiggle(zone);
      }
    }

    function updatePips(animal) {
      const left = remaining.get(animal.id) ?? 0;
      const fed = 2 - left;
      pipsFor.get(animal.id)?.replaceChildren(
        ...[0, 1].map((i) =>
          h('span', { class: `hr-pip ${i < fed ? 'is-full' : ''}` }, i < fed ? '✅' : '○')
        )
      );
    }

    function celebrate(animal, food) {
      const pop = h('div', { class: 'hr-pop' },
        h('span', { class: 'hr-pop__emoji' }, food.icon),
        h('p', { class: 'hr-pop__text' }, `${animal.name} loved the ${food.label}! 🎉`)
      );
      overlay.querySelector('.hr-pop')?.remove();
      overlay.append(pop);
      setTimeout(() => pop.remove(), 2400);
    }

    /* --- Wildlife Diet Quiz ---------------------------------------- */

    function startQuiz() {
      quizOpen = true;
      let step = 0;
      let lockAnswers = false; // one answer at a time while animating

      // distraction-free stage: dim + blur the feeding scene
      overlay.classList.add('is-quiz');
      // hide the sprites and tray (they fade via CSS)
      overlay.querySelectorAll('.hr-animal--sprite, .hr-tray').forEach((n) => {
        n.classList.add('is-quiz-hidden');
      });

      const card = h('div', {
        class: 'hr-check wildlife-quiz-card',
        role: 'dialog',
        'aria-label': 'Wildlife Diet Quiz',
      });
      overlay.append(card);

      function renderQuestion() {
        lockAnswers = false;
        const q = QUIZ[step];

        // shuffle the answer options (Fisher–Yates) so the correct
        // answer lands in a different button position each playthrough
        const choices = shuffled(q.choices);

        // transient feedback line (✅ Correct! / ❌ Try again!)
        const feedback = h('p', { class: 'hr-quiz-feedback', role: 'status', 'aria-live': 'polite' });

        card.replaceChildren(
          h('h3', { class: 'hr-check__title' }, '🧠 Wildlife Diet Quiz'),
          h('p', { class: 'hr-check__step' }, `Step ${step + 1} of ${QUIZ.length}`),
          h('p', { class: 'hr-check__question' }, q.question),
          h('div', { class: 'hr-check__choices' },
            choices.map((choice) =>
              h('button', {
                class: 'btn btn--primary hr-check__choice',
                onclick: (e) => {
                  if (lockAnswers) return;
                  emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: choice.correct });
                  if (choice.correct) {
                    // green flash + badge, then advance after 850ms
                    lockAnswers = true;
                    SFX.playSuccess();
                    e.currentTarget.classList.add('is-correct');
                    feedback.classList.add('is-correct');
                    feedback.replaceChildren('✅ Correct!');
                    setTimeout(() => {
                      step += 1;
                      if (step < QUIZ.length) {
                        renderQuestion();
                      } else {
                        card.remove();
                        overlay.remove();
                        finish();
                      }
                    }, 850);
                  } else {
                    // red flash + shake + warning, retry allowed
                    SFX.playError();
                    e.currentTarget.classList.add('is-wrong-answer');
                    setTimeout(() => e.currentTarget.classList.remove('is-wrong-answer'), 600);
                    feedback.classList.add('is-wrong');
                    feedback.replaceChildren('❌ Try again!');
                    say(speech, q.wrongHint, true);
                  }
                },
              }, choice.text)
            )
          ),
          feedback,
        );
      }

      renderQuestion();
    }

    function finish() {
      SFX.playFanfare();
      root.replaceChildren(
        completionModal({
          starLabel: 'Wildlife Discovery Star earned',
          title: 'Wildlife Friends Fed & Quizzed!',
          story: 'You fed the Tapir, the Tiger and the Sun Bear their favourite foods, and proved your ranger knowledge in the diet quiz — Junior Forest Explorer material!',
          nextTeaser: 'Next: your chapter badge — the Junior Forest Explorer Badge awaits! 🏅',
          chapterId,
          missionIndex,
          onComplete,
        })
      );
    }
  });

  return root;
}
