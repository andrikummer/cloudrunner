# Prozess: Cloud Runner

Protokoll der Zusammenarbeit zwischen mir (Student) und Claude Code am Browser-Game «Cloud Runner»
(FH Graubünden, Modul Visualisieren V). Grundlage ist der Auftrag in
[Claude-Code-Prompt_Cloud-Runner.md](Claude-Code-Prompt_Cloud-Runner.md).

Die Datei wird nach jeder Arbeitssitzung weitergeführt (neue Sitzung unten anhängen, offene Punkte
am Schluss nachführen).

Alle bisherigen Arbeiten fanden am **24. November 2026** statt. Die Uhrzeiten sind ungefähre
Schweizer Zeit und stammen aus dem Verlauf der Sitzung.

---

## Überblick

| Zeit | Schritt | Ergebnis |
|---|---|---|
| 10:45 | Start, Meilenstein 1 | Grundgerüst, Asset-System mit Platzhaltern |
| 11:00 bis 12:10 | Meilensteine 2 bis 8 | Version 1.0.0: drei Level, Menüs, Finale, Build, README |
| 12:10 | Frage «Wie öffne ich das Spiel?» | Anleitung zum Starten |
| 13:50 | Meine Rückmeldungen, neue Figur | Überarbeitung R1 bis R5 geplant |
| 15:05 bis 15:40 | R1 bis R5 | Volle Steuerung, Pixel-Art, Schuhe als Fähigkeiten, neue Hindernisse, Balancing |
| 15:55 | Beine und Schuhfarbe | Laufzyklus mit 8 Bildern, Schuhfarbe je nach Schuh |
| 16:10 | Sturzflug | Taste S / Pfeil runter, neues Hindernis Schwebe-Aufwind |
| 16:20 | Musik und Soundeffekte | Cyberpunk-Musik, neue Effekte |
| 16:30 | Diese Datei | PROZESS.md |

---

## 1. Umgesetzte Meilensteine

### Ursprünglicher Auftrag (Meilensteine 1 bis 8)

1. **Grundgerüst** (10:45 bis 11:00): Vite und Phaser 3 eingerichtet, Projektstruktur, `CLAUDE.md`,
   `gameConfig.js` (alle Werte), `assetSpec.js` (alle Assets mit Massen), `build-assets.mjs`
   (erzeugt Platzhalter, Manifest und `ASSETS.md`, prüft Masse eigener Dateien). Asset-Übersicht
   mit allen 68 Assets. Platzhalter-Musik und -Effekte synthetisch erzeugt. 8 Tests.
2. **Kernmechanik** (bis 11:15): Nimbus läuft, springt (Halten = höher), Coyote Time, Jump Buffer,
   federnde Wolken, Timing-Auswertung Normal/Good/Perfect mit Ring, Kamera, Parallaxe, Teststrecke.
3. **Level 1 «City Run»** (bis 11:30): 14 Chunks, Federbögen über jeder Lücke, 3 Cloud-Elemente
   (nur mit Perfect erreichbar, per Test geprüft), Checkpoints, Leben, Flow-Modus, Punkte, HUD,
   Tutorial mit Zeitlupe, Ziel, LevelComplete, GameOver, Pause.
4. **Menüs und Speicher** (bis 11:40): Titel, Levelauswahl, Intro-Karte, SaveManager (läuft auch
   ohne Speicher), Sterne, Freischalten, Startphase «Bereit? … Los!».
5. **Level 2 «Trail Run»** (bis 11:50): Sturm-, Regen- und Gewitterwolken, Rücken-, Gegen- und
   Aufwind, wechselndes Tempo.
6. **Level 3 «Race Day» und Finale** (bis 12:00): Speed-Wolken, Pace-Ghost, alte Schuhe, Finale
   mit Sonnenaufgang, Beispiel-Rabattcode, «Ergebnis teilen» (Bild 1080 × 1080).
7. **Feinschliff** (bis 12:05): Einstellungen (Lautstärke, Bewegung reduzieren, Vollbild,
   Fortschritt löschen), Musik im Flow schneller, Vibration bei Treffern, Touch-Wellen,
   Hochformat-Pause, Perfect-Serien, Leistungsmessung (ca. 0,6 ms pro Frame).
8. **Auslieferung** (bis 12:10): `npm run build` mit relativen Pfaden, im Unterordner geprüft,
   GitHub-Pages-Workflow, ausführliches README, Version 1.0.0.

### Überarbeitung nach meinen Rückmeldungen (R1 bis R5)

- **Neue Figur** (15:05): meine gezeichnete Figur eingebaut, aufbereitet mit dem neuen Skript
  `tools/prepare_character.py`.
- **R1 Volle Steuerung** (15:05): Nimbus läuft nicht mehr von selbst. Links/rechts mit Anlauf und
  Bremsen, Kamera mit Vorausblick, Touch-Knöpfe für links, rechts und Sprung.
- **R2 Pixel-Art-Look** (15:15): alle Platzhalter als Pixel-PNG statt SVG, Palette im Stil von
  NeonCourier (Nachtviolett, Neon-Cyan und -Pink, Akzent Lime), neue Hintergründe, Logo, Federn,
  Wolken, Symbole, kantige Knöpfe.
- **R3 Schuhe als Fähigkeiten** (15:25): Cloudmonster (stärkere Perfect-Sprünge), Cloudultra
  (Grip gegen Wind, Eis, Sturmwolken), Cloudboom Strike (Sprint-Dash). Schuhkartons in Level 2 und 3,
  Wechsel mit Q, Dash-Lücken in Level 3.
- **R4 Neue Hindernisse** (15:35): Blitzeinschläge mit Warnung, Eiswolken, bewegte Wolken,
  zerfallende Wolken, Windböen statt Dauerwind, Level schwieriger.
- **R5 Balancing** (15:40): Blitz als austauschbare Grafiken, Sterngrenzen und Ghost-Zielzeit neu,
  Handy-Ansicht geprüft, Leistung ca. 0,5 ms pro Frame.

### Weitere Erweiterungen

