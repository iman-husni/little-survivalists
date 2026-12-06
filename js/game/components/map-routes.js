/**
 * map-routes.js — SVG route paths traced along the actual illustrated
 * roads of the approved master world map (assets/img/master-world-map.jpg,
 * natural size 779×435).
 *
 * Coordinates are in the map image's own pixel space and are rendered
 * inside an SVG viewBox of "0 0 779 435", so they stay aligned with
 * the artwork at any rendered size (the SVG and the <img> share the
 * same aspect ratio and box).
 *
 * Traced sequence (master map navigation order):
 *   Rumah Kita → Pekan Ceria → Tapak Perkhemahan → Hutan Rimba → Dapur Rimba
 *
 * The full path is one continuous road walk; each chapter route is the
 * segment from Rumah Kita to that chapter's location, following the
 * same drawn road.
 */

/** Full road as one SVG path: Rumah Kita → … → Dapur Rimba. */
export const MASTER_ROAD = [
  'M', 601, 348,        // Rumah Kita front yard (beside the houses)
  'C', 585, 336, 570, 330, 552, 322,   // along the riverbank
  'C', 540, 316, 528, 310, 514, 302,   // approach to the wooden bridge
  'L', 496, 291,        // bridge over the river
  'C', 478, 280, 462, 266, 448, 250,   // main road climbing from the bridge
  'C', 430, 230, 415, 210, 402, 192,   // main road, upper bend
  'C', 385, 170, 360, 160, 332, 156,   // toward the town crossroads
  'C', 305, 152, 275, 158, 252, 172,   // downhill into Pekan Ceria
  'C', 240, 179, 232, 188, 228, 198,   // mall front approach
  'L', 224, 206,        // Pekan Ceria (in front of the mall)
  // Pekan Ceria → Tapak Perkhemahan (back up the main road, turn at campsite)
  'M', 240, 179,
  'C', 260, 165, 285, 158, 310, 160,
  'C', 340, 162, 365, 172, 383, 190,
  'C', 398, 205, 405, 218, 408, 232,   // pass the campsite turn-off
  'C', 411, 244, 405, 254, 392, 258,   // campsite path
  'L', 377, 254,        // Tapak Perkhemahan (by the tents)
  // Tapak Perkhemahan → Hutan Rimba (up the road, fork left into the woods)
  'M', 405, 218,
  'C', 392, 196, 372, 180, 348, 168,
  'C', 318, 153, 285, 142, 252, 140,
  'C', 228, 138, 205, 142, 186, 152,   // forest trail fork
  'L', 172, 160,        // Hutan Rimba (trailhead by the sign)
  // Tapak Perkhemahan → Dapur Rimba (fork right, coastal path)
  'M', 408, 232,
  'C', 425, 218, 448, 205, 472, 196,
  'C', 498, 186, 522, 178, 545, 170,   // coastal path past the palms
  'C', 570, 160, 590, 150, 604, 138,
  'L', 612, 128,        // Dapur Rimba (in front of the shelter)
].join(' ');

