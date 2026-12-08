// Handgebaute Level-Abschnitte (Chunks). Koordinaten relativ zum Chunk-Anfang.
//
// clouds:   [x, y, Grösse, Typ]  x = linker Rand, y = Oberkante (kleiner = höher).
//           y = 0 ist die Höhe der letzten Wolke des vorherigen Chunks.
// length:   Abstand bis zum Beginn des nächsten Chunks (inkl. Lücke).
// element:  Index der Wolke, über der ein Cloud-Element schwebt. Position wird aus
//           einem Perfect-Sprung (gehalten) berechnet: nur so erreichbar.
// feathers: zusätzliche Federn [x, y] (y relativ zur Chunk-Höhe, Mitte der Feder).
//           Über jeder Lücke entsteht automatisch ein Federbogen entlang der Sprungbahn.
// noArcs:   Indizes von Lücken ohne automatischen Federbogen.
// hazards:  Gewitterwolken [x, y] (Mitte der Grafik, y relativ zur Chunk-Höhe).
// wind:     Windzonen [x, Breite, 'left' | 'right' | 'up', { above, hover }]. Aufwind trägt bis
//           above über die höchste Wolke im Bereich (sonst gameConfig.wind.updraftAbove).
//           hover: Schwebe-Aufwind, fängt jeden Fall ab. Nach unten geht es nur mit Sturzflug.
// speed:    Tempo in diesem Abschnitt (sonst Tempo des Levels).
// bolts:    Blitzeinschläge [x, Takt in ms, Versatz in ms] auf der Wolke an Stelle x.
// Wolken-Typen: normal, storm, rain, speed, ice (rutschig), crumble (zerfällt und kommt wieder).
// Bewegte Wolke: fünfter Eintrag { axis: 'x' | 'y', range, periodMs }.
//
// Richtwerte bei 320 px/s: Lücken 130 bis 170 px, Anstieg bis 130 px ohne Halten.

// Schwebe-Aufwind für die Sturzflug-Hindernisse
const HOVER = { hover: true, above: 300 };

