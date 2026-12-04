/**
 * events.js — application-wide event bus.
 *
 * UI code emits semantic events ("character:selected", "mission:completed")
 * and game logic reacts without direct coupling to screens.
 */

const listeners = new Map();

/**
 * Subscribe to a topic.
 * @param {string} topic
 * @param {Function} handler receives the event payload
 * @returns {() => void} unsubscribe function
 */
export function on(topic, handler) {
  if (!listeners.has(topic)) listeners.set(topic, new Set());
  listeners.get(topic).add(handler);
  return () => off(topic, handler);
}

/** Remove a previously added handler. */
export function off(topic, handler) {
  listeners.get(topic)?.delete(handler);
}

/** Emit an event with an optional payload. */
export function emit(topic, payload = null) {
  listeners.get(topic)?.forEach((handler) => {
    try {
      handler(payload);
    } catch (err) {
      console.error(`[events] handler for "${topic}" failed`, err);
    }
  });
}

/** Topics used across the game (documented contract). */
export const Topics = Object.freeze({
  // lifecycle
  AppStarted: 'app:started',
  ScreenChanged: 'screen:changed',
  // player
  CharacterSelected: 'character:selected',
  // progress
  ChapterIntroShown: 'chapter:intro-shown',
  MissionStarted: 'mission:started',
  MissionCompleted: 'mission:completed',
  MissionFailed: 'mission:failed',
  ChapterCompleted: 'chapter:completed',
  ProgressSaved: 'progress:saved',
  ProgressReset: 'progress:reset',
  // feedback
  FeedbackGiven: 'feedback:given',
  Toast: 'ui:toast',
});