- **Beine und Schuhfarbe** (16:00): Die Figur wird in Körper, Beine und zwei Schuhe zerlegt und
  daraus ein Laufzyklus mit 8 Bildern gebaut (Füsse kreisen, Körper wippt). Die Schuhe liegen als
  eigene Ebene darüber und werden je nach Schuh eingefärbt (Cloudmonster lila, Cloudultra orange,
  Cloudboom lime).
- **Sturzflug** (16:15): In der Luft S oder Pfeil runter (Touch: Knopf mit Pfeil nach unten), Nimbus
  stösst steil nach unten. Neues Hindernis «Schwebe-Aufwind»: Wer nur springt, schwebt über die
  Wolke hinweg. Level 1 ohne Gefahr (Federn), Level 2 und 3 mit Gewitterwolken auf Schwebehöhe.
- **Cyberpunk-Musik und Soundeffekte** (16:25): eigene Kompositionen (Synthwave, in Level 3
  Darksynth), neue Effekte für Dash, Sturzflug, Aufprall, Schuhwechsel und Blitz-Warnung.

---

## 2. Meine Anweisungen und Änderungswünsche

| Zeit | Anweisung |
|---|---|
| 10:45 | Projekt im Ordner starten. «Das Spiel soll sehr cool werden und gut zu spielen sein.» |
| 11:00 bis 12:10 | Jeweils «Ja, Meilenstein N» zum Weitermachen |
| 12:10 | Frage, wie man das Spiel öffnet |
| 13:50 | Rückmeldungen (siehe unten) und neue Figur im Ordner `final` |
| 14:50 | Entscheide auf Rückfragen: Steuerung links/rechts + Sprung, volle Pixel-Art, Kernidee «Schuhe als Fähigkeiten», Hindernisse Blitze, Schnee/Eis, bewegte und zerfallende Wolken, Windböen |
| 15:05 bis 15:35 | «Ja, R2 starten» bis «Ja, R5 starten» |
| 15:55 | Beine der Figur sollen sich mehr bewegen, Schuhfarbe an der Figur soll je nach Schuh wechseln |
| 16:10 | Nach dem Sprung schnell zurück an den Boden mit S / Pfeil runter, dazu Hindernisse, die das brauchen |
| 16:20 | Coolere Soundeffekte und Cyberpunk-Musik |
| 16:30 | Diese Prozess-Datei erstellen und nach jeder Sitzung weiterführen |

**Meine Rückmeldungen nach Version 1.0.0** (13:50):

- Die Figur gefällt mir noch nicht, ich zeichne sie neu.
- Das Spiel sieht noch etwas billig aus.
- Nimbus soll nicht von selbst rennen, die spielende Person soll alles steuern, sonst macht der
  Bonussprung wenig Sinn.
- Die Federn sollen besser aussehen.
- Mehr Jump'n'Run, schwieriger ans Ziel. Wind und Gewitter sind cool und können erweitert werden
  (Blitze, rutschiger Schnee).
- Nochmals überlegen, wie die Marke On cooler eingebunden werden kann.
- Das Spiel ist noch recht basic, es braucht eine coole Idee.
- In Level 2 wird man beim Aufwind genau ins Loch gepustet und kann nichts machen.
- Die Farben sind zu kindisch, eher Pixeldesign wie mein Projekt NeonCourier.

---

## 3. Probleme, Fehler und Lösungen

| Wann | Problem | Lösung |
|---|---|---|
| Meilenstein 1 | `npm install` hat im iCloud-Ordner den Ordner `node_modules` ersetzt bzw. synchronisiert | `node_modules` per Attribut `com.apple.fileprovider.ignore#P` von iCloud ausgeschlossen |
| Meilenstein 1 | Der Vorschau-Server blieb im iCloud-Ordner hängen | Server im Hintergrund über das Terminal gestartet, Vorschau nur noch per Adresse geöffnet |
| Meilenstein 2 bis 7 | Kleinere Darstellungsfehler: SVG-Ausschnitte, Nahtstellen zwischen Hintergrund-Kacheln, sich aufaddierender Zoom, Punkte-Einblendungen, Treffer-Blitz, Tempowechsel mitten im Sprung | Jeweils einzeln behoben (z. B. Tempowechsel erst am Boden) |
| Meilenstein 4 | Nimbus lief sofort los und fiel nach 2 s, bevor man den Hinweis lesen konnte | Startphase «Bereit? … Los!» |
| Meilenstein 2 bis 8 | Das Browser-Fenster in der App war ausgeblendet, Echtzeit-Spielgefühl nicht prüfbar | Tests mit Bot-Durchläufen, manuell weitergeschalteten Frames und Screenshots. Spielgefühl muss ich selbst beurteilen |
| 14:50 | Nutzungslimit während der Arbeit erreicht | Nach dem Zurücksetzen an derselben Stelle weitergemacht |
| Neue Figur | Meine Zeichnungen waren weich hochskaliert und hatten blauen Hintergrund | Skript erkennt das Pixelraster, macht die Pixel wieder scharf, entfernt den Hintergrund |
| R3 | Wolken-Breite hiess `w`. Phaser setzt `w` beim Positionieren auf 0, dadurch fiel Nimbus durch Wolken und Regentropfen erschienen nur am linken Rand | Umbenannt in `cloudW` (Wolke) bzw. `bw` (Knopf), Warnung in `CLAUDE.md` |
| R3 | Mit einem Perfect-Sprung konnte man über den Schuhkarton fliegen und kam dann ohne Dash-Schuh nicht weiter | Schuhkarton wird beim Vorbeilaufen automatisch eingesammelt |
| R3 | Dash direkt nach dem Absprung brachte in der Berechnung kaum Weite | Dash-Varianten erst um den Scheitel und im Fallen, Dash-Lücke auf 600 px angepasst |
| R4 | Aufwind war in der Berechnung zu stark (bzw. blies in Level 2 ins Loch) | Aufwind trägt nur bis knapp über die Zielwolke, Steigtempo begrenzt |
| R4 | Ein Element-Abschnitt in Level 3 war versehentlich entfernt | Wiederhergestellt |
| R4 | Blitz-Takt zu kurz, Fairness-Test schlug an | Takt auf 2,4 s erhöht |
| R5 | Auf dem Handy lagen Hinweise zwischen den Touch-Knöpfen | Hinweise auf Touch-Geräten oben, Banner tiefer |
| R5 | Bot blieb in Level 1 und 2 an bewegter Wolke bzw. Böen hängen | Erreichbarkeit jeder Stelle zusätzlich mit Unit-Tests geprüft |
| Beine | Die 4 gezeichneten Laufbilder unterschieden sich an den Beinen kaum | Figur zerlegt, Laufzyklus mit 8 Bildern selbst zusammengesetzt |
| Sturzflug | Der Aufwind war zu schwach: Ein fallender Nimbus fiel trotzdem durch | Neuer «Schwebe-Aufwind», der jeden Fall abfängt |
| Sturzflug | Ein Sprung im Schwebe-Aufwind schoss Nimbus über 600 px in die Höhe | Schwebe-Aufwind verstärkt keinen Sprung mehr |
| Sturzflug | Der Spielraum in Level 3 war mit 0,1 s zu knapp | Gewitterwolken verschoben, jetzt 0,26 s. Test prüft mindestens 200 ms |
| Musik | Asset-Build dauerte mit der neuen Musik 4,5 s statt 1,3 s | Töne werden nur neu berechnet, wenn sich das Synthesizer-Skript geändert hat |
| Musik | Becken am Anfang der Level-Stücke zu laut | Leiser und kürzer gemacht |

