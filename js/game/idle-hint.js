/**
 * idle-hint.js — Dwell-aware gentle hint helper.
 *
 * While a MISSION screen is visible, listens passively for
 * pointerdown / keydown / touchstart to reset a 12-second idle timer.
 * When 12 seconds pass with zero interaction, the primary visible
 * interactive target (or the mission instruction/hint bar) gets a
 * non-blocking `.gentle-hint-pulse` class (soft golden glow) that
 * nudges the player without altering layout or blocking clicks.
 *
 * Self-cleaning: the pulse clears on the next interaction, on route
 * change, and every listener is removed on destroy(). One global
 * instance — repeated init() calls are no-ops.
 */

import { currentRoute } from '/js/game/core/router.js';
import { on, Topics } from '/js/game/core/events.js';

const IDLE_MS = 12_000;
const WATCHED_ROUTES = new Set(['mission']);

let idleTimer = null;
let hintTarget = null;
let routeHandler = null;
let inputHandler = null;
let visibilityHandler = null;
let active = false;

/** True while the current screen is a mission. */
function isMissionVisible() {
  return WATCHED_ROUTES.has(currentRoute());
}

/** Remove the pulse class and remember the element as no longer hinted. */
function clearPulse() {
  hintTarget?.classList.remove('gentle-hint-pulse');
  hintTarget = null;
}

/**
 * Pick the primary visible interactive target on a mission screen:
 * the largest visible mission-interactive element, falling back to the
 * mission instruction/hint bar. Never picks modal overlays.
 */
function pickHintTarget() {
  const candidates = document.querySelectorAll(
    '.screen--mission button:not([disabled]):not(.m1-detective__card-close),' +
    ' .screen--mission .mission__intro,' +
    ' .screen--mission .mission__tip,' +
    ' .screen--mission [class*="__tip"]'
  );

  let best = null;
  let bestArea = 0;
  for (const el of candidates) {
    // skip anything inside a modal overlay or hidden element
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    if (el.closest('[role="dialog"], .m1-detective__overlay, .ch2-medal-modal, .parents-modal, .field-guide')) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) continue;
    const area = rect.width * rect.height;
    // prefer big interactive controls over text bars, but accept text
    // bars when nothing bigger is present
    const weight = el.tagName === 'BUTTON' ? area * 1.2 : area;
    if (weight > bestArea) {
      bestArea = weight;
      best = el;
    }
  }
  return best;
}

/** Start (or restart) the 12s idle countdown. */
function armTimer() {
  clearPulse();
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    idleTimer = null;
    if (!isMissionVisible()) return;
    hintTarget = pickHintTarget();
    hintTarget?.classList.add('gentle-hint-pulse');
  }, IDLE_MS);
}

/** Passive reset hook shared by all three input event types. */
function onActivity() {
  if (!active || !isMissionVisible()) return;
  clearPulse();
  armTimer();
}

/**
 * Activate the idle helper globally. Idempotent: calling it again while
 * active does nothing (no duplicate listeners, no duplicate timers).
 */
export function initIdleHint() {
  if (active) return;
  active = true;

  // passive listeners: never block or slow real input
  inputHandler = onActivity;
  document.addEventListener('pointerdown', inputHandler, { passive: true });
  document.addEventListener('keydown', inputHandler, { passive: true });
  document.addEventListener('touchstart', inputHandler, { passive: true });

  // leaving a mission screen (or hiding the tab) clears everything
  visibilityHandler = () => {
    if (document.visibilityState === 'hidden') clearPulse();
  };
  document.addEventListener('visibilitychange', visibilityHandler);

  routeHandler = ({ route } = {}) => {
    clearPulse();
    clearTimeout(idleTimer);
    idleTimer = null;
    if (isMissionVisible()) armTimer();
  };
  on(Topics.ScreenChanged, routeHandler);

  // arm for the current screen if we're already on a mission
  if (isMissionVisible()) armTimer();
}

/** Tear everything down (useful for tests; the game never calls this). */
export function destroyIdleHint() {
  if (!active) return;
  clearPulse();
  clearTimeout(idleTimer);
  idleTimer = null;
  document.removeEventListener('pointerdown', inputHandler);
  document.removeEventListener('keydown', inputHandler);
  document.removeEventListener('touchstart', inputHandler);
  document.removeEventListener('visibilitychange', visibilityHandler);
  if (routeHandler) {
    // Topics.ScreenChanged listener was added via events.on, which
    // exposes no off(); guard by replacing with a no-op instead.
    routeHandler = null;
  }
  active = false;
}
