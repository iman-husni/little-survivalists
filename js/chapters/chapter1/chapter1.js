/**
 * chapter1.js — PEKAN CERIA (Shopping module)
 * First stop on the master map walk: Rumah Kita → PEKAN CERIA.
 * Malaysian neighbourhood shopping centre with shoplots, a grocery
 * store, baskets, trolleys and a checkout.
 *
 * Real missions will be added in ./missions/ — this file currently
 * declares titles + placeholders so shared screens can render flow.
 */

import { registerChapter } from '/js/game/core/registry.js';
import * as mission1 from './missions/mission-1.js';
import * as mission2 from './missions/mission-2.js';
import * as mission3 from './missions/mission-3.js';

registerChapter({
  id: 'chapter1',
  title: 'Pekan Ceria',
  subtitle: 'Shopping module',
  description: 'A cheerful Malaysian town full of colourful shoplots, a neighbourhood grocery store and busy sidewalks. Learn how to be a smart little shopper.',
  icon: '🛒',
  accent: 'var(--c-c1)',
  tint: 'var(--c-c1-soft)',
  scene: {
    environment: '/assets/img/environments/pekan-ceria.jpg',
    sky: '#bfe9ff',
    horizon: '#fdf3d8',
    ground: '#d8b78a',
    props: [
      { icon: '🏬', slot: 'mid', style: { '--prop-size': '100px' } },
      { icon: '🧺', slot: 'bl', style: { '--prop-size': '52px' } },
      { icon: '🛒', slot: 'br', style: { '--prop-size': '58px' } },
      { icon: '🏷️', slot: 'cl', style: { '--prop-size': '36px' } },
      { icon: '🌴', slot: 'cr', style: { '--prop-size': '64px' } },
    ],
  },
  narrator: '🐱',
  narratorName: 'Milo the Shop Cat',
  intro: 'Selamat datang! Welcome to Pekan Ceria, the happiest little town by the sea! Today we walk from Rumah Kita to the grocery store. A smart survivalist knows how to shop with a grown-up — let\'s go fill the basket together!',
  learnLine: 'making a shopping list, choosing items in the grocery store, and paying at the checkout with a grown-up.',

  missions: [
    // All three missions are implemented (from the design reference):
    // What's in My Backpack? / Needs or Wants? / The Little Shopper.
    // `goal` is the kid-friendly one-liner shown on the roadmap stop.
    {
      title: "What's in My Backpack?",
      goal: 'Pack the 3 things we need!',
      render: mission1.render,
    },
    {
      title: 'Needs or Wants?',
      goal: 'Sort the smart choices!',
      render: mission2.render,
    },
    {
      title: 'The Little Shopper',
      goal: 'Match the coins to pay!',
      render: mission3.render,
    },
  ],
});
