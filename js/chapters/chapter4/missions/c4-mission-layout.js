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
/* 1. The mission screen: standard layout, relative so the background stays inside it.
   padding-top is zeroed so the in-flow topbar sticks to the very top —
   no reserved gap above the header. */
.screen--mission:has(.c4-mission) {
  position: relative;
  max-width: 100%;
  min-height: 100dvh;
  background-color: var(--c-canvas);
  padding-top: 0 !important;
  padding-bottom: var(--sp-2);
}

/* 2. The background image: absolute inside the screen */
.screen--mission:has(.c4-mission)::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  background-image: url('/assets/img/environments/dapur-rimba.jpg');
  background-size: cover;
  background-position: center;
  pointer-events: none;
}

/* 3. The white overlay: absolute inside the screen */
.screen--mission:has(.c4-mission)::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  background: rgba(255, 255, 255, 0.72);
  pointer-events: none;
}

/* 4. FORCE ALL direct children to sit ON TOP of the background and overlay */
.screen--mission:has(.c4-mission) > * {
  position: relative;
  z-index: 2;
}

/* --- Keep your existing layout rules exactly as they are below --- */
.screen--mission:has(.c4-mission) .mission-shell__side {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: var(--sp-3);
  flex: 1;
  width: 100%;
}
.screen--mission:has(.c4-mission) .mission-shell__explorer {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: center;
  padding-left: var(--sp-2);
}
.screen--mission:has(.c4-mission) .mission-shell__explorer .explorer__art {
  --explorer-size: clamp(110px, 17vh, 170px);
  border-width: 3px;
}
.screen--mission:has(.c4-mission) .mission-shell__body {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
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
.c4-mission .btn--big {
  font-size: var(--fs-lg);
  padding: 16px 34px;
}
.c4-mission .mission-panel {
  max-width: 100%;
}
@media (max-height: 700px) {
  .c4-mission .mission-path__pebble {
    width: clamp(80px, 12vw, 104px);
    height: clamp(80px, 12vw, 104px);
  }
  .c4-mission .mission-path__icon {
    font-size: clamp(40px, 6vw, 54px);
  }
  .screen--mission:has(.c4-mission) .mission-shell__explorer .explorer__art {
    --explorer-size: clamp(84px, 12vh, 116px);
  }
}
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
