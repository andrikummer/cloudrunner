# Auftrag an Claude Code: Browser-Game «Cloud Runner»

Du baust ein vollständiges Browser-Game für ein Studienprojekt (FH Graubünden, Modul Visualisieren V). Lies diesen Auftrag ganz, bevor du beginnst. Arbeite die Meilensteine in Kapitel 12 der Reihe nach ab und halte nach jedem Meilenstein an, damit ich testen kann.

---

## 1. Kontext

- **Auftrag (fiktiv):** Die Schweizer Laufmarke On möchte mit einem Online-Game ihr Markenimage aufpolieren und sich «cooler» positionieren. Das Game würde auf der Webseite von On eingebettet.
- **Botschaft:** «Mit On hebst du ab.» Das Markenversprechen «Laufen wie auf Wolken» wird wörtlich genommen und spielbar gemacht.
- **Zielgruppe:** 16- bis 28-Jährige, urban, sneaker-affin, spielen kurz auf dem Smartphone oder am Laptop.
- **Spielidee:** Ein 2D-Runner. Die Spielfigur «Nimbus» läuft automatisch über Wolken. Jede Wolke federt bei der Landung ein und gibt die Energie beim Absprung zurück, wie eine Laufschuhsohle. Wer im tiefsten Punkt abspringt, springt höher (Perfect-Sprung). Über drei Level steigt Nimbus immer höher: Stadt, Berge, über den Wolken.
- **Wichtig für die Bewertung:** Alle finalen Grafiken stellt der Student selbst her (Fotos, Knete, Watte, Karton, Zeichnungen). Du erstellst **nur Platzhalter-Grafiken**, die später 1:1 durch eigene Dateien ersetzt werden. Das Asset-System (Kapitel 5) ist deshalb zentral.
- **Keine Logos oder Markengrafiken von On** verwenden. Der Name «On» darf als Text vorkommen.

## 2. Technik

- **Stack:** Vite + Phaser 3 (aktuelle 3.x-Version) + JavaScript (ES Modules). Kein TypeScript, kein Framework für UI.
- **Physik:** Phaser Arcade Physics.
- **Auflösung:** 1280 × 720 px, `Phaser.Scale.FIT`, zentriert. Querformat. Im Hochformat auf dem Smartphone erscheint ein Hinweis «Bitte Gerät drehen».
- **Ziel:** 60 fps auf einem mittelguten Smartphone. Objekte poolen, Level-Teile nur im Kamerabereich aktiv halten.
- **Build:** `npm run build` erzeugt einen statischen Ordner `dist/` mit relativen Pfaden (`base: './'`), damit das Spiel in einem Unterordner einer Webseite oder auf GitHub Pages läuft.
- **Speicher:** Highscores, freigeschaltete Level und Einstellungen in `localStorage`. Jeder Zugriff in `try/catch`, das Spiel muss auch ohne Speicher laufen.
- **Tests:** Vitest für die Logik ohne Phaser (Timing-Auswertung, Punkte, Sterne).

### Projektstruktur

```
cloud-runner/
  CLAUDE.md                 Projektregeln (von dir anzulegen, siehe Kapitel 11)
  README.md                 Start, Build, Deployment, Assets tauschen
  ASSETS.md                 Liste aller Assets mit Massen (automatisch erzeugt)
  index.html
  vite.config.js
  scripts/
    build-assets.mjs        Platzhalter erzeugen + Manifest bauen + Masse prüfen
  public/assets/
    placeholder/            von dir erzeugte Platzhalter (SVG bzw. WAV)
    final/                  hier legt der Student seine eigenen Dateien ab
    manifest.json           automatisch erzeugt
  src/
    main.js
    config/gameConfig.js    ALLE einstellbaren Werte (Physik, Timing, Punkte, Level)
    config/assetSpec.js     Liste aller Assets (Schlüssel, Typ, Masse, Frames)
    i18n/de.js              alle Texte des Spiels
    scenes/                 Boot, Preload, Title, LevelSelect, LevelIntro, Game, Pause, LevelComplete, GameOver, Finale
    objects/                Player, Cloud, Hazard, Collectible, Checkpoint, Finish, PaceGhost
    systems/                TimingSystem, FlowSystem, ScoreSystem, AudioManager, SaveManager, WindSystem
    levels/                 chunks.js, level1.js, level2.js, level3.js
    ui/                     HUD, Button, InfoCard, TouchControls
  tests/
```

