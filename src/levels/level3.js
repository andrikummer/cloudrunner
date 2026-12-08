// Level 3: Race Day. Über dem Wolkenmeer, Sonnenaufgang.
// Neu: Speed-Wolken, Pace-Ghost, alte Schuhe. Tempo steigt von 460 auf 520 px/s.

export const level3 = {
  level: 3,
  startY: 520,
  oldShoes: true,
  paceGhost: true,
  chunks: [
    'l3_start', // 0
    'l3_speed_intro', // 1
    'l3_crumble', // 2  zerfallende Wolken
    'l3_dash_gap', // 3  nur mit Dash
    'l3_storm_fast', // 4
    'l3_element_a', // 5
    'l3_rest', // 6  Checkpoint 1
    'l3_speed_chain', // 7
    'l3_thunder', // 8
    'l3_lift_bolt', // 9  Lift und Blitz
    'l3_slam_double', // 10 zweimal Sturzflug
    'l3_element_b', // 11
    'l3_rest', // 12 Checkpoint 2
    'l3_headwind', // 13
    'l3_dash_gap', // 14 nur mit Dash
    'l3_mixed', // 15
    'l3_speed_chain', // 16
    'l3_element_c', // 17
    'l3_rest', // 18 Checkpoint 3
    'l3_ice_bolts', // 19 Eis und Blitze
    'l3_climb_final', // 20
    'l3_finish', // 21
  ],
  checkpoints: [
    { chunk: 6, x: 360 },
    { chunk: 12, x: 360 },
    { chunk: 18, x: 360 },
  ],
  finish: { chunk: 21, x: 1450 },
  // Schuhkarton: Cloudboom Strike (Sprint-Dash) kurz vor der ersten Dash-Lücke
  shoePickup: { chunk: 1, x: 1500, shoe: 'boom' },
  tutorial: [
    { id: 'ghost', chunk: 0, x: 0, info: true },
    { id: 'speed', chunk: 1, x: 300, info: true },
    { id: 'shoes', chunk: 4, x: 600, info: true },
    { id: 'crumble', chunk: 2, x: 0, info: true },
  ],
};
