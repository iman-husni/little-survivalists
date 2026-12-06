/**
 * c4-mission-layout.js — full-screen mission layout for Chapter 4.
 *
 * Chapter-owned layout layer: injects a stylesheet scoped to the mission
 * screen only when a Chapter 4 mission body (marked .c4-mission) is
 * present, so shared screens and other chapters are untouched:
 *
 *   - the mission screen uses the full viewport width (no 1180px cap)
 *   - the environment stage grows taller (cover-cropped, never stretched)
 *   - choice pebbles, buttons, mission title and dots are enlarged
 *   - vertical gaps tighten so gameplay fills the screen without
 *     leaving large empty spaces
 *
 * Inline sizes inside each mission module handle the mission-specific
 * elements (fishing bar, food emojis, meters). Everything uses clamp()
 * so the layout adapts from phones to desktops.
 */

const STYLE_ID = 'ls-c4-mission-layout';

export function ensureC4MissionLayout() {
  if (document.getElementById(STYLE_ID)) return;

  const sheet = document.createElement('style');
  sheet.id = STYLE_ID;
  sheet.textContent = `
/* ===== Chapter 4 mission layout (scoped to .c4-mission bodies) ===== */

/* full-bleed mission screen: drop the app max-width cap, tighten gaps */
.screen--mission:has(.c4-mission) {
  max-width: 100%;
  gap: var(--sp-2);
}

/* environment stage fills more of the screen (cover = crop, no stretch) */
.screen--mission:has(.c4-mission) .stage__frame {
  aspect-ratio: auto;
  height: clamp(200px, 34vh, 430px);
}

/* mission header: bigger title + progress dots */
.screen--mission:has(.c4-mission) .mission-shell__title {
  font-size: var(--fs-xl);
}
.screen--mission:has(.c4-mission) .mission-dots li {
  width: 22px;
  height: 22px;
}

/* mission body fills the remaining vertical space */
.screen--mission:has(.c4-mission) .mission-shell__placeholder {
  flex: 1;
}

/* choice pebbles: bigger circles, bigger icons, readable labels */
.c4-mission .mission-path__pebble {
  width: clamp(92px, 15vw, 132px);
  height: clamp(92px, 15vw, 132px);
}
.c4-mission .mission-path__icon {
  font-size: clamp(48px, 7.5vw, 68px);
}
.c4-mission .mission-path__label {
  font-size: var(--fs-lg);
}

/* chunky primary buttons for little hands */
.c4-mission .btn--big {
  font-size: var(--fs-lg);
  padding: 16px 34px;
}
.c4-mission .btn--small {
  font-size: var(--fs-md);
}

/* mission panel card fills the width */
.c4-mission .mission-panel {
  max-width: 100%;
}

/* compact on short/landscape screens: stage yields space first */
@media (max-height: 700px) {
  .screen--mission:has(.c4-mission) .stage__frame {
    height: clamp(160px, 26vh, 280px);
  }
  .c4-mission .mission-path__pebble {
    width: clamp(80px, 12vw, 104px);
    height: clamp(80px, 12vw, 104px);
  }
  .c4-mission .mission-path__icon {
    font-size: clamp(40px, 6vw, 54px);
  }
}

/* phones: keep everything visible, no sideways scrolling */
@media (max-width: 520px) {
  .c4-mission .mission-path {
    gap: var(--sp-3);
  }
  .c4-mission .mission-path__label {
    font-size: var(--fs-md);
  }
  .c4-mission .btn--big {
    font-size: var(--fs-md);
    padding: 12px 22px;
  }
}
`;
  document.head.append(sheet);
}
