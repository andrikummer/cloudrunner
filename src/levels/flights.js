// Handgebaute Abschnitte (Flights) für den Turm. Ein Abschnitt führt schräg nach oben in eine
// Richtung. Der nächste Abschnitt kehrt die Richtung um (Zickzack), ausser er hat dir: 'same'.
//
// steps:    [Lücke, Anstieg, Grösse, Typ, Bewegung]
//           Lücke = waagrechter Abstand zur vorherigen Wolke (Kante zu Kante, in Laufrichtung).
//           Erste Wolke eines Abschnitts (Wende): Abstand der hinteren Kante der neuen Wolke zur
//           vorderen Kante der alten Wolke. Negativ = die neue Wolke liegt über der alten.
//           Anstieg: Höhe der Oberkante relativ zur vorherigen Wolke (negativ = höher).
// Wolken-Typen: normal, storm, rain, speed, ice (rutschig), crumble (zerfällt und kommt wieder),
//           spring (Federwolke: nur mit Cloudmonster ein Mega-Sprung).
// Bewegung: { axis: 'x' | 'y', range, periodMs }.
// element:  Index der Wolke, neben der ein Cloud-Element schwebt (nach aussen, nur mit Perfect).
// exit:     Lücke für die erste Wolke des nächsten Abschnitts (ersetzt deren Wert). Nach einem
//           Cloud-Element weit nach innen, damit das Element nur von seiner Wolke aus erreichbar ist.
// hazards:  Gewitterwolken [Wolke, Versatz in Laufrichtung ab Wolkenmitte, Höhe über der Oberkante].
// bolts:    Blitzeinschläge [Wolke, Takt in ms, Versatz in ms, Versatz in Laufrichtung].
// wind:     [Wolke, 'fwd' | 'back' | 'up', { above }]: wirkt zwischen dieser und der nächsten Wolke.
//           'up' = Aufwind über der Lücke, trägt bis above über die nächste Wolke.
// feathers: zusätzliche Federn [Wolke, Versatz in Laufrichtung, Höhe über der Oberkante].
// noArcs:   Indizes von Wolken ohne automatischen Federbogen davor.
// speed:    Tempo in diesem Abschnitt (sonst Tempo des Levels).
//
// Richtwerte (Level 1, 340 px/s, Sprung gehalten): Anstieg bis 190 px, Lücke bis 130 px.

const MX = (range, periodMs) => ({ axis: 'x', range, periodMs });
const MY = (range, periodMs) => ({ axis: 'y', range, periodMs });

