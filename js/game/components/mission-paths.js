/**
 * mission-paths.js — placeholder interactive mission UI.
 *
 * IMPORTANT: this is scaffolding only. Each chapter will ship its own
 * real missions in js/chapters/chapterN/missions/. This placeholder
 * demonstrates the shared interaction contract every mission will use:
 *   - present choices -> player picks -> immediate feedback panel
 *   - a "Continue" action calls onComplete() so the flow can advance.
 */

import { h } from '/js/game/core/dom.js';
import { emit, Topics } from '/js/game/core/events.js';

const DEMO_CHOICES = [
  {
    icon: '🎒',
    label: 'Pack your backpack',
    correct: true,
    praise: 'Great choice! A little preparation keeps every explorer safe.',
    lesson: 'Survival rule #1: always be prepared before an adventure.',
  },
  {
    icon: '🏃',
    label: 'Run ahead alone',
    correct: false,
    praise: 'Hmm — grown-ups say never run off alone!',
    lesson: 'Survival rule #2: stay with your group and tell an adult where you are.',
  },
  {
    icon: '🤔',
    label: 'Stop and think',
    correct: true,
    praise: 'Smart move! Thinking first is a real survivor superpower.',
    lesson: 'Survival rule #3: stop, think, then act.',
  },
];

/**
 * Render the placeholder mission shell.
 * @param {Object} opts
 * @param {string} opts.chapterId
 * @param {number} opts.missionIndex 0-based
 * @param {string} opts.missionTitle
 * @param {() => void} opts.onComplete called when player finishes
 */
export function missionPaths({ chapterId, missionIndex, missionTitle, onComplete }) {
  let feedbackBox = null;

  const panel = h('div', { class: 'mission-paths' },
    DEMO_CHOICES.map((choice) =>
      h('button', {
        class: 'mission-path',
        onclick: () => choose(choice),
      },
        h('span', { class: 'mission-path__pebble', 'aria-hidden': 'true' },
          h('span', { class: 'mission-path__icon' }, choice.icon)
        ),
        h('p', { class: 'mission-path__label' }, choice.label)
      )
    )
  );

  function choose(choice) {
    emit(Topics.MissionStarted, { chapterId, missionIndex }); // analytics hook
    emit(Topics.FeedbackGiven, { chapterId, missionIndex, correct: choice.correct });

    const next = h('div', {
      class: 'mission-feedback',
      style: { '--fb-color': choice.correct ? 'var(--c-green)' : 'var(--c-orange)' },
    },
      h('h3', { class: 'mission-feedback__heading' },
        choice.correct ? '✅ ' + 'Great job!' : '💡 ' + 'Try again!'
      ),
      h('p', {}, choice.praise),
      h('p', {}, h('strong', {}, choice.lesson)),
      h('button', {
        class: `btn ${choice.correct ? 'btn--primary' : 'btn--secondary'}`,
        onclick: onComplete,
      }, choice.correct ? 'Continue ▶' : 'Got it! ▶')
    );

    feedbackBox?.remove();
    feedbackBox = next;
    panel.after(next);
    next.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  return h('div', { class: 'mission-shell__placeholder' },
    h('p', { class: 'mission-shell__note' },
      h('em', {}, `What should we do?`)
    ),
    panel
  );
}
