// Level 1: City Run. Über den Dächern von Zürich, Abenddämmerung.
// Geordnete Liste von Chunks plus Checkpoints, Ziel und Tutorial-Hinweise.
// Positionen: { chunk: Index in der Liste, x: Abstand zum Chunk-Anfang }

export const level1 = {
  level: 1,
  startY: 520,
  chunks: [
    'l1_start', // 0
    'l1_bounce', // 1
    'l1_steps', // 2
    'l1_element_a', // 3
    'l1_moving', // 4  bewegte Wolke
    'l1_rest', // 5  Checkpoint 1
    'l1_feathers', // 6
    'l1_climb', // 7
    'l1_element_b', // 8
    'l1_lift', // 9  Lift
    'l1_slam', // 10 Sturzflug
    'l1_rest', // 11 Checkpoint 2
    'l1_chain', // 12
    'l1_element_c', // 13
    'l1_finish', // 14
  ],
  checkpoints: [
    { chunk: 5, x: 360 },
    { chunk: 11, x: 360 },
  ],
  finish: { chunk: 14, x: 1400 },
  tutorial: [
    { id: 'jump', chunk: 0, x: 0 },
    { id: 'perfect', chunk: 1, x: 300 },
    // erscheint, sobald der Zerfall beginnt
    { id: 'collapse', chunk: 0, x: 0, info: true, manual: true },
    { id: 'flow', chunk: 6, x: 1500 },
    { id: 'slam', chunk: 10, x: 0, info: true },
  ],
};
