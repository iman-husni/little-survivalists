/**
 * c4-mission-layout.js
 * Chapter 4 — Dapur Rimba mission layout.
 *
 * Layout:
 * - Header stays outside the environment image.
 * - Kitchen image fills one large rounded mission stage.
 * - White overlay fades the background.
 * - Mission content sits above the image.
 * - Applies to all Chapter 4 missions.
 */

const STYLE_ID = 'ls-c4-mission-layout';

export function ensureC4MissionLayout() {
  if (document.getElementById(STYLE_ID)) return;

  const sheet = document.createElement('style');
  sheet.id = STYLE_ID;

  sheet.textContent = `

/* =========================================
   1. MISSION SCREEN
   ========================================= */

.screen--mission:has(.c4-mission) {
  position: relative;
  width: 100%;
  max-width: 100%;
  min-height: 100dvh;
  box-sizing: border-box;
  background: var(--c-canvas);
  padding-top: 0 !important;
  padding-bottom: var(--sp-2);
}


/* =========================================
   2. MAIN MISSION STAGE
   Kitchen image is contained HERE,
   NOT on the entire screen.
   ========================================= */

.screen--mission:has(.c4-mission) .c4-mission {
  position: relative;
  isolation: isolate;

  width: calc(100% - 24px);
  max-width: 1240px;

  min-height: calc(100dvh - 180px);
  box-sizing: border-box;

  margin: 12px auto;

  padding: clamp(16px, 2vw, 30px);

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  border-radius: 24px;
  overflow: hidden;

  background-color: #dce9dc;
}


/* =========================================
   3. KITCHEN IMAGE
   ========================================= */

.screen--mission:has(.c4-mission) .c4-mission::before {
  content: '';

  position: absolute;
  inset: 0;

  z-index: -2;

  background-image: url('/assets/img/environments/dapur-rimba.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;

  pointer-events: none;
}


/* =========================================
   4. WHITE TRANSPARENT OVERLAY
   ========================================= */

.screen--mission:has(.c4-mission) .c4-mission::after {
  content: '';

  position: absolute;
  inset: 0;

  z-index: -1;

  background: rgba(255, 255, 255, 0.68);

  pointer-events: none;
}


/* =========================================
   5. MISSION CONTENT ABOVE IMAGE
   ========================================= */

.screen--mission:has(.c4-mission) .c4-mission > * {
  position: relative;
  z-index: 1;
}


/* =========================================
   6. MISSION PANEL
   ========================================= */

.screen--mission:has(.c4-mission) .mission-panel {
  position: relative;
  z-index: 2;

  width: 100%;
  max-width: 860px;

  box-sizing: border-box;

  background: rgba(255, 255, 255, 0.82);

  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);

  border-radius: var(--r-xl);
}


/* =========================================
   7. MISSION SHELL
   ========================================= */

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


/* =========================================
   8. MISSION PATH OPTIONS
   ========================================= */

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


/* =========================================
   9. BUTTONS
   ========================================= */

.c4-mission .btn--big {
  font-size: var(--fs-lg);
  padding: 16px 34px;
}


/* =========================================
   10. SHORT SCREEN
   ========================================= */

@media (max-height: 700px) {

  .screen--mission:has(.c4-mission) .c4-mission {
    min-height: calc(100dvh - 130px);
    padding: 14px;
  }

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


/* =========================================
   11. MOBILE
   ========================================= */

@media (max-width: 520px) {

  .screen--mission:has(.c4-mission) .c4-mission {
    width: calc(100% - 12px);
    min-height: calc(100dvh - 120px);
    margin: 6px auto;
    padding: 12px;
    border-radius: 16px;
  }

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
