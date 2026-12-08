import path from 'node:path';
import { defineConfig } from 'vite';
import { buildAssets } from './scripts/build-assets.mjs';

// Baut das Manifest neu, sobald im Dev-Modus eine Datei in public/assets/final/
// oder die Asset-Liste geändert wird, und lädt die Seite neu.
function assetWatcher() {
  return {
    name: 'cloud-runner-assets',
    apply: 'serve',
    configureServer(server) {
      const finalDir = path.resolve('public/assets/final');
      const specFile = path.resolve('src/config/assetSpec.js');
      server.watcher.add([finalDir, specFile]);
      let timer = null;
      const onChange = (file) => {
        if (!file.startsWith(finalDir) && file !== specFile) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          const { final, total } = buildAssets({ quiet: true });
          server.config.logger.info(`Assets neu gebaut: ${final} von ${total} eigene Dateien`, { timestamp: true });
          server.ws.send({ type: 'full-reload' });
        }, 150);
      };
      server.watcher.on('add', onChange);
      server.watcher.on('change', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

export default defineConfig({
  // Relative Pfade, damit das Spiel in einem Unterordner oder auf GitHub Pages läuft
  base: './',
  server: { host: true },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
  plugins: [assetWatcher()],
  test: {
    include: ['tests/**/*.test.js'],
  },
});