## 3. Spielmechanik

Alle Zahlen gehören in `gameConfig.js`, damit ich sie ohne Code-Suche anpassen kann. Die Werte sind Startwerte, stimme sie so ab, dass sich das Spiel gut anfühlt.

### 3.1 Laufen und Springen
- Nimbus läuft automatisch nach rechts. Die Kamera folgt horizontal, Nimbus steht bei ca. 30 % der Bildschirmbreite. Vertikal folgt die Kamera weich mit Totzone.
- Schwerkraft ca. 2000 px/s². Sprunggeschwindigkeit ca. −820 px/s.
- **Gedrückt halten = höher springen:** Solange die Taste gehalten wird (max. 0,25 s), wirkt reduzierte Schwerkraft. Früh loslassen = kurzer Sprung.
- **Coyote Time:** 80 ms nach Verlassen einer Wolke ist ein Sprung noch möglich.
- **Jump Buffer:** Ein Tastendruck bis 100 ms vor der Landung wird bei der Landung ausgeführt.
- Kein Doppelsprung.

### 3.2 Kernmechanik: Einfedern und Rückfedern
- Bei jeder Landung auf einer Wolke federt die Wolke ein: `scaleY` von 1,0 auf 0,8 in 120 ms (Tiefpunkt), danach zurück auf 1,0 in 180 ms mit leichtem Überschwingen. Nimbus sinkt sichtbar mit der Wolke ein.
- Der Absprung wird relativ zum Tiefpunkt (120 ms nach der Landung) bewertet:

| Stufe | Zeitfenster | Wirkung |
|---|---|---|
| Perfect | ±70 ms um den Tiefpunkt | Sprunggeschwindigkeit ×1,22 (≈ 150 % Höhe), +100 Punkte, +20 % Flow, Lichtring und Partikel, Ton «perfect», Text «Perfect» |
| Good | übrige Zeit bis 300 ms nach Landung | ×1,07 (≈ 115 % Höhe), +50 Punkte, +8 % Flow, Text «Good» |
| Normal | später, im normalen Laufen | ×1,0, keine Bonuspunkte |

- **Timing-Anzeige:** Bei der Landung erscheint ein Ring um die Füsse, der sich zusammenzieht und im Tiefpunkt genau die Füsse umschliesst. Zusätzlich ein kurzer, ansteigender Ton. In Level 1 ist der Ring gross und deutlich, in Level 3 dezenter.
- Die Auswertung kommt in `TimingSystem.js` als reine Funktion `evaluateJump(msSinceLanding, config)` und wird mit Vitest getestet.

### 3.3 Flow-Leiste
- Steht für das «Runner's High». Füllt sich durch Perfect (+20 %), Good (+8 %) und Federn (+2 %).
- Ist sie voll, pulsiert sie. Mit Taste F oder dem Flow-Knopf (Smartphone) startet der **Flow-Modus**: 5 s lang Tempo ×1,3, doppelte Punkte, immun gegen Gewitterwolken, Nimbus leuchtet, Farbe und Musik werden intensiver. Ein Sturz in eine Lücke kostet trotzdem ein Leben.

### 3.4 Leben, Checkpoints, Verlust
- 3 Leben pro Level, im HUD als Herzen.
- Ein Leben geht verloren bei: Sturz unter den unteren Weltrand, Berührung einer Gewitterwolke (ausser im Flow-Modus).
- Danach Neustart am letzten Checkpoint (Verpflegungsposten) mit 1,5 s Unverwundbarkeit (Blinken). Zerfallene Sturmwolken nach dem Checkpoint werden zurückgesetzt.
- Ohne Leben: Szene GameOver mit «Nochmals» und «Levelauswahl».

### 3.5 Wolkentypen

| Typ | Ab Level | Verhalten | Darstellung |
|---|---|---|---|
| Normal | 1 | federt wie beschrieben | weiss, weich |
| Sturm | 2 | löst sich 1000 ms nach der ersten Landung auf (flackert ab 600 ms), taucht beim Checkpoint-Reset wieder auf | grau, ausgefranst |
| Regen | 2 | nur 80 % Rückfederung, Perfect-Fenster ±50 ms, Regentropfen-Partikel | blaugrau |
| Speed | 3 | bei Perfect-Absprung 1,5 s lang +40 % Tempo, Speedlines | weiss mit Akzentstreifen |
| Gewitter | 2 | Hindernis, schwebt, keine Plattform, Berührung kostet ein Leben, Blitz-Animation | dunkel |

