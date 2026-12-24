import { expect, it } from 'vitest';
import { forgetFoe, rememberFoe, returningHp } from './foeMemory';

const adventureId = 'blackroot_hollow';
const stalker = { name: 'Brood-Stalker', hp: 11, maxHp: 26 };
const at = (progression, over = {}) => returningHp(progression, { adventureId, name: 'brood-stalker', maxHp: 26, hours: 12, ...over });

it('brings a foe back as wounded as it left', () => {
  const p = rememberFoe({ kept: 1 }, { adventureId, foe: stalker, hours: 10 });
  expect(p.kept).toBe(1);
  expect(at(p)).toBe(11);
  expect(at(p, { maxHp: 30 })).toBe(15);
});

it('lets wounds heal with time, and only follows the same foe in the same adventure', () => {
  const p = rememberFoe({}, { adventureId, foe: stalker, hours: 10 });
  expect(at(p, { hours: 18 })).toBe(26);
  expect(at(p, { adventureId: 'ashveil_keep' })).toBe(26);
  expect(at(p, { name: 'Deep Molt Horror', maxHp: 36 })).toBe(36);
});

it('does not remember the dead or unnamed foes', () => {
  for (const foe of [{ ...stalker, hp: 0 }, { ...stalker, isPlaceholder: true }]) {
    expect(rememberFoe({}, { adventureId, foe, hours: 1 })).toEqual({});
  }
  const p = rememberFoe({}, { adventureId, foe: stalker, hours: 10 });
  expect(at(forgetFoe(p, { adventureId, name: 'Brood-Stalker' }))).toBe(26);
});
