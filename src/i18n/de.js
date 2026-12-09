// Alle Texte des Spiels. Schweizer Rechtschreibung (ss statt ß),
// keine langen Gedankenstriche, genderneutral, keine Emojis.

export const de = {
  common: {
    loading: 'Lädt',
    rotate: 'Bitte Gerät drehen',
    tapToContinue: 'Tippen oder Taste drücken zum Starten',
    back: 'Zurück',
    meters: 'm',
    points: 'Punkte',
  },

  title: {
    start: 'Los laufen',
    highscore: 'Highscore',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    claim: 'Mit On hebst du ab.',
    subtitle: 'Laufen wie auf Wolken. Wörtlich.',
    debug: 'Debug-Modus',
    assetStatus: (final, total) => `${final} von ${total} Assets sind eigene Dateien`,
  },

  levels: {
    1: {
      name: 'City Run',
      place: 'Über den Dächern von Zürich',
      mood: 'Die Stadt geht schlafen, die Lichter gehen an. Zeit für eine Abendrunde.',
      newElement: 'Klettern, Perfect-Timing, Flow mit Super-Federung',
    },
    2: {
      name: 'Trail Run',
      place: 'Entlang der Alpengipfel',
      mood: 'Morgenrot über den Gipfeln. Der Wind dreht, das Wetter auch.',
      newElement: 'Sturm-, Regen- und Gewitterwolken, Wind',
    },
    3: {
      name: 'Race Day',
      place: 'Über dem Wolkenmeer',
      mood: 'Startschuss bei Sonnenaufgang. Heute zählt jede Sekunde.',
      newElement: 'Speed-Wolken, Dash nach oben, Pace-Ghost und alte Schuhe',
    },
  },

  // Schuhe als Fähigkeiten
  abilities: {
    monster: { name: 'Cloudmonster', ability: 'Mega-Federung', text: 'Federwolken schleudern dich hoch, Perfect-Sprünge noch höher.' },
    ultra: { name: 'Cloudultra', ability: 'Grip', text: 'Wind schiebt kaum, Sturmwolken halten länger, kein Rutschen.' },
    boom: { name: 'Cloudboom Strike', ability: 'Sprint-Dash', text: 'Shift oder E: kurzer Sprint, in der Luft einmal schräg nach oben.' },
    boomTouch: 'Dash-Knopf: kurzer Sprint, in der Luft einmal schräg nach oben.',
    switchKey: 'Q: Schuh wechseln',
    switchTouch: 'Schuh antippen zum Wechseln',
    found: (name) => `Neuer Schuh: ${name}`,
  },

  shoes: {
    1: { name: 'Cloudmonster', category: 'Strasse', text: 'Maximale Dämpfung mit extragrossen CloudTec-Elementen. Für lange Runden auf hartem Asphalt.' },
    2: { name: 'Cloudultra', category: 'Trail', text: 'Für Ultra-Distanzen auf wechselndem Untergrund. Griffige Sohle, Zehenschutz und Schnellschnürung.' },
    3: { name: 'Cloudboom Strike', category: 'Wettkampf', text: 'Rennschuh für den Marathon: leichter Strick-Schaft, Carbon-Speedboard für Tempo.' },
  },

  tutorial: {
    jump: 'Laufen mit Pfeiltasten oder A und D. Springen mit Leertaste, halten = höher.',
    jumpTouch: 'Laufen mit den Pfeil-Knöpfen, springen mit dem Sprung-Knopf. Halten = höher.',
    perfect: 'Spring ab, wenn die Wolke ganz eingefedert ist: Perfect!',
    flow: 'Flow-Leiste voll? Drücke F: Super-Federung, jeder Sprung wird ein Perfect-Sprung und viel höher.',
    flowTouch: 'Flow-Leiste voll? Tippe auf den Flow-Knopf: Super-Federung, jeder Sprung viel höher.',
    storm: 'Sturmwolken lösen sich kurz nach der Landung auf. Schnell weiter!',
    rain: 'Regenwolken federn weniger, das Perfect-Fenster ist kürzer.',
    thunder: 'Gewitterwolken nicht berühren! Im Flow-Modus bist du immun.',
    wind: 'Fliegende Blätter kündigen Wind an. Aufwind trägt dich nach oben.',
    ghost: 'Der Pace-Ghost läuft die Zielzeit. Sei vor ihm im Ziel!',
    ice: 'Eis! Ohne Grip rutschst du weg und springst kaum ab. Drücke Q für Cloudultra (Grip).',
    iceTouch: 'Eis! Ohne Grip rutschst du weg und springst kaum ab. Tippe auf den Schuh: Cloudultra (Grip).',
    spring: 'Federwolke! Nur mit Cloudmonster schleudert sie dich hoch. Drücke Q zum Wechseln.',
    springTouch: 'Federwolke! Nur mit Cloudmonster schleudert sie dich hoch. Tippe auf den Schuh.',
    bolt: 'Roter Zielpunkt: Gleich schlägt der Blitz ein. Ausweichen!',
    crumble: 'Rissige Wolken zerfallen kurz nach der Landung. Nicht stehen bleiben!',
    collapse: 'Unter dir zerfällt die Welt. Klettere weiter nach oben, sonst holt sie dich ein!',
    lift: 'Aufwind! Spring in die Lücke, der Wind trägt dich nach oben.',
    dash: 'Zu weit? Spring ab und drücke in der Luft Shift oder E: Dash schräg nach oben.',
    dashTouch: 'Zu weit? Spring ab und tippe in der Luft auf den Dash-Knopf: Dash schräg nach oben.',
    speed: 'Perfect-Absprung von einer Speed-Wolke: 1,5 s Extra-Tempo.',
    shoes: 'Sammle alte Schuhe ein. Aus alten Schuhen werden neue.',
    slam: 'Aufwind über der Wolke! Drücke in der Luft S oder Pfeil runter: Sturzflug.',
    slamTouch: 'Aufwind über der Wolke! Tippe in der Luft auf den Pfeil nach unten: Sturzflug.',
  },

  // Prolog vor Level 1
  story: {
    skip: 'Überspringen',
    hint: 'Tippen oder Leertaste: weiter',
    replay: 'Story',
    city: {
      caption: 'Zürich, 21:47 Uhr. Irgendwo über den Dächern.',
      say: 'Treiben. Treiben. Noch mehr treiben. Wolkenleben ist sooo langweilig.',
    },
    runners: {
      caption: 'Unten am See drehen Läufer:innen ihre Abendrunde.',
      think: 'Moment. Die laufen auf Wolken?',
      say: 'Ich BIN eine Wolke! Warum laufe ICH nicht?',
    },
    drone: {
      caption: 'Eine Lieferdrohne summt heran. Fracht: ein Schuhkarton von On.',
      gust: 'Dann kommt eine Windböe.',
      bonk: 'BONK!',
      drone: 'Zugestellt. Bitte bewerten Sie Ihre Lieferung.',
      ouch: 'Au. Fünf Sterne.',
    },
    shoes: {
      caption: 'Im Karton: ein Paar Cloudmonster. Und dann passiert etwas Seltsames.',
      say: 'Moment. Ich habe BEINE?!',
      caption2: 'Laufen wie auf Wolken. Wörtlich.',
    },
    collapse: {
      caption: 'Über den Wolken. Ganz Zürich schläft.',
      say: 'Äh. Ist das normal?',
      caption2: 'Unter Cloudi zerbröckelt die Nacht. Wer stehen bleibt, fällt.',
      final: 'Klettere bis zum Sonnenaufgang!',
    },
  },

  hud: {
    perfect: 'Perfect',
    perfectStreak: (n) => `Perfect ×${n}`,
    good: 'Good',
    flow: 'Flow',
    flowReady: 'Flow bereit',
    superJump: 'Super-Federung!',
    checkpoint: 'Verpflegungsposten',
    ghost: 'Pace-Ghost',
    flowKey: 'F drücken',
    element: 'Cloud-Element',
    meters: (m) => `${m} m`,
    ready: 'Bereit?',
    collapse: 'Die Welt zerfällt!',
    collapsed: 'Vom Zerfall erwischt',
    go: 'Los!',
    slip: 'Kein Halt!',
    spring: 'Mega-Federung!',
    soft: 'Zu weich!',
  },

  pause: {
    title: 'Pause',
    resume: 'Weiter',
    restart: 'Neu starten',
    levelSelect: 'Levelauswahl',
    soundOn: 'Ton: an',
    soundOff: 'Ton: aus',
    hint: 'Escape oder P: weiter',
  },

  settings: {
    title: 'Einstellungen',
    open: 'Einstellungen',
    music: 'Musik',
    sfx: 'Effekte',
    sound: 'Ton',
    motion: 'Bewegung reduzieren',
    labels: 'Platzhalter-Etiketten',
    fullscreen: 'Vollbild',
    on: 'an',
    off: 'aus',
    reset: 'Fortschritt löschen',
    resetConfirm: 'Wirklich löschen?',
    resetDone: 'Gelöscht',
    reloadNote: 'Etiketten wirken nach dem Neuladen der Seite.',
    close: 'Fertig',
  },

  levelSelect: {
    title: 'Wähle deine Strecke',
    locked: 'Gesperrt',
    lockedHint: (n) => `Schaffe zuerst Level ${n}`,
    comingSoon: 'Folgt bald',
    best: 'Bestwert',
    level: (n) => `Level ${n}`,
    back: 'Zurück',
    help: 'Pfeiltasten und Enter oder antippen',
  },

  intro: {
    level: (n) => `Level ${n}`,
    newLabel: 'Neu',
    shoeLabel: 'Schuh des Levels',
    abilityLabel: 'Fähigkeit im Spiel',
  },

  complete: {
    title: 'Level geschafft',
    score: 'Punkte',
    feathers: 'Federn',
    elements: 'Cloud-Elemente',
    shoeLocked: 'Sammle alle drei Cloud-Elemente, um die Infokarte freizuschalten.',
    shoeUnlocked: 'Infokarte freigeschaltet',
    newBest: 'Neuer Bestwert',
    best: (n) => `Bestwert ${n}`,
    count: (a, b) => `${a} / ${b}`,
    ghostLead: 'Vorsprung',
    seconds: (s) => `${s} s`,
    oldShoesLabel: 'Alte Schuhe',
    next: 'Weiter',
    again: 'Nochmals',
    oldShoes: (n) => `Du hast ${n} alte Schuhe zurückgebracht. Aus alten Schuhen werden neue.`,
  },

  gameOver: {
    title: 'Ausser Puste',
    text: 'Keine Leben mehr. Kurz durchatmen und nochmals.',
    again: 'Nochmals',
    levelSelect: 'Levelauswahl',
  },

  ghostWon: {
    title: 'Knapp verpasst',
    text: 'Der Pace-Ghost war schneller. Neuer Anlauf?',
    again: 'Neu starten',
  },

  finale: {
    title: 'Du bist abgehoben',
    claim: 'Mit On hebst du ab.',
    total: 'Gesamtpunkte',
    codeLabel: 'Beispiel-Rabattcode (nur Platzhalter)',
    code: 'BEISPIEL-CODE',
    share: 'Ergebnis teilen',
    shareTitle: 'Cloud Runner',
    shareText: (score) => `Ich habe bei Cloud Runner ${score} Punkte erreicht.`,
    menu: 'Zum Titel',
  },

  debug: {
    invincibleOn: 'Unverwundbar',
    invincibleOff: 'Verwundbar',
    timing: (from, to, low, last) =>
      `Good  Perfect ${from} bis ${to} ms  Tiefpunkt ${low} ms` + (last === null ? '' : `  letzter Absprung: ${last} ms`),
  },

  assetTest: {
    title: 'Asset-Übersicht',
    status: (final, total) => `${final} von ${total} Assets sind eigene Dateien`,
    placeholder: 'Platzhalter',
    final: 'eigene Datei',
    wrongSize: 'falsche Masse',
    help: 'Mausrad oder Ziehen: scrollen   Klick auf Ton: abspielen   L: Etiketten ein/aus',
    labelsOn: 'Etiketten: ein',
    labelsOff: 'Etiketten: aus',
    groups: {
      nimbus: 'Spielfigur',
      cloud: 'Wolken und Hindernisse',
      items: 'Sammelobjekte und Strecke',
      bg: 'Hintergründe',
      menu: 'Menüs',
      hud: 'HUD und Partikel',
      music: 'Musik',
      sfx: 'Soundeffekte',
    },
  },
};

export default de;
