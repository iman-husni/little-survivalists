/**
 * map-routes.js — SVG route paths traced along the actual illustrated
 * dirt roads of the approved master world map (assets/img/master-world-map.jpg).
 *
 * Coordinates are in the map image's own pixel space and are rendered
 * inside an SVG viewBox of "0 0 779 435", so they stay aligned with
 * the artwork at any rendered size (the SVG and the <img> share the
 * same aspect ratio and box).
 *
 * Waypoints were traced visually along the light-beige dirt roads:
 *   Rumah Kita (66,66) → wooden bridge (46,76) → Pekan Ceria (24,80)
 *   → up to the signpost fork (34,51) → Tapak Perkhemahan (48,44)
 *   → back to the fork → winding jungle road (20,42)(17,32)
 *   → Hutan Rimba (24,16) → down to the fork → upper-middle road
 *   (46,38)(58,30) → coastal road (72,22)(86,17) → Dapur Rimba (79,17)
 *
 * Traced sequence (master map navigation order):
 *   Rumah Kita → Pekan Ceria → Tapak Perkhemahan → Hutan Rimba → Dapur Rimba
 */

/** Full road as one SVG path: Rumah Kita → … → Dapur Rimba. */
export const MASTER_ROAD = [
  'M', 514, 287,        // Rumah Kita front yard
  'C', 476, 305, 416, 322, 358, 331,   // road left to the wooden bridge
  'L', 358, 331,        // bridge over the stream
  'C', 302, 344, 240, 350, 187, 348,   // curve left into town
  'L', 187, 348,        // Pekan Ceria (in front of the mall)
  // Pekan Ceria → signpost fork → Tapak Perkhemahan
  'M', 187, 348,
  'C', 200, 292, 226, 244, 265, 222,   // up the main road to the fork
  'L', 265, 222,        // fork with the wooden signpost
  'C', 302, 212, 342, 202, 374, 191,   // curve right along the middle trail
  'L', 374, 191,        // Tapak Perkhemahan (by the tents)
  // Tapak Perkhemahan → fork → Hutan Rimba (winding jungle road)
  'M', 374, 191,
  'C', 336, 202, 296, 212, 265, 222,   // back left to the fork
  'C', 226, 232, 184, 214, 156, 183,   // winding up-left jungle road
  'C', 142, 168, 134, 152, 132, 139,   // last jungle bend
  'C', 148, 106, 166, 84, 187, 70,     // into the woods clearing
  'L', 187, 70,        // Hutan Rimba (trailhead by the sign)
  // Fork → upper-middle road → coastal road → Dapur Rimba
  'M', 265, 222,
  'C', 296, 204, 326, 184, 358, 165,   // upper-middle trail rightward
  'C', 390, 154, 422, 143, 452, 131,
  'C', 492, 119, 528, 106, 561, 96,    // climb onto the coastal road
  'C', 600, 88, 636, 80, 670, 74,      // long scenic coastal curve
  'C', 652, 74, 634, 74, 615, 74,      // short approach into the shelter
  'L', 615, 74,        // Dapur Rimba (in front of the shelter)
].join(' ');

