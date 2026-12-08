// Level 2: Trail Run. Entlang der Alpengipfel, Morgenrot.
// Neu: Sturm-, Regen- und Gewitterwolken, Wind, grössere Höhenunterschiede.

export const level2 = {
  level: 2,
  startY: 520,
  chunks: [
    'l2_start', // 0
    'l2_storm_intro', // 1
    'l2_rain', // 2
    'l2_thunder_intro', // 3
    'l2_element_a', // 4
    'l2_rest', // 5  Checkpoint 1
    'l2_wind_tail', // 6  Rückenwind-Böen
    'l2_updraft', // 7  Aufwind
    'l2_slam_storm', // 8  Sturzflug unter Gewitterwolken
    'l2_ice', // 9  Eis
    'l2_storm_chain', // 10
    'l2_rest', // 11 Checkpoint 2
    'l2_bolts', // 12 Blitze
    'l2_rain_climb', // 13
    'l2_ice_gust', // 14 Eis und Gegenwind
    'l2_thunder_gauntlet', // 15
    'l2_element_b', // 16
    'l2_rest', // 17 Checkpoint 3
    'l2_element_c', // 18
    'l2_finish', // 19
  ],
  checkpoints: [
    { chunk: 5, x: 360 },
    { chunk: 11, x: 360 },
    { chunk: 17, x: 360 },
  ],
  finish: { chunk: 19, x: 1400 },
  // Schuhkarton: Cloudultra (Grip) vor den ersten Sturmwolken
  shoePickup: { chunk: 0, x: 1180, shoe: 'ultra' },
  // Kurze Hinweise beim ersten Auftreten der neuen Elemente
  tutorial: [
    { id: 'storm', chunk: 1, x: 200, info: true },
    { id: 'rain', chunk: 2, x: 0, info: true },
    { id: 'thunder', chunk: 3, x: 0, info: true },
    { id: 'wind', chunk: 6, x: 0, info: true },
    { id: 'slam', chunk: 8, x: 0, info: true },
    { id: 'ice', chunk: 9, x: 0, info: true },
    { id: 'bolt', chunk: 12, x: 0, info: true },
  ],
};
