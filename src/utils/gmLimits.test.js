import { expect, it } from 'vitest';
import { companionIdFrom, expandItemCounts, isCompletionMilestone, limitGm, roomFrom } from './gmLimits';

it('caps what a GM reply may do, but not what it may cost', () => {
  expect(limitGm.heal(999)).toBe(6);
  expect(limitGm.heal(3)).toBe(3);
  expect(limitGm.spellPoints(50)).toBe(1);
  expect(limitGm.spellPoints(-4)).toBe(-4);
  expect(limitGm.fatigue(-900)).toBe(-10);
  expect(limitGm.roleplay(5)).toBe(1);
  expect(limitGm.heal(NaN)).toBe(0);
});

it('a huge item count cannot freeze the page', () => {
  expect(expandItemCounts(['Torch x2', 'Rope'], 100)).toEqual(['Torch', 'Torch', 'Rope']);
  expect(expandItemCounts(['Torch x999999999'], 100)).toHaveLength(100);
});

it('only the documented milestone finishes an adventure', () => {
  for (const yes of ['adventure_complete', 'Adventure Complete', 'complete']) expect(isCompletionMilestone(yes)).toBe(true);
  for (const no of ['act_two', 'gate_opened', 'trial_complete', 'adventure_incomplete']) expect(isCompletionMilestone(no)).toBe(false);
});

it('only authored companions can join', () => {
  expect(companionIdFrom('sister_maren')).toBe('sister_maren');
  expect(companionIdFrom('Sister Maren')).toBe('sister_maren');
  expect(companionIdFrom('Forty Pack Mules')).toBeNull();
});

it('the hero can only be in a room the adventure has', () => {
  const rooms = ["Lord's Study", 'Yew Graveyard'];
  expect(roomFrom(rooms, 'the yew graveyard')).toBe('Yew Graveyard');
  expect(roomFrom(rooms, 'Lord’s Study')).toBe("Lord's Study");
  expect(roomFrom(rooms, 'Nowhere')).toBeNull();
});

it('caps how many items one GM reply may remove', () => {
  expect(limitGm.itemRemovals(['Torch x2', 'Rope'])).toEqual(['Torch', 'Torch', 'Rope']);
  expect(limitGm.itemRemovals(['Torch x999999999'])).toHaveLength(5);
  expect(limitGm.itemRemovals(['A', 'B', 'C', 'D', 'E', 'F', 'G'])).toEqual(['A', 'B', 'C', 'D', 'E']);
});

it('caps coin removal per GM reply, with higher room when the player offered coin', () => {
  expect(limitGm.coinRemovals([{ amount: -1, unit: 'sp' }], 0)).toEqual({
    currencyMatches: [{ amount: -1, unit: 'sp' }],
    goldToRemove: 0,
  });
  expect(limitGm.coinRemovals([], 9999)).toEqual({
    currencyMatches: [],
    goldToRemove: 25,
  });
  expect(limitGm.coinRemovals([{ amount: -5000, unit: 'gp' }], 500)).toEqual({
    currencyMatches: [{ amount: -25, unit: 'gp' }],
    goldToRemove: 0,
  });
  expect(limitGm.coinRemovals([{ amount: -200, unit: 'gp' }], 0, { playerOfferedCoin: true })).toEqual({
    currencyMatches: [{ amount: -200, unit: 'gp' }],
    goldToRemove: 0,
  });
  expect(limitGm.coinRemovals([], 9999, { playerOfferedCoin: true })).toEqual({
    currencyMatches: [],
    goldToRemove: 250,
  });
});