/** Per-chapter footstep routes (SVG path strings, same space as MASTER_ROAD). */
export const CHAPTER_ROUTES = {
  chapter1: [
    'M', 514, 287,
    'C', 476, 305, 416, 322, 358, 331,
    'L', 358, 331,
    'C', 302, 344, 240, 350, 187, 348,
    'L', 187, 348,
  ].join(' '),
  chapter2: [
    'M', 514, 287,
    'C', 476, 305, 416, 322, 358, 331,
    'L', 358, 331,
    'C', 302, 344, 240, 350, 187, 348,
    'L', 187, 348,
    // up to the fork and into the campsite
    'M', 187, 348,
    'C', 200, 292, 226, 244, 265, 222,
    'L', 265, 222,
    'C', 302, 212, 342, 202, 374, 191,
    'L', 374, 191,
  ].join(' '),
  chapter3: [
    'M', 514, 287,
    'C', 476, 305, 416, 322, 358, 331,
    'L', 358, 331,
    'C', 302, 344, 240, 350, 187, 348,
    'L', 187, 348,
    'M', 187, 348,
    'C', 200, 292, 226, 244, 265, 222,
    'L', 265, 222,
    // fork left into the winding jungle road
    'C', 226, 232, 184, 214, 156, 183,
    'C', 142, 168, 134, 152, 132, 139,
    'C', 148, 106, 166, 84, 187, 70,
    'L', 187, 70,
  ].join(' '),
  chapter4: [
    'M', 514, 287,
    'C', 476, 305, 416, 322, 358, 331,
    'L', 358, 331,
    'C', 302, 344, 240, 350, 187, 348,
    'L', 187, 348,
    'M', 187, 348,
    'C', 200, 292, 226, 244, 265, 222,
    'L', 265, 222,
    'C', 302, 212, 342, 202, 374, 191,
    'L', 374, 191,
    // via the upper-middle road and coastal road
    'C', 390, 154, 422, 143, 452, 131,
    'C', 492, 119, 528, 106, 561, 96,
    'C', 600, 88, 636, 80, 670, 74,
    'C', 652, 74, 634, 74, 615, 74,
    'L', 615, 74,
  ].join(' '),
};

/** Map locations in the same 779×435 coordinate space. */
export const MAP_POINTS = {
  'rumah-kita': { x: 514, y: 287 },
  chapter1: { x: 187, y: 348 }, // Pekan Ceria
  chapter2: { x: 374, y: 191 }, // Tapak Perkhemahan
  chapter3: { x: 187, y: 70 },  // Hutan Rimba
  chapter4: { x: 615, y: 74 },  // Dapur Rimba
};

/**
 * Per-leg travel trail segments between ADJACENT chapter landmarks —
 * the road walk the golden footstep animation follows:
 *   Rumah Kita → Pekan Ceria → Tapak Perkhemahan → Hutan Rimba → Dapur Rimba
 */
export const SEGMENT_ROUTES = {
  // Rumah Kita → Pekan Ceria (Chapter 1's walk: across the bridge, into town)
  'rumah-kita->chapter1': [
    'M', 514, 287,
    'C', 476, 305, 416, 322, 358, 331,
    'L', 358, 331,
    'C', 302, 344, 240, 350, 187, 348,
    'L', 187, 348,
  ].join(' '),
  // Pekan Ceria → Tapak Perkhemahan (Chapter 2's walk: up to the fork, right)
  'chapter1->chapter2': [
    'M', 187, 348,
    'C', 200, 292, 226, 244, 265, 222,
    'L', 265, 222,
    'C', 302, 212, 342, 202, 374, 191,
    'L', 374, 191,
  ].join(' '),
  // Tapak Perkhemahan → Hutan Rimba (Chapter 3's walk: fork, jungle wind)
  'chapter2->chapter3': [
    'M', 374, 191,
    'C', 336, 202, 296, 212, 265, 222,
    'L', 265, 222,
    'C', 226, 232, 184, 214, 156, 183,
    'C', 142, 168, 134, 152, 132, 139,
    'C', 148, 106, 166, 84, 187, 70,
    'L', 187, 70,
  ].join(' '),
  // Hutan Rimba → Dapur Rimba (Chapter 4's walk: fork, middle road, coast)
  'chapter3->chapter4': [
    'M', 187, 70,
    'C', 166, 84, 148, 106, 132, 139,
    'C', 134, 152, 142, 168, 156, 183,
    'C', 184, 214, 226, 232, 265, 222,
    'L', 265, 222,
    'C', 296, 204, 326, 184, 358, 165,
    'C', 390, 154, 422, 143, 452, 131,
    'C', 492, 119, 528, 106, 561, 96,
    'C', 600, 88, 636, 80, 670, 74,
    'C', 652, 74, 634, 74, 615, 74,
    'L', 615, 74,
  ].join(' '),
};
