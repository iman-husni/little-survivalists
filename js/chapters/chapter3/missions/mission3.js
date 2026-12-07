/**
 * mission3.js — Chapter 3 · Mission 3: "Who Lives in Hutan Rimba?"
 * Reward: Wildlife Discovery Star
 *
 * Three phases:
 *
 * Phase 1 — Photo Hunt: the waterfall-animals scene hides 3 clickable
 * hotspots (Tiger, Tapir, Sun Bear). Each tap fires the camera
 * shutter, flashes the screen, and reveals a 300x300 Polaroid photo.
 * The 📸 0/3 tracker counts the finds; after the third photo the
 * hunt UI clears and the scene swaps to the feeding clearing.
 *
 * Phase 2 — Feeding: the waterfall clearing scene with three real
 * wildlife sprites (tapir-m3.png / harimau-m3.png / sunbear-m3.png).
 * Each animal needs 2 foods. The tray spawns 6 randomized food items
 * (2 drawn per animal from their diet pools, shuffled). Feeding works
 * BOTH by drag-and-drop onto a sprite and by tap-to-select (glowing
 * ring) then tap-the-animal. Two slot pips under each animal's name
 * show its feeding progress (○ ○ → ✅ ✅).
 *
 * Phase 3 — Wildlife Diet Quiz: 3 easy questions with 2 big answer
 * buttons each (shuffled); wrong answers get a gentle retry.
 * Completing the quiz triggers the fanfare and the mission
 * completion modal.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';
import { SFX } from '/js/game/sfx.js';
import { whenAttached, attachScene, sceneSpeech, say, wiggle, makeDraggable, completionModal, storyIntro } from './scene.js';

/** Phase 1: photo hunt scene with the animals hidden in the foliage. */
const HUNT_SCENE_URL = '/assets/img/hutan-rimba/waterfall-animals.jpg';
/** Phase 2+: the feeding clearing. */
const SCENE_URL = '/assets/img/hutan-rimba/hutan-waterfall-empty.jpg';

/**
 * Phase 1 hotspots over the hunt scene (percent coordinates, center-
 * anchored via translate(-50%, -50%) so the left/top values land on
 * each animal's actual position in waterfall-animals.jpg). All 3 are
 * active simultaneously — any order works.
 */
const PHOTO_SPOTS = [
  {
    id: 'tiger', name: 'Malayan Tiger',
    // left-center, behind the orange plants
    pos: { left: '49%', top: '45%', width: '15%', height: '18%' },
    photo: '/assets/img/hutan-rimba/polaroid-harimau.jpg',
    line: 'A Malayan Tiger spotted by the rocks — what a photo! 🐯',
  },
  {
    id: 'sunbear', name: 'Malayan Sun Bear',
    // upper-right, on the mossy rocks
    pos: { left: '85%', top: '39%', width: '12%', height: '18%' },
    photo: '/assets/img/hutan-rimba/polaroid-sunbear.jpg',
    line: 'A Malayan Sun Bear climbing for honey — got it! 🐻',
  },
  {
    id: 'tapir', name: 'Malayan Tapir',
    // lower-right, wading in the pool
    pos: { left: '77%', top: '64%', width: '17%', height: '18%' },
    photo: '/assets/img/hutan-rimba/polaroid-tapir.jpg',
    line: 'A Malayan Tapir nosing through the ferns — snap! 🦛',
  },
];

