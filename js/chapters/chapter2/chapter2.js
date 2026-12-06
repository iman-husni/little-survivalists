/**
 * chapter2.js — TAPAK PERKHEMAHAN (The Safety Scouts · Pengakap Bijak)
 * Second stop on the master map walk: PEKAN CERIA → TAPAK PERKHEMAHAN.
 * Malaysian tropical campsite with tents, a safe designated campfire
 * area, picnic tables, backpacks and tropical vegetation.
 *
 * Also hosts the Chapter 2 hub override: the shared chapter-intro
 * screen stays untouched, but when it renders for chapter2 this module
 * swaps in a Chapter 2-specific hub built from the SAME shared
 * components and CSS classes as Chapters 1/3/4 (topbar, stage banner,
 * narrator bubble, learn strip, roadmap circles with dotted
 * connectors, CTA row) — plus the Chapter 2 extras: Scout Leader PNG
 * mascot, unlimited replay on every mission node, and the merit-badge
 * reward modal.
 */

import { registerChapter } from '/js/game/core/registry.js';
import { h, mount } from '/js/game/core/dom.js';
import { go, currentRoute } from '/js/game/core/router.js';
import { getState } from '/js/game/core/state.js';
import { on, Topics } from '/js/game/core/events.js';
import { topbar } from '/js/game/components/topbar.js';
import { stage } from '/js/game/components/stage.js';
import { explorer } from '/js/game/components/explorer.js';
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
/* Chapter 2 hub override                                              */
/* ------------------------------------------------------------------ */
/* Built from the same shared components/classes the other chapters    */
/* get from screen-chapter-intro.js, so the layout matches exactly.    */

const SCOUT_LEADER_IMG = '/assets/img/chapters/chapter2/char-scout-leader.png';

const HUB_INTRO =
  'Selamat datang, Pengakap dan Pandu Puteri! Welcome to our campsite at Tapak Perkhemahan. ' +
  'I am your Scout Leader — stay close, keep the campfire safe, and remember: a good scout ' +
  "spots dangers before they happen. Let's make camp safe!";

/* Chapter 2 merit badge (see showMedalModal) */
const CHAPTER2_BADGE = {
  src: '/assets/img/badges/chapter2-badge.png',
  title: 'Safety Scout Badge',
  description: 'Awarded for spotting campsite hazards, making safe wilderness choices, and giving first aid!',
};

function ctaState() {
  const progress = getState().chapters.chapter2;
  const nextIndex = progress ? progress.missions.findIndex((m) => !m) : 0;
  const allDone = progress?.completed || nextIndex === -1;
  return { nextIndex, allDone };
}

function ctaLabel({ nextIndex, allDone }) {
  if (allDone) return 'See your medal 🏅';
  return nextIndex <= 0 ? 'Start Mission 1 ▶' : 'Continue Mission ▶';
}

/** Scout Leader PNG used as the narrator mascot (kid-friendly, official art). */
function scoutLeaderMascot() {
  return h('img', {
    class: 'ch2-hub__mascot-img',
    src: SCOUT_LEADER_IMG,
    alt: 'Scout Leader',
    draggable: 'false',
  });
}

function renderChapter2Hub() {
  const { nextIndex, allDone } = ctaState();
  const progress = getState().chapters.chapter2;
  const chapter = {
    id: 'chapter2',
    title: 'Tapak Perkhemahan',
    icon: '⛺',
    tint: 'var(--c-c2-soft)',
    scene: { environment: '/assets/img/chapters/chapter2/tapak-perkhemahan-safe.png' },
  };

  return h('main', {
    class: 'screen screen--chapter-intro screen--chapter-intro-compact ch2-hub',
    style: { '--chapter-tint': chapter.tint },
  },
    topbar({ title: chapter.title, backTo: 'chapters' }),

    // full-width panoramic banner: clean environment art, no overlaid text
    stage(chapter.scene, { alt: 'Tapak Perkhemahan campsite panorama' }),

    h('h1', { class: 'chapter-intro__title' }, `${chapter.icon} ${chapter.title}`),

    // standard mascot speech bubble with the Scout Leader art + label
    h('div', { class: 'narrator ch2-hub__narrator' },
      h('span', {
      class: 'mascot ch2-hub__mascot',
      style: { '--mascot-bg': 'var(--c-card-alt)' },
      role: 'img',
        'aria-label': 'Scout Leader the guide',
      }, scoutLeaderMascot()),
      h('div', { class: 'bubble' },
        h('span', { class: 'bubble__tail', 'aria-hidden': 'true' }),
        h('span', { class: 'bubble__speaker' }, 'SCOUT LEADER'),
        HUB_INTRO
      )
    ),

    // full-width mint-green learning pill (same class as other chapters)
    h('div', { class: 'chapter-intro__learn' },
      h('span', { 'aria-hidden': 'true', style: { fontSize: '22px' } }, '💡'),
      h('span', {}, h('strong', {}, 'You will learn: '),
        'spotting campsite hazards, making safe wilderness choices, and knowing who to ask for help.')
    ),

    // 3 circular roadmap nodes joined by the shared ••• dotted connectors;
    // every node (done or not) launches its mission — unlimited replay
    h('div', { class: 'chapter-intro__roadmap', role: 'list', 'aria-label': 'Missions' },
      chapter2Missions().map((mission, i) => {
        const done = !!progress?.missions[i];
        const isNext = !allDone && i === nextIndex;
        return h('button', {
          class: [
            'roadmap-stop',
            done ? 'roadmap-stop--done' : '',
            isNext ? 'roadmap-stop--next' : '',
          ].filter(Boolean).join(' '),
          type: 'button',
          role: 'listitem',
          'aria-label': `Mission ${i + 1}: ${mission.title}${done ? ' (done — tap to replay)' : ''}`,
          title: done ? 'Replay this mission' : mission.goal,
          onclick: () => go('mission', { chapterId: 'chapter2', missionIndex: i }),
        },
          h('span', { class: 'roadmap-stop__num', 'aria-hidden': 'true' },
            done ? '✓' : String(i + 1)
          ),
          h('span', { class: 'roadmap-stop__title' }, mission.title),
          h('span', { class: 'roadmap-stop__goal' }, mission.goal)
        );
      })
    ),

    // standard bottom row: full-body character + echo pill + big CTA
    h('div', { class: 'chapter-intro__cta' },
      explorer(getState().characterId, { size: 84 }),
      h('p', { class: 'bubble bubble--echo chapter-intro__echo' }, 'What should we do?'),
      h('button', {
        class: 'btn btn--primary btn--big',
        type: 'button',
        onclick: () =>
          allDone
            ? showMedalModal()
            : go('mission', { chapterId: 'chapter2', missionIndex: Math.max(nextIndex, 0) }),
      }, ctaLabel({ nextIndex, allDone }))
    )
  );
}

function chapter2Missions() {
  // mirror of the registered missions for hub labels (title + goal)
  return [
    { title: 'Camp Safety Detectives', goal: 'Spot and fix the 4 campsite dangers!' },
    { title: 'Safe Camping Adventures', goal: 'React fast in 3 Scout reflex situations!' },
    { title: 'My Safety Team', goal: 'First aid, cold ashes and secure gear — 3 checks!' },
  ];
}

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

/* ------------------------------------------------------------------ */
/* Router wiring                                                       */
/* ------------------------------------------------------------------ */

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
