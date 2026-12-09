// Liste aller Assets des Spiels.
// Wird vom Skript scripts/build-assets.mjs (Node) und vom Spiel gelesen,
// darf deshalb nichts aus Phaser importieren.
//
// Eigene Datei einbinden: Datei mit gleichem Schlüssel und gleichen Massen
// in public/assets/final/ legen, z. B. public/assets/final/feather.png

export const IMAGE_EXT = ['png', 'webp', 'jpg', 'jpeg', 'svg'];
export const AUDIO_EXT = ['mp3', 'ogg', 'm4a', 'wav'];

const img = (key, width, height, desc, extra = {}) => ({ key, type: 'image', width, height, desc, ...extra });

const sheet = (key, frameWidth, frameHeight, frames, desc) => ({
  key,
  type: 'spritesheet',
  width: frameWidth * frames,
  height: frameHeight,
  frameWidth,
  frameHeight,
  frames,
  desc,
});

const audio = (key, desc, loop = false) => ({ key, type: 'audio', loop, desc });

const CLOUD_TYPES = {
  normal: 'Normale Wolke, weiss und weich',
  storm: 'Sturmwolke, grau und ausgefranst',
  rain: 'Regenwolke, blaugrau',
  speed: 'Speed-Wolke, weiss mit Akzentstreifen',
  ice: 'Eiswolke, rutschig, hellblau mit Eiszapfen',
  crumble: 'Zerfallende Wolke, mit Rissen',
  spring: 'Federwolke, violett mit Sprungfedern (nur Cloudmonster federt hoch)',
};
const CLOUD_SIZES = { s: 256, m: 512, l: 768 };

const clouds = Object.entries(CLOUD_TYPES).flatMap(([type, desc]) =>
  Object.entries(CLOUD_SIZES).map(([size, w]) => img(`cloud_${type}_${size}`, w, 128, `${desc} (${size.toUpperCase()})`)),
);

const LEVEL_NAMES = { 1: 'City Run', 2: 'Trail Run', 3: 'Race Day' };
const backgrounds = [1, 2, 3].flatMap((n) => [
  img(`bg_l${n}_sky`, 1280, 720, `Himmel ${LEVEL_NAMES[n]}, statisch`),
  img(`bg_l${n}_far`, 2560, 720, `Ferne Ebene ${LEVEL_NAMES[n]}, kachelbar, transparent, Parallaxe 0,1`, { tile: true }),
  img(`bg_l${n}_mid`, 2560, 720, `Mittlere Ebene ${LEVEL_NAMES[n]}, kachelbar, transparent, Parallaxe 0,3`, { tile: true }),
  img(`bg_l${n}_near`, 2560, 720, `Nahe Ebene ${LEVEL_NAMES[n]}, kachelbar, transparent, Parallaxe 0,6`, { tile: true }),
]);

