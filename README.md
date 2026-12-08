# Cloud Runner

2D-Runner im Browser für ein Studienprojekt der FH Graubünden (Modul Visualisieren V).
Fiktiver Auftrag: Die Laufmarke On möchte ihr Markenversprechen «Laufen wie auf Wolken»
spielbar machen. Botschaft: **«Mit On hebst du ab.»**

Die Spielfigur Nimbus läuft über Wolken. Jede Wolke federt bei der Landung ein
und gibt die Energie beim Absprung zurück. Wer im tiefsten Punkt abspringt, springt höher
(Perfect). Drei Level führen von den Dächern von Zürich über die Alpen bis über das Wolkenmeer.

> Fiktives Studienprojekt. Keine Verbindung zu On, keine Logos oder Markengrafiken von On.

---

## Inhalt

1. [Spielen](#spielen)
2. [Installation und Start](#installation-und-start)
3. [Build](#build)
4. [Veröffentlichen auf GitHub Pages](#veröffentlichen-auf-github-pages)
5. [In eine Webseite einbinden](#in-eine-webseite-einbinden)
6. [Eigene Grafiken und Töne einbinden](#eigene-grafiken-und-töne-einbinden)
7. [Werte anpassen](#werte-anpassen)
8. [Debug-Modus](#debug-modus)
9. [Projektstruktur](#projektstruktur)
10. [Tests](#tests)
11. [Hinweise](#hinweise)

---

## Spielen

| Aktion | Tastatur | Maus / Touch |
|---|---|---|
| Laufen | Pfeil links/rechts, A/D | Pfeil-Knöpfe unten links |
| Springen, halten = höher | Leertaste, Pfeil hoch, W (oder Klick) | Sprung-Knopf unten rechts |
| Flow-Modus | F | Flow-Knopf über dem Sprung-Knopf |
| Schuh wechseln | Q | Schuh-Symbol oben links antippen |
| Sprint-Dash (Cloudboom Strike) | Shift oder E | Dash-Knopf neben dem Sprung-Knopf |
| Sturzflug (in der Luft) | S, Pfeil runter | Knopf mit Pfeil nach unten, zwischen den Pfeil-Knöpfen |
| Pause | Escape, P | Pause-Symbol oben rechts |

- **Perfect:** Abspringen, wenn die Wolke ganz eingefedert ist. Der Ring um die Füsse zeigt den
  Moment (golden = jetzt). Perfect springt etwa 50 % höher als ein normaler Sprung.
- **Schuhe als Fähigkeiten:** Jeder Schuh verändert das Spiel. *Cloudmonster* (ab Start): Perfect-Sprünge
  höher, Perfect-Fenster grösser. *Cloudultra* (Schuhkarton in Level 2): Grip, Wind schiebt kaum,
  Sturmwolken halten länger. *Cloudboom Strike* (Schuhkarton in Level 3): Sprint-Dash, auch einmal in
  der Luft; manche Lücken in Level 3 gehen nur damit.
- **Flow:** Perfect, Good und Federn füllen die Flow-Leiste. Ist sie voll: 5 Sekunden schneller,
  doppelte Punkte, immun gegen Gewitterwolken.
- **Level 1 City Run:** Tutorial, bewegte Wolken und ein Lift. **Level 2 Trail Run:** Sturm-, Regen-
  und Gewitterwolken, Eiswolken, Blitzeinschläge, Windböen und Aufwind. **Level 3 Race Day:**
  Speed-Wolken, zerfallende Wolken, Dash-Lücken, Pace-Ghost, alte Schuhe. Danach folgt das Finale.
- **Hindernisse:** Roter Zielpunkt = gleich schlägt ein Blitz ein. Eis ist rutschig (Cloudultra hält).
  Rissige Wolken zerfallen kurz nach der Landung und kommen wieder. Blätter kündigen Windböen an.
- **Sturzflug:** In der Luft S oder Pfeil runter: Nimbus stösst steil nach unten, das Vorwärtstempo
  halbiert sich, Aufwind wirkt nicht. Gebraucht wird er bei Schwebe-Aufwind über einer Wolke: Wer nur
  springt, schwebt darüber hinweg. Level 1 führt ihn ohne Gefahr ein (Federn auf der unteren Wolke),
  in Level 2 und 3 hängen Gewitterwolken auf Schwebehöhe. Werte in `gameConfig.slam`, Schwebe-Aufwind
  in den Chunks als `[x, Breite, 'up', { hover: true, above }]`.
- Ein Durchgang durch alle Level dauert etwa 5 bis 8 Minuten.

---

## Installation und Start

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.19 (oder 22.12).

```bash
npm install
```

```bash
npm run dev
```

Danach die angezeigte Adresse öffnen, z. B. `http://localhost:5173`. Die Zeile «Network» zeigt eine
zweite Adresse: Damit lässt sich das Spiel im selben WLAN auf dem Smartphone testen.

---

## Build

```bash
npm run build
```

Erzeugt den Ordner `dist/` mit allen Dateien. Alle Pfade sind relativ: Der Ordner funktioniert in
jedem Unterordner einer Webseite und auf jedem statischen Webspace. Lokal testen:

```bash
npm run preview
```

Vor jedem Build werden die Platzhalter und das Manifest automatisch neu erzeugt.

---

## Veröffentlichen auf GitHub Pages

Das Projekt enthält einen fertigen Ablauf (`.github/workflows/deploy.yml`), der bei jedem Push
automatisch testet, baut und veröffentlicht.

1. Auf [github.com](https://github.com) ein neues Repository anlegen, z. B. `cloud-runner`.
2. Im Projektordner einmalig:

   ```bash
   git init
   ```

   ```bash
   git add .
   ```

   ```bash
   git commit -m "Cloud Runner"
   ```

   ```bash
   git branch -M main
   ```

   ```bash
   git remote add origin https://github.com/BENUTZERNAME/cloud-runner.git
   ```

   ```bash
   git push -u origin main
   ```

3. Im Repository unter **Settings > Pages** bei «Source» **GitHub Actions** wählen.
4. Unter **Actions** läuft der Ablauf durch (ca. 1 Minute). Danach ist das Spiel erreichbar unter
   `https://BENUTZERNAME.github.io/cloud-runner/`.

Jeder weitere Push auf `main` (z. B. mit neuen eigenen Grafiken) veröffentlicht automatisch neu.

**Ohne GitHub:** `npm run build` ausführen und den Inhalt von `dist/` auf einen beliebigen
Webspace hochladen.

---

## In eine Webseite einbinden

```html
<iframe
  src="https://BENUTZERNAME.github.io/cloud-runner/"
  width="1280" height="720"
  style="width: 100%; aspect-ratio: 16 / 9; border: 0;"
  allow="fullscreen; autoplay; web-share"
  title="Cloud Runner"></iframe>
```

`web-share` erlaubt auf dem Smartphone das Teilen des Ergebnisbilds aus dem Finale.

---

## Eigene Grafiken und Töne einbinden

Jede Grafik und jeder Ton ist zuerst ein Platzhalter. Eigene Dateien ersetzen ihn ohne Änderung
am Code.

1. In [`ASSETS.md`](ASSETS.md) den **Schlüssel** und die **Masse** nachschauen,
   z. B. `feather`, 64 × 64 px.
2. Die eigene Datei mit genau diesem Namen in **`public/assets/final/`** legen:
   `public/assets/final/feather.png`.
3. Läuft `npm run dev`, wird alles automatisch neu eingelesen und die Seite neu geladen.
   Sonst `npm run assets` ausführen.

Passen die Masse nicht, erscheint im Terminal eine Warnung, z. B.
`WARNUNG: feather.png ist 50 × 50 px, erwartet sind 64 × 64 px.` In `ASSETS.md` steht bei jedem
Asset «Platzhalter» oder «eigene Datei». Im Debug-Modus zeigt der Titelscreen, wie viele Assets
schon eigene Dateien sind. Die Asset-Übersicht (`?assets=1`) zeigt alle Assets in einem Raster.

### Dateiformate

| Art | Formate | Hinweis |
|---|---|---|
| Grafiken | `.png`, `.webp`, `.jpg`, `.svg` | PNG oder WebP für Transparenz (Fotos von Knete, Watte, Karton freistellen) |
| Töne | `.mp3`, `.ogg`, `.wav` | MP3 läuft in allen Browsern. Mehrere Formate gleichzeitig sind möglich |

**Pixel-Art:** Das Spiel ist in Pixel-Art gehalten und wird ohne Glättung skaliert. Am besten auf
halber Grösse zeichnen (z. B. 128 × 64 für eine Wolke von 256 × 128) und am Schluss ohne Glättung
(«Nächster Nachbar») auf die doppelte Grösse bringen. So entstehen saubere 2 × 2 Pixel wie bei
den Platzhaltern. Farbpalette: dunkles Nachtviolett, Neon-Cyan und -Pink, Akzent Lime.

**Musik und Soundeffekte:** Die mitgelieferten Töne sind eigene Kompositionen im Cyberpunk-Stil
(Synthwave, in Level 3 Darksynth) und werden von `scripts/lib/wavSynth.mjs` berechnet: Synthesizer
mit Filter, Sidechain-Pumpen, Echo und Hall, nahtlos loopbar. Pro Stück stehen Tempo, Akkorde,
Bass, Arpeggio, Schlagzeug und Melodie in `TRACKS`, die Effekte in `SFX`. Nach einer Änderung neu
berechnen mit `npm run assets` (nur wenn sich das Skript geändert hat). Eigene Dateien in
`public/assets/final/` ersetzen sie wie bei den Grafiken.

### Worauf es bei einzelnen Assets ankommt

| Asset | Was wichtig ist |
|---|---|
| `nimbus_run` | Spritesheet: 4 Bilder à 144 × 128 nebeneinander (576 × 128). Füsse in jedem Bild auf **126 px** von oben, Kopfmitte auf **79 px** von links |
| `nimbus_jump` | 2 Bilder nebeneinander: Absprung, Steigen |
| `nimbus_fall`, `_land`, `_hurt` | Einzelbilder 144 × 128, gleiche Ausrichtung |
| `cloud_*_s/m/l` | 256 / 512 / 768 × 128. Die begehbare Oberkante liegt etwa **26 px** unter dem oberen Bildrand |
| `thunder` | 4 Bilder à 256 × 192: ruhig, Blitz beginnt, grosser Blitz, Nachleuchten |
| `bg_lN_sky` | 1280 × 720, Himmel, steht still |
| `bg_lN_far/mid/near` | 2560 × 720, **links und rechts nahtlos aneinander passend**, transparent. Inhalt eher in der unteren Hälfte: die Ebenen sinken ab, wenn Nimbus steigt |
| `bolt_strike` | 96 × 192, Blitz, **oben und unten nahtlos** (wird senkrecht wiederholt) |
| `bolt_marker` | 128 × 64, Warnung vor dem Einschlag, Unterkante liegt auf der Wolke |
| `icon_shoe_*`, `pickup_shoe` | 64 × 64, Schuh-Symbole im HUD und der Schuhkarton |
| `music_*` | nahtlos loopbar (Ende passt an den Anfang) |
| `shoe_l1` bis `shoe_l3` | 600 × 400, Schuh für die Infokarte. Keine Logos |

### Spielfigur aus einer Zeichnung aufbereiten

Die gezeichnete Figur liegt in `assets-src/charakter/` (Einzelpose auf blauem Hintergrund).
Das Hilfsskript `tools/prepare_character.py` erkennt das Pixelraster, macht die Pixel wieder scharf
und entfernt den Hintergrund. Dann zerlegt es die Pose in Körper und zwei Schuhe, zeichnet die
Beine neu und setzt daraus einen Laufzyklus mit 8 Bildern zusammen (Fussbahn `STRIDE`, Wippen
`BOB` im Skript). Es erzeugt alle `nimbus_*.png` plus die passenden `nimbus_*_shoes.png`
(nur die Schuhe) in `public/assets/final/`. Das Spiel legt die Schuh-Ebene über die Figur und
färbt sie je nach getragenem Schuh ein (`shoes.<schuh>.tint` in `gameConfig.js`). Es braucht Python 3 mit Pillow und numpy:

```bash
python3 tools/prepare_character.py
```

Die Figur wird im Spiel ohne Glättung skaliert (`player.pixelArt` in `gameConfig.js`).

Die Platzhalter tragen unten rechts ihren Schlüssel als Etikett. Im Spiel sind die Etiketten aus,
im Debug-Modus und in der Asset-Übersicht an (in den Einstellungen umschaltbar).

---

## Werte anpassen

Alle Werte für das Spielgefühl stehen in [`src/config/gameConfig.js`](src/config/gameConfig.js),
mit kurzen Kommentaren. Die wichtigsten Bereiche:

| Bereich | Inhalt |
|---|---|
| `physics`, `player` | Schwerkraft, Sprungkraft, Halten, Coyote Time, Jump Buffer |
| `timing` | Tiefpunkt, Perfect- und Good-Fenster, Multiplikatoren |
| `cloud` | Einfedern, Wippen, Sturm-, Regen- und Speed-Wolken |
| `flow`, `score`, `stars` | Flow-Leiste, Punkte, Sterngrenzen pro Level |
| `levels`, `ghost` | Tempo pro Level, Zielzeit des Pace-Ghosts |
| `wind`, `hazard` | Windstärke, Gewitterwolken |
| `ring`, `fx`, `audio` | Timing-Ring, Effekte, Lautstärken |

Die Level bestehen aus handgebauten Abschnitten in [`src/levels/chunks.js`](src/levels/chunks.js).
Die Reihenfolge, Checkpoints und das Ziel stehen in `src/levels/level1.js` bis `level3.js`.
Federbögen über den Lücken und die Position der Cloud-Elemente werden aus der Sprungphysik
berechnet. Nach Änderungen an Leveln mit `npm test` prüfen, ob alles erreichbar bleibt.

Alle Texte stehen in [`src/i18n/de.js`](src/i18n/de.js).

---

## Debug-Modus

Adresse mit `?debug=1` öffnen, z. B. `http://localhost:5173/?debug=1`.

- Kollisionsboxen, Wolkenoberkanten, unterer Weltrand, Windzonen und FPS werden angezeigt.
- Alle Level sind freigeschaltet, der Titelscreen zeigt den Asset-Status.

| Taste | Wirkung |
|---|---|
| 1, 2, 3 | Level direkt starten |
| N | zum nächsten Checkpoint |
| I | unverwundbar ein/aus |
| T | Timing-Fenster als farbige Balken |

Weitere Adress-Zusätze: `?debug=1&level=2` startet direkt Level 2, `?debug=1&finale=1` das
Finale, `?assets=1` die Asset-Übersicht, `?labels=0` bzw. `?labels=1` blendet die Etiketten
aus oder ein.

---

## Projektstruktur

```
index.html                  Seite, Hinweis «Bitte Gerät drehen»
vite.config.js              Build mit relativen Pfaden, Asset-Watcher
scripts/build-assets.mjs    Platzhalter, Manifest, ASSETS.md, Prüfung der Masse
scripts/lib/                SVG-Platzhalter, Ton-Synthese, Lesen von Bildmassen
public/assets/final/        hier kommen die eigenen Dateien hin
src/config/                 gameConfig.js (alle Werte), assetSpec.js (alle Assets)
src/i18n/de.js              alle Texte
src/scenes/                 Boot, Preload, Title, LevelSelect, LevelIntro, Game, HUD, Pause,
                            Settings, LevelComplete, GameOver, Finale, AssetTest
src/objects/                Player, Cloud, Hazard, Collectible, Checkpoint, Finish, PaceGhost
src/systems/                Timing, Flow, Score, Audio, Save, Wind, Sprungphysik, ...
src/levels/                 chunks.js, level1.js bis level3.js, buildLevel.js
src/ui/                     HUD, Button, TouchControls, Tutorial, Ergebnisbild, ...
tests/                      Vitest
```

---

## Tests

```bash
npm test
```

Geprüft werden unter anderem: Timing-Auswertung (Perfect, Good, Normal), Punkte, Sterne, Flow,
Speicher (auch ohne `localStorage`), Bildmassen, und für alle drei Level: Jede Wolke ist ohne
Perfect erreichbar, ohne eine Gewitterwolke zu berühren, Cloud-Elemente nur mit Perfect,
beschleunigte Sprünge von Speed-Wolken landen sicher.

---

## Hinweise

- **Speicher:** Highscores, freigeschaltete Level und Einstellungen liegen im `localStorage`
  des Browsers. In den Einstellungen gibt es «Fortschritt löschen».
- **Leistung:** Die grossen Hintergrund-Ebenen werden erst vor dem jeweiligen Level geladen,
  damit das Spiel auf dem Smartphone wenig Grafikspeicher braucht.
- **iCloud Drive:** Liegt der Projektordner in iCloud, `node_modules` von der Synchronisation
  ausschliessen (nach jedem Neuinstallieren):

  ```bash
  xattr -w 'com.apple.fileprovider.ignore#P' 1 node_modules
  ```

- **Verwendete Software:** [Phaser 3](https://phaser.io) (MIT-Lizenz), [Vite](https://vite.dev),
  [Vitest](https://vitest.dev). Alle Platzhalter-Grafiken und -Töne werden vom Projekt selbst
  erzeugt.
