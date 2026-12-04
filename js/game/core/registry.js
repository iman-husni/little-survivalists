/**
 * registry.js — central catalogue of chapters and missions.
 *
 * Chapter folders (js/chapters/chapterN) self-register here through
 * registerChapter(). The shared screens (selection, intro, completion)
 * read from this registry, so new chapters plug in without touching
 * shared UI code. Missions are placeholders at this stage and will be
 * developed independently per chapter.
 */

const chapters = new Map();

/**
 * @typedef {Object} ChapterDefinition
 * @property {string} id                 'chapter1' … 'chapter4'
 * @property {string} title              display title
 * @property {string} subtitle           short theme line
 * @property {string} description        1–2 sentence blurb
 * @property {string} icon               emoji badge
 * @property {string} accent             css colour var value
 * @property {string} tint               soft background colour
 * @property {Object} scene              environment tokens
 * @property {string} scene.sky
 * @property {string} scene.horizon
 * @property {string} scene.ground
 * @property {Array<{icon:string,slot:string}>} scene.props
 * @property {string} narrator           mascot emoji for the guide
 * @property {string} narratorName
 * @property {string} intro              narrator's welcome text
 * @property {string} learnLine          "what you'll learn" line
 * @property {Array<Object>} missions    3 mission definitions (placeholder)
 */

/**
 * Register (or replace) a chapter definition.
 * @param {ChapterDefinition} def
 */
export function registerChapter(def) {
  if (!def?.id) throw new Error('[registry] chapter definition requires an id');
  chapters.set(def.id, {
    ...def,
    missions: def.missions ?? [{}, {}, {}], // default: 3 placeholders
  });
}

export function getChapter(id) {
  return chapters.get(id) ?? null;
}

export function allChapters() {
  return [...chapters.values()].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
}

export function chapterCount() {
  return chapters.size;
}
