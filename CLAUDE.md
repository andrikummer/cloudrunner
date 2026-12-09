# Cloud Runner: Projektregeln

Browser-Game für ein Studienprojekt (FH Graubünden, Visualisieren V). 2D-Runner über den Wolken,
fiktiver Auftrag der Laufmarke On. Vollständiger Auftrag: `Claude-Code-Prompt_Cloud-Runner.md`.

## Stack
- Vite + Phaser 3 (3.90) + JavaScript (ES Modules). Kein TypeScript, kein UI-Framework.
- Phaser Arcade Physics. 1280 × 720, `Phaser.Scale.FIT`, zentriert, Querformat.
- Tests mit Vitest für reine Logik ohne Phaser (`tests/`).
- Keine zusätzlichen Abhängigkeiten ausser Phaser, Vite und Vitest ohne Rückfrage.

## Befehle
- `npm run dev`: Assets bauen, Dev-Server starten (`?debug=1` für Debug-Modus)
- `npm run build`: Assets bauen, statischer Build nach `dist/` (relative Pfade)
- `npm run assets`: nur Platzhalter, `manifest.json` und `ASSETS.md` neu erzeugen
- `npm test`: Vitest

## Texte
- Alle Spieltexte auf Deutsch in `src/i18n/de.js`, nie direkt im Szenen-Code.
- Schweizer Rechtschreibung: immer «ss», nie «ß».
- Keine langen Gedankenstriche (—).
- Genderneutral formulieren (z. B. «Spielende», sonst Doppelpunkt: «Läufer:innen»).
- Keine Emojis.

## Code
- Alle Zahlenwerte für Spielgefühl und Level in `src/config/gameConfig.js` bzw. `src/levels/`.
  Keine Zahlen für Physik, Timing, Punkte oder Level im Szenen-Code verstecken.
- Kleine, gut lesbare Dateien. Kurze Kommentare auf Deutsch, wo eine Entscheidung nicht offensichtlich ist.
- `localStorage` nur über `SaveManager`, jeder Zugriff in `try/catch`.
- Objekte poolen, Level-Teile nur im Kamerabereich aktiv halten (Ziel: 60 fps auf dem Smartphone).
- Spiellogik läuft mit der eigenen Spielzeit `GameScene.now` (skalierbar für Zeitlupe). Phaser-Tweens
  laufen dagegen mit Echtzeit: bei Zeitlupe auch `this.tweens.timeScale` anpassen.
- Bewegung von Nimbus wird in `Player.step` selbst gerechnet (einseitige, federnde Wolken).
  Der Arcade-Body folgt dem Sprite (`moves = false`) und dient für Überlappungen und Debug.

## Assets
- Jedes Asset steht in `src/config/assetSpec.js` (Schlüssel, Typ, Masse, Frames).
- `scripts/build-assets.mjs` erzeugt Platzhalter in `public/assets/placeholder/`, nimmt eigene Dateien
  aus `public/assets/final/` (gleicher Schlüssel als Dateiname), prüft Masse und schreibt
  `public/assets/manifest.json` und `ASSETS.md`. Diese drei nie von Hand bearbeiten.
- Neue Assets: in `assetSpec.js` eintragen und in `scripts/lib/pixelPlaceholders.mjs` bzw.
  `scripts/lib/wavSynth.mjs` einen Platzhalter ergänzen.
- Die Szene Preload lädt alles aus dem Manifest, ausser den Parallax-Ebenen `bg_lN_far/mid/near`:
  diese lädt `systems/AssetLoader.js` erst vor dem Level (LevelIntro, Game) und gibt die der anderen
  Level frei (spart rund die Hälfte des Grafikspeichers). Im Spiel nur über den Schlüssel auf Assets zugreifen.
- Keine Grafiken oder Logos von On oder anderen Marken. Keine Bilder aus dem Internet.
  Der Name «On» darf als Text vorkommen.
- Musik: vier Stücke von Artlist (Lizenz über Artlist), Originale in `assets-src/music/` (nicht in Git),
  fürs Web als `public/assets/final/music_*.m4a`. `music_lN` lädt erst vor dem Level (`AssetLoader`). Keine
  eigene Musik mehr berechnen. Schuhgrafiken: echte Modelle von On nachgezeichnet in `scripts/lib/onShoes.mjs`.

## Meilensteine
Erste Version (Meilensteine 1 bis 8 aus dem Auftrag) ist fertig (Version 1.0.0).

## Überarbeitung (nach Feedback, der Reihe nach, nach jedem Schritt anhalten)
Entscheidungen: volle Steuerung statt Auto-Run, volle Pixel-Art (wie Referenz NeonCourier:
dunkler Himmel, Neon-Akzente, Akzentfarbe Lime wie das Stirnband), Kernidee «Schuhe als
Fähigkeiten», neue Hindernisse: Blitzeinschläge, Schnee/Eis (rutschig), bewegte und zerfallende
Wolken, Windböen statt Dauerwind.
- [x] R1 Steuerung: links/rechts + Sprung, Anlauf/Bremsen, Kamera mit Vorausblick, Touch-Knöpfe.
      Neue Spielfigur (Pixel-Art, Frames 144 × 128) aus `assets-src/charakter/` über `tools/prepare_character.py`.
