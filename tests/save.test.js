import { beforeEach, describe, expect, it, vi } from 'vitest';

// SaveManager hält den Zustand im Modul: für jeden Test frisch laden
async function freshSaveManager(storage) {
  vi.resetModules();
  if (storage === undefined) delete globalThis.window;
  else globalThis.window = { localStorage: storage };
  return (await import('../src/systems/SaveManager.js')).SaveManager;
}

function memoryStorage() {
  const data = new Map();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
  };
}

describe('SaveManager', () => {
  beforeEach(() => {
    delete globalThis.window;
  });

  it('läuft ohne Speicher mit Standardwerten', async () => {
    const S = await freshSaveManager(undefined);
    expect(S.isUnlocked(1)).toBe(true);
    expect(S.isUnlocked(2)).toBe(false);
    expect(S.getSettings().muted).toBe(false);
    expect(() => S.setSetting('muted', true)).not.toThrow();
  });

  it('übersteht einen Speicher, der Fehler wirft', async () => {
    const broken = {
      getItem: () => {
        throw new Error('gesperrt');
      },
      setItem: () => {
        throw new Error('voll');
      },
    };
    const S = await freshSaveManager(broken);
    expect(S.isUnlocked(1)).toBe(true);
    expect(() => S.recordResult(1, { score: 100, stars: 1 })).not.toThrow();
  });

  it('schaltet das nächste Level frei und behält den Bestwert', async () => {
    const S = await freshSaveManager(memoryStorage());
    expect(S.recordResult(1, { score: 5000, stars: 2, elements: ['l1_e1'] })).toBe(true);
    expect(S.isUnlocked(2)).toBe(true);
    expect(S.recordResult(1, { score: 3000, stars: 1, elements: ['l1_e2'] })).toBe(false);
    const l = S.getLevel(1);
    expect(l.best).toBe(5000);
    expect(l.stars).toBe(2);
    expect(l.elements.sort()).toEqual(['l1_e1', 'l1_e2']);
    expect(S.totalHighscore()).toBe(5000);
  });

  it('lädt gespeicherte Werte beim nächsten Start', async () => {
    const storage = memoryStorage();
    let S = await freshSaveManager(storage);
    S.recordResult(1, { score: 4200, stars: 2 });
    S.setSetting('muted', true);
    S = await freshSaveManager(storage);
    expect(S.getLevel(1).best).toBe(4200);
    expect(S.isUnlocked(2)).toBe(true);
    expect(S.getSettings().muted).toBe(true);
  });

  it('merkt sich freigeschaltete Schuhe und den getragenen', async () => {
    const storage = memoryStorage();
    let S = await freshSaveManager(storage);
    expect(S.shoes()).toEqual(['monster']);
    expect(S.unlockShoe('boom')).toBe(true);
    expect(S.unlockShoe('boom')).toBe(false);
    S.setShoe('boom');
    S.setShoe('ultra'); // nicht freigeschaltet: wird ignoriert
    S = await freshSaveManager(storage);
    expect(S.shoes()).toEqual(['monster', 'boom']);
    expect(S.currentShoe()).toBe('boom');
  });

  it('merkt sich, dass der Prolog gesehen wurde, und vergisst es beim Zurücksetzen', async () => {
    const storage = memoryStorage();
    let S = await freshSaveManager(storage);
    expect(S.storySeen()).toBe(false);
    S.setStorySeen();
    S = await freshSaveManager(storage);
    expect(S.storySeen()).toBe(true);
    S.reset();
    expect(S.storySeen()).toBe(false);
  });

  it('ignoriert beschädigte Daten', async () => {
    const storage = memoryStorage();
    storage.setItem('cloudRunner.v1', '{kaputt');
    const S = await freshSaveManager(storage);
    expect(S.getLevel(1).best).toBe(0);
  });
});
