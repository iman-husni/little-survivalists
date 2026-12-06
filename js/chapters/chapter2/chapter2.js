/**
 * chapter2.js — TAPAK PERKHEMAHAN (The Safety Scouts · Pengakap Bijak)
 * Second stop on the master map walk: PEKAN CERIA → TAPAK PERKHEMAHAN.
 * Malaysian tropical campsite with tents, a safe designated campfire
 * area, picnic tables, backpacks and tropical vegetation.
 *
 * Also hosts the Chapter 2 hub override: the shared chapter-intro
 * screen stays untouched, but when it renders for chapter2 this module
 * swaps in a Chapter 2-specific hub (banner, mission progress circles,
 * character prompt and the big green CTA) scoped to this chapter only.
 */

import { registerChapter } from '/js/game/core/registry.js';
import { h, mount } from '/js/game/core/dom.js';
import { go, currentRoute } from '/js/game/core/router.js';
import { getState } from '/js/game/core/state.js';
import { on, Topics } from '/js/game/core/events.js';
import { renderMission1 } from './missions/mission1-hazards.js';
import { renderMission2 } from './missions/mission2-safeplay.js';
import { renderMission3 } from './missions/mission3-firstaid.js';

/**
 * Load this chapter's stylesheet on first use. The <link> is injected
 * once and then detected by data attribute so re-registrations are cheap.
 */
function ensureChapterStyles() {
  const LINK_ID = 'chapter2-styles';
  if (document.getElementById(LINK_ID)) return;
  const link = document.createElement('link');
  link.id = LINK_ID;
  link.rel = 'stylesheet';
  link.href = '/js/chapters/chapter2/chapter2.css';
  document.head.appendChild(link);
}
ensureChapterStyles();

registerChapter({
  id: 'chapter2',
  title: 'Tapak Perkhemahan',
  subtitle: 'The Safety Scouts · Pengakap Bijak',
  description: 'A friendly tropical campsite with colourful tents, a safe campfire circle and wooden picnic tables. Learn how little survivalists camp the right way.',
  icon: '⛺',
  accent: 'var(--c-c2)',
  tint: 'var(--c-c2-soft)',
  scene: {
    environment: '/assets/img/chapters/chapter2/tapak-perkhemahan-safe.png',
    sky: '#ffe9c7',
    horizon: '#e8f7d6',
    ground: '#7ac74f',
    props: [
      { icon: '⛺', slot: 'mid', style: { '--prop-size': '96px' } },
      { icon: '🔥', slot: 'bl', style: { '--prop-size': '44px' } },
      { icon: '🎒', slot: 'br', style: { '--prop-size': '54px' } },
      { icon: '🌴', slot: 'cl', style: { '--prop-size': '72px' } },
      { icon: '🪵', slot: 'cr', style: { '--prop-size': '40px' } },
    ],
  },
  narrator: '🦝',
  narratorName: 'Kiki the Camp Raccoon',
  intro: 'Hello, campers! Welcome to Tapak Perkhemahan, our cosy tropical campsite! Here we pitch tents, keep the campfire safe and always pack our backpacks the smart way. Are you ready for camping adventures?',
  learnLine: 'setting up camp safely, keeping a safe distance from the campfire, and packing a backpack with the right gear.',

  missions: [
    { title: 'Camp Safety Detectives', instruction: 'Spot and fix the 4 campsite dangers!', render: renderMission1 },
    { title: 'Safe Camping Adventures', instruction: 'Make safe choices in 3 situations!', render: renderMission2 },
    { title: 'My Safety Team', instruction: 'Treat scrapes and get trusted help!', render: renderMission3 },
  ],
});

/* ------------------------------------------------------------------ */
/* Chapter 2 hub override                                              */
/* ------------------------------------------------------------------ */
/* The shared chapter-intro screen is left untouched; when it mounts   */
/* for chapter2 we swap the app content for the Chapter 2 hub below.   */
/* Chapter 1 and every other chapter keep the shared renderer.         */

const HUB_MISSIONS = [
  { title: 'Camp Safety Detectives', blurb: 'Spot and fix the 4 campsite dangers!' },
  { title: 'Safe Camping Adventures', blurb: 'Make safe choices in 3 situations!' },
  { title: 'My Safety Team', blurb: 'Treat scrapes and get trusted help!' },
];

/* Chapter 2 merit badge (see showMedalModal) */
const CHAPTER2_BADGE = {
  src: '/assets/img/badges/chapter2-badge.png',
  title: 'Safety Scout Badge',
  description: 'Awarded for spotting campsite hazards, making safe wilderness choices, and giving first aid!',
};

const HUB_INTRO =
  'Selamat datang, Pengakap dan Pandu Puteri! Welcome to our campsite at Tapak Perkhemahan. ' +
  'I am your Scout Leader — stay close, keep the campfire safe, and remember: a good scout ' +
  'spots dangers before they happen. Soon we will cross into Hutan Rimba, but first, let\'s make camp safe!';

function ctaState() {
  const progress = getState().chapters.chapter2;
  const done = HUB_MISSIONS.filter((_, i) => progress?.missions[i]).length;
  const nextIndex = progress ? progress.missions.findIndex((m) => !m) : 0;
  const allDone = done >= HUB_MISSIONS.length || nextIndex === -1;
  return { done, nextIndex, allDone };
}

