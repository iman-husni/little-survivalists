/**
 * state.js — single source of truth for game state.
 *
 * Holds: selected character, per-chapter/mission progress, stars.
 * Persists to localStorage so progress survives a page reload.
 * Screens never mutate state directly; they call the actions below,
 * which emit events so the rest of the app can react.
 */

import { emit, Topics } from './events.js';

const STORAGE_KEY = 'little-survivalists:progress:v1';

/** The overall achievement badge id, per the Master Plan. */
const MASTER_BADGE = 'master-survivalist';
export { MASTER_BADGE };

/** Freshly-initialised progress structure.
 *
 * DEV SETUP: all four chapters start unlocked so teammates can jump
 * straight into their chapter during development. Mission/chapter
 * completion, stars and medals are still tracked exactly as before
 * (completeMission / completeChapter), and the linear-unlock side of
 * completeChapter simply becomes a no-op while everything is open.
 */
function freshState() {
  return {
    characterId: null, // 'pengakap' | 'pandu-puteri' | null until chosen
    chapters: {
      chapter1: { unlocked: true, completed: false, missions: [false, false, false] },
      chapter2: { unlocked: true, completed: false, missions: [false, false, false] },
      chapter3: { unlocked: true, completed: false, missions: [false, false, false] },
      chapter4: { unlocked: true, completed: false, missions: [false, false, false] },
    },
    stars: 0,
    badges: [], // earned badge ids, e.g. 'chapter1-medal'
    justCompletedChapter: null, // set when a chapter is newly completed
  };
}

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const saved = JSON.parse(raw);
    // merge over defaults so older saves keep working when fields are added.
    // `unlocked` always follows the current defaults (dev: all unlocked) so
    // stale locked flags from older saves never block entry.
    const base = freshState();
    return {
      ...base,
      ...saved,
      chapters: Object.fromEntries(
        Object.entries(base.chapters).map(([id, def]) => {
          const s = saved.chapters?.[id] ?? {};
          return [
            id,
            {
              ...def,
              completed: s.completed ?? def.completed,
              missions: [...(s.missions ?? def.missions)],
              unlocked: def.unlocked,
            },
          ];
        })
      ),
    };
  } catch {
    return freshState();
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    emit(Topics.ProgressSaved);
  } catch {
    // private browsing / storage disabled: game still works in-memory
    console.warn('[state] localStorage unavailable, progress will not persist');
  }
}

/* ------------------------------------------------------------------ */
/* Read-only access                                                    */
/* ------------------------------------------------------------------ */

export function getState() {
  return state;
}

export function hasCharacter() {
  return state.characterId != null;
}

export function getChapterProgress(chapterId) {
  return state.chapters[chapterId] ?? null;
}

/** The newly-completed chapter awaiting a map trail animation (or null). */
export function getJustCompletedChapter() {
  return state.justCompletedChapter ?? null;
}

/** Clear the just-completed marker (after the trail has played). */
export function clearJustCompletedChapter() {
  if (state.justCompletedChapter == null) return;
  state.justCompletedChapter = null;
  save();
}

/**
 * Debug/test helper: replay the world-map travel trail for a chapter
 * on the next visit to the map (no progress side effects).
 * @param {string} chapterId chapter whose trail should replay
 */
export function replayChapterTrail(chapterId) {
  state.justCompletedChapter = chapterId;
  save();
}

export function totalStars() {
  return state.stars;
}

export function earnedBadges() {
  return [...state.badges];
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export function selectCharacter(characterId) {
  state.characterId = characterId;
  save();
  emit(Topics.CharacterSelected, characterId);
}

export function completeMission(chapterId, missionIndex) {
  const chapter = state.chapters[chapterId];
  if (!chapter) return;
  if (chapter.missions[missionIndex]) return; // already done

  chapter.missions[missionIndex] = true;
  state.stars += 1;
  save();
  emit(Topics.MissionCompleted, { chapterId, missionIndex });
}

export function completeChapter(chapterId) {
  const chapter = state.chapters[chapterId];
  if (!chapter || chapter.completed) return;

  chapter.completed = true;
  const badgeId = `${chapterId}-medal`;
  if (!state.badges.includes(badgeId)) {
    state.badges.push(badgeId);
    state.stars += 3; // chapter medal bonus
  }

  // newly-completed marker for the world map's golden travel-trail
  // animation; cleared once the animation has played
  state.justCompletedChapter = chapterId;

  // linear unlocking: the next chapter opens up (all chapters already
  // start unlocked during dev; this stays as the release-time rule)
  const order = ['chapter1', 'chapter2', 'chapter3', 'chapter4'];
  const next = order[order.indexOf(chapterId) + 1];
  if (next) state.chapters[next].unlocked = true;

  // Master Survivalist: awarded once every chapter is completed.
  // The badge ids (chapterN-medal / master-survivalist) and the storage
  // key are unchanged, so existing saves load and merge as before.
  const allDone = order.every((id) => state.chapters[id]?.completed);
  if (allDone && !state.badges.includes(MASTER_BADGE)) {
    state.badges.push(MASTER_BADGE);
  }

  save();
  emit(Topics.ChapterCompleted, { chapterId, badgeId });
}

export function resetProgress() {
  state = freshState();
  save();
  emit(Topics.ProgressReset);
}
