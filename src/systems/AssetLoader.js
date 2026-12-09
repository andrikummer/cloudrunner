// Lädt Assets aus dem Manifest. Die grossen Parallax-Ebenen (bg_lN_far/mid/near) und die
// Level-Musik (music_lN) werden erst vor dem jeweiligen Level geladen und die der anderen Level
// freigegeben: so braucht das Spiel auf dem Smartphone viel weniger Speicher und startet schneller.

const LEVEL_LAYER = /^bg_l(\d)_(far|mid|near)$/;
const LEVEL_MUSIC = /^music_l(\d)$/;

/** Gehört das Asset zu einem bestimmten Level? Gibt die Levelnummer zurück, sonst 0. */
function levelOf(key) {
  const m = key.match(LEVEL_LAYER) || key.match(LEVEL_MUSIC);
  return m ? Number(m[1]) : 0;
}

export function isLevelLayer(key) {
  return levelOf(key) > 0;
}

function loaded(scene, a) {
  return a.type === 'audio' ? scene.cache.audio.exists(a.key) : scene.textures.exists(a.key);
}

/** Eine Datei in den Loader der Szene einreihen (eigene Datei oder Platzhalter) */
export function queueAsset(scene, a, usePlaceholder = false) {
  const showLabels = scene.registry.get('showLabels');
  const placeholder = showLabels ? a.placeholder : a.placeholderNoLabel || a.placeholder;
  if (a.type === 'audio') {
    scene.load.audio(a.key, usePlaceholder ? [a.placeholder] : a.urls);
    return;
  }
  const url = usePlaceholder || a.source === 'placeholder' ? placeholder : a.url;
  if (a.type === 'spritesheet') scene.load.spritesheet(a.key, url, { frameWidth: a.frameWidth, frameHeight: a.frameHeight });
  else scene.load.image(a.key, url);
}

/** Falls eine eigene Datei nicht lädt, wird der Platzhalter nachgeladen */
export function fallbackOnError(scene) {
  if (scene.load.cloudRunnerFallback) return;
  scene.load.cloudRunnerFallback = true;
  const manifest = scene.registry.get('manifest');
  const byKey = new Map(manifest.assets.map((a) => [a.key, a]));
  const retried = new Set();
  scene.load.on('loaderror', (file) => {
    const a = byKey.get(file.key);
    if (!a || a.source !== 'final' || retried.has(a.key)) return;
    retried.add(a.key);
    console.warn(`Eigene Datei für «${a.key}» konnte nicht geladen werden, Platzhalter wird verwendet.`);
    queueAsset(scene, a, true);
  });
}

/** Ebenen und Musik von Level n laden (im preload() einer Szene aufrufen) */
export function queueLevelLayers(scene, n) {
  const manifest = scene.registry.get('manifest');
  for (const a of manifest.assets) if (levelOf(a.key) === n && !loaded(scene, a)) queueAsset(scene, a);
}

/** Ebenen und Musik aller anderen Level freigeben */
export function releaseOtherLayers(scene, n) {
  const manifest = scene.registry.get('manifest');
  for (const a of manifest.assets) {
    const l = levelOf(a.key);
    if (!l || l === n || !loaded(scene, a)) continue;
    if (a.type === 'audio') {
      // läuft der Track noch (Überblendung), erst beim nächsten Mal freigeben
      if (scene.sound.getAll(a.key).some((s) => s.isPlaying)) continue;
      scene.sound.removeByKey(a.key);
      scene.cache.audio.remove(a.key);
    } else scene.textures.remove(a.key);
  }
}