/** Per-chapter footstep routes (SVG path strings, same space as MASTER_ROAD). */
export const CHAPTER_ROUTES = {
  chapter1: [
    'M', 601, 348,
    'C', 585, 336, 570, 330, 552, 322,
    'C', 540, 316, 528, 310, 514, 302,
    'L', 496, 291,
    'C', 478, 280, 462, 266, 448, 250,
    'C', 430, 230, 415, 210, 402, 192,
    'C', 385, 170, 360, 160, 332, 156,
    'C', 305, 152, 275, 158, 252, 172,
    'C', 240, 179, 232, 188, 228, 198,
    'L', 224, 206,
  ].join(' '),
  chapter2: [
    'M', 601, 348,
    'C', 585, 336, 570, 330, 552, 322,
    'C', 540, 316, 528, 310, 514, 302,
    'L', 496, 291,
    'C', 478, 280, 462, 266, 448, 250,
    'C', 430, 230, 415, 210, 402, 192,
    'C', 385, 170, 360, 160, 332, 156,
    'C', 340, 162, 365, 172, 383, 190,
    'C', 398, 205, 405, 218, 408, 232,
    'C', 411, 244, 405, 254, 392, 258,
    'L', 377, 254,
  ].join(' '),
  chapter3: [
    'M', 601, 348,
    'C', 585, 336, 570, 330, 552, 322,
    'C', 540, 316, 528, 310, 514, 302,
    'L', 496, 291,
    'C', 478, 280, 462, 266, 448, 250,
    'C', 430, 230, 415, 210, 402, 192,
    'C', 385, 170, 360, 160, 332, 156,
    'C', 340, 162, 365, 172, 383, 190,
    'C', 398, 205, 405, 218, 408, 232,
    'C', 411, 244, 405, 254, 392, 258,
    'L', 377, 254,
    // back up to the main road and fork left into the woods
    'M', 405, 218,
    'C', 392, 196, 372, 180, 348, 168,
    'C', 318, 153, 285, 142, 252, 140,
    'C', 228, 138, 205, 142, 186, 152,
    'L', 172, 160,
  ].join(' '),
  chapter4: [
    'M', 601, 348,
    'C', 585, 336, 570, 330, 552, 322,
    'C', 540, 316, 528, 310, 514, 302,
    'L', 496, 291,
    'C', 478, 280, 462, 266, 448, 250,
    'C', 430, 230, 415, 210, 402, 192,
    'C', 385, 170, 360, 160, 332, 156,
    'C', 340, 162, 365, 172, 383, 190,
    'C', 398, 205, 405, 218, 408, 232,
    // from the campsite area, fork right along the coast
    'C', 425, 218, 448, 205, 472, 196,
    'C', 498, 186, 522, 178, 545, 170,
    'C', 570, 160, 590, 150, 604, 138,
    'L', 612, 128,
  ].join(' '),
};

/** Map locations in the same 779×435 coordinate space. */
export const MAP_POINTS = {
  'rumah-kita': { x: 601, y: 348 },
  chapter1: { x: 224, y: 206 }, // Pekan Ceria
  chapter2: { x: 377, y: 254 }, // Tapak Perkhemahan
  chapter3: { x: 172, y: 160 }, // Hutan Rimba
  chapter4: { x: 612, y: 128 }, // Dapur Rimba
};

/**
 * Per-leg travel trail segments between ADJACENT chapter landmarks —
 * the road walk the golden footstep animation follows:
 *   Rumah Kita → Pekan Ceria → Tapak Perkhemahan → Hutan Rimba → Dapur Rimba
 */
export const SEGMENT_ROUTES = {
  // Rumah Kita → Pekan Ceria (Chapter 1's walk)
  'rumah-kita->chapter1': [
    'M', 601, 348,
    'C', 585, 336, 570, 330, 552, 322,
    'C', 540, 316, 528, 310, 514, 302,
    'L', 496, 291,
    'C', 478, 280, 462, 266, 448, 250,
    'C', 430, 230, 415, 210, 402, 192,
    'C', 385, 170, 360, 160, 332, 156,
    'C', 305, 152, 275, 158, 252, 172,
    'C', 240, 179, 232, 188, 228, 198,
    'L', 224, 206,
  ].join(' '),
  // Pekan Ceria → Tapak Perkhemahan (Chapter 2's walk)
  'chapter1->chapter2': [
    'M', 224, 206,
    'C', 228, 196, 234, 186, 240, 179,
    'C', 260, 165, 285, 158, 310, 160,
    'C', 340, 162, 365, 172, 383, 190,
    'C', 398, 205, 405, 218, 408, 232,
    'C', 411, 244, 405, 254, 392, 258,
    'L', 377, 254,
  ].join(' '),
  // Tapak Perkhemahan → Hutan Rimba (Chapter 3's walk)
  'chapter2->chapter3': [
    'M', 377, 254,
    'C', 389, 252, 399, 244, 405, 218,
    'C', 392, 196, 372, 180, 348, 168,
    'C', 318, 153, 285, 142, 252, 140,
    'C', 228, 138, 205, 142, 186, 152,
    'L', 172, 160,
  ].join(' '),
  // Hutan Rimba → Dapur Rimba (Chapter 4's walk)
  'chapter3->chapter4': [
    'M', 172, 160,
    'C', 205, 150, 240, 146, 270, 152,
    'C', 300, 158, 330, 170, 358, 190,
    'C', 390, 212, 400, 224, 408, 232,
    'C', 425, 218, 448, 205, 472, 196,
    'C', 498, 186, 522, 178, 545, 170,
    'C', 570, 160, 590, 150, 604, 138,
    'L', 612, 128,
  ].join(' '),
};
