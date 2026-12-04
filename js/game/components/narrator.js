/**
 * narrator.js — mascot + speech bubble combo.
 * Used on chapter intro and wherever a friendly guide speaks.
 */

import { h } from '/js/game/core/dom.js';

/**
 * @param {Object} opts
 * @param {string} opts.mascot emoji for the narrator
 * @param {string} [opts.name] speaker label inside the bubble
 * @param {string|Node} opts.text bubble content
 * @param {boolean} [opts.echo] style as an echoed/italic line
 */
export function narrator({ mascot, name, text, echo = false }) {
  return h('div', { class: 'narrator' },
    h('span', {
      class: 'mascot',
      style: { '--mascot-bg': 'var(--c-card-alt)' },
      role: 'img',
      'aria-label': name ? `${name} the guide` : 'Guide',
    }, mascot),
    h('div', { class: `bubble ${echo ? 'bubble--echo' : ''}`.trim() },
      h('span', { class: 'bubble__tail', 'aria-hidden': 'true' }),
      name ? h('span', { class: 'bubble__speaker' }, name) : null,
      text
    )
  );
}