export const assetSpec = [
  // Spielfigur: Frames 144 × 128, Füsse auf 126 px, Kopfmitte auf 79 px (siehe gameConfig.player)
  sheet('nimbus_run', 144, 128, 8, 'Nimbus Laufzyklus'),
  sheet('nimbus_jump', 144, 128, 2, 'Nimbus Absprung, Steigen'),
  img('nimbus_fall', 144, 128, 'Nimbus Fallen'),
  img('nimbus_land', 144, 128, 'Nimbus Landung, gestaucht'),
  img('nimbus_hurt', 144, 128, 'Nimbus Treffer'),
  // Schuh-Ebenen: nur die Schuhe, genau deckungsgleich zum Sheet darüber, möglichst weiss.
  // Das Spiel färbt sie je nach getragenem Schuh ein (gameConfig.shoes.<schuh>.tint).
  sheet('nimbus_run_shoes', 144, 128, 8, 'Nur die Schuhe zu nimbus_run (weiss, wird eingefärbt)'),
  sheet('nimbus_jump_shoes', 144, 128, 2, 'Nur die Schuhe zu nimbus_jump'),
  img('nimbus_fall_shoes', 144, 128, 'Nur die Schuhe zu nimbus_fall'),
  img('nimbus_land_shoes', 144, 128, 'Nur die Schuhe zu nimbus_land'),
  img('nimbus_hurt_shoes', 144, 128, 'Nur die Schuhe zu nimbus_hurt'),

  // Wolken und Hindernisse
  ...clouds,
  sheet('thunder', 256, 192, 4, 'Gewitterwolke mit Blitz'),
  img('bolt_strike', 96, 192, 'Blitzeinschlag, senkrecht nahtlos kachelbar (wird nach oben wiederholt)'),
  img('bolt_marker', 128, 64, 'Warnung vor dem Blitzeinschlag (Zielpunkt auf der Wolke)'),

  // Sammelobjekte und Streckenobjekte
  img('feather', 64, 64, 'Feder'),
  img('cloud_element', 64, 64, 'Verstecktes Cloud-Element'),
  img('old_shoe', 64, 64, 'Alter Schuh (Level 3)'),
  img('checkpoint', 96, 160, 'Verpflegungsposten (Checkpoint)'),
  img('finish', 256, 400, 'Zielbogen'),

  // Hintergründe
  ...backgrounds,

  // Menüs
  img('title_logo', 800, 240, 'Schriftzug «Cloud Runner»'),
  img('title_bg', 1280, 720, 'Titelbild'),
  img('finale_bg', 1280, 720, 'Sonnenaufgang über dem Wolkenmeer'),
  img('shoe_l1', 600, 400, 'Schuh Level 1 für die Infokarte'),
  img('shoe_l2', 600, 400, 'Schuh Level 2 für die Infokarte'),
  img('shoe_l3', 600, 400, 'Schuh Level 3 für die Infokarte'),

  // HUD
  img('icon_heart', 64, 64, 'Herz (Leben)'),
  img('icon_flow', 64, 64, 'Flow-Symbol'),
  img('icon_pause', 64, 64, 'Pause-Symbol'),
  img('icon_sound', 64, 64, 'Ton-Symbol'),
  img('icon_shoe_monster', 64, 64, 'Schuh-Symbol Cloudmonster (Mega-Federung)'),
  img('icon_shoe_ultra', 64, 64, 'Schuh-Symbol Cloudultra (Grip)'),
  img('icon_shoe_boom', 64, 64, 'Schuh-Symbol Cloudboom Strike (Sprint-Dash)'),
  img('pickup_shoe', 64, 64, 'Schuhkarton zum Einsammeln (neuer Schuh)'),

  // Cutscene vor Level 1 (Prolog)
  sheet('story_drone', 128, 64, 2, 'Lieferdrohne für den Prolog, 2 Bilder: Rotoren drehen'),

  // Partikel
  img('particle_spark', 16, 16, 'Funken-Partikel'),
  img('particle_rain', 8, 24, 'Regentropfen-Partikel'),
  img('particle_leaf', 24, 24, 'Blatt-Partikel (Windwarnung)'),

  // Musik (Loops)
  // Musik: Lizenz über Artlist (artlist.io), Originale in assets-src/music/
  audio('music_title', 'Musik Titel, Levelauswahl, Prolog und Finale (Artlist: nuer self, «Waves»)', true),
  audio('music_l1', 'Musik Level 1 (Artlist: Lance Conrad, «Orb», ab dem Drop bei 0:57)', true),
  audio('music_l2', 'Musik Level 2 (Artlist: Nic M, «Its In My Head»)', true),
  audio('music_l3', 'Musik Level 3 (Artlist: NAEMS, «In Your Face», Instrumental)', true),

  // Soundeffekte
  audio('sfx_jump', 'Sprung'),
  audio('sfx_land', 'Landung'),
  audio('sfx_spring', 'Ansteigender Timing-Ton beim Einfedern'),
  audio('sfx_good', 'Good-Sprung'),
  audio('sfx_perfect', 'Perfect-Sprung'),
  audio('sfx_feather', 'Feder gesammelt'),
  audio('sfx_element', 'Cloud-Element gesammelt'),
  audio('sfx_hurt', 'Treffer'),
  audio('sfx_checkpoint', 'Checkpoint erreicht'),
  audio('sfx_flow', 'Flow-Modus startet'),
  audio('sfx_wind', 'Windböe'),
  audio('sfx_thunder', 'Donner'),
  audio('sfx_win', 'Level geschafft'),
  audio('sfx_lose', 'Level verloren'),
  audio('sfx_click', 'Knopf-Klick'),
  audio('sfx_dash', 'Sprint-Dash (Cloudboom Strike)'),
  audio('sfx_slam', 'Sturzflug startet'),
  audio('sfx_impact', 'Stampf-Landung nach dem Sturzflug'),
  audio('sfx_switch', 'Schuh wechseln'),
  audio('sfx_warn', 'Warnton vor dem Blitzeinschlag'),
];

export default assetSpec;
