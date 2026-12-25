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
