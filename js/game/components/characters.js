/**
 * characters.js — the two official playable explorers.
 * Per the approved Master Plan: Pengakap (Scout) and Pandu Puteri
 * (Girl Guide). Shared across ALL chapters: screens read from here
 * so the chosen character renders consistently everywhere.
 */

export const CHARACTERS = Object.freeze([
  {
    id: 'pengakap',
    name: 'Pengakap',
    art: '👦🏻',
    image: '/assets/img/characters/pengakap.png',
    description: 'The Scout — clever, careful and loves a good plan.',
    borderColor: 'var(--c-teal)',
    bgColor: 'var(--c-c3-soft)',
    cheers: ['Adventure time!', 'Nice thinking!', 'Team work!'],
  },
  {
    id: 'pandu-puteri',
    name: 'Pandu Puteri',
    art: '👧🏽',
    image: '/assets/img/characters/pandu-puteri.png',
    description: 'The Girl Guide — brave, curious and always ready with a giggle.',
    borderColor: 'var(--c-purple)',
    bgColor: 'var(--c-c1-soft)',
    cheers: ['Yes! Let\'s go!', 'Great choice!', 'Wow, we did it!'],
  },
]);

export function getCharacter(id) {
  return CHARACTERS.find((c) => c.id === id) ?? null;
}

/** A random cheer line for the chosen character. */
export function cheerFor(id) {
  const c = getCharacter(id);
  if (!c) return 'Hooray!';
  return c.cheers[Math.floor(Math.random() * c.cheers.length)];
}