Wolken gibt es in drei Grössen: S (256 px), M (512 px), L (768 px) Breite, jeweils 128 px hoch. Kollisionsfläche: nur die obere Kante, Durchspringen von unten erlaubt (one-way platform).

### 3.6 Wind (Level 2)
- Windzonen schieben Nimbus horizontal (−/+) oder vertikal (Aufwind). Eine Windzone wird 1 s vorher durch fliegende Blätter angekündigt. Stärke in `gameConfig.js`.

### 3.7 Sammelobjekte
- **Federn:** in Bögen über den Wolken verteilt, +10 Punkte, +2 % Flow.
- **Cloud-Elemente:** 3 pro Level, versteckt an Stellen, die nur mit einem Perfect-Sprung erreichbar sind. +250 Punkte. Schalten auf dem Screen «Level geschafft» eine Infokarte zum Schuh des Levels frei.
- **Alte Schuhe (nur Level 3):** +50 Punkte, Zähler im HUD. Am Ziel: «Du hast X alte Schuhe zurückgebracht», Bezug zum Kreislauf-Programm von On.

### 3.8 Pace-Ghost (Level 3)
- Halbtransparente Kopie von Nimbus, läuft mit konstanter Geschwindigkeit die Zielzeit (aus `gameConfig.js`).
- Fortschrittsbalken oben zeigt beide Positionen.
- Erreicht der Ghost das Ziel zuerst: Screen «Knapp verpasst» mit Neustart. Erreicht Nimbus das Ziel zuerst: Level geschafft, Bonus pro Sekunde Vorsprung.

### 3.9 Punkte und Sterne

| Quelle | Punkte |
|---|---|
| Distanz | 1 pro Meter |
| Feder | 10 |
| Good / Perfect | 50 / 100 |
| Cloud-Element | 250 |
| Alter Schuh | 50 |
| Übrige Leben am Ziel | 500 pro Leben |
| Vorsprung auf Ghost (L3) | 20 pro Sekunde |

Im Flow-Modus zählen alle Punkte doppelt. Sterne pro Level: 1 Stern = geschafft, 2 und 3 Sterne ab Punktgrenzen in `gameConfig.js`. Für 3 Sterne zusätzlich alle 3 Cloud-Elemente.

## 4. Level-Design

Die Level werden aus handgebauten **Chunks** zusammengesetzt (`levels/chunks.js`). Ein Chunk ist ein kurzer Abschnitt (ca. 1200 bis 2500 px) mit Wolken, Hindernissen, Sammelobjekten und optional Windzonen, alle Koordinaten relativ zum Chunk-Anfang. Jede Level-Datei ist eine geordnete Liste von Chunks plus Checkpoints und Ziel. Keine Zufallsgenerierung: Jeder Lauf ist gleich, damit Highscores vergleichbar sind. Der Massstab ist 14 px = 1 m.

| | Level 1: City Run | Level 2: Trail Run | Level 3: Race Day |
|---|---|---|---|
| Ort und Höhe | über den Dächern von Zürich | entlang der Alpengipfel | über dem Wolkenmeer |
| Tageszeit, Farben | Abenddämmerung: Dunkelblau, Lichter der Stadt in Warmgelb | Morgenrot: Rosa, Orange, kühles Blau in den Schatten | Sonnenaufgang: gleissendes Weiss, Hellblau, Goldgelb |
| Schuh (Infokarte) | Cloudmonster, Strasse, maximale Dämpfung | Cloudultra, Trail, lange Distanzen | Cloudboom Strike, Wettkampf, Speedboard |
| Tempo | 320 px/s | 380 px/s, wechselnd | 460 px/s, steigt bis 520 px/s |
| Länge | ca. 2000 m (ca. 1,5 min) | ca. 2500 m (ca. 2 min) | ca. 3000 m (ca. 2 min) |
| Neue Elemente | Springen, Perfect-Timing, Flow | Sturm-, Regen-, Gewitterwolken, Wind, grössere Höhenunterschiede | Speed-Wolken, Pace-Ghost, alte Schuhe |
| Checkpoints | 2 | 3 | 3 |
| Schwierigkeit | tief, Tutorial | mittel | hoch |

