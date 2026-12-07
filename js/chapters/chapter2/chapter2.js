/**
 * chapter2.js — TAPAK PERKHEMAHAN (The Safety Scouts · Pengakap Bijak)
 * Second stop on the master map walk: PEKAN CERIA → TAPAK PERKHEMAHAN.
 * Malaysian tropical campsite with tents, a safe designated campfire
 * area, picnic tables, backpacks and tropical vegetation.
 *
 * Renders through the exact same shared screens as Chapters 1/3/4:
 * the shared chapter-intro screen (topbar, stage banner, narrator
 * bubble, learn strip, roadmap circles, CTA row, Missions quick-select
 * pills) and the shared mission shell. Missions live in ./missions/.
 */

import { registerChapter } from '/js/game/core/registry.js';
import { h } from '/js/game/core/dom.js';
import { go } from '/js/game/core/router.js';
import { getState } from '/js/game/core/state.js';
import { renderMission1 } from './missions/mission1-hazards.js';
import { renderMission2 } from './missions/mission2-camping.js';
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
  learnLine: 'spotting campsite hazards, making safe wilderness choices, and knowing who to ask for help.',

  missions: [
    {
      title: 'Camp Safety Detectives',
      instruction: 'Spot and fix the 4 campsite dangers!',
      goal: 'Spot and fix the 4 campsite dangers!',
      render: renderMission1,
    },
    {
      title: 'Safe Camping Adventures',
      instruction: 'React fast in 3 Scout reflex situations!',
      goal: 'React fast in 3 Scout reflex situations!',
      render: renderMission2,
    },
    {
      title: 'My Safety Team',
      instruction: 'First aid, cold ashes and secure gear — 3 checks!',
      goal: 'First aid, cold ashes and secure gear — 3 checks!',
      render: renderMission3,
    },
  ],
});

/* ------------------------------------------------------------------ */
/* Merit badge reward modal                                            */
/* ------------------------------------------------------------------ */

function showMedalModal() {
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
      if (event.target === modal) modal.remove();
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
          type: 'button',
          onclick: () => {
            modal.remove();
            go('chapter-complete', { chapterId: 'chapter2' });
          },
        }, 'Continue ▶'),
        h('button', {
          class: 'btn btn--secondary',
          type: 'button',
          onclick: () => modal.remove(),
        }, 'Stay on the map')
      )
    )
  );

  document.body.append(modal);
}