export const chunks = {
  /* ---------------- Level 1: City Run ---------------- */

  l1_start: {
    clouds: [
      [0, 0, 'l'],
      [900, 0, 'm'],
      [1560, -80, 'm'],
    ],
    feathers: [
      [420, -45],
      [500, -45],
      [580, -45],
    ],
    length: 2220,
  },

  // Kleine Wolken zum Federn üben (Tutorial Perfect)
  l1_bounce: {
    clouds: [
      [0, 0, 'm'],
      [660, -40, 's'],
      [1060, -100, 's'],
      [1460, -60, 'm'],
    ],
    length: 2120,
  },

  l1_steps: {
    clouds: [
      [0, 0, 'm'],
      [660, -110, 'm'],
      [1320, -200, 'l'],
    ],
    length: 2240,
  },

  l1_element_a: {
    clouds: [
      [0, 0, 'm'],
      [660, 0, 's'],
      [1066, -40, 'm'],
    ],
    element: 1,
    length: 1730,
  },

  l1_gaps: {
    clouds: [
      [0, 0, 'l'],
      [930, 40, 's'],
      [1330, 0, 's'],
      [1730, -40, 'm'],
    ],
    length: 2390,
  },

  // Ruhiger Abschnitt, hier stehen die Verpflegungsposten
  l1_rest: {
    clouds: [
      [0, 0, 'l'],
      [920, -60, 'm'],
    ],
    feathers: [
      [560, -45],
      [630, -45],
    ],
    length: 1580,
  },

  // Viele Federn hintereinander: füllt die Flow-Leiste
  l1_feathers: {
    clouds: [
      [0, 0, 's'],
      [400, -30, 's'],
      [800, -60, 's'],
      [1200, -30, 's'],
      [1600, -90, 'm'],
    ],
    feathers: [
      [1800, -135],
      [1880, -135],
      [1960, -135],
    ],
    length: 2260,
  },

  // Höhere Stufen: hier lohnt sich das Halten
  l1_climb: {
    clouds: [
      [0, 0, 'm'],
      [660, -170, 's'],
      [1060, -330, 's'],
      [1460, -380, 'l'],
    ],
    length: 2380,
  },

  l1_element_b: {
    clouds: [
      [0, 0, 's'],
      [400, 40, 'm'],
      [1060, -20, 'm'],
    ],
    element: 0,
    length: 1720,
  },

  l1_dip: {
    clouds: [
      [0, 0, 'm'],
      [660, 80, 's'],
      [1060, 160, 'm'],
      [1720, 100, 'm'],
    ],
    length: 2380,
  },

  // Treppe aus kleinen Wolken, oben eine breite zum Auffangen
  l1_chain: {
    clouds: [
      [0, 0, 's'],
      [400, -90, 's'],
      [800, -180, 'm'],
      [1460, -150, 'm'],
    ],
    length: 2120,
  },

  l1_element_c: {
    clouds: [
      [0, 0, 'm'],
      [660, -60, 's'],
      [1066, -20, 'l'],
    ],
    element: 1,
    length: 2000,
  },

  l1_finish: {
    clouds: [
      [0, 0, 'l'],
      [920, -60, 'l'],
    ],
    length: 1700,
  },

  /* ---------------- Level 2: Trail Run ---------------- */

  l2_start: {
    clouds: [
      [0, 0, 'l'],
      [948, -60, 'm'],
      [1650, -230, 'm'],
    ],
    length: 2350,
  },

  // Sturmwolken lösen sich 1 s nach der Landung auf
  l2_storm_intro: {
    clouds: [
      [0, 0, 'm'],
      [700, -40, 's', 'storm'],
      [1150, -80, 's', 'storm'],
      [1600, -60, 'm'],
    ],
    length: 2300,
  },

  // Regenwolken federn weniger, Perfect-Fenster kürzer
  l2_rain: {
    clouds: [
      [0, 0, 's'],
      [440, 40, 'm', 'rain'],
      [1140, -20, 's', 'rain'],
      [1590, -80, 'm'],
    ],
    length: 2290,
  },

  // Gewitterwolke über der Lücke: kurz springen, nicht halten
  l2_thunder_intro: {
    clouds: [
      [0, 0, 'l'],
      [960, 0, 'm'],
      [1660, -40, 'm'],
    ],
    hazards: [[880, -360]],
    length: 2360,
  },

  l2_element_a: {
    clouds: [
      [0, 0, 'm'],
      [700, 0, 's'],
      [1150, -40, 'm'],
    ],
    element: 1,
    length: 1850,
  },

  l2_rest: {
    clouds: [
      [0, 0, 'l'],
      [960, -60, 'm'],
    ],
    feathers: [
      [560, -45],
      [630, -45],
    ],
    length: 1660,
  },

  // Rückenwind über einer weiten Lücke, schneller Abschnitt
  l2_wind_tail: {
    speed: 420,
    clouds: [
      [0, 0, 'l'],
      [1080, -20, 'm'],
      [1800, -100, 'm'],
    ],
    wind: [[500, 1500, 'right']],
    length: 2500,
  },

  // Aufwind trägt Nimbus auf die hohe Wolke
  l2_updraft: {
    clouds: [
      [0, 0, 'm'],
      [760, -270, 'm'],
      [1460, -330, 'm'],
    ],
    wind: [[380, 560, 'up']],
    length: 2160,
  },

  l2_storm_chain: {
    clouds: [
      [0, 0, 's', 'storm'],
      [440, -110, 's', 'storm'],
      [880, -220, 's', 'storm'],
      [1320, -330, 's', 'storm'],
      [1760, -300, 'm'],
    ],
    length: 2460,
  },

  // Gegenwind auf langen Wolken mit kleinen Lücken
  l2_headwind: {
    clouds: [
      [0, 0, 'l'],
      [888, 0, 'l'],
      [1776, -40, 's'],
    ],
    wind: [[100, 1800, 'left']],
    length: 2220,
  },

  l2_rain_climb: {
    clouds: [
      [0, 0, 'm', 'rain'],
      [700, -110, 's'],
      [1150, -280, 'm', 'rain'],
      [1850, -420, 's'],
    ],
    length: 2300,
  },

  // Zwei Gewitterwolken: wer zu hoch springt, wird getroffen
  l2_thunder_gauntlet: {
    speed: 420,
    clouds: [
      [0, 0, 'm'],
      [720, -60, 'm'],
      [1440, -20, 'm'],
    ],
    hazards: [
      [976, -330],
      [1330, -440],
    ],
    length: 2100,
  },

  l2_element_b: {
    clouds: [
      [0, 0, 's', 'storm'],
      [450, 40, 'm'],
      [1150, -20, 'm'],
    ],
    element: 0,
    length: 1810,
  },

  l2_element_c: {
    clouds: [
      [0, 0, 'm'],
      [700, -180, 's'],
      [1150, -20, 'l'],
    ],
    element: 1,
    length: 2050,
  },

  l2_finish: {
    clouds: [
      [0, 0, 'l'],
      [960, -60, 'l'],
    ],
    length: 1700,
  },

  /* ---------------- Level 3: Race Day ---------------- */
  // Schnell (460 bis 520 px/s): grössere Lücken. Nach jeder Speed-Wolke folgt eine
  // grosse Wolke, damit ein beschleunigter Perfect-Sprung sicher landet.

  l3_start: {
    clouds: [
      [0, 0, 'l'],
      [1010, -40, 'm'],
      [1760, -120, 'm'],
    ],
    length: 2500,
  },

  l3_speed_intro: {
    clouds: [
      [0, 0, 'm'],
      [750, -60, 's', 'speed'],
      [1246, -60, 'l'],
    ],
    length: 2250,
  },

  l3_gaps: {
    clouds: [
      [0, 0, 'l'],
      [1010, 40, 's'],
      [1510, 0, 's'],
      [2010, -40, 's'],
    ],
    length: 2500,
  },

  l3_storm_fast: {
    clouds: [
      [0, 0, 'm'],
      [750, -80, 's', 'storm'],
      [1250, -160, 's', 'storm'],
      [1750, -120, 'm'],
    ],
    length: 2500,
  },

  // Weite Lücke: nur mit Sprint-Dash (Cloudboom Strike) zu schaffen
  l3_dash_gap: {
    clouds: [
      [0, 0, 'm'],
      [1112, -40, 'l'],
    ],
    length: 2030,
  },

  l3_element_a: {
    clouds: [
      [0, 0, 'm'],
      [750, 0, 's'],
      [1250, -40, 'l'],
    ],
    element: 1,
    length: 2260,
  },

  l3_rest: {
    clouds: [
      [0, 0, 'l'],
      [1010, -60, 'm'],
    ],
    length: 1760,
  },

  l3_speed_chain: {
    clouds: [
      [0, 0, 's', 'speed'],
      [496, -40, 'l'],
      [1504, -100, 'm'],
    ],
    length: 2260,
  },

  l3_thunder: {
    clouds: [
      [0, 0, 'l'],
      [1010, -20, 'm'],
      [1760, -60, 'm'],
    ],
    hazards: [[930, -380]],
    length: 2500,
  },

  l3_updraft_rain: {
    clouds: [
      [0, 0, 'm'],
      [750, -260, 'm'],
      [1500, -300, 'm', 'rain'],
    ],
    wind: [[380, 620, 'up']],
    length: 2250,
  },

  l3_element_b: {
    clouds: [
      [0, 0, 'm'],
      [750, -60, 's'],
      [1250, -100, 'l'],
    ],
    element: 1,
    length: 2260,
  },

  l3_headwind: {
    clouds: [
      [0, 0, 'l'],
      [888, 0, 'l'],
      [1776, -40, 'm'],
    ],
    wind: [[100, 1800, 'left']],
    length: 2440,
  },

  l3_mixed: {
    clouds: [
      [0, 0, 's'],
      [496, -100, 's', 'storm'],
      [996, -200, 's', 'speed'],
      [1492, -200, 'l'],
    ],
    length: 2500,
  },

  l3_element_c: {
    clouds: [
      [0, 0, 'm'],
      [750, -160, 's'],
      [1250, -140, 'l'],
    ],
    element: 1,
    length: 2260,
  },

  l3_climb_final: {
    clouds: [
      [0, 0, 'm'],
      [750, -170, 's'],
      [1250, -330, 's'],
      [1750, -380, 'm'],
    ],
    length: 2500,
  },

  // Zielbogen bei Sonnenaufgang
  l3_finish: {
    clouds: [
      [0, 0, 'l'],
      [1010, -60, 'l'],
    ],
    length: 1800,
  },

  /* ---------------- Überarbeitung R4: neue Elemente ---------------- */

  // Level 1: Wolke fährt hin und her, den richtigen Moment abwarten
  l1_moving: {
    clouds: [
      [0, 0, 'm'],
      [740, -30, 's', 'normal', { axis: 'x', range: 120, periodMs: 3200 }],
      [1380, -60, 'm'],
    ],
    length: 2040,
  },

  // Level 1: Lift nach oben zur hohen Wolke
  l1_lift: {
    clouds: [
      [0, 0, 'm'],
      [740, -60, 's', 'normal', { axis: 'y', range: 110, periodMs: 2800 }],
      [1200, -250, 'm'],
    ],
    length: 1860,
  },

  // Level 2: rutschige Eiswolken (Cloudultra hilft)
  l2_ice: {
    clouds: [
      [0, 0, 'm', 'ice'],
      [760, -80, 'm', 'ice'],
      [1500, -140, 's'],
    ],
    length: 1900,
  },

  // Level 2: Blitzeinschläge im Takt
  l2_bolts: {
    clouds: [
      [0, 0, 'l'],
      [1000, -90, 'm'],
    ],
    bolts: [
      [260, 2400, 0],
      [520, 2400, 1200],
      [1250, 2600, 600],
    ],
    length: 1660,
  },

  // Level 2: Eis und Gegenwind-Böen
  l2_ice_gust: {
    clouds: [
      [0, 0, 'l', 'ice'],
      [1000, -40, 'm', 'ice'],
    ],
    wind: [[300, 900, 'left']],
    length: 1660,
  },

  // Level 3: zerfallende Wolken, nicht stehen bleiben
  l3_crumble: {
    clouds: [
      [0, 0, 's', 'crumble'],
      [470, -90, 's', 'crumble'],
      [940, -180, 's', 'crumble'],
      [1410, -150, 'm'],
    ],
    length: 2070,
  },

  // Level 3: Lift nach oben, oben schlägt der Blitz ein
  l3_lift_bolt: {
    clouds: [
      [0, 0, 'm'],
      [760, -80, 's', 'normal', { axis: 'y', range: 140, periodMs: 2600 }],
      [1240, -300, 'm'],
    ],
    bolts: [[1500, 2400, 0]],
    length: 2000,
  },

  // Level 3: Eis mit Blitzen
  l3_ice_bolts: {
    clouds: [
      [0, 0, 'l', 'ice'],
      [1010, -40, 'm', 'ice'],
    ],
    bolts: [
      [380, 2400, 0],
      [1260, 2400, 1200],
    ],
    length: 1700,
  },

  /* ---------------- Sturzflug (S, Pfeil runter) ---------------- */
  // Aufwind über der Landewolke: wer nur springt, schwebt darüber hinweg.
  // Mit Sturzflug kommt Nimbus durch den Aufwind nach unten.

  // Level 1: Einführung ohne Gefahr. Wer schwebt, landet auf der nächsten Wolke,
  // verpasst aber die Federn auf der Wolke darunter.
  l1_slam: {
    clouds: [
      [0, 0, 'm'],
      [600, 60, 'm'],
      [1300, 20, 'm'],
    ],
    wind: [[300, 940, 'up', HOVER]],
    feathers: [
      [680, 18],
      [760, 18],
      [840, 18],
      [920, 18],
      [1000, 18],
    ],
    length: 2012,
  },

  // Level 2: Gewitterwolken auf Schwebehöhe. Wer nicht nach unten stösst, wird getroffen.
  l2_slam_storm: {
    clouds: [
      [0, 0, 'm'],
      [600, 60, 'l'],
      [1640, 0, 'm'],
    ],
    wind: [[300, 800, 'up', HOVER]],
    hazards: [
      [920, -310],
      [1080, -310],
    ],
    length: 2350,
  },

  // Level 3: zwei Aufwind-Fallen hintereinander, die zweite führt nach unten
  l3_slam_double: {
    clouds: [
      [0, 0, 'm'],
      [600, 80, 'm'],
      [1300, 160, 'm'],
      [1950, 100, 's'],
    ],
    wind: [
      [300, 660, 'up', HOVER],
      [1180, 500, 'up', { ...HOVER, above: 380 }],
    ],
    hazards: [
      [900, -310],
      [1040, -310],
      [1530, -230],
      [1650, -230],
    ],
    length: 2400,
  },
};
