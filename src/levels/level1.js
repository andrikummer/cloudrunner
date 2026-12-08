// Level 1: City Run. Über den Dächern von Zürich, Abenddämmerung.
// Turm aus Abschnitten (flights.js), abwechselnd nach rechts und links oben.
// Positionen: { flight: Index in der Liste, step: Wolke im Abschnitt }

export const level1 = {
  level: 1,
  startY: 520,
  flights: [
    'l1_start', // 0
    'l1_bounce', // 1
    'l1_steps', // 2  Element
    'l1_moving', // 3  bewegte Wolke
    'rest', // 4  Checkpoint 1
    'l1_feathers', // 5
    'l1_climb', // 6
    'element', // 7
    'l1_lift', // 8  Aufwind
    'rest', // 9  Checkpoint 2
    'l1_chain', // 10
    'l1_moving_y', // 11
    'element', // 12
    'finish', // 13
  ],
  checkpoints: [{ flight: 4 }, { flight: 9 }],
  finish: { flight: 13 },
  tutorial: [
    { id: 'jump', flight: 0 },
    { id: 'perfect', flight: 1 },
    // erscheint, sobald der Zerfall beginnt
    { id: 'collapse', flight: 0, info: true, manual: true },
    { id: 'flow', flight: 5 },
    { id: 'lift', flight: 8, info: true },
  ],
};