export const flights = {
  /* ---------------- Für alle Level ---------------- */

  // Verpflegungsposten: grosse Wolke zum Durchatmen (Checkpoint)
  rest: {
    steps: [[-100, -170, 'l']],
  },
  // Cloud-Element neben der äusseren Wolke
  element: {
    steps: [
      [-60, -170, 'm'],
      [110, -150, 's'],
    ],
    element: 1,
    exit: -300,
  },
  finish: {
    steps: [[-60, -180, 'l']],
  },

  /* ---------------- Level 1: City Run ---------------- */

  l1_start: {
    steps: [
      [0, 0, 'l'],
      [110, -120, 'm'],
      [120, -150, 's'],
    ],
    feathers: [
      [0, -200, -45],
      [0, -100, -45],
      [0, 0, -45],
    ],
  },
  // Kleine Wolken zum Federn üben (Tutorial Perfect)
  l1_bounce: {
    steps: [
      [-60, -170, 's'],
      [100, -140, 's'],
      [120, -160, 'm'],
    ],
  },
  l1_steps: {
    steps: [
      [-80, -180, 'm'],
      [110, -150, 's'],
      [100, -170, 's'],
    ],
    element: 2,
    exit: -300,
  },
  l1_moving: {
    steps: [
      [-60, -170, 's'],
      [90, -140, 's', 'normal', MX(120, 3200)],
      [110, -150, 'm'],
    ],
  },
  l1_feathers: {
    steps: [
      [-40, -170, 's'],
      [130, -120, 's'],
      [130, -120, 's'],
      [130, -120, 'm'],
    ],
    feathers: [
      [1, 0, -260],
      [2, 0, -260],
    ],
  },
  l1_climb: {
    steps: [
      [-60, -190, 's'],
      [50, -190, 's'],
      [50, -190, 'm'],
    ],
  },
  // Aufwind-Lift: die hohe Wolke ist nur mit Aufwind erreichbar
  l1_lift: {
    steps: [
      [-60, -170, 'm'],
      [40, -380, 'm'],
    ],
    wind: [[0, 'up', { above: 90 }]],
  },
  l1_chain: {
    steps: [
      [-60, -170, 's'],
      [100, -150, 's'],
      [100, -150, 's'],
      [100, -150, 'm'],
    ],
  },
  l1_moving_y: {
    steps: [
      [-50, -170, 's'],
      [100, -150, 's', 'normal', MY(110, 2800)],
      [100, -150, 'm'],
    ],
  },

  /* ---------------- Level 2: Trail Run ---------------- */

  l2_start: {
    steps: [
      [0, 0, 'l'],
      [110, -180, 'm'],
      [110, -190, 'm'],
    ],
  },
  // Sturmwolken lösen sich kurz nach der Landung auf
  l2_storm_intro: {
    steps: [
      [-60, -195, 's', 'storm'],
      [110, -185, 's', 'storm'],
      [110, -185, 'm'],
    ],
  },
  // Regenwolken federn weniger
  l2_rain: {
    steps: [
      [-60, -160, 'm', 'rain'],
      [110, -130, 's', 'rain'],
      [110, -185, 'm'],
    ],
  },
  // Gewitterwolke über der Wolke: kurz springen, nicht zu hoch
  l2_thunder_intro: {
    steps: [
      [-60, -195, 'm'],
      [120, -180, 'm'],
      [100, -185, 's'],
    ],
    hazards: [[1, 120, -250]],
  },
  // Seitenwind in Böen
  l2_wind: {
    steps: [
      [-60, -195, 's'],
      [150, -160, 's'],
      [150, -160, 'm'],
    ],
    wind: [
      [0, 'fwd'],
      [1, 'back'],
    ],
  },
  l2_updraft: {
    steps: [
      [-60, -195, 'm'],
      [40, -400, 'm'],
    ],
    wind: [[0, 'up', { above: 90 }]],
  },
  l2_ice: {
    steps: [
      [-60, -195, 'm', 'ice'],
      [110, -185, 'm', 'ice'],
      [110, -180, 's'],
    ],
  },
  // Federwolke: die hohe Wolke ist nur mit Cloudmonster erreichbar
  l2_spring: {
    steps: [
      [-60, -195, 'm', 'spring'],
      [40, -440, 'm'],
    ],
  },
  // Eis (Cloudultra), gleich danach Federwolke (Cloudmonster): zweimal wechseln
  l2_ice_spring: {
    steps: [
      [-60, -195, 'm', 'ice'],
      [110, -185, 'm', 'spring'],
      [40, -440, 'm'],
    ],
  },
  l2_storm_chain: {
    steps: [
      [-60, -195, 's', 'storm'],
      [100, -185, 's', 'storm'],
      [100, -185, 's', 'storm'],
      [100, -180, 'm'],
    ],
  },
  // Blitzeinschläge im Takt
  l2_bolts: {
    steps: [
      [-80, -195, 'l'],
      [110, -185, 'm'],
    ],
    bolts: [
      [0, 2400, 0, -150],
      [0, 2400, 1200, 150],
      [1, 2600, 600],
    ],
  },
  l2_rain_climb: {
    steps: [
      [-60, -160, 's', 'rain'],
      [60, -160, 's', 'rain'],
      [60, -190, 'm'],
    ],
  },
  // Eis und Gegenwind
  l2_ice_gust: {
    steps: [
      [-60, -195, 'm', 'ice'],
      [120, -180, 'm'],
    ],
    wind: [[0, 'back']],
  },
  l2_thunder_gauntlet: {
    steps: [
      [-60, -195, 'm'],
      [120, -180, 's'],
      [120, -180, 's'],
      [110, -185, 'm'],
    ],
    hazards: [
      [1, 40, -320],
      [2, 40, -320],
    ],
  },
  l2_moving: {
    steps: [
      [-60, -195, 's'],
      [100, -185, 's', 'normal', MX(140, 3000)],
      [100, -185, 's', 'normal', MY(120, 2600)],
      [100, -185, 'm'],
    ],
  },

  /* ---------------- Level 3: Race Day ---------------- */

  l3_start: {
    steps: [
      [0, 0, 'l'],
      [120, -180, 'm'],
      [120, -185, 'm'],
    ],
  },
  // Speed-Wolke: Perfect-Absprung gibt Extra-Tempo für die weite Lücke
  l3_speed_intro: {
    steps: [
      [-60, -195, 'm', 'speed'],
      [180, -160, 'm'],
      [110, -185, 's'],
    ],
  },
  l3_crumble: {
    steps: [
      [-60, -195, 's', 'crumble'],
      [110, -185, 's', 'crumble'],
      [110, -185, 'm'],
    ],
  },
  // Nur mit Cloudboom Strike: Dash in der Luft schräg nach oben
  l3_dash_gap: {
    steps: [
      [-60, -195, 'm'],
      [560, -40, 'm'],
    ],
    noArcs: [1],
  },
  // Wie l3_dash_gap, für höheres Tempo weiter
  l3_dash_gap_wide: {
    steps: [
      [-60, -195, 'm'],
      [650, -40, 'm'],
    ],
    noArcs: [1],
  },
  l3_storm_fast: {
    steps: [
      [-60, -195, 's', 'storm'],
      [110, -185, 's', 'storm'],
      [110, -185, 'm'],
    ],
  },
  l3_speed_chain: {
    steps: [
      [-60, -195, 'm', 'speed'],
      [200, -150, 'm', 'speed'],
      [200, -150, 'm'],
    ],
  },
  l3_thunder: {
    steps: [
      [-60, -195, 'm'],
      [120, -180, 'm'],
      [110, -185, 's'],
    ],
    hazards: [[1, 120, -250]],
  },
  // Aufwind und Blitz auf der Zielwolke
  l3_lift_bolt: {
    steps: [
      [-60, -195, 'm'],
      [40, -400, 'm'],
    ],
    wind: [[0, 'up', { above: 90 }]],
    bolts: [[1, 2400, 0, 120]],
  },
  l3_headwind: {
    steps: [
      [-60, -195, 's'],
      [130, -170, 's'],
      [130, -170, 'm'],
    ],
    wind: [
      [0, 'back'],
      [1, 'back'],
    ],
  },
  l3_mixed: {
    steps: [
      [-60, -195, 's', 'crumble'],
      [110, -185, 's', 'storm'],
      [110, -150, 's', 'rain'],
      [100, -170, 'm'],
    ],
  },
  l3_ice_bolts: {
    steps: [
      [-60, -195, 'm', 'ice'],
      [110, -185, 'm', 'ice'],
      [110, -185, 'm'],
    ],
    bolts: [
      [0, 2600, 0],
      [1, 2600, 1300],
    ],
  },
  // Federwolke: höher als in Level 2, weil der Dash in der Luft zusätzlich Höhe bringt
  l3_spring: {
    steps: [
      [-60, -195, 'm', 'spring'],
      [40, -470, 'm'],
    ],
  },
  l3_climb_final: {
    steps: [
      [-60, -190, 's'],
      [50, -190, 's'],
      [50, -190, 's'],
      [50, -190, 'm'],
    ],
  },
};