- [x] R2 Pixel-Art-Look: Platzhalter als Pixel-PNG (`scripts/lib/pixel.mjs`, `pixelPlaceholders.mjs`),
      halbe Auflösung ×2, Palette Nachtviolett/Neon/Lime, kantige UI, `pixelArt: true`
- [x] R3 Schuhe als Fähigkeiten (`gameConfig.shoes`): Cloudmonster (stärkere Perfect-Sprünge,
      grösseres Fenster), Cloudultra (Grip: weniger Wind, Sturmwolken länger), Cloudboom Strike
      (Sprint-Dash). Q wechselt, Shift/E dasht. Schuhkartons in Level 2 und 3 (`shoePickup`),
      Dash-Lücken in Level 3 (Test prüft: nur mit Dash schaffbar).
- [x] R4 Neue Hindernisse: Blitzeinschläge (`BoltField`, fester Takt, Warnung), Eiswolken (rutschig,
      Cloudultra hält), zerfallende Wolken (kommen wieder), bewegte Wolken (x/y, tragen Nimbus mit),
      Seitenwind in Böen, Aufwind trägt bis `zone.top` (max. `wind.maxRise`). Neue Chunks in allen Leveln.
      Achtung Phaser: `w` ist Teil der Position (setPosition setzt w = 0), nie als eigene Eigenschaft nutzen.
      Blitze wirken nur im Band `top` bis `y` (`buildLevel.js`, `bolt.reach`, `bolt.underCloud`). Eis ohne
      Cloudultra: `Player.slipping()`, Werte `cloud.ice` (rutscht immer, schwacher Sprung ohne Perfect).
      Test prüft: von keiner Eiswolke ohne Grip weiter.
      Federwolke (`spring`): nur mit Cloudmonster Mega-Sprung (`cloud.spring`), sonst weich. Abschnitte
      `l2_spring`, `l2_ice_spring`, `l3_spring`. Test prüft: ohne Cloudmonster nicht weiter (auch Flow, Dash).
- [x] R5 Balancing und Feinschliff: Blitz als Grafiken (`bolt_strike`, `bolt_marker`), Sterngrenzen aus
      Level-Bausteinen abgeleitet, Ghost 100 s, Touch-Layout (Hinweise oben auf Touch), ca. 0,5 ms pro Frame
- [x] Sturzflug (S, Pfeil runter, Touch-Knopf): `gameConfig.slam`, `Player.slam`, `slamStep`/`SLAM_OPTIONS`
      in JumpPhysics. Hindernis Schwebe-Aufwind (`hover`, fängt jeden Fall ab): Chunks l1_slam, l2_slam_storm,
      l3_slam_double. Test prüft mindestens 200 ms Spielraum.

- [x] Turm statt Strecke (Dezember 2026): Level führen im Zickzack nach oben. Level-Dateien listen Abschnitte
      aus `src/levels/flights.js` (Format dort beschrieben), `buildLevel.js` setzt sie zusammen. Richtung wechselt
      pro Abschnitt. Fortschritt, Meter, Checkpoints, Ziel, Schuhkarton und Hinweise nach Höhe (`heightProgress`,
      Stehen auf der Wolke). `easiestJumpDir` rechnet Sprünge in beide Richtungen (gespiegelt), auch aus dem Stand.
      Windzonen haben ein Höhenband (`yTop`, `yBottom`), Aufwind hat Vorrang (`findZone`). Pace-Ghost folgt
      `level.track` (`ghostAt`). Dash in der Luft schräg nach oben (`shoes.boom.airDashRise`).
- [x] Zerfall von unten: `systems/CollapseFront.js` (Darstellung) und `systems/collapseLogic.js` (Logik, Test
      `tests/collapse.test.js`), Werte in `gameConfig.collapse`. Front steigt mit `speed` px/s, höchstens `maxGap`
      unter der Wolke, auf der Nimbus zuletzt stand. HUD: rote Ränder unten, zerfallener Teil im Fortschrittsbalken.
- [x] Flow mit Super-Federung: im Flow zählt jeder Absprung als Perfect × `flow.jumpFactor` (`Player.superJump`).

- [x] Prolog vor Level 1: `scenes/StoryScene.js`, Werte `gameConfig.story`, Texte `de.story`. Nur beim ersten
      Start von Level 1 (`SaveManager.storySeen`), Knopf «Story» auf dem Titel, `?debug=1&story=1`.
      Methoden der Bilder heissen `shotCity` usw.: nie gleich wie Eigenschaften der Szene (z. B. `this.drone`).
      Bild 5 nutzt `CollapseFront` direkt (Front von unten, `front.y`). Ändert sich der Zerfall, Bild 5 mitprüfen.

## Prozess-Protokoll
- `PROZESS.md` nach **jeder Arbeitssitzung** weiterführen: neue Sitzung unten anhängen (Datum,
  Anweisungen, Umsetzung, Probleme und Lösungen, Abweichungen vom Auftrag, wer was gemacht hat)
  und die offenen Punkte am Schluss nachführen.
- Deutsch, Schweizer Rechtschreibung mit «ss», keine langen Gedankenstriche.

## Hinweis iCloud
Der Projektordner liegt in iCloud Drive. `node_modules` ist per Attribut
`com.apple.fileprovider.ignore#P` von der Synchronisation ausgeschlossen. Nach einem
Neuinstallieren (`rm -rf node_modules && npm install`) erneut setzen:
`xattr -w 'com.apple.fileprovider.ignore#P' 1 node_modules`
