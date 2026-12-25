import { expect, it } from 'vitest';
import { adoptItems, depositToStash, sellFromStash, stashOf, withdrawFromStash } from './stash';

const hero = { inventory: ['Rope (50 ft)', 'Steel Chainmail'], equipment: { body: 'Steel Chainmail' }, currency: { gp: 1, sp: 9, cp: 5 } };

it('moves an item into the stash, off the body, and back', () => {
  const stored = depositToStash(hero, 'Steel Chainmail');
  expect(stored).toMatchObject({ inventory: ['Rope (50 ft)'], stash: ['Steel Chainmail'], equipment: { body: null } });
  expect(withdrawFromStash(stored, 0, 'Steel Chainmail')).toMatchObject({ stash: [], inventory: ['Rope (50 ft)', 'Steel Chainmail'] });
});

it('never makes or loses an item on a stale click or a full pack', () => {
  const stored = depositToStash(hero, 'Rope (50 ft)');
  expect(depositToStash(stored, 'Rope (50 ft)')).toBe(stored);
  expect(withdrawFromStash(stored, 0, 'Steel Chainmail')).toBe(stored);
  const full = { ...stored, inventory: Array(20).fill('Torch') };
  expect(withdrawFromStash(full, 0, 'Rope (50 ft)')).toBe(full);
  const sold = sellFromStash(stored, 0, 'Rope (50 ft)', 50);
  expect(sold).toMatchObject({ stash: [], currency: { gp: 2, gold: 2, sp: 4, cp: 5 } });
  expect(sellFromStash(sold, 0, 'Rope (50 ft)', 50)).toBe(sold);
});

it('takes in items from the old shared chest', () => {
  expect(stashOf(adoptItems(hero, ['Lantern']))).toEqual(['Lantern']);
});
