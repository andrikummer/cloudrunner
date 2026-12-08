// Level 2: Trail Run. Entlang der Alpengipfel, Morgenrot.
// Neu: Sturm-, Regen- und Gewitterwolken, Wind, Eis, Blitze.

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
    'l2_updraft', // 7  Aufwind
    'l2_ice', // 8  Eis
    'l2_storm_chain', // 9
    'rest', // 10 Checkpoint 2
    'l2_bolts', // 11 Blitze
    'l2_rain_climb', // 12
    'l2_ice_gust', // 13 Eis und Gegenwind
    'l2_thunder_gauntlet', // 14
    'element', // 15
    'rest', // 16 Checkpoint 3
    'l2_moving', // 17
    'element', // 18
    'finish', // 19
  ],
  checkpoints: [{ flight: 5 }, { flight: 10 }, { flight: 16 }],
  finish: { flight: 19 },
  // Schuhkarton: Cloudultra (Grip) vor den ersten Sturmwolken
  shoePickup: { flight: 0, step: 2, shoe: 'ultra' },
  // Kurze Hinweise beim ersten Auftreten der neuen Elemente
  tutorial: [
    { id: 'storm', flight: 1, info: true },
    { id: 'rain', flight: 2, info: true },
    { id: 'thunder', flight: 3, info: true },
    { id: 'wind', flight: 6, info: true },
    { id: 'ice', flight: 8, info: true },
    { id: 'bolt', flight: 11, info: true },
  ],
};
