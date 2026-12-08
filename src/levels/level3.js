// Level 3: Race Day. Über dem Wolkenmeer, Sonnenaufgang.
// Neu: Speed-Wolken, Dash-Lücken, Pace-Ghost, alte Schuhe. Tempo steigt von 460 auf 520 px/s.

export const level3 = {
  level: 3,
  startY: 520,
  oldShoes: true,
  paceGhost: true,
  flights: [
    'l3_start', // 0
    'l3_speed_intro', // 1  Schuhkarton
    'l3_crumble', // 2  zerfallende Wolken
    'l3_dash_gap', // 3  nur mit Dash
    'l3_storm_fast', // 4
    'element', // 5
    'rest', // 6  Checkpoint 1
    'l3_speed_chain', // 7
    'l3_thunder', // 8
    'l3_lift_bolt', // 9  Aufwind und Blitz
    'element', // 10
    'rest', // 11 Checkpoint 2
    'l3_headwind', // 12
    'l3_dash_gap_wide', // 13 nur mit Dash (Cloudboom Strike)
    'l3_spring', // 14 Federwolke (nur Cloudmonster)
    'l3_mixed', // 15
    'l3_speed_chain', // 16
    'element', // 17
    'rest', // 18 Checkpoint 3
    'l3_ice_bolts', // 19 Eis und Blitze (nur Cloudultra)
    'l3_spring', // 20 Federwolke
    'l3_climb_final', // 21
    'finish', // 22
  ],
  checkpoints: [{ flight: 6 }, { flight: 11 }, { flight: 18 }],
  finish: { flight: 22 },
  // Schuhkarton: Cloudboom Strike (Dash) vor der ersten Dash-Lücke
  shoePickup: { flight: 1, step: 1, shoe: 'boom' },
  tutorial: [
    { id: 'ghost', flight: 0, info: true },
    { id: 'speed', flight: 1, info: true },
    { id: 'crumble', flight: 2, info: true },
    { id: 'dash', flight: 3, info: true },
    { id: 'shoes', flight: 4, info: true },
  ],
};
