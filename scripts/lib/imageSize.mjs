// Liest Breite und Höhe aus den Datei-Headern, ohne zusätzliche Abhängigkeit.
// Gibt { width, height } oder null zurück.

export function readImageSize(buf, ext) {
  ext = ext.toLowerCase();
  if (ext === 'png') return readPng(buf);
  if (ext === 'jpg' || ext === 'jpeg') return readJpeg(buf);
  if (ext === 'webp') return readWebp(buf);
  if (ext === 'svg') return readSvg(buf.toString('utf8'));
  return null;
}

export function readPng(buf) {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length < 24 || !sig.every((b, i) => buf[i] === b)) return null;
  // IHDR beginnt bei Byte 8, Breite und Höhe bei 16 und 20
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

export function readJpeg(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    // Füllbytes überspringen
    if (marker === 0xff) {
      i++;
      continue;
    }
    // SOF-Marker (C0 bis CF ausser C4, C8, CC) enthalten die Masse
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return null;
}

export function readWebp(buf) {
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X') {
    return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
  }
  return null;
}

export function readSvg(text) {
  const tag = text.match(/<svg[^>]*>/i);
  if (!tag) return null;
  const attr = (name) => {
    const m = tag[0].match(new RegExp(`\\s${name}\\s*=\\s*["']([\\d.]+)(px)?["']`, 'i'));
    return m ? Math.round(parseFloat(m[1])) : null;
  };
  const width = attr('width');
  const height = attr('height');
  if (width && height) return { width, height };
  const vb = tag[0].match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (vb) return { width: Math.round(parseFloat(vb[1])), height: Math.round(parseFloat(vb[2])) };
  return null;
}
