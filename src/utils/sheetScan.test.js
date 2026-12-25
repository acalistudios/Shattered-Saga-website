import { describe, expect, it } from 'vitest';
import qrcode from 'qrcode-generator';
import { packSheet, qrImage, readQr, unpackSheet } from './sheetScan';
import { escapeDeep } from './html';
import { decompressCharacter, sheetRecord, signCharacter, validateCharacter } from './secureHash';
import { validateCharacterSchema } from '../hooks/useGameState';

describe('character sheet QR', () => {
  it('is read back exactly, without any outside service', async () => {
    const payload = btoa('a hero '.repeat(60));
    const qr = qrcode(0, 'L'); qr.addData(payload, 'Byte'); qr.make();
    const n = qr.getModuleCount(), scale = 4, size = (n + 8) * scale;
    const data = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let y = 0; y < n * scale; y++) for (let x = 0; x < n * scale; x++)
      if (qr.isDark(Math.floor(y / scale), Math.floor(x / scale))) data.fill(0, ((y + 16) * size + x + 16) * 4, ((y + 16) * size + x + 16) * 4 + 3);
    expect(await readQr({ data, width: size, height: size })).toBe(payload);
    expect(await qrImage(payload)).toMatch(/^data:image\/gif/);
    expect(await qrImage('x'.repeat(4000))).toBeNull();
  });
});

it('escapeDeep makes every string and key safe for a printed page', () => {
  const out = JSON.stringify(escapeDeep({ name: '<img onerror=x>', inventory: ['"><script>'], relationships: { '<b>': 3 }, hp: 5 }));
  expect(out).not.toMatch(/[<>]/);
  expect(JSON.parse(out).hp).toBe(5);
});

it('a packed sheet unpacks exactly, and old plain sheets still read', async () => {
  const json = JSON.stringify({ n: 'Élan the Bold', i: Array(40).fill('Iron Rations') });
  const packed = await packSheet(json);
  expect(packed.length).toBeLessThan(json.length / 2);
  expect(await unpackSheet(packed.slice(0, 20) + '\n' + packed.slice(20))).toBe(json);
  expect(await unpackSheet(btoa(unescape(encodeURIComponent(json))))).toBe(json);
});

it('a real hero passes its own check after a round trip', () => {
  for (const name of ['Rowan', 'Élan the Bold']) {
    const hero = validateCharacterSchema({ name, element: 'earth', skills: { lore: 1 }, stats: { level: 4, hp: 0, maxHp: 30 }, currency: { gp: 12 }, equipment: { hand_right: 'Mace' } });
    const back = decompressCharacter(JSON.parse(JSON.stringify(sheetRecord(hero))));
    expect(validateCharacter(back)).toBe(true);
    expect(back.stats.level).toBe(4);
    expect(validateCharacter({ ...back, stats: { ...back.stats, level: 9 } })).toBe(false);
    expect(validateCharacter(signCharacter(hero))).toBe(true);
  }
});
