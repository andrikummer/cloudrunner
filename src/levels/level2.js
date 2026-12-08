// Level 2: Trail Run. Entlang der Alpengipfel, Morgenrot.
// Neu: Sturm-, Regen- und Gewitterwolken, Wind, Eis, Federwolken, Blitze.

export const level2 = {
  level: 2,
  startY: 520,
  flights: [
    'l2_start', // 0  Schuhkarton
    'l2_storm_intro', // 1
    'l2_rain', // 2
    'l2_thunder_intro', // 3
    'element', // 4
    'rest', // 5  Checkpoint 1
    'l2_wind', // 6  Seitenwind-Böen
    'l2_spring', // 7  Federwolke (nur Cloudmonster)
    'l2_updraft', // 8  Aufwind
    'l2_ice', // 9  Eis (nur Cloudultra)
    'l2_storm_chain', // 10
    'rest', // 11 Checkpoint 2
    'l2_bolts', // 12 Blitze
    'l2_rain_climb', // 13
    'l2_ice_spring', // 14 Eis, dann Federwolke: Schuh wechseln
    'l2_ice_gust', // 15 Eis und Gegenwind
    'l2_thunder_gauntlet', // 16
    'element', // 17
    'rest', // 18 Checkpoint 3
    'l2_moving', // 19
    'element', // 20
    'finish', // 21
  ],
  checkpoints: [{ flight: 5 }, { flight: 11 }, { flight: 18 }],
  finish: { flight: 21 },
  // Schuhkarton: Cloudultra (Grip) vor den ersten Sturmwolken
  shoePickup: { flight: 0, step: 2, shoe: 'ultra' },
  // Kurze Hinweise beim ersten Auftreten der neuen Elemente
  tutorial: [
    { id: 'storm', flight: 1, info: true },
    { id: 'rain', flight: 2, info: true },
    { id: 'thunder', flight: 3, info: true },
    { id: 'wind', flight: 6, info: true },
    { id: 'spring', flight: 7, info: true },
    { id: 'ice', flight: 9, info: true },
    { id: 'bolt', flight: 12, info: true },
  ],
};
