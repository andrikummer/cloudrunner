import { gameConfig } from '../config/gameConfig.js';

const PX = gameConfig.parallax;
const LAYERS = ['far', 'mid', 'near'];

// Vier Ebenen: statischer Himmel plus drei kachelbare Ebenen mit Parallaxe.
// Jede Ebene besteht aus zwei nebeneinanderliegenden Bildern, die weiterwandern.
// (TileSprites würden beim Kacheln die unterste Bildzeile oben als Linie zeigen.)
// Beim Steigen sinken die Ebenen ab, damit die Höhe spürbar wird.
export class Parallax {
  constructor(scene, level) {
    const { width, height } = scene.scale;
    this.sky = scene.add.image(0, 0, `bg_l${level}_sky`).setOrigin(0).setScrollFactor(0).setDepth(-100);
    this.sky.setDisplaySize(width, height);
    this.layers = LAYERS.map((name, i) => {
      const key = `bg_l${level}_${name}`;
      const images = [0, 1].map(() => scene.add.image(0, 0, key).setOrigin(0).setScrollFactor(0).setDepth(-90 + i * 10));
      return { images, factor: PX[name], w: images[0].width };
    });
    this.baseScrollY = null;
  }

  update(cam) {
    if (this.baseScrollY === null) this.baseScrollY = cam.scrollY;
    const climb = this.baseScrollY - cam.scrollY;
    for (const layer of this.layers) {
      const offset = (((cam.scrollX * layer.factor) % layer.w) + layer.w) % layer.w;
      const shift = climb * layer.factor * PX.verticalFactor;
      const y = Math.max(-PX.maxVerticalShift * 0.3, Math.min(PX.maxVerticalShift, shift));
      layer.images[0].setPosition(-offset, y);
      layer.images[1].setPosition(-offset + layer.w, y);
    }
  }
}