**Level 1 enthält ein Tutorial** mit drei eingeblendeten Hinweisen an festen Stellen: (1) «Tippe oder drücke Leertaste zum Springen. Halten = höher.» (2) «Spring ab, wenn die Wolke ganz eingefedert ist: Perfect!», dabei läuft das Spiel beim ersten Mal kurz in Zeitlupe. (3) «Flow-Leiste voll? Drücke F.» Die Hinweise verschwinden nach erfolgreicher Ausführung.

**Ziel jedes Levels:** ein Zielbogen. Level 3 endet mit dem Sonnenaufgang über dem Wolkenmeer und leitet in die Szene Finale über.

## 5. Asset-System (zentral)

Der Student ersetzt später jede Grafik durch eine eigene Datei. Das muss ohne Code-Änderung gehen.

### 5.1 Ablauf
1. `src/config/assetSpec.js` listet jedes Asset: Schlüssel, Typ (`image`, `spritesheet`, `audio`), Breite, Höhe, Frame-Grösse, Frame-Anzahl, Beschreibung.
2. `scripts/build-assets.mjs` (läuft automatisch vor `dev` und `build`):
   - erzeugt für jedes Asset einen Platzhalter in `public/assets/placeholder/` (Grafiken als SVG in exakt den Zielmassen, Spritesheets mit korrekter Frame-Anordnung, Töne als kurze WAV-Dateien, synthetisch erzeugt),
   - prüft, ob in `public/assets/final/` eine eigene Datei mit gleichem Schlüssel liegt (`.png`, `.jpg`, `.webp`, `.svg` bzw. `.mp3`, `.ogg`, `.wav`), und nimmt dann diese,
   - prüft bei PNG und JPG die Masse (Header lesen, ohne zusätzliche Abhängigkeit) und gibt eine deutliche Warnung aus, wenn sie nicht passen,
   - schreibt `public/assets/manifest.json` und `ASSETS.md` (Tabelle: Schlüssel, Dateiname, Masse, Frames, Status «Platzhalter» oder «eigene Datei»).
3. Die Szene Preload lädt alles aus `manifest.json`.
4. Im Debug-Modus zeigt der Titelscreen, wie viele Assets schon eigene Dateien sind.

### 5.2 Gestaltung der Platzhalter
Die Platzhalter sollen das geplante Spiel bereits ansprechend zeigen, damit es testbar und präsentierbar ist: flache Vektorgrafik, weiche Formen, Farben gemäss Kapitel 4. Wolken aus überlappenden Kreisen mit leichtem Schatten. Nimbus als einfache, runde Figur ohne Geschlechtsmerkmale mit Schuhen in der Akzentfarbe **#FF5A1F**. Jeder Platzhalter trägt klein unten rechts seinen Schlüssel als Text, damit klar ist, welche Datei ersetzt werden muss (im Spiel per Einstellung `showPlaceholderLabels` ausblendbar).

### 5.3 Asset-Liste (Startversion, ergänzen falls nötig)

