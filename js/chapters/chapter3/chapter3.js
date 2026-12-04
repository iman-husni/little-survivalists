/**
 * chapter3.js — HUTAN RIMBA (Forest module)
 * Third stop on the master map walk: TAPAK PERKHEMAHAN → HUTAN RIMBA.
 * Malaysian tropical rainforest with layered trees, bamboo, ferns,
 * rocks, a small stream, winding trails and wooden direction signs.
 */

import { registerChapter } from '/js/game/core/registry.js';

registerChapter({
  id: 'chapter3',
  title: 'Hutan Rimba',
  subtitle: 'Forest module',
  description: 'A lush tropical rainforest full of tall trees, bamboo, ferns and winding trails. Learn how to explore the forest safely like a real little ranger.',
  icon: '🌿',
  accent: 'var(--c-c3)',
  tint: 'var(--c-c3-soft)',
  scene: {
    environment: '/assets/img/environments/hutan-rimba.jpg',
    sky: '#aee4ff',
    horizon: '#d6f5c8',
    ground: '#3e9e4f',
    props: [
      { icon: '🌳', slot: 'bl', style: { '--prop-size': '96px' } },
      { icon: '🎍', slot: 'br', style: { '--prop-size': '70px' } },
      { icon: '🪧', slot: 'cl', style: { '--prop-size': '44px' } },
      { icon: '🦋', slot: 'cr', style: { '--prop-size': '38px' } },
      { icon: '🌿', slot: 'mid', style: { '--prop-size': '50px' } },
    ],
  },
  narrator: '🦜',
  narratorName: 'Rio the Hornbill',
  intro: 'Squawk! Welcome to Hutan Rimba, our green rainforest home! Follow the trail past the bamboo and the little stream — a jungle ranger always reads the wooden signs and stays on the safe path. Let\'s explore!',
  learnLine: 'reading direction signs, staying on the safe trail, and exploring the forest with a buddy.',

  missions: [
    { title: 'Follow the Trail Signs' },
    { title: 'Stream Crossing Smarts' },
    { title: 'Ranger\'s Nature Finds' },
  ],
});
