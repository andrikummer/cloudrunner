import { describe, expect, it } from 'vitest';
import { readImageSize } from '../scripts/lib/imageSize.mjs';

function pngHeader(w, h) {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12);
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
}

function jpegHeader(w, h) {
  // SOI, APP0 (Länge 16), SOF0
  const app0 = Buffer.alloc(18);
  app0[0] = 0xff;
  app0[1] = 0xe0;
  app0.writeUInt16BE(16, 2);
  const sof = Buffer.alloc(19);
  sof[0] = 0xff;
  sof[1] = 0xc0;
  sof.writeUInt16BE(17, 2);
  sof[4] = 8;
  sof.writeUInt16BE(h, 5);
  sof.writeUInt16BE(w, 7);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof]);
}

describe('readImageSize', () => {
  it('liest PNG-Masse', () => {
    expect(readImageSize(pngHeader(1024, 128), 'png')).toEqual({ width: 1024, height: 128 });
  });

  it('liest JPG-Masse auch nach anderen Segmenten', () => {
    expect(readImageSize(jpegHeader(1280, 720), 'jpg')).toEqual({ width: 1280, height: 720 });
    expect(readImageSize(jpegHeader(600, 400), 'jpeg')).toEqual({ width: 600, height: 400 });
  });

  it('liest SVG-Masse aus width/height oder viewBox', () => {
    expect(readImageSize(Buffer.from('<svg xmlns="x" width="256" height="128">'), 'svg')).toEqual({ width: 256, height: 128 });
    expect(readImageSize(Buffer.from('<svg viewBox="0 0 64 64">'), 'svg')).toEqual({ width: 64, height: 64 });
  });

  it('gibt null für ungültige Dateien zurück', () => {
    expect(readImageSize(Buffer.from('kein Bild'), 'png')).toBeNull();
    expect(readImageSize(Buffer.from('kein Bild'), 'jpg')).toBeNull();
  });
});
