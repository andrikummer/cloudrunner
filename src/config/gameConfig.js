// Alle einstellbaren Werte des Spiels an einem Ort.
// Zeiten in Millisekunden, Geschwindigkeiten in px/s, Beschleunigung in px/s².
// Massstab: 14 px = 1 m.

export const gameConfig = {
  // Bildschirm
  width: 1280,
  height: 720,
  backgroundColor: '#0b0616',
  // Pixel-Art: ohne Glättung skalieren, auf ganze Pixel runden
  pixelArt: true,
  pxPerMeter: 14,

  // Schrift für alle Texte (Systemschriften, keine Web-Fonts nötig)
  font: {
    family: '"Avenir Next", "Nunito", "Segoe UI", "Helvetica Neue", Arial, sans-serif',
    colorLight: '#ffffff',
    colorDark: '#1a1226',
    accent: '#C6FF1A',
  },

  // Farben der Oberfläche
  // Palette wie die Pixel-Art: Nachtviolett, Neon, Akzent Lime (wie das Stirnband)
  ui: {
    accent: 0xc6ff1a,
    accentCss: '#C6FF1A',
    accentLight: 0xdcff6a,
    ink: 0x1a1226,
    inkCss: '#1a1226',
    paper: 0xffffff,
    panel: 0x130c26,
    panelAlpha: 0.9,
    // Ecken der Panels und Knöpfe (klein = kantiger Pixel-Look)
    radius: 6,
    flowColor: 0x3ef0ff,
    perfectColor: 0xffd23f,
    goodColor: 0x9be564,
    // Produktkarte vor dem Level (Stil der Website von On)
    onCard: { paper: 0xf5f5f2, photo: 0xe9e9e4, line: 0xd2d2cc, ink: 0x111111, inkCss: '#111111', textCss: '#3c3c42', greyCss: '#76767c' },
  },

  // Physik
  physics: {
    gravity: 2000,
    // Reduzierte Schwerkraft, solange die Sprungtaste gehalten wird
    holdGravityFactor: 0.45,
    holdMaxMs: 250,
    maxFallSpeed: 1400,
  },

  // Sturzflug (S oder Pfeil runter, in der Luft): sofort steil nach unten.
  // Aufwind wirkt dabei nicht, das Vorwärtstempo sinkt auf horizontalFactor.
  slam: {
    speed: 1300,
    maxFall: 1900,
    horizontalFactor: 0.5,
    startStretch: { x: 0.8, y: 1.22, ms: 200 },
    landSquash: { x: 1.32, y: 0.7, ms: 260 },
    shakeMs: 110,
    shakeIntensity: 0.006,
  },

  player: {
    jumpVelocity: -820,
    coyoteMs: 80,
    jumpBufferMs: 100,
    // Laufen (links/rechts): Beschleunigung in px/s². Höchsttempo pro Level unter levels.
    accelGround: 2600,
    decelGround: 3200,
    // Richtungswechsel am Boden geht schneller
    turnGround: 5200,
    accelAir: 1700,
    decelAir: 500,
    // unter diesem Tempo steht Nimbus (Stehpose)
    idleBelow: 30,
    // Kollisionsbox relativ zum 144 × 128 Frame: Mitte unter dem Kopf (x 79), Füsse auf y 126
    body: { width: 56, height: 84, offsetX: 51, offsetY: 42 },
    // Pixelkunst scharf darstellen (keine Glättung beim Skalieren)
    pixelArt: true,
    // Halbe Breite der Füsse für die Landeprüfung
    footHalfWidth: 16,
    // Startposition auf der ersten Wolke (Abstand zum linken Rand)
    spawnInset: 70,
    // Streckung beim Absprung, Stauchung bei der Landung
    jumpStretch: { x: 0.86, y: 1.16, ms: 220 },
    landSquash: { x: 1.18, y: 0.84, ms: 180 },
    invulnerableMs: 1500,
    hurtPoseMs: 450,
    blinkIntervalMs: 90,
  },

  // Timing-Auswertung des Absprungs relativ zum Tiefpunkt der Wolke
  timing: {
    lowPointMs: 120,
    perfectWindowMs: 70,
    goodUntilMs: 300,
    perfectMultiplier: 1.22,
    goodMultiplier: 1.07,
    normalMultiplier: 1.0,
    // Zeitlupe beim ersten Perfect-Hinweis im Tutorial
    tutorialSlowMoScale: 0.35,
    tutorialSlowMoMs: 900,
  },

  // Einfedern der Wolken
  cloud: {
    squashScaleY: 0.8,
    squashDownMs: 120,
    squashUpMs: 180,
    // Stärke des Überschwingens beim Zurückfedern (Back-Easing)
    overshoot: 2.4,
    // Beim Einfedern wird die Wolke leicht breiter
    squashWiden: 0.15,
    idleBobPx: 4,
    idleBobPeriodMs: 2600,
    // Höhe der begehbaren Oberkante ab Bildoberkante der Wolke
    surfaceOffset: 26,
    // Rand links und rechts, auf dem man nicht mehr steht
    edgeInset: 24,
    // Toleranz für die Landeprüfung in px
    landingTolerance: 10,
    sizes: { s: 256, m: 512, l: 768 },
    height: 128,
    storm: { dissolveMs: 1000, flickerFromMs: 600 },
    // Regen: nur 80 % der Energie kommt zurück (Geschwindigkeit × √0,8 ≈ 0,89)
    rain: { bounceFactor: 0.8, perfectWindowMs: 50, dropsPerSecond: 28 },
    // Speed-Wolke: Perfect-Absprung gibt kurz Extra-Tempo (nicht mit Flow kombiniert: es gilt das Grössere)
    speed: { boostFactor: 1.4, boostMs: 1500, speedLines: 16 },
    // Eis ohne Cloudultra (Grip): kaum Halt. Anlaufen und Bremsen nur zu grip, Cloudi rutscht
    // mindestens mit slideMin px/s weiter, Absprung nur mit slipJump × Tempo (kein Perfect,
    // kein Flow-Bonus, kein Dash in der Luft). So kommt man nur mit Grip über Eis.
    ice: { grip: 0.05, slideMin: 170, slipJump: 0.6 },
    // Federwolke: nur Cloudmonster (Mega-Federung) federt hier hoch. Mit Cloudmonster zählt jeder
    // Absprung mindestens monsterBoost × Sprungtempo, egal wie das Timing war. Mit anderen Schuhen
    // kommt nur softBounce der Energie zurück (Tempo × √0,5 ≈ 0,71), auch im Flow.
    spring: { monsterBoost: 1.5, softBounce: 0.5 },
    // Zerfallende Wolke: wackelt, fällt weg, kommt wieder
    crumble: { shakeMs: 450, fallMs: 700, respawnMs: 2600, fallGravity: 1400 },
  },

  // Flow-Leiste (Werte in Prozent)
  flow: {
    perfect: 20,
    good: 8,
    feather: 2,
    durationMs: 6000,
    // im Turm nur wenig schneller, sonst schiesst Nimbus über die Wolken hinaus
    speedFactor: 1.15,
    // Super-Federung: im Flow zählt jeder Absprung als Perfect und federt zusätzlich stärker
    jumpFactor: 1.22,
    scoreFactor: 2,
    // Kräftigere Farben im Flow-Modus (0 = unverändert)
    saturation: 0.75,
  },

  lives: 3,

  // Schuhe als Fähigkeiten (Reihenfolge = Wechselreihenfolge mit Q)
  shoes: {
    order: ['monster', 'ultra', 'boom'],
    // Schuh des Levels (Intro-Karte, Infokarte)
    byLevel: { 1: 'monster', 2: 'ultra', 3: 'boom' },
    // Cloudmonster, Mega-Federung: nur Perfect-Sprünge werden stärker (Elemente bleiben Perfect-only)
    // tint: Farbe der Schuhe an der Figur (färbt die Schuh-Ebene nimbus_*_shoes ein)
    monster: { perfectBoost: 1.08, perfectBonusMs: 25, tint: 0xa995ff },
    // Cloudultra, Grip: Wind wirkt schwächer, Sturmwolken halten länger, kein Rutschen (Eis, ab R4)
    ultra: { windFactor: 0.35, stormFactor: 1.7, tint: 0xff9f50 },
    // Cloudboom Strike, Sprint-Dash: kurzer Sprint ohne Schwerkraft, einmal pro Sprung in der Luft
    // In der Luft geht der Dash schräg nach oben (airDashRise px/s), am Boden waagrecht
    boom: { dashSpeed: 950, airDashRise: 560, dashMs: 210, cooldownMs: 1100, tint: 0xd4ff3a },
  },

  // Einsammeln
  collect: {
    featherRadius: 22,
    elementRadius: 30,
    // Element schwebt so weit über dem Scheitel (Füsse) eines gehaltenen Perfect-Sprungs
    elementAboveApex: 62,
    // Alte Schuhe liegen so weit über der Wolkenoberkante (Mitte des Bildes)
    shoeAboveSurface: 34,
    pickupAboveSurface: 46,
    bobPx: 5,
    bobPeriodMs: 1400,
  },

  // Ablauf bei Sturz und Ziel
  respawn: { fadeMs: 260, pauseMs: 350, gameOverDelayMs: 900 },
  // Kurze Startphase: Nimbus steht, dann «Los!» (oder früher mit dem ersten Tippen)
  start: { delayMs: 700 },
  // Kurze Info-Hinweise (Level 2 und 3) verschwinden nach dieser Zeit
  hintMs: 3800,
  finish: { slowdownMs: 900, completeDelayMs: 1500 },

  score: {
    perMeter: 5,
    feather: 10,
    good: 50,
    perfect: 100,
    cloudElement: 250,
    oldShoe: 50,
    lifeLeft: 500,
    ghostLeadPerSecond: 20,
  },

  // Sterne: 2 und 3 Sterne ab Punktgrenze, 3 Sterne zusätzlich nur mit allen Cloud-Elementen
  stars: {
    1: { two: 4500, three: 6500 },
    2: { two: 6200, three: 8800 },
    3: { two: 8000, three: 11500 },
  },

  camera: {
    // Horizontal: Nimbus in der Mitte, kleiner Blick in Laufrichtung (Turm: Weg wechselt die Richtung)
    screenX: 0.5,
    lookAhead: 120,
    lookAheadLerp: 0.04,
    lerpX: 0.18,
    // Weiche vertikale Verfolgung: die Kamera richtet sich nach der letzten Wolke
    lerpY: 0.06,
    // Ziel-Höhe der Wolkenoberkante auf dem Bildschirm (Anteil der Höhe)
    groundScreenY: 0.7,
    // Beim Fallen bleibt Nimbus höchstens so tief im Bild (Anteil der Höhe)
    fallScreenY: 0.82,
    // So weit unter der letzten Wolke, auf der Nimbus stand, verliert man ein Leben
    fallKill: 900,
    // Totzone: kleine Höhenunterschiede bewegen die Kamera nicht
    deadzoneHeight: 90,
    // Nimbus bleibt mindestens so weit vom oberen Rand entfernt
    topMargin: 110,
    // Unterer Weltrand: so weit unter der tiefsten Wolke in der Nähe verliert man ein Leben
    killMargin: 460,
    killLookaround: 1400,
  },

  parallax: {
    sky: 0,
    far: 0.1,
    mid: 0.3,
    near: 0.6,
    // Beim Steigen sinken die Ebenen ab (Höhengefühl)
    verticalFactor: 0.5,
    maxVerticalShift: 300,
  },

  // Timing-Ring um die Füsse: in Level 1 gross und deutlich, in Level 3 dezent
  ring: {
    1: { startRadius: 120, endRadius: 30, lineWidth: 6, alpha: 1 },
    2: { startRadius: 95, endRadius: 30, lineWidth: 4, alpha: 0.75 },
    3: { startRadius: 75, endRadius: 30, lineWidth: 3, alpha: 0.5 },
    // Ellipse: Höhe im Verhältnis zur Breite
    flatten: 0.38,
    fadeMs: 160,
    color: 0xffffff,
    perfectColor: 0xffd23f,
  },

  wind: {
    // Zusätzliche Geschwindigkeit in px/s (Rückenwind +, Gegenwind -)
    horizontalSpeed: 150,
    // Wie schnell sich der Wind aufbaut (pro Sekunde)
    ramp: 6,
    // Aufwind: Beschleunigung nach oben in px/s² (stärker als die Schwerkraft: trägt nach oben),
    // höchstens bis maxRise px/s und nur bis knapp über die höchste Wolke der Zone (zone.top)
    updraftForce: 2700,
    maxRise: 360,
    // so weit über der höchsten Wolke der Zone hört der Aufwind auf
    updraftAbove: 150,
    // Schwebe-Aufwind (Sturzflug-Hindernis): fängt jeden Fall ab, höchstens so schnell sinkt Nimbus
    hoverMaxSink: 60,
    // Böen: Seitenwind kommt in Stössen (an/aus in ms)
    gustOnMs: 1400,
    gustOffMs: 1300,
    // Ankündigung durch fliegende Blätter
    warnMs: 1000,
    leavesPerSecond: 18,
  },

  // Blitzeinschlag: Warnung (roter Zielpunkt), dann senkrechter Blitz
  // reach: Der Blitz wirkt nur so hoch über seiner Wolke, und nie über eine Wolke darüber hinaus
  // (er beginnt underCloud px unter deren Oberkante). Oben zeigt eine kleine Gewitterwolke den Ursprung.
  bolt: { warnMs: 950, strikeMs: 230, halfWidth: 20, defaultPeriodMs: 2600, reach: 330, underCloud: 30 },

  // Gewitterwolke (Hindernis). Kollisionsflächen bewusst etwas kleiner als die Grafik.
  hazard: {
    rx: 92,
    ry: 38,
    bodyOffsetY: -24,
    bobPx: 6,
    bobPeriodMs: 2200,
    // Blitz: alle cycleMs, Frames 1, 2, 3 nacheinander
    cycleMs: 2600,
    strikeAtMs: 1700,
    strikeFramesMs: [90, 220, 90],
    bolt: { halfWidth: 16, top: 8, bottom: 84 },
    thunderVolume: 0.5,
  },

  ghost: {
    // Zielzeit in Sekunden für Level 3 (Turm: rund 1,6 s pro Wolke)
    targetTimeS: 80,
    alpha: 0.45,
    tint: 0xb8f4ff,
    // Bogenhöhe des Ghosts über Lücken
    arcHeight: 110,
  },

  // Tempowechsel zwischen Abschnitten: Anpassung pro Sekunde
  speedSmoothing: 1.5,

  // Zerfall: Unter Nimbus bricht die Welt zusammen und steigt nach (Druck, nicht stehen bleiben).
  // Die Front steigt mit speed px/s und bleibt höchstens maxGap px unter den Füssen von Nimbus.
  // Wer stehen bleibt, wird nach rund maxGap / speed Sekunden eingeholt:
  // Level 1 ca. 7 s, Level 2 ca. 5,5 s, Level 3 ca. 4,7 s.
  // Der Flow-Modus schützt nicht vor dem Zerfall, aber die Super-Federung bringt schnell Abstand.
  collapse: {
    // speed: Steigtempo der Front in px/s. maxGap: höchstens so weit unter Nimbus (Füsse).
    levels: {
      1: { speed: 70, maxGap: 520, warnGap: 300, startDelayMs: 6000 },
      2: { speed: 85, maxGap: 500, warnGap: 290, startDelayMs: 2500 },
      3: { speed: 100, maxGap: 500, warnGap: 290, startDelayMs: 2000 },
    },
    depth: 12,
    // Pixel-Look: Blockhöhe der Kante, Pixelgrösse, maximaler Versatz der Zacken
    block: 16,
    px: 8,
    jag: 48,
    flickerMs: 110,
    voidColor: 0x07030f,
    voidAlpha: 0.94,
    edgeColor: 0xff2e88,
    debrisColor: 0x3a1f5c,
    cloudDebrisColor: 0xe9e4ff,
    debris: { perSecond: 38, cloudChance: 0.35, max: 140, lifeMs: 1100, gravity: 1500, lift: 180, spreadX: 90 },
    // Warnung: rote Ränder unten ab dieser Gefahr, leichtes Wackeln ab shakeFrom
    shakeFrom: 0.75,
    shakeIntensity: 0.0025,
    startShakeMs: 380,
  },

  // Prolog: Cutscene vor Level 1 (StoryScene). Fünf Bilder, Tippen springt zum nächsten.
  // cues: Zeitpunkte in ms ab Beginn des Bildes.
  story: {
    shots: {
      city: { ms: 6200, cues: { say: 900 } },
      runners: { ms: 7400, cues: { think: 900, say: 3900 } },
      drone: { ms: 9400, cues: { gust: 2300, drop: 3100, drone: 4300, ouch: 6200 } },
      shoes: { ms: 8600, cues: { open: 600, legs: 1700, say: 2400, crouch: 5200, launch: 5700, caption: 6000 } },
      collapse: { ms: 9000, cues: { rumble: 1700, say: 2600, caption: 4100, final: 6200 } },
    },
    inputDelayMs: 450,
    fadeMs: 350,
    // schwarze Balken oben und unten (Kino-Look)
    letterbox: 64,
    // Schreibmaschinen-Effekt der Sprechblasen
    typeMs: 26,
    bubbleWidth: 400,
    cloudiScale: 2,
    // Ohne Beine: nur die oberen Pixel des Frames zeigen (Kopf bis Unterkante Wolke)
    headCropH: 76,
    // Kopfmitte im Frame (Ursprung beim Schweben)
    headCenterY: 44,
    legsGrowMs: 650,
    bob: { px: 10, ms: 1500, tilt: 0.12 },
    pan: { px: 220 },
    runners: { count: 8, yMin: 590, yMax: 625, speedMin: 70, speedMax: 150 },
    drone: { scale: 2, y: 190, flyInMs: 1700, hookY: 44, wobble: 0.35, fps: 16 },
    boxFallMs: 420,
    boxBounceMs: 700,
    // Wolke unter Cloudi (Bild 3 und 4)
    cloud: { x: 560, y: 640, scale: 0.9 },
    launchMs: 650,
    ring: { radius: 190, ms: 520 },
    // Bild 5: kleiner Wolkenturm im Zickzack, der Zerfall steigt von unten nach.
    // tower: Oberflächen der Wolken [x, y], unten beginnend. Cloudi landet auf der ersten.
    tower: { clouds: [[600, 600], [880, 440], [600, 280]], scale: 0.6 },
    fallInMs: 520,
    hopMs: 520,
    hopHeight: 110,
    // Abstand der Sprünge zum Schluss
    hopGapMs: 650,
    front: { fromY: 720, toY: 615, ms: 4200, finalY: 470, finalMs: 2600 },
    shakeMs: 380,
    shakeIntensity: 0.006,
  },

  // Tempo pro Level
  // speed = Höchsttempo beim Laufen (px/s)
  levels: {
    1: { speed: 340, maxSpeed: 340 },
    // Level 2: Tempo wechselt je nach Abschnitt (chunk.speed)
    2: { speed: 380, maxSpeed: 420 },
    // Level 3: Tempo steigt über die Strecke von speed auf maxSpeed
    3: { speed: 460, maxSpeed: 520, ramp: true },
  },

  fx: {
    perfectZoom: 1.04,
    perfectZoomMs: 140,
    shakeMs: 220,
    shakeIntensity: 0.012,
    perfectParticles: 22,
    goodParticles: 8,
    landParticles: 6,
    reducedParticleFactor: 0.3,
    perfectRingRadius: 170,
    perfectRingMs: 520,
    flashMs: 70,
    // Nachbilder beim Perfect-Sprung
    trailMs: 320,
    trailIntervalMs: 45,
    trailFadeMs: 260,
    trailCount: 8,
    popupSize: 52,
    popupOffset: 18,
    popupRise: 60,
    popupMs: 750,
  },

  // Bilder pro Sekunde der Animationen
  anims: {
    runFps: 14,
    // Stehen: dieses Bild aus nimbus_run (beide Füsse unter dem Körper)
    idleFrame: 2,
    jumpFps: 10,
    thunderFps: 8,
  },

  audio: {
    musicVolume: 0.55,
    sfxVolume: 0.8,
    crossfadeMs: 600,
    flowMusicRate: 1.08,
    flowMusicBoost: 1.25,
    pauseDuck: 0.4,
    // Schritt der Knöpfe − und + neben den stufenlosen Reglern
    volumeStep: 0.05,
    // Kurze Vibration bei Treffern (nur Geräte, die das unterstützen)
    hurtVibrateMs: 60,
  },

  // Standard-Einstellungen (werden durch gespeicherte Werte überschrieben)
  settingsDefaults: {
    musicVolume: 0.55,
    sfxVolume: 0.8,
    muted: false,
    reducedMotion: false,
    // Etiketten der Platzhalter: im Debug-Modus und in der Asset-Übersicht immer sichtbar
    showPlaceholderLabels: false,
  },

  storageKey: 'cloudRunner.v1',

  debug: {
    showBodies: true,
    showFps: true,
  },
};

export default gameConfig;