function ctaLabel({ nextIndex, allDone }) {
  if (allDone) return 'See your medal 🏅';
  return nextIndex <= 0 ? 'Start Mission 1 ▶' : 'Continue Mission ▶';
}

function renderChapter2Hub() {
  const { done, nextIndex, allDone } = ctaState();
  const characterId = getState().characterId;

  return h('main', { class: 'screen screen--chapter-intro ch2-hub' },
    h('div', { class: 'ch2-hub__banner', role: 'img', 'aria-label': 'Tapak Perkhemahan campsite banner' },
      h('h1', { class: 'ch2-hub__title' }, '⛺ The Safety Scouts')
    ),

    h('div', { class: 'ch2-hub__intro', role: 'note' },
      h('span', { class: 'ch2-hub__mascot', 'aria-hidden': 'true' }, '🧑‍🏫'),
      h('p', {}, HUB_INTRO)
    ),

    h('p', { class: 'ch2-hub__learn' },
      h('strong', {}, 'You will learn: '),
      'spotting campsite hazards, making safe wilderness choices, and knowing who to ask for help.'
    ),

    h('ol', { class: 'ch2-hub__missions', 'aria-label': 'Mission progress' },
      ...HUB_MISSIONS.map((m, i) => {
        const isDone = !!getState().chapters.chapter2?.missions[i];
        const isNext = !allDone && i === nextIndex;
        // completed missions stay clickable for unlimited replay
        const node = h('li', {
          class: `ch2-hub__node${isDone ? ' is-done' : ''}${isNext ? ' is-next' : ''} ch2-hub__node--clickable`,
          role: 'button',
          tabindex: '0',
          'aria-label': `${m.title}${isDone ? ' (completed — tap to replay)' : ''}`,
          title: isDone ? 'Replay this mission' : m.blurb,
          onclick: () => go('mission', { chapterId: 'chapter2', missionIndex: i }),
          onkeydown: (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              go('mission', { chapterId: 'chapter2', missionIndex: i });
            }
          },
        },
          h('span', { class: 'ch2-hub__node-circle', 'aria-hidden': 'true' },
            isDone ? '✔' : String(i + 1)
          ),
          h('span', { class: 'ch2-hub__node-title' }, m.title),
          h('span', { class: 'ch2-hub__node-blurb' }, m.blurb),
          isDone
            ? h('span', { class: 'ch2-hub__node-replay', 'aria-hidden': 'true' }, 'Replay ↻')
            : null
        );
        return node;
      })
    ),

    h('div', { class: 'ch2-hub__actionbar' },
      h('div', { class: 'ch2-hub__character' },
        h('span', { class: 'ch2-hub__char-icon', 'aria-hidden': 'true' },
          characterId === 'pandu-puteri' ? '👧' : '👦'),
        h('span', { class: 'ch2-hub__char-name' },
          characterId === 'pandu-puteri' ? 'Pandu Puteri' : 'Pengakap'),
        h('span', { class: 'ch2-hub__char-pill' }, 'What should we do?')
      ),
      h('button', {
        class: 'btn btn--primary btn--big ch2-hub__cta',
        onclick: () =>
          allDone
            ? showMedalModal()
            : go('mission', { chapterId: 'chapter2', missionIndex: Math.max(nextIndex, 0) }),
      }, ctaLabel({ nextIndex, allDone }))
    )
  );
}

function showMedalModal() {
  // guard: only show when the chapter is genuinely complete
  const progress = getState().chapters.chapter2;
  if (!progress?.completed) {
    go('chapter-complete', { chapterId: 'chapter2' });
    return;
  }

  const modal = h('div', {
    class: 'ch2-medal-modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': `${CHAPTER2_BADGE.title} earned`,
    onclick: (event) => {
      if (event.target === modal) modal.remove(); // click backdrop to close
    },
  },
    h('div', { class: 'ch2-medal-modal__card' },
      h('img', {
        class: 'ch2-medal-modal__badge',
        src: CHAPTER2_BADGE.src,
        alt: CHAPTER2_BADGE.title,
      }),
      h('h2', { class: 'ch2-medal-modal__title' }, CHAPTER2_BADGE.title),
      h('p', { class: 'ch2-medal-modal__desc' }, CHAPTER2_BADGE.description),
      h('p', { class: 'ch2-medal-modal__hint' }, 'Replay any mission below — your badge is safe!'),
      h('div', { class: 'ch2-medal-modal__actions' },
        h('button', {
          class: 'btn btn--primary btn--big',
          onclick: () => {
            modal.remove();
            go('chapter-complete', { chapterId: 'chapter2' });
          },
        }, 'Continue ▶'),
        h('button', {
          class: 'btn btn--secondary',
          onclick: () => modal.remove(),
        }, 'Stay on the map')
      )
    )
  );

  document.body.append(modal);
}

function onScreenChanged({ route, params } = {}) {
  if (route !== 'chapter-intro' || params?.chapterId !== 'chapter2') return;
  if (currentRoute() !== 'chapter-intro') return;

  // let the shared renderer mount first, then swap in the hub
  requestAnimationFrame(() => {
    if (currentRoute() !== 'chapter-intro') return;
    const app = document.getElementById('app');
    if (app) mount(app, renderChapter2Hub());
  });
}

// emitted by the router on go() and on popstate, so browser back/forward
// returning to the hub also gets the Chapter 2 version
on(Topics.ScreenChanged, onScreenChanged);