| Schlüssel | Typ | Masse | Beschreibung |
|---|---|---|---|
| nimbus_run | Spritesheet | 8 Frames à 128 × 128 (1024 × 128) | Laufzyklus |
| nimbus_jump | Spritesheet | 2 Frames à 128 × 128 | Absprung, Steigen |
| nimbus_fall | Bild | 128 × 128 | Fallen |
| nimbus_land | Bild | 128 × 128 | Landung, gestaucht |
| nimbus_hurt | Bild | 128 × 128 | Treffer |
| cloud_normal_s / _m / _l | Bild | 256 / 512 / 768 × 128 | Normale Wolke |
| cloud_storm_s / _m / _l | Bild | wie oben | Sturmwolke |
| cloud_rain_s / _m / _l | Bild | wie oben | Regenwolke |
| cloud_speed_s / _m / _l | Bild | wie oben | Speed-Wolke |
| thunder | Spritesheet | 4 Frames à 256 × 192 | Gewitterwolke mit Blitz |
| feather | Bild | 64 × 64 | Feder |
| cloud_element | Bild | 64 × 64 | verstecktes Sammelobjekt |
| old_shoe | Bild | 64 × 64 | alter Schuh |
| checkpoint | Bild | 96 × 160 | Verpflegungsposten |
| finish | Bild | 256 × 400 | Zielbogen |
| bg_l1_sky, bg_l2_sky, bg_l3_sky | Bild | 1280 × 720 | Himmel, statisch |
| bg_lN_far | Bild | 2560 × 720, horizontal kachelbar, transparent | ferne Ebene, Parallaxe 0,1 |
| bg_lN_mid | Bild | 2560 × 720, kachelbar, transparent | mittlere Ebene, Parallaxe 0,3 |
| bg_lN_near | Bild | 2560 × 720, kachelbar, transparent | nahe Ebene, Parallaxe 0,6 |
| title_logo | Bild | 800 × 240 | Schriftzug «Cloud Runner» |
| title_bg | Bild | 1280 × 720 | Titelbild |
| finale_bg | Bild | 1280 × 720 | Sonnenaufgang über dem Wolkenmeer |
| shoe_l1, shoe_l2, shoe_l3 | Bild | 600 × 400 | Schuh für die Infokarte |
| icon_heart, icon_flow, icon_pause, icon_sound | Bild | 64 × 64 | HUD-Symbole |
| particle_spark, particle_rain, particle_leaf | Bild | 16 × 16 / 8 × 24 / 24 × 24 | Partikel |
| music_title, music_l1, music_l2, music_l3, music_finale | Audio | Loop | Musik |
| sfx_jump, sfx_land, sfx_good, sfx_perfect, sfx_feather, sfx_element, sfx_hurt, sfx_checkpoint, sfx_flow, sfx_wind, sfx_thunder, sfx_win, sfx_lose, sfx_click | Audio | kurz | Soundeffekte |

(`N` = 1, 2, 3)

## 6. Szenen und Benutzerführung

1. **Boot / Preload:** Ladebalken als kleine Wolke, die sich füllt.
2. **Title:** Titelbild, Schriftzug, Knopf «Los laufen», Highscore gesamt, Ton an/aus. Leichte Parallaxe-Animation.
3. **LevelSelect:** drei Karten (Name, Ort, Sterne, Bestwert). Level 2 und 3 sind gesperrt, bis das vorherige geschafft ist. Im Debug-Modus alles offen.
4. **LevelIntro:** kurze Karte vor jedem Level: Name, ein Satz zur Stimmung, neues Element, Schuh des Levels. Weiter mit Tippen.
5. **Game:** siehe HUD.
6. **Pause:** Weiter, Neu starten, Levelauswahl, Ton an/aus.
7. **LevelComplete:** Sterne (nacheinander animiert), Punkte, Federn, Cloud-Elemente X/3, Infokarte Schuh (freigeschaltet oder verschwommen), Knöpfe «Weiter» und «Nochmals».
8. **GameOver** bzw. **«Knapp verpasst»** (Level 3).
9. **Finale** (nach Level 3): Sonnenaufgang, Gesamtpunkte, Text «Mit On hebst du ab.», Platzhalter für einen Rabattcode (deutlich als Beispiel markiert), Knopf «Ergebnis teilen», der ein Ergebnisbild (1080 × 1080 PNG mit Punktzahl und Sternen) herunterlädt bzw. auf dem Smartphone die Teilen-Funktion des Browsers nutzt, falls verfügbar.

### HUD (im Spiel)
Oben links: Herzen. Oben Mitte: Distanz in m und Fortschrittsbalken (in Level 3 mit Ghost). Oben rechts: Punkte, Pause. Unten links: Flow-Leiste. Unten rechts (nur Touch): Flow-Knopf. Text «Perfect» und «Good» erscheint kurz über Nimbus.

## 7. Steuerung

| Aktion | Tastatur | Touch |
|---|---|---|
| Springen, halten = höher | Leertaste, Pfeil hoch, W | Tippen und halten (ganze Fläche ausser Knöpfen) |
| Flow-Modus | F | Flow-Knopf unten rechts |
| Pause | Escape, P | Pause-Symbol |

Auch Maus-Klick springt. Bei Verlust des Fensterfokus pausiert das Spiel automatisch.

## 8. Audio

- `AudioManager` mit getrennter Lautstärke für Musik und Effekte, Einstellung wird gespeichert.
- Musik startet erst nach der ersten Interaktion (Browser-Regel). Weicher Übergang zwischen Szenen.
- Im Flow-Modus: Musik etwas lauter und mit Tiefpassfilter-Öffnung oder höherer Wiedergaberate.
- Platzhalter-Töne synthetisch (siehe 5.1). Finale Musik und Effekte kommen von lizenzfreien Quellen und werden einfach in `public/assets/final/` gelegt.

