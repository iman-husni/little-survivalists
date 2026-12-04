/**
 * chapter2.js — TAPAK PERKHEMAHAN (Camping module)
 * Second stop on the master map walk: PEKAN CERIA → TAPAK PERKHEMAHAN.
 * Malaysian tropical campsite with tents, a safe designated campfire
 * area, picnic tables, backpacks and tropical vegetation.
 */

import { registerChapter } from '/js/game/core/registry.js';

registerChapter({
  id: 'chapter2',
  title: 'Tapak Perkhemahan',
  subtitle: 'Camping module',
  description: 'A friendly tropical campsite with colourful tents, a safe campfire circle and wooden picnic tables. Learn how little survivalists camp the right way.',
  icon: '⛺',
  accent: 'var(--c-c2)',
  tint: 'var(--c-c2-soft)',
  scene: {
    environment: '/assets/img/environments/tapak-perkhemahan.jpg',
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
  intro: 'Hello, camper! Welcome to Tapak Perkhemahan, our cosy tropical campsite! Here we pitch tents, keep the campfire safe and always pack our backpacks the smart way. Are you ready for camping adventures?',
  learnLine: 'setting up camp safely, keeping a safe distance from the campfire, and packing a backpack with the right gear.',

  missions: [
    { title: 'Pitch the Tent' },
    { title: 'Safe Campfire Rules' },
    { title: 'Pack the Backpack' },
  ],
});