---

## 4. Abweichungen vom ursprünglichen Auftrag

| Auftrag | Jetzt | Warum |
|---|---|---|
| Nimbus läuft automatisch nach rechts | Spieler oder Spielerin steuert links/rechts selbst | Mein Wunsch, sonst macht der Perfect-Sprung wenig Sinn |
| Platzhalter als SVG | Platzhalter als Pixel-Art-PNG | Mein Wunsch nach Pixel-Look wie NeonCourier, weniger kindisch |
| Akzentfarbe Orange (Schuhe #FF5A1F) | Akzent Lime, Neon-Palette | Passt zu meinem Stirnband und zum Pixel-Stil |
| Spritesheet Nimbus 128 × 128, 8 Laufbilder | 144 × 128, 8 Laufbilder aus meiner Figur zusammengesetzt | Die Stirnband-Bänder meiner Figur sind breiter |
| Hindernisse: Sturm, Regen, Gewitter, Dauerwind | Zusätzlich Blitzeinschläge, Eis, bewegte und zerfallende Wolken, Windböen, Schwebe-Aufwind | Mein Wunsch nach mehr Jump'n'Run und mehr Schwierigkeit |
| Schuhe nur als Info-Karte pro Level | Schuhe als Fähigkeiten (Mega-Federung, Grip, Dash) mit Schuhfarbe an der Figur | Meine gewählte Kernidee, bindet die Marke spielerisch ein |
| Steuerung nur Springen | Zusätzlich Laufen, Schuhwechsel (Q), Dash (Shift/E), Sturzflug (S / Pfeil runter) | Folge aus voller Steuerung, Schuhen und Sturzflug |
| Regenwolken «80 % der Energie» | Absprungtempo × √0,8 (ca. 80 % Höhe) | Wörtlich 80 % Tempo wären nur 64 % Höhe gewesen, zu hart |
| Speed-Wolke +40 % und Flow +30 % | Es gilt der grössere Wert, nicht beide zusammen | Sonst über 800 px/s, nicht mehr spielbar |
| Perfect-Serien | Anzeige «Perfect ×3» und höherer Ton, aber keine Extrapunkte | Punkte bleiben wie im Auftrag |
| Ghost-Zielzeit | 100 s | Neu abgestimmt nach Umbau der Level |
| Finale Musik von lizenzfreien Quellen | Eigene, im Projekt berechnete Cyberpunk-Musik | Mein Wunsch nach Cyberpunk-Musik, keine Dateien aus dem Internet. Eigene Dateien in `final/` ersetzen sie weiterhin |
| Zeichnungen der Figur in `public/assets/final/` | Originale in `assets-src/charakter/`, aufbereitete Sheets in `final/` | Mit ihren Namen hätte das Spiel sie nicht erkannt, und sie landen so nicht im veröffentlichten Spiel |

Unverändert gilt: keine Logos oder Grafiken von On, keine Bilder aus dem Internet, keine weiteren
Pakete ausser Phaser, Vite und Vitest, alle Texte in `de.js`, alle Zahlen in `gameConfig.js` und
den Level-Dateien.

---

## 5. Wer hat was gemacht

### Ich (Student)

- Auftrag und Konzept geschrieben (`Claude-Code-Prompt_Cloud-Runner.md`).
- **Figur Nimbus selbst gezeichnet** (Einzelpose und 4 Laufbilder, `assets-src/charakter/`).
- Gestalterische Richtung vorgegeben: Pixel-Look, Vorbild NeonCourier, weniger kindische Farben.
- Rückmeldungen zum Spiel nach Version 1.0.0, Entscheide zu Steuerung, Look, Kernidee und
  Hindernissen.
- Ideen eingebracht: volle Steuerung, Blitze, rutschiger Schnee, mehr Beinbewegung, Schuhfarbe je
  Schuh, Sturzflug mit S / Pfeil runter, Cyberpunk-Musik.
- Spiel getestet und Fehler gemeldet (z. B. Aufwind in Level 2).

### Claude Code

- Gesamter Programmcode (Szenen, Physik, Level, Systeme, Oberfläche, Tests, Build, Deployment).
- Alle Platzhalter-Grafiken (Pixel-Art, per Skript erzeugt), Hintergründe, Logo, Symbole.
- Aufbereitung meiner Zeichnung: Pixelraster erkennen, Hintergrund entfernen, Figur in Körper,
  Beine und Schuhe zerlegen, Laufzyklus und Posen (Sprung, Fall, Landung, Treffer) daraus
  zusammensetzen.
- Level-Design der Chunks, Balancing, Sterngrenzen.
- Musik und Soundeffekte (eigene Kompositionen, per Skript berechnet).
- Dokumentation: README, ASSETS.md, CLAUDE.md, diese Datei.

**Wichtig für die Bewertung:** Ausser der Figur sind alle Grafiken noch Platzhalter von Claude Code.
Laut Auftrag sollen die finalen Grafiken von mir stammen.

---

## 6. Offene Punkte

- **Eigene Grafiken:** Wolken, Hintergründe, Federn, Gewitter, Blitz, Logo, Titel- und Finalbild,
  Symbole, Schuhkarten sind noch Platzhalter. Liste mit Massen in [ASSETS.md](ASSETS.md).
- **Eigene Posen** für Sprung, Fall, Landung und Treffer (bisher aus der Einzelpose abgeleitet).
- **Testen auf echten Geräten:** iPhone (Safari), Android (Chrome), Desktop Safari und Firefox.
  Touch-Knöpfe (inkl. neuer Sturzflug-Knopf), Teilen-Funktion und Vibration sind nur am Desktop
  bzw. in nachgebildeter Handy-Ansicht geprüft.
- **Schwierigkeit für Menschen:** Bisher nur mit Bot und Berechnung geprüft. Besonders die
  Sturzflug-Stellen in Level 2 und 3, Blitze und Eis selbst ausprobieren.
- **Musik und Effekte anhören:** Claude konnte sie nicht hören, nur technisch prüfen. Gefallen sie,
  Lautstärke, Länge?
- **Knopf «Ergebnis teilen»** wurde nie angeklickt (kein Download ausgelöst).
- **GitHub Pages:** Der Workflow lief noch nie auf GitHub. Beim ersten Push prüfen, in den
  Repository-Einstellungen «GitHub Actions» als Quelle wählen.
- **Grösse:** Die Töne sind zusammen ca. 6,4 MB (WAV). Bei Bedarf eigene MP3-Dateien in `final/`
  legen.
- **Marke On:** Mit den Schuhen als Fähigkeiten eingebunden. Ob das «cool genug» ist, bleibt meine
  Einschätzung.

---

<!-- Neue Sitzungen ab hier anhängen: Datum, Anweisungen, Umsetzung, Probleme, Abweichungen, offene Punkte -->

## Sitzung 30.11.2026: Zwischenabgabe (Demo Level 1, GDD-Entwurf)

- Demo-Build nur mit Level 1 für https://on.andrikummer.ch. Level 2 und 3 erscheinen in der Levelauswahl als «Folgt bald».
- Code: `src/systems/Nav.js` (bei `VITE_DEMO=1` nur Level 1), `LevelSelectScene.js` (nicht vorhandene Level zeigen «Folgt bald» statt «Gesperrt»), neues Skript `npm run build:demo` (Ausgabe `dist-demo/`).
- Da der Build in der Claude-Umgebung nicht lief, wurde `dist-demo/` aus dem bestehenden `dist/` (Stand 24.11.) mit derselben Änderung erzeugt. Im Browser geprüft: Titel, Levelauswahl, Level 1 startet.
- Kopie für die Website in `~/Documents/web/andrikummer/on/`.
- GDD-Entwurf (2 Seiten) mit Link und QR-Code: `Kummer_Andri_VISUA05_GDD-Entwurf_mmp24c1.pdf`.

## Sitzung 08.12.2026: Zerfall hinter Nimbus (mehr Druck), wieder volle Version mit 3 Leveln

**Meine Anweisung:** Das Spiel muss schwieriger werden. Idee: Die Welt bricht hinten langsam zusammen, man kann nicht beliebig lange stehen bleiben und warten. GDD und Prozessdokumentation ergänzen und überarbeiten.

**Umsetzung (Claude):**
- Neue Mechanik «Zerfall»: Eine dunkle Front mit gezackter Neon-Kante (Pink #FF2E88) rückt von links nach. Pixel-Brocken und Wolkenstücke fallen an der Kante in die Tiefe. Gezeichnet im Code, keine neue Grafikdatei.
- Regeln: Die Front läuft mit einem Anteil des aktuellen Level-Tempos (Level 1: 55 %, Level 2: 60 %, Level 3: 62 %) und bleibt nie mehr als 1250 bis 1300 px hinter Nimbus zurück. Wer stehen bleibt, wird nach rund 6,8 s (Level 1), 4,8 bis 5,4 s (Level 2) bzw. 4,0 bis 4,5 s (Level 3) eingeholt und verliert ein Leben. Der Flow-Modus schützt nicht, ist aber schneller als die Front.
- Start: Level 1 nach 6 s (Zeit für die erste Anleitung), Level 2 nach 2,5 s, Level 3 nach 2 s. Ansage «Die Welt zerfällt!», tiefes Grollen, kurzes Wackeln. In Level 1 zusätzlich ein Hinweis.
- Warnung: rote, pulsierende Ränder links am Bildschirm, je näher die Front, desto stärker; leichtes Wackeln kurz vor dem Einholen. Im Fortschrittsbalken ist der zerfallene Teil der Strecke pink.
- Nach dem Verlust eines Lebens beginnt die Front am Checkpoint wieder mit vollem Abstand.
- Neue Dateien: `src/systems/CollapseFront.js`, `src/systems/collapseLogic.js`, `tests/collapse.test.js`. Geändert: `GameScene.js`, `HUD.js`, `Tutorial.js`, `level1.js`, `de.js`, `gameConfig.js`.

**Probleme und Lösungen:**

| Problem | Lösung |
|---|---|
| Der Zerfall darf nicht unfair sein: In den Leveln gibt es Stellen, an denen man warten muss (bewegte Wolke bis 3,2 s, Blitz-Takt 2,4 s) | Abstand nach oben begrenzt; Test prüft, dass Stehenbleiben in jedem Abschnitt mindestens 3,7 s und höchstens 8 s erlaubt |
| Wer zügig läuft, soll den Zerfall kaum sehen | Test simuliert jedes Level mit 75 % des Lauftempos: kein Einholen |
| Der Zerfall-Hinweis in Level 1 verdrängte die Sprung-Anleitung | Hinweis wartet, bis die laufende Anleitung erledigt ist |
| Bestehender Fehler: Folgte ein Hinweis direkt auf einen anderen, blendete die alte Animation den neuen wieder aus | Beim Einblenden laufende Ausblend-Animationen abbrechen (`HUD.showHint`) |
| `npm` und Vitest liefen in der Claude-Umgebung nicht (Pakete für macOS, kein Internet) | Logik-Tests mit einem kleinen Ersatz für Vitest ausgeführt (collapse, level, score, timing: alle grün), Spiel ohne Build direkt im Browser (Chrome, ohne Fenster) gestartet und mit Bildschirmfotos geprüft |

**Abweichung vom Auftrag:** Zusätzliche Mechanik, nicht im ursprünglichen Auftrag. Mein Wunsch nach mehr Druck und Schwierigkeit.

**Offene Punkte (neu):**
- ~~`npm test` auf dem Mac ausführen~~: erledigt am 08.12.2026, 7 Testdateien mit 81 Tests grün (Vitest 5.1.1).
- `npm run build` auf dem Mac ausführen.
- Zerfall selbst spielen: Ist der Druck zu stark oder zu schwach? Einstellbar in `gameConfig.collapse` (`speedFactor`, `maxGap`, `startDelayMs`).
- Eigener Ton für den Zerfall (bisher Donner, tiefer abgespielt).
- Der Demo-Build auf on.andrikummer.ch (nur Level 1) enthält den Zerfall erst nach `npm run build:demo` und erneutem Hochladen.

## Sitzung 08.12.2026 (Teil 2): Veröffentlichung über GitHub zu Hostpoint

- Neues Repository `andrikummer/cloudrunner`. Der Workflow «Zu Hostpoint hochladen» ersetzt GitHub Pages: Bei jedem Push auf `main` laufen `npm ci`, `npm test` und `npm run build`, danach lädt rsync per SSH `dist/` nach `www/on.andri-kummer.ch/` (Subdomain https://on.andri-kummer.ch).
- Secret `SSH_PRIVATE_KEY` von mir eingetragen. Der Hostpoint-Schlüssel wird im Workflow selbst abgefragt, `SSH_KNOWN_HOSTS` ist optional.
- Probleme: Der erste Upload scheiterte, weil das Secret fehlte, danach an der Prüfung des Hostpoint-Schlüssels. Gelöst durch die Abfrage im Workflow.
- Claude kann direkt ins Repository pushen. Vor eigener Arbeit lokal `git pull` ausführen.

## Sitzung 08.12.2026 (Teil 3): Turm nach oben, Zerfall von unten, Super-Federung

**Meine Anweisung:** Noch schwieriger. Die Level sollen von unten nach oben führen, mal nach links, mal nach rechts. Die Welt bricht von unten zusammen statt von links. Der Flow-Modus braucht einen grösseren Nutzen. Entscheide auf Rückfrage: Zickzack-Turm, Super-Federung im Flow, bestehende Elemente anpassen statt weglassen.

**Umsetzung (Claude):**
- Neuer Level-Aufbau: Jedes Level ist ein Turm aus Abschnitten (`src/levels/flights.js`). Ein Abschnitt führt schräg nach oben, der nächste kehrt die Richtung um. Level 1: 35 Wolken, ca. 400 m hoch; Level 2: 49 Wolken, ca. 630 m; Level 3: 51 Wolken, ca. 630 m. Die alten Chunks (`chunks.js`) sind entfernt.
- Zerfall von unten: Die Front steigt mit 70, 85 bzw. 100 px/s und bleibt höchstens rund 500 px unter der Wolke, auf der Nimbus zuletzt stand. Im Stand bleiben ca. 7, 6 und 5 Sekunden. Warnung mit roten Rändern unten.
- Flow: Super-Federung. Jeder Absprung zählt als Perfect und federt zusätzlich 22 % stärker (über 400 px statt rund 200 px). Dauer 6 statt 5 Sekunden, Ansage «Super-Federung!».
- Angepasst: Dash in der Luft schräg nach oben (Dash-Lücken in Level 3), Seitenwind und Aufwind wirken nur im Höhenband ihres Abschnitts, Pace-Ghost klettert die Bahn durch den Turm (Zielzeit 80 s), Kamera mittig mit Blick nach oben, Sturz zu tief = Leben verloren, Meter und Fortschritt nach Höhe, Punkte pro Höhenmeter 5.
- Cloud-Elemente schweben aussen neben der letzten Wolke eines Abschnitts; der nächste Abschnitt beginnt weit innen, damit sie nur mit Perfect von ihrer Wolke erreichbar sind.

**Probleme und Lösungen:**

| Problem | Lösung |
|---|---|
| Die Sprungberechnung kannte nur Sprünge nach rechts mit vollem Tempo | Sprünge werden gespiegelt gerechnet, zusätzlich mit halbem Tempo und aus dem Stand (senkrecht auf die Wolke darüber) |
| Windzonen galten über die ganze Höhe und störten andere Abschnitte | Höhenband pro Zone, Aufwind hat Vorrang |
| Aufwind oder hohe Sprünge zogen die Zerfall-Front mit, danach war sie direkt unter Nimbus | Front richtet sich nach der Wolke, auf der Nimbus zuletzt stand |
| Startwolke falsch gewählt (Wolken nach x sortiert) | Start immer auf der ersten Wolke des Levels |
| Gewitterwolken überlappten Wolken des nächsten Abschnitts | Neu platziert, Test prüft es |

**Tests:** Neue Level-Tests (jede Wolke ohne Perfect erreichbar, Zickzack, Elemente nur mit Perfect, Dash-Lücken nur mit Dash, Ghost-Bahn), Zerfall-Tests. Zusätzlich ein Testbot im Browser: Level 1 durchgespielt in 56 s ohne Lebensverlust. In Level 2 und 3 scheitert der Bot an Eis und zerfallenden Wolken, weil er nicht so schnell reagiert wie ein Mensch.

**Offene Punkte (neu):**
- Selbst spielen: Schwierigkeit von Level 2 und 3, Tempo des Zerfalls (`gameConfig.collapse`), Zielzeit des Pace-Ghosts (`ghost.targetTimeS`).
- Sterngrenzen an die neuen Punkte anpassen, sobald echte Ergebnisse vorliegen.
- GDD und Prozessdokumentation auf den Turm umschreiben.

**Nachtrag 08.12.2026, Nachmittag: Tests und Word-Dokumente**

- **Meine Anweisung:** `npm test` ausführen, danach GDD und Prozessdokument (Word) mit dem neuen Stand ergänzen. Die Figur heisst in den Dokumenten Cloudi.
- **Umsetzung (Claude Code):** `npm test` auf dem Mac: 7 Testdateien, 81 Tests grün. In beiden Word-Dokumenten «Nimbus» durch «Cloudi» ersetzt (im Code heisst die Figur weiterhin `nimbus`, im Spiel erscheint der Name nicht). Bildlegenden präzisiert: Figur von mir gezeichnet (Einzelpose und vier Laufbilder), Laufzyklus mit 8 Bildern und Posen für Sprung, Fall, Landung und Treffer von Claude Code daraus zusammengesetzt. Im Prozessdokument neues Kapitel 4.5 «Testen und Sichern» (Probleme und Lösungen ist jetzt 4.6), Log-Zeile 25.11. (GDD auf einer Seite) ergänzt, Zeile 08.12. um Tests, Git und Upload-Ablauf erweitert.
- **Daten im Log:** Nur echte Arbeitstage eingetragen (24.11., 25.11., 30.11., 08.12.), belegt durch Dateidaten.
- **Offen:** KI-Spalte der Log-Zeile 25.11. ausfüllen (gelb markiert). Adresse: Die Live-Version liegt unter `on.andri-kummer.ch` (unter `on.andrikummer.ch` passt das Zertifikat nicht).

**Nachtrag 08.12.2026, Nachmittag: Prolog (Cutscene vor Level 1)**

- **Meine Anweisung:** Eine kurze Cutscene vor dem ersten Level. Sie soll zeigen, wo wir sind, den Bezug zu On herstellen und erklären, wie Cloudi in die Wolken kommt. Kreativ, lustig und kurz.
- **Story (Vorschlag von Claude Code):** Fünf Bilder, rund 40 Sekunden.
  1. Zürich, 21:47 Uhr: Cloudi treibt gelangweilt über den Dächern, noch ohne Beine (nur der Kopf).
  2. Unten am See laufen Läufer:innen. Cloudi denkt an die Wolken-Sohle der Schuhe: «Ich BIN eine Wolke! Warum laufe ICH nicht?»
  3. Eine Lieferdrohne mit einem Schuhkarton von On gerät in eine Windböe, der Karton fällt Cloudi auf den Kopf (BONK). Die Drohne: «Zugestellt. Bitte bewerten Sie Ihre Lieferung.»
  4. Im Karton: Cloudmonster. Cloudi wachsen Beine, die Schuhe werden lila, erster Perfect-Sprung von der federnden Wolke.
  5. Über den Wolken: Hinter Cloudi beginnt der Zerfall. «Lauf bis zum Sonnenaufgang!» und «Mit On hebst du ab.» Danach folgt die Karte von Level 1.
- **Umsetzung (Claude Code):** Neue Szene `src/scenes/StoryScene.js`, Werte in `gameConfig.story`, Texte in `de.story`. Kommt nur beim ersten Start von Level 1 von selbst (`SaveManager.storySeen`), «Fortschritt löschen» zeigt sie wieder. Tippen oder Leertaste springt zum nächsten Bild, «Überspringen» oder Escape beendet. Knopf «Story» auf dem Titelbild spielt den Prolog nochmals. Im Debug-Modus startet `?story=1` den Prolog direkt. Gebaut aus vorhandenen Grafiken (Hintergründe Level 1, Wolken, Figur, Schuhkarton, Schuhkarte) und dem Zerfall aus dem Spiel. Cloudi ohne Beine: Die Figur wird oben beschnitten, die Beine «wachsen», indem der Beschnitt aufgeht. Neu ist nur ein Platzhalter für die Lieferdrohne (`story_drone`, 2 Bilder).
- **Tests:** Neue Datei `tests/story.test.js` (jedes Bild hat Werte und Untertitel, Gesamtdauer höchstens 45 s, Sprechblasen sind fertig getippt, bevor das Bild wechselt, Textregeln) und ein Test für das Speichern von `storySeen`. 8 Testdateien, 87 Tests grün. `npm run build` läuft durch. Im Browser alle fünf Bilder, Überspringen, den Ablauf mit leerem Spielstand (Prolog, danach Intro-Karte, beim zweiten Mal direkt Intro-Karte) und den Knopf «Story» (zurück zum Titel) geprüft.
- **Probleme und Lösungen:** Die Methoden für Bild 3 und 4 hiessen `drone` und `shoes`, gleich wie Eigenschaften der Szene. Der Ablauf brach beim dritten Bild ab. Umbenannt in `shotDrone` usw. Sprechblasen und BONK-Schrift überdeckten sich: Positionen angepasst, alte Blasen werden ausgeblendet.
- **Abweichung vom Auftrag:** Zusätzliche Szene, nicht im ursprünglichen Auftrag. Mein Wunsch.
- **Offen:** Story selbst anschauen: Gefällt der Humor, ist das Tempo gut? Eigene Grafik für die Drohne zeichnen (`public/assets/final/story_drone.png`, 256 × 64, 2 Bilder). Kapitel 4 «Geschichte und Szenario» im GDD und das Prozessdokument um den Prolog ergänzen.

**Nachtrag 08.12.2026, Nachmittag: Prolog live gestellt**

- **Meine Anweisung:** Den Prolog live stellen.
- **Ausgangslage:** Dieser Ordner war nicht auf dem Stand von GitHub. Auf GitHub lagen fünf neuere Commits (Upload zu Hostpoint, Turm nach oben, Zerfall von unten), die hier fehlten. Live war der GitHub-Stand ohne Prolog.
- **Umsetzung (Claude Code):** Prolog lokal gesichert, GitHub-Stand zusammengeführt (Konflikt nur in dieser Datei, beide Teile übernommen). Bild 5 an den neuen Zerfall angepasst: kleiner Wolkenturm im Zickzack, die Front steigt von unten nach, Cloudi springt zum Schluss Wolke für Wolke nach oben. Texte: «Unter Cloudi zerbröckelt die Nacht» und «Klettere bis zum Sonnenaufgang!». Werte in `gameConfig.story.tower` und `gameConfig.story.front`.
- **Geprüft:** 86 Tests grün, Build läuft, im Browser Bild 5 und der Start von Level 1 mit dem neuen Stand.
- **Offen:** Vor der nächsten Arbeit in diesem Ordner zuerst `git pull`, damit es nicht wieder zwei Stände gibt.


**Nachtrag 08.12.2026, Nachmittag: Blitze nur in ihrem Abschnitt, Eis nur mit Grip**

- **Meine Anweisung:** Die Blitze in Level 2 wirkten über die ganze Karte. Sie sollen nur dort treffen, wo sie angezeigt werden, weiter oben nicht mehr. Auf Eis soll nur der Grip-Schuh (Cloudultra) gut halten. Mit den anderen Schuhen rutscht man weg, so dass man nur mit Grip weiterkommt.
- **Ursache Blitze:** Seit dem Umbau zum Turm reichte die Trefferzone eines Blitzes vom oberen Bildrand bis zu seiner Wolke. Wer weiter oben über derselben Stelle lief, wurde ebenfalls getroffen.
- **Umsetzung Blitze (Claude Code):** Jeder Blitz hat jetzt eine Obergrenze `top` (`buildLevel.js`): höchstens `bolt.reach` (330 px) über seiner Wolke und immer unter der nächsten Wolke darüber (`bolt.underCloud`). Gezeichnet wird der Blitz nur in diesem Band, oben sitzt eine kleine Gewitterwolke, die beim Warnen und beim Einschlag gelb leuchtet. Trefferprüfung und Warnstriche gelten nur im Band.
- **Umsetzung Eis (Claude Code):** Werte in `gameConfig.cloud.ice`. Ohne Cloudultra: Anlaufen und Bremsen nur mit 5 % der normalen Kraft (`grip`), Cloudi rutscht immer mit mindestens 170 px/s weiter (`slideMin`) und kann nicht anhalten. Der Absprung zählt nur als normaler Sprung (kein Perfect, keine Super-Federung, kein Dash in der Luft) und hat nur 60 % des Tempos (`slipJump`). Im Spiel erscheint «Kein Halt!». Mit Cloudultra bleibt Cloudi auf Eis stehen und springt normal. Hinweistext zum Eis angepasst.
- **Tests:** Zwei neue Tests: Blitze treffen nur über ihrer eigenen Wolke (keine andere Wolke liegt im Band) und von keiner Eiswolke kommt man ohne Grip weiter. 88 Tests grün, Build läuft. Im Browser geprüft: Blitz endet an der kleinen Gewitterwolke, auf Eis rutscht Cloudi mit Cloudmonster weiter (170 px/s) und springt nur halb so hoch, mit Cloudultra steht Cloudi still und springt Perfect. Cloudultra liegt in Level 2 im ersten Abschnitt, also vor dem ersten Eis.
- **Offen:** Selbst spielen: Ist das Rutschen zu hart oder zu weich? Stellschrauben `cloud.ice` und `bolt.reach`.

**Nachtrag 08.12.2026, Nachmittag: Federwolken (nur mit Cloudmonster)**

- **Meine Anweisung:** Manche Sprünge sollen nur mit dem ersten Schuh (Cloudmonster, Federung) zu schaffen sein, damit man im Level öfter den Schuh wechseln muss.
- **Idee (Claude Code):** Neuer Wolkentyp «Federwolke», als Gegenstück zum Eis: Eis braucht Cloudultra, die Federwolke braucht Cloudmonster. Bisher machte Cloudmonster nur Perfect-Sprünge 8 % stärker. Ein Sprung nur mit diesem Bonus hätte zusätzlich perfektes Timing verlangt und wäre kaum fair gewesen.
- **Umsetzung (Claude Code):** Werte in `gameConfig.cloud.spring`. Mit Cloudmonster ist jeder Absprung von der Federwolke ein Mega-Sprung mit mindestens 1,5 × Sprungtempo, egal wie das Timing war («Mega-Federung!»). Mit Cloudultra oder Cloudboom federt die Wolke kaum, es kommt nur die Hälfte der Energie zurück, auch im Flow («Zu weich!»). Die nächste Wolke liegt 440 px (Level 2) bzw. 470 px (Level 3, wegen des Dash) höher. Neue Abschnitte `l2_spring`, `l2_ice_spring` (erst Eis mit Cloudultra, gleich danach Federwolke mit Cloudmonster) und `l3_spring` (zweimal in Level 3). Checkpoints, Ziel und Hinweise in den Level-Dateien nachgezogen. Neue Grafik (Platzhalter): violett wie Cloudmonster, Pfeile nach oben in Lime, Sprungfedern darunter. Hinweis beim ersten Auftreten, Text zu Cloudmonster angepasst.
- **Tests:** Neuer Test: Von jeder Federwolke ist die nächste Wolke mit Cloudmonster ohne Perfect erreichbar, ohne Cloudmonster nicht, auch nicht im Flow, mit Dash oder direkt von der Wolke davor. 89 Tests grün, Build läuft. Level 2 ist jetzt 732 m hoch, Level 3 728 m. Im Browser geprüft: Absprungtempo mit Cloudmonster 1230 px/s, mit Cloudultra und Cloudboom 580 px/s (normal 820), Hinweise und Grafik sichtbar.
- **Abweichung vom Auftrag:** Neuer Wolkentyp, nicht im ursprünglichen Auftrag. Mein Wunsch.
- **Offen:** Selbst spielen: Ist der Wechsel Eis zu Federwolke gut machbar? Zielzeit des Pace-Ghosts in Level 3 prüfen (das Level ist länger geworden). Eigene Grafik für die Federwolke möglich (`public/assets/final/cloud_spring_s/m/l.png`).

## Sitzung 09.12.2026: Musik von Artlist, Level-Intro im Stil von On, Schuhe nach echten Modellen

**Meine Anweisungen:** Vier Soundtracks, die ich bei Artlist ausgesucht und heruntergeladen habe, in die drei Level und das Titelbild einbauen, und in GDD und Prozessdokument ergänzen, dass die Musik von Artlist stammt. Die Seiten vor den Leveln stärker an On anpassen und drei echte Schuhe von On verwenden, die zu den Leveln passen.

**Musik (Umsetzung Claude Code):**
- Die WAV-Dateien lagen in `dist/assets/music`. Dieser Ordner wird bei jedem Build gelöscht, deshalb zuerst nach `assets-src/music/` kopiert (nicht in Git, je 50 bis 70 MB).
- Zuordnung nach Pegel und Verlauf (gemessen, nicht gehört): Titelbild, Levelauswahl, Prolog und Finale nuer self, «Waves» (am ruhigsten); Level 1 Lance Conrad, «Orb»; Level 2 Nic M, «Its In My Head»; Level 3 NAEMS, «In Your Face», Instrumental (am lautesten und gleichmässigsten, passt zum Renntag).
- Für das Web umgewandelt: Stille am Anfang und Ende gekürzt (nahtlose Schleife), Lautstärke auf etwa gleiches Niveau gebracht, als AAC (`.m4a`, 160 kbit/s) gespeichert, je 4 bis 5 MB. Dateien `public/assets/final/music_*.m4a`, `m4a` neu in `AUDIO_EXT`.
- Die Level-Musik lädt erst vor dem jeweiligen Level (wie die Parallax-Ebenen) und wird danach wieder freigegeben. Sonst lägen alle vier Stücke entpackt im Speicher (je rund 90 MB).
- Das Finale nutzt jetzt die Titelmusik, die berechnete Finalmusik ist entfernt. `AudioManager.music` startet nur, wenn der Track geladen ist.
- Im Browser geprüft: Titelbild spielt «Waves», Level 2 lädt und spielt «Its In My Head», die Musik von Level 3 wird dabei freigegeben.

**Schuhe (Umsetzung Claude Code):** Cloudmonster (Strasse), Cloudultra (Trail) und Cloudboom Strike (Wettkampf) sind bereits echte Modelle von On und passen zu den Leveln und Fähigkeiten. Deshalb habe ich die Namen behalten und die Grafiken nach den echten Merkmalen neu gezeichnet (`scripts/lib/onShoes.mjs`, ohne Logo): Cloudmonster mit sehr dicker Sohle und grossen, hohlen CloudTec-Elementen, Cloudultra mit Stollen, Zehenschutz und Schnellschnürung, Cloudboom Strike mit Strick-Schaft und Carbon-Speedboard. Gleiche Zeichnung für Infokarte, Prolog, Abschluss und die Schuh-Symbole im HUD. Beschreibungen in `de.shoes` nach den echten Modellen.

**Level-Intro (Umsetzung Claude Code):** Neu aufgebaut wie eine Produktseite von On: links auf dem abgedunkelten Level-Hintergrund Level, Name, Ort, Stimmung und Neues (grosse Schrift, viel Luft, feine Linie), rechts eine helle Produktkarte mit freigestelltem Schuh, Kategorie, Name, Beschreibung, Fähigkeit im Spiel und einem schwarzen Start-Knopf. Farben in `gameConfig.ui.onCard`.

**Dokumente:** GDD Kapitel 5 (Musik von Artlist mit Titeln). Prozessdokument: Kapitel 7 Audioquellen (Text und Tabelle mit allen vier Stücken, Lizenz über Artlist), «Wer hat was gemacht» und neue Log-Zeile 09.12.2026.

**Tests:** 89 Tests grün, Build läuft.

**Abweichung vom Auftrag:** Lizenzierte Musik statt eigener, berechneter Musik. Mein Wunsch.

**Offen:**
- Selbst anhören: Passt die Zuordnung der Stücke? Tauschen geht über die Dateinamen in `public/assets/final/`.
- Lizenz bei Artlist für die Abgabe bestätigen.
- Bildlegenden im Prozessdokument zu den neuen Schuhgrafiken und zum Intro ergänzen, falls gewünscht.

**Nachtrag 09.12.2026: Lautstärke stufenlos**

- **Meine Anweisung:** Musik- und Effektlautstärke getrennt und stufenlos einstellen können.
- **Umsetzung (Claude Code):** In den Einstellungen (Titel und Pause) gab es schon zwei getrennte Werte, aber nur in 10-%-Schritten mit − und +. Jetzt sind es Schieberegler: Leiste antippen oder den Knopf ziehen, daneben die Anzeige in Prozent. − und + bleiben für feine Schritte (5 %, `gameConfig.audio.volumeStep`). Gespeichert wird auf ganze Prozent genau. Die Musik ändert sich beim Ziehen sofort hörbar, der Probeton für die Effekte kommt erst beim Loslassen. Rechnung in `src/ui/sliderMath.js`, Test `tests/slider.test.js`.
- **Geprüft:** 92 Tests grün, Build läuft. Im Browser gezogen und angetippt: Werte wie 32 % werden gespeichert.

**Nachtrag 09.12.2026: Musik Level 1 ab dem Drop**

- **Meine Anweisung:** Der Soundtrack von Level 1 soll eher beim Drop beginnen, der Anfang ist zu langsam.
- **Umsetzung (Claude Code):** Den Drop in «Orb» über den Verlauf von Bass und Lautstärke gesucht: Ab 56,88 s bleibt die Energie dauerhaft hoch (bei 33 s gibt es nur einen einzelnen Schlag). Die Datei beginnt jetzt 20 ms vor dem Drop mit kurzem Einblenden, die Schleife springt wieder an den Drop. Lautstärke wie bei den anderen Stücken angeglichen. Neue Länge 3:20 statt 4:17. Original unverändert in `assets-src/music/`.
- **Geprüft:** Die erste Sekunde liegt jetzt bei rund −13 dB statt −66 dB. 92 Tests grün, Build läuft.
- **Offen:** Selbst anhören, ob der Einstieg passt (Startpunkt lässt sich verschieben).
