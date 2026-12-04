/**
 * stage.js — the chapter environment stage.
 *
 * When the chapter definition provides an `environment` image (the
 * approved Master Plan reference illustration), it becomes the fixed
 * full-bleed wallpaper of the chapter: rendered as a CSS background
 * with `background-size: cover; background-position: center` — crisp
 * at any container size, never stretched (cover crops rather than
 * distorts) and never pixelated (raster upscaling is bounded by the
 * ~16:9 artwork at the ~16:9 stage).
 *
 * The stage stays completely stationary through the chapter
 * introduction and all three missions — no camera movement,
 * scrolling, parallax or zoom. Characters, dialogue, interactive
 * objects and mission UI layer above it in normal document flow.
 *
 * The legacy emoji scene tokens act as fallback when no image exists.
 */

import { h } from '/js/game/core/dom.js';

/**
 * @param {Object} scene registry scene tokens
 * @param {string} [scene.environment] approved environment image URL
 * @param {string} scene.sky
 * @param {string} scene.horizon
 * @param {string} scene.ground
 * @param {Array<{icon:string,slot?:string,style?:object}>} [scene.props]
 * @param {Object} [opts]
 * @param {boolean} [opts.showClouds] default true (legacy fallback only)
 * @param {string} [opts.alt] alt text for the environment image
 * @returns {HTMLElement}
 */
export function stage(scene, { showClouds = true, alt = '' } = {}) {
  const base = h('section', {
    class: 'stage',
    style: {
      '--stage-sky': scene.sky,
      '--stage-horizon': scene.horizon,
      '--stage-ground': scene.ground,
    },
    'aria-hidden': 'true',
  });

  if (scene.environment) {
    base.append(
      h('div', {
        class: 'stage__frame',
        style: { backgroundImage: `url("${scene.environment}")` },
        // accessibility: the wallpaper is decorative; describe it for SRs
        role: 'img',
        'aria-label': alt || 'chapter environment',
      })
    );
    return base;
  }

  const props = scene.props ?? [];
  base.append(
    h('div', { class: 'stage__sky' }),
    h('div', { class: 'stage__sun' }),
    showClouds
      ? [
          h('span', { class: 'stage__cloud', style: { top: '14%', animationDelay: '-4s' } }, '☁️'),
          h('span', { class: 'stage__cloud', style: { top: '30%', animationDelay: '-15s', fontSize: '34px' } }, '☁️'),
        ]
      : null,
    h('div', { class: 'stage__ground' }),
    props.map((p) =>
      h('span', {
        class: `stage__prop ${p.slot ? `stage__prop--${p.slot}` : ''}`.trim(),
        style: p.style ?? undefined,
      }, p.icon)
    )
  );
  return base;
}
