/**
 * chapter3.js — HUTAN RIMBA (Forest module)
 * Third stop on the master map walk: TAPAK PERKHEMAHAN → HUTAN RIMBA.
 * Malaysian tropical rainforest with layered trees, bamboo, ferns,
 * rocks, a small stream, winding trails and wooden direction signs.
 *
 * Missions live in ./missions/ and plug straight into the shared
 * mission screen via the render({ chapterId, missionIndex, onComplete })
 * contract.
 */

import { registerChapter } from '/js/game/core/registry.js';
import { mission1 } from './missions/mission1.js';
import { mission2 } from './missions/mission2.js';
import { mission3 } from './missions/mission3.js';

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
  learnLine: 'cleaning up the forest, reading trail signs to find the waterfall, and discovering the amazing animals of the rainforest.',

  missions: [
    {
      title: 'Clean Up the Jungle',
      reward: 'Clean Forest Star',
      render: mission1,
      scene: '/assets/img/hutan-rimba/hutan-campsite-clean.jpg',
    },
    {
      title: 'The Jungle Trail Adventure',
      reward: 'Jungle Navigator Star',
      render: mission2,
      scene: '/assets/img/hutan-rimba/hutan-trail-fork-blank.jpg',
    },
    {
      title: 'Who Lives in Hutan Rimba?',
      reward: 'Wildlife Discovery Star',
      render: mission3,
      scene: '/assets/img/hutan-rimba/hutan-waterfall-empty.jpg',
    },
  ],

  completion: {
    badgeName: 'Junior Forest Explorer Badge',
    message: 'Amazing work, Explorer! You helped protect Hutan Rimba, found your way through the jungle, and discovered the amazing animals living in the rainforest. You are now a Junior Forest Explorer!',
  },
});
