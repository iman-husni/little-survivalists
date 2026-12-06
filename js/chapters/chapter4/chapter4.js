/**
 * chapter4.js — DAPUR RIMBA (Outdoor cooking module)
 * Final stop on the master map walk: HUTAN RIMBA → DAPUR RIMBA.
 * Traditional-inspired outdoor Malaysian cooking shelter with wooden
 * preparation counters, cooking pots, utensils, ingredients and a
 * washing station.
 */

import { registerChapter } from '/js/game/core/registry.js';
import { catchFishMission } from './missions/mission1-catch-fish.js';
import { cleanPrepareMission } from './missions/mission2-clean-prepare.js';
import { prepareMealMission } from './missions/mission3-prepare-meal.js';

registerChapter({
  id: 'chapter4',
  title: 'Dapur Rimba',
  subtitle: 'Outdoor cooking module',
  description: 'A warm outdoor kitchen shelter in the forest with wooden counters, pots and fresh ingredients. Learn how little survivalists cook safely and yummy-ly!',
  icon: '🍲',
  accent: 'var(--c-c4)',
  tint: 'var(--c-c4-soft)',
  scene: {
    environment: '/assets/img/environments/dapur-rimba.jpg',
    sky: '#cfeaff',
    horizon: '#f6ead0',
    ground: '#c9a05e',
    props: [
      { icon: '🍚', slot: 'mid', style: { '--prop-size': '84px' } },
      { icon: '🥕', slot: 'bl', style: { '--prop-size': '42px' } },
      { icon: '🥘', slot: 'br', style: { '--prop-size': '58px' } },
      { icon: '🫖', slot: 'cl', style: { '--prop-size': '46px' } },
      { icon: '🌿', slot: 'cr', style: { '--prop-size': '34px' } },
    ],
  },
  narrator: '🐒',
  narratorName: 'Momo the Kitchen Monkey',
  intro: 'Ooh-ooh-ahh! Welcome to Dapur Rimba, our jungle kitchen! Here we wash our hands, chop with care and cook with a grown-up watching. Put on your little apron — it\'s time to make something delicious!',
  learnLine: 'kitchen hygiene and handwashing, safe chopping and stirring with a grown-up, and serving food the clean way.',

  missions: [
    { title: 'Catch Fish and Gather Sandwich Ingredients', render: catchFishMission },
    { title: 'Clean and Prepare Ingredients', render: cleanPrepareMission },
    { title: 'Prepare the Camping Meal', render: prepareMealMission },
  ],
});
