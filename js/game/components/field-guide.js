/**
 * field-guide.js — Interactive "Scout Field Guide" storybook modal.
 *
 * Opened from the 📖 Field Guide button on the Adventure Map. An
 * illustrated handbook of 8 practical survival cards (2 per chapter)
 * with chapter filter tabs. Cards unlock from real game state: a card
 * is unlocked when its chapter is completed; locked cards show a
 * friendly silhouette with a "Complete [chapter] to unlock" badge.
 *
 * Self-contained: one DOM layer, Escape + backdrop close, listener
 * cleanup on every close so no duplicate handlers ever accumulate.
 */

import { h } from '/js/game/core/dom.js';
import { getChapterProgress } from '/js/game/core/state.js';
import { getChapter } from '/js/game/core/registry.js';

/** The 8 field-guide cards: 2 per chapter, in walk order. */
const GUIDE_CARDS = [
  {
    chapterId: 'chapter1',
    icon: '📝',
    title: 'Make a Shopping List',
    text: 'Write down what you need before you shop. A smart shopper checks the list so nothing important is forgotten!',
    practice: 'Next shopping trip, write a 3-item list with your family and tick items off as you find them.',
  },
  {
    chapterId: 'chapter1',
    icon: '💰',
    title: 'Pay with Grown-Ups',
    text: 'Needs come before wants! Count your coins and always pay at the counter with a grown-up helping you.',
    practice: 'Count the coins in a money jar at home and practise saying which items are needs vs wants.',
  },
  {
    chapterId: 'chapter2',
    icon: '🔥',
    title: 'Never Leave a Fire Alone',
    text: 'A campfire must always have a grown-up watching. Water, stir, and feel the ashes until they are cold!',
    practice: 'Help a grown-up check a BBQ or candle at home — is it really out? Feel (safely!) from a distance.',
  },
  {
    chapterId: 'chapter2',
    icon: '🩹',
    title: 'Clean, Cream, Cover',
    text: 'For a scrape: rinse with clean water, add antiseptic cream, then cover with a plaster. In that order!',
    practice: 'Find the first-aid kit at home and name the three things you would use for a scraped knee.',
  },
  {
    chapterId: 'chapter3',
    icon: '🧭',
    title: 'Stop When You Are Lost',
    text: 'If you are lost, remember S.T.O.P — Stop, Think, Observe, Plan. Stay put and blow your whistle 3 times!',
    practice: 'Practise blowing 3 short whistle bursts in the playground and learn what S.T.O.P stands for.',
  },
  {
    chapterId: 'chapter3',
    icon: '🐍',
    title: 'Freeze at Wild Animals',
    text: 'See a snake or wild animal? Freeze and step back slowly — never run or poke it. Let it move away first.',
    practice: 'Draw your local wildlife and mark which ones you should freeze around and which are harmless.',
  },
  {
    chapterId: 'chapter4',
    icon: '🧼',
    title: 'Wash Hands Before Food',
    text: 'Dirty hands carry germs! Wash with soap for 20 seconds before touching any food or cooking tools.',
    practice: 'Sing a 20-second song while washing your hands before dinner today — soap makes bubbles that count!',
  },
  {
    chapterId: 'chapter4',
    icon: '🔪',
    title: 'Grown-Ups Use Knives',
    text: 'Knives and hot stoves are grown-up tools. Ask first, watch carefully, and help with the safe parts only.',
    practice: 'Ask a grown-up which kitchen jobs you may help with, and practise one safe job like washing veggies.',
  },
];

/** Filter tab ids + labels (All + the four chapters in walk order). */
const TABS = [
  { id: 'all', label: 'All' },
  { id: 'chapter1', label: 'Pekan Ceria' },
  { id: 'chapter2', label: 'Tapak Perkhemahan' },
  { id: 'chapter3', label: 'Hutan Rimba' },
  { id: 'chapter4', label: 'Dapur Rimba' },
];

let openLayer = null;
let escHandler = null;

function close() {
  if (escHandler) {
    document.removeEventListener('keydown', escHandler);
    escHandler = null;
  }
  openLayer?.remove();
  openLayer = null;
}

/** A card is unlocked when its chapter is completed in game state. */
function isUnlocked(chapterId) {
  return !!getChapterProgress(chapterId)?.completed;
}

/**
 * Open the Scout Field Guide storybook modal.
 * Safe to call repeatedly — any previously open instance closes first.
 */
export function openFieldGuide() {
  close(); // never two instances at once

  // local filter state, re-rendered on tab click
  let activeTab = 'all';

  openLayer = h('div', {
    class: 'field-guide',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': 'Scout Field Guide',
    onclick: (e) => { if (e.target === openLayer) close(); },
  },
    h('div', { class: 'field-guide__card' },
      h('header', { class: 'field-guide__head' },
        h('h2', { class: 'field-guide__title' }, '📖 Scout Field Guide'),
        h('button', {
          class: 'field-guide__close',
          type: 'button',
          'aria-label': 'Close field guide',
          onclick: () => close(),
        }, '✕')
      ),
      h('nav', { class: 'field-guide__tabs', 'aria-label': 'Filter by chapter' }),
      h('div', { class: 'field-guide__grid', 'aria-live': 'polite' })
    )
  );

  document.body.append(openLayer);

  /** (Re)render the tab bar + card grid for the active filter. */
  function renderBody() {
    const tabsEl = openLayer.querySelector('.field-guide__tabs');
    const gridEl = openLayer.querySelector('.field-guide__grid');
    if (!tabsEl || !gridEl) return;

    tabsEl.replaceChildren(...TABS.map((tab) =>
      h('button', {
        class: `field-guide__tab ${activeTab === tab.id ? 'is-active' : ''}`,
        type: 'button',
        'aria-pressed': String(activeTab === tab.id),
        onclick: () => { activeTab = tab.id; renderBody(); },
      }, tab.label)
    ));

    const cards = GUIDE_CARDS
      .filter((card) => activeTab === 'all' || card.chapterId === activeTab)
      .map((card) => {
        const unlocked = isUnlocked(card.chapterId);
        const chapter = getChapter(card.chapterId);
        return unlocked
          ? h('article', { class: 'guide-card guide-card--unlocked' },
              h('span', { class: 'guide-card__icon', 'aria-hidden': 'true' }, card.icon),
              h('h3', { class: 'guide-card__title' }, card.title),
              h('p', { class: 'guide-card__text' }, card.text),
              h('div', { class: 'guide-card__practice' },
                h('span', { class: 'guide-card__practice-label' }, '🏠 Real-Life Practice'),
                card.practice)
            )
          : h('article', { class: 'guide-card guide-card--locked' },
              h('span', { class: 'guide-card__icon guide-card__icon--locked', 'aria-hidden': 'true' }, card.icon),
              h('h3', { class: 'guide-card__title' }, card.title),
              h('span', { class: 'guide-card__locked-badge' },
                `Complete ${chapter?.title ?? card.chapterId} to unlock`)
            );
      });

    gridEl.replaceChildren(...cards);
  }

  renderBody();

  // Escape closes — removed together with the layer on close
  escHandler = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', escHandler);
}