## 9. Visuelle Effekte und Gefühl

- Parallaxe mit 4 Ebenen pro Level.
- Wolken wippen leicht im Leerlauf (sanfte Sinus-Bewegung, ±4 px).
- Perfect: Lichtring, Partikel in Akzentfarbe, sehr kurzes Kamera-Zoom-Pulsieren.
- Treffer: kurzer Kamera-Shake, roter Blitz am Bildrand.
- Flow: Nimbus mit Leuchtspur, gesättigtere Farben.
- **Reduzierte Bewegung:** Wenn `prefers-reduced-motion` aktiv ist oder in den Einstellungen gewählt, kein Shake, keine Zooms, weniger Partikel.

## 10. Debug-Modus (`?debug=1`)

- Kollisionsboxen und FPS anzeigen.
- Tasten 1, 2, 3: Level direkt starten. N: zum nächsten Checkpoint. I: unverwundbar. T: Timing-Fenster als farbige Balken anzeigen.
- Alle Level freigeschaltet, Asset-Status auf dem Titelscreen.

## 11. Regeln für Code und Texte (in `CLAUDE.md` festhalten)

- Alle Spieltexte auf Deutsch in `src/i18n/de.js`. Schweizer Rechtschreibung: immer «ss», nie «ß». Keine langen Gedankenstriche (—). Genderneutral formulieren (z. B. «Spielende», sonst Doppelpunkt: «Läufer:innen»). Keine Emojis.
- Alle Zahlenwerte für Spielgefühl und Level in `gameConfig.js` bzw. den Level-Dateien, keine Zahlen im Szenen-Code verstecken.
- Kleine, gut lesbare Dateien, kurze Kommentare auf Deutsch, wo eine Entscheidung nicht offensichtlich ist.
- Keine zusätzlichen Abhängigkeiten ausser Phaser, Vite und Vitest ohne Rückfrage.
- Keine Grafiken oder Logos von On oder anderen Marken. Keine Bilder aus dem Internet.

## 12. Meilensteine (nach jedem anhalten und kurz zusammenfassen)

1. **Grundgerüst:** Vite und Phaser eingerichtet, Projektstruktur, `CLAUDE.md`, `gameConfig.js`, `assetSpec.js`, `build-assets.mjs` mit allen Platzhaltern, Manifest, `ASSETS.md`, Preload lädt alles. Testszene zeigt alle Assets in einem Raster.
2. **Kernmechanik:** Player, normale Wolken, Laufen, Springen mit Halten, Coyote Time, Jump Buffer, Einfedern, Timing-Auswertung mit Ring und Tests, Kamera, Parallaxe. Eine Teststrecke.
3. **Level 1 komplett:** Chunks, Federn, Cloud-Elemente, Checkpoints, Leben, Flow, Punkte, HUD, Tutorial, Ziel, LevelComplete, GameOver, Pause.
4. **Menüs und Speicher:** Title, LevelSelect, LevelIntro, SaveManager, Sterne, Freischalten.
5. **Level 2:** Sturm-, Regen-, Gewitterwolken, Wind, Level-Daten.
6. **Level 3 und Finale:** Speed-Wolken, Pace-Ghost, alte Schuhe, Finale, Ergebnisbild teilen.
7. **Feinschliff:** Audio, Effekte, Touch-Steuerung, Hochformat-Hinweis, reduzierte Bewegung, Balancing aller drei Level, Performance-Check.
8. **Auslieferung:** `npm run build`, `README.md` mit Anleitung für Start, Build, Veröffentlichung auf GitHub Pages und Austausch der Assets.

## 13. Abnahmekriterien

- Alle drei Level sind von Anfang bis Ende spielbar, auf Desktop (Chrome, Safari, Firefox) und auf dem Smartphone (iOS Safari, Android Chrome).
- Der Unterschied zwischen Normal-, Good- und Perfect-Sprung ist deutlich spürbar, sichtbar und hörbar.
- Jede Platzhalter-Grafik lässt sich ersetzen, indem eine Datei mit gleichem Namen und gleichen Massen in `public/assets/final/` gelegt und die Seite neu geladen wird.
- Ein Durchgang durch alle Level dauert ca. 5 bis 8 Minuten.
- Keine Fehler in der Browser-Konsole. Vitest-Tests laufen grün.

Beginne mit Meilenstein 1.