const ANIMALS = [
  {
    id: 'tapir', name: 'Malayan Tapir', image: '/assets/img/hutan-rimba/tapir-m3.png',
    group: 'Herbivore',
    // raised so name/diet badges and pips clear the bottom tray
    pos: { left: '17%', top: '41%' },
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
    // raised so name/diet badges and pips clear the bottom tray
    pos: { left: '50%', top: '36%' },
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
    // raised highest: its tall sprite + badges must clear the bottom tray
    pos: { left: '82%', top: '35%' },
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
    // PHASE 1 (Photo Hunt) scene: the animals hide in the waterfall
    // foliage; the scene swaps to the feeding clearing once all 3
    // photos are taken
    const scene = attachScene(root, HUNT_SCENE_URL);
    if (!scene) return;
    const { frame, overlay } = scene;

    const speech = sceneSpeech('Look closely — can you spot the 3 hidden animals? 📸');

    const animalForZone = new Map();
    const pipsFor = new Map();

    // pre-mission storybook intro over a dimmed backdrop; the hunt
    // UI appears only once the mission starts
    overlay.append(storyIntro({
      missionTitle: 'Who Lives in Hutan Rimba?',
      story: 'You reached the waterfall clearing! Three rare Malayan rainforest animals are hiding in the greenery. Photograph all three with your ranger camera, then feed each animal two of its favorite foods, and test your ranger knowledge!',
      onStart: startPhotoHunt,
    }));

    /* --- PHASE 1: Photo Hunt --------------------------------------- */

    let photosTaken = 0;
    const huntNodes = []; // removed once the hunt ends

    function startPhotoHunt() {
      // camera cursor over the whole scene while hunting
      overlay.classList.add('is-photo-hunt');

      // camera tracker chip: 📸 0/3
      const tracker = h('span', {
        class: 'hr-photo-tracker',
        role: 'status',
        'aria-label': 'Photos taken',
      }, '📸 0/3');
      huntNodes.push(tracker);

      overlay.append(speech, tracker);

      for (const spot of PHOTO_SPOTS) {
        const hotspot = h('button', {
          class: 'hr-photo-hotspot',
          style: {
            left: spot.pos.left,
            top: spot.pos.top,
            width: spot.pos.width,
            height: spot.pos.height,
          },
          'aria-label': `Photograph the ${spot.name}`,
          onclick: () => {
            emit(Topics.MissionStarted, { chapterId, missionIndex });
            emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: true });

            // shutter + white flash
            SFX.playCamera?.() ?? SFX.playPop();
            cameraFlash();
            hotspot.remove(); // each animal is photographed once

            photosTaken += 1;
            tracker.replaceChildren(`📸 ${photosTaken}/3`);
            say(speech, spot.line);

            // Polaroid reveal; the 3rd photo ends the hunt phase
            openPolaroid(spot, photosTaken === PHOTO_SPOTS.length);
          },
        });
        huntNodes.push(hotspot);
        overlay.append(hotspot);
      }
    }

    /** White camera flash across the whole scene. */
    function cameraFlash() {
      const flash = h('div', { class: 'hr-camera-flash', 'aria-hidden': 'true' });
      overlay.append(flash);
      setTimeout(() => flash.remove(), 360);
    }

    /**
     * 300x300 Polaroid photo modal with a dismiss button —
     * "Keep Exploring", or "Feed Animals" on the last photo.
     */
    function openPolaroid(spot, isLast) {
      const modal = h('div', { class: 'hr-polaroid-modal', role: 'dialog', 'aria-label': `${spot.name} photo` },
        h('div', { class: 'hr-polaroid-modal__card' },
          h('img', {
            class: 'hr-polaroid-modal__photo',
            src: spot.photo,
            alt: `${spot.name} in the rainforest`,
            draggable: 'false',
          }),
          h('p', { class: 'hr-polaroid-modal__caption' }, spot.name),
          h('button', {
            class: 'btn btn--primary btn--big',
            onclick: () => {
              SFX.playPop();
              modal.remove();
              if (isLast) endPhotoHunt();
            },
          }, isLast ? 'Feed Animals 🐾' : 'Keep Exploring 🔍')
        )
      );
      overlay.append(modal);
    }

    /** Photo hunt complete: swap to the feeding clearing scene. */
    function endPhotoHunt() {
      // remove the hunt UI (hotspots already removed; tracker + speech)
      huntNodes.forEach((n) => n.remove());
      // back to the normal pointer for the feeding phase
      overlay.classList.remove('is-photo-hunt');

      // swap the scene background to the feeding clearing
      frame.style.backgroundImage = `url("${SCENE_URL}")`;
      frame.classList.add('is-traveling');
      setTimeout(() => frame.classList.remove('is-traveling'), 900);

      say(speech, 'All three friends photographed! Now feed each animal two of its favourite foods! 🐾');

      // reveal the feeding gameplay
      for (const node of gameplayNodes) overlay.append(node);
    }

    // gameplay nodes (animals + tray) held back until the hunt ends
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
