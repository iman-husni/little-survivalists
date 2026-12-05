/**
 * scene.js — shared in-scene overlay plumbing for Hutan Rimba missions.
 *
 * All mission gameplay happens INSIDE the chapter stage frame (the
 * 2.5D scene artwork): missions swap the wallpaper to their own
 * environment image and inject a full-size overlay layer of big
 * tappable pebble targets, so kids interact directly with the scene
 * instead of text quizzes below the map.
 */

import { h } from '/js/game/core/dom.js';

/**
 * Run `callback` once `root` has been attached to the document (the
 * mission body is built before the screen mounts).
 * @param {HTMLElement} root
 * @param {() => void} callback
 */
export function whenAttached(root, callback) {
  if (document.contains(root)) {
    callback();
    return;
  }
  const check = () => (document.contains(root) ? callback() : requestAnimationFrame(check));
  requestAnimationFrame(check);
}

/**
 * Locate the chapter stage frame from a mission body, swap its
 * wallpaper to the mission scene, and append a fresh overlay layer
 * for in-scene gameplay.
 * @param {HTMLElement} root mission body node
 * @param {string} imageUrl absolute path to the mission background
 * @returns {{ frame: HTMLElement, overlay: HTMLElement } | null}
 */
export function attachScene(root, imageUrl) {
  const frame = root.closest('.screen--mission')?.querySelector('.stage__frame');
  if (!frame) return null;

  // the wallpaper becomes the interactive play field: drop the
  // decorative image role so overlay buttons stay reachable for
  // assistive tech.
  frame.removeAttribute('role');
  frame.removeAttribute('aria-label');
  if (imageUrl) frame.style.backgroundImage = `url("${imageUrl}")`;

  const overlay = h('div', { class: 'hr-overlay' });
  frame.append(overlay);
  return { frame, overlay };
}

/** Rio's one-line speech bubble pinned to the top of the scene. */
export function sceneSpeech(text) {
  return h('div', { class: 'hr-speech' },
    h('span', { class: 'hr-speech__mascot', role: 'img', 'aria-label': 'Rio the Hornbill' }, '🦜'),
    h('p', { class: 'hr-speech__text' }, text)
  );
}

/** Update the speech bubble text in place. */
export function say(speechEl, text) {
  speechEl?.querySelector('.hr-speech__text')?.replaceChildren(text);
}

/** Short zoom pulse that conveys moving to the next landmark. */
export function pulseScene(frame) {
  frame.classList.remove('is-moving');
  void frame.offsetWidth; // restart the CSS animation
  frame.classList.add('is-moving');
}

/** Friendly "try again" wiggle on a wrong tap target. */
export function wiggle(el) {
  el.classList.remove('is-wrong');
  void el.offsetWidth;
  el.classList.add('is-wrong');
  setTimeout(() => el.classList.remove('is-wrong'), 700);
}
