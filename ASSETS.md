# Assets

Automatisch erzeugt von `scripts/build-assets.mjs`. Nicht von Hand bearbeiten.

Stand: 14 von 93 Assets sind eigene Dateien.

Eigene Datei einbinden: Datei mit dem Schlüssel als Namen in `public/assets/final/` legen,
z. B. `public/assets/final/feather.png`, dann `npm run assets` (läuft bei `npm run dev` automatisch).
Spritesheets: alle Frames in einer Reihe nebeneinander, von links nach rechts.

| Schlüssel | Dateiname | Masse (px) | Frames | Status | Beschreibung |
|---|---|---|---|---|---|
| nimbus_run | nimbus_run.png | 1152 × 128 | 8 à 144 × 128 | eigene Datei | Nimbus Laufzyklus |
| nimbus_jump | nimbus_jump.png | 288 × 128 | 2 à 144 × 128 | eigene Datei | Nimbus Absprung, Steigen |
| nimbus_fall | nimbus_fall.png | 144 × 128 |  | eigene Datei | Nimbus Fallen |
| nimbus_land | nimbus_land.png | 144 × 128 |  | eigene Datei | Nimbus Landung, gestaucht |
| nimbus_hurt | nimbus_hurt.png | 144 × 128 |  | eigene Datei | Nimbus Treffer |
| nimbus_run_shoes | nimbus_run_shoes.png | 1152 × 128 | 8 à 144 × 128 | eigene Datei | Nur die Schuhe zu nimbus_run (weiss, wird eingefärbt) |
| nimbus_jump_shoes | nimbus_jump_shoes.png | 288 × 128 | 2 à 144 × 128 | eigene Datei | Nur die Schuhe zu nimbus_jump |
| nimbus_fall_shoes | nimbus_fall_shoes.png | 144 × 128 |  | eigene Datei | Nur die Schuhe zu nimbus_fall |
| nimbus_land_shoes | nimbus_land_shoes.png | 144 × 128 |  | eigene Datei | Nur die Schuhe zu nimbus_land |
| nimbus_hurt_shoes | nimbus_hurt_shoes.png | 144 × 128 |  | eigene Datei | Nur die Schuhe zu nimbus_hurt |
| cloud_normal_s | cloud_normal_s.png / webp / jpg / svg | 256 × 128 |  | Platzhalter | Normale Wolke, weiss und weich (S) |
| cloud_normal_m | cloud_normal_m.png / webp / jpg / svg | 512 × 128 |  | Platzhalter | Normale Wolke, weiss und weich (M) |
| cloud_normal_l | cloud_normal_l.png / webp / jpg / svg | 768 × 128 |  | Platzhalter | Normale Wolke, weiss und weich (L) |
| cloud_storm_s | cloud_storm_s.png / webp / jpg / svg | 256 × 128 |  | Platzhalter | Sturmwolke, grau und ausgefranst (S) |
| cloud_storm_m | cloud_storm_m.png / webp / jpg / svg | 512 × 128 |  | Platzhalter | Sturmwolke, grau und ausgefranst (M) |
| cloud_storm_l | cloud_storm_l.png / webp / jpg / svg | 768 × 128 |  | Platzhalter | Sturmwolke, grau und ausgefranst (L) |
| cloud_rain_s | cloud_rain_s.png / webp / jpg / svg | 256 × 128 |  | Platzhalter | Regenwolke, blaugrau (S) |
| cloud_rain_m | cloud_rain_m.png / webp / jpg / svg | 512 × 128 |  | Platzhalter | Regenwolke, blaugrau (M) |
| cloud_rain_l | cloud_rain_l.png / webp / jpg / svg | 768 × 128 |  | Platzhalter | Regenwolke, blaugrau (L) |
| cloud_speed_s | cloud_speed_s.png / webp / jpg / svg | 256 × 128 |  | Platzhalter | Speed-Wolke, weiss mit Akzentstreifen (S) |
| cloud_speed_m | cloud_speed_m.png / webp / jpg / svg | 512 × 128 |  | Platzhalter | Speed-Wolke, weiss mit Akzentstreifen (M) |
| cloud_speed_l | cloud_speed_l.png / webp / jpg / svg | 768 × 128 |  | Platzhalter | Speed-Wolke, weiss mit Akzentstreifen (L) |
| cloud_ice_s | cloud_ice_s.png / webp / jpg / svg | 256 × 128 |  | Platzhalter | Eiswolke, rutschig, hellblau mit Eiszapfen (S) |
| cloud_ice_m | cloud_ice_m.png / webp / jpg / svg | 512 × 128 |  | Platzhalter | Eiswolke, rutschig, hellblau mit Eiszapfen (M) |
| cloud_ice_l | cloud_ice_l.png / webp / jpg / svg | 768 × 128 |  | Platzhalter | Eiswolke, rutschig, hellblau mit Eiszapfen (L) |
| cloud_crumble_s | cloud_crumble_s.png / webp / jpg / svg | 256 × 128 |  | Platzhalter | Zerfallende Wolke, mit Rissen (S) |
| cloud_crumble_m | cloud_crumble_m.png / webp / jpg / svg | 512 × 128 |  | Platzhalter | Zerfallende Wolke, mit Rissen (M) |
| cloud_crumble_l | cloud_crumble_l.png / webp / jpg / svg | 768 × 128 |  | Platzhalter | Zerfallende Wolke, mit Rissen (L) |
| cloud_spring_s | cloud_spring_s.png / webp / jpg / svg | 256 × 128 |  | Platzhalter | Federwolke, violett mit Sprungfedern (nur Cloudmonster federt hoch) (S) |
| cloud_spring_m | cloud_spring_m.png / webp / jpg / svg | 512 × 128 |  | Platzhalter | Federwolke, violett mit Sprungfedern (nur Cloudmonster federt hoch) (M) |
| cloud_spring_l | cloud_spring_l.png / webp / jpg / svg | 768 × 128 |  | Platzhalter | Federwolke, violett mit Sprungfedern (nur Cloudmonster federt hoch) (L) |
| thunder | thunder.png / webp / jpg / svg | 1024 × 192 | 4 à 256 × 192 | Platzhalter | Gewitterwolke mit Blitz |
| bolt_strike | bolt_strike.png / webp / jpg / svg | 96 × 192 |  | Platzhalter | Blitzeinschlag, senkrecht nahtlos kachelbar (wird nach oben wiederholt) |
| bolt_marker | bolt_marker.png / webp / jpg / svg | 128 × 64 |  | Platzhalter | Warnung vor dem Blitzeinschlag (Zielpunkt auf der Wolke) |
| feather | feather.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Feder |
| cloud_element | cloud_element.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Verstecktes Cloud-Element |
| old_shoe | old_shoe.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Alter Schuh (Level 3) |
| checkpoint | checkpoint.png / webp / jpg / svg | 96 × 160 |  | Platzhalter | Verpflegungsposten (Checkpoint) |
| finish | finish.png / webp / jpg / svg | 256 × 400 |  | Platzhalter | Zielbogen |
| bg_l1_sky | bg_l1_sky.png / webp / jpg / svg | 1280 × 720 |  | Platzhalter | Himmel City Run, statisch |
| bg_l1_far | bg_l1_far.png / webp / jpg / svg | 2560 × 720 |  | Platzhalter | Ferne Ebene City Run, kachelbar, transparent, Parallaxe 0,1 |
| bg_l1_mid | bg_l1_mid.png / webp / jpg / svg | 2560 × 720 |  | Platzhalter | Mittlere Ebene City Run, kachelbar, transparent, Parallaxe 0,3 |
| bg_l1_near | bg_l1_near.png / webp / jpg / svg | 2560 × 720 |  | Platzhalter | Nahe Ebene City Run, kachelbar, transparent, Parallaxe 0,6 |
| bg_l2_sky | bg_l2_sky.png / webp / jpg / svg | 1280 × 720 |  | Platzhalter | Himmel Trail Run, statisch |
| bg_l2_far | bg_l2_far.png / webp / jpg / svg | 2560 × 720 |  | Platzhalter | Ferne Ebene Trail Run, kachelbar, transparent, Parallaxe 0,1 |
| bg_l2_mid | bg_l2_mid.png / webp / jpg / svg | 2560 × 720 |  | Platzhalter | Mittlere Ebene Trail Run, kachelbar, transparent, Parallaxe 0,3 |
| bg_l2_near | bg_l2_near.png / webp / jpg / svg | 2560 × 720 |  | Platzhalter | Nahe Ebene Trail Run, kachelbar, transparent, Parallaxe 0,6 |
| bg_l3_sky | bg_l3_sky.png / webp / jpg / svg | 1280 × 720 |  | Platzhalter | Himmel Race Day, statisch |
| bg_l3_far | bg_l3_far.png / webp / jpg / svg | 2560 × 720 |  | Platzhalter | Ferne Ebene Race Day, kachelbar, transparent, Parallaxe 0,1 |
| bg_l3_mid | bg_l3_mid.png / webp / jpg / svg | 2560 × 720 |  | Platzhalter | Mittlere Ebene Race Day, kachelbar, transparent, Parallaxe 0,3 |
| bg_l3_near | bg_l3_near.png / webp / jpg / svg | 2560 × 720 |  | Platzhalter | Nahe Ebene Race Day, kachelbar, transparent, Parallaxe 0,6 |
| title_logo | title_logo.png / webp / jpg / svg | 800 × 240 |  | Platzhalter | Schriftzug «Cloud Runner» |
| title_bg | title_bg.png / webp / jpg / svg | 1280 × 720 |  | Platzhalter | Titelbild |
| finale_bg | finale_bg.png / webp / jpg / svg | 1280 × 720 |  | Platzhalter | Sonnenaufgang über dem Wolkenmeer |
| shoe_l1 | shoe_l1.png / webp / jpg / svg | 600 × 400 |  | Platzhalter | Schuh Level 1 für die Infokarte |
| shoe_l2 | shoe_l2.png / webp / jpg / svg | 600 × 400 |  | Platzhalter | Schuh Level 2 für die Infokarte |
| shoe_l3 | shoe_l3.png / webp / jpg / svg | 600 × 400 |  | Platzhalter | Schuh Level 3 für die Infokarte |
| icon_heart | icon_heart.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Herz (Leben) |
| icon_flow | icon_flow.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Flow-Symbol |
| icon_pause | icon_pause.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Pause-Symbol |
| icon_sound | icon_sound.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Ton-Symbol |
| icon_shoe_monster | icon_shoe_monster.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Schuh-Symbol Cloudmonster (Mega-Federung) |
| icon_shoe_ultra | icon_shoe_ultra.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Schuh-Symbol Cloudultra (Grip) |
| icon_shoe_boom | icon_shoe_boom.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Schuh-Symbol Cloudboom Strike (Sprint-Dash) |
| pickup_shoe | pickup_shoe.png / webp / jpg / svg | 64 × 64 |  | Platzhalter | Schuhkarton zum Einsammeln (neuer Schuh) |
| story_drone | story_drone.png / webp / jpg / svg | 256 × 64 | 2 à 128 × 64 | Platzhalter | Lieferdrohne für den Prolog, 2 Bilder: Rotoren drehen |
| particle_spark | particle_spark.png / webp / jpg / svg | 16 × 16 |  | Platzhalter | Funken-Partikel |
| particle_rain | particle_rain.png / webp / jpg / svg | 8 × 24 |  | Platzhalter | Regentropfen-Partikel |
| particle_leaf | particle_leaf.png / webp / jpg / svg | 24 × 24 |  | Platzhalter | Blatt-Partikel (Windwarnung) |
| music_title | music_title.m4a | Loop |  | eigene Datei | Musik Titel, Levelauswahl, Prolog und Finale (Artlist: nuer self, «Waves») |
| music_l1 | music_l1.m4a | Loop |  | eigene Datei | Musik Level 1 (Artlist: Lance Conrad, «Orb», ab dem Drop bei 0:57) |
| music_l2 | music_l2.m4a | Loop |  | eigene Datei | Musik Level 2 (Artlist: Nic M, «Its In My Head») |
| music_l3 | music_l3.m4a | Loop |  | eigene Datei | Musik Level 3 (Artlist: NAEMS, «In Your Face», Instrumental) |
| sfx_jump | sfx_jump.mp3 / ogg / wav | kurz |  | Platzhalter | Sprung |
| sfx_land | sfx_land.mp3 / ogg / wav | kurz |  | Platzhalter | Landung |
| sfx_spring | sfx_spring.mp3 / ogg / wav | kurz |  | Platzhalter | Ansteigender Timing-Ton beim Einfedern |
| sfx_good | sfx_good.mp3 / ogg / wav | kurz |  | Platzhalter | Good-Sprung |
| sfx_perfect | sfx_perfect.mp3 / ogg / wav | kurz |  | Platzhalter | Perfect-Sprung |
| sfx_feather | sfx_feather.mp3 / ogg / wav | kurz |  | Platzhalter | Feder gesammelt |
| sfx_element | sfx_element.mp3 / ogg / wav | kurz |  | Platzhalter | Cloud-Element gesammelt |
| sfx_hurt | sfx_hurt.mp3 / ogg / wav | kurz |  | Platzhalter | Treffer |
| sfx_checkpoint | sfx_checkpoint.mp3 / ogg / wav | kurz |  | Platzhalter | Checkpoint erreicht |
| sfx_flow | sfx_flow.mp3 / ogg / wav | kurz |  | Platzhalter | Flow-Modus startet |
| sfx_wind | sfx_wind.mp3 / ogg / wav | kurz |  | Platzhalter | Windböe |
| sfx_thunder | sfx_thunder.mp3 / ogg / wav | kurz |  | Platzhalter | Donner |
| sfx_win | sfx_win.mp3 / ogg / wav | kurz |  | Platzhalter | Level geschafft |
| sfx_lose | sfx_lose.mp3 / ogg / wav | kurz |  | Platzhalter | Level verloren |
| sfx_click | sfx_click.mp3 / ogg / wav | kurz |  | Platzhalter | Knopf-Klick |
| sfx_dash | sfx_dash.mp3 / ogg / wav | kurz |  | Platzhalter | Sprint-Dash (Cloudboom Strike) |
| sfx_slam | sfx_slam.mp3 / ogg / wav | kurz |  | Platzhalter | Sturzflug startet |
| sfx_impact | sfx_impact.mp3 / ogg / wav | kurz |  | Platzhalter | Stampf-Landung nach dem Sturzflug |
| sfx_switch | sfx_switch.mp3 / ogg / wav | kurz |  | Platzhalter | Schuh wechseln |
| sfx_warn | sfx_warn.mp3 / ogg / wav | kurz |  | Platzhalter | Warnton vor dem Blitzeinschlag |
