import { expect, it } from 'vitest';
import { strikeLeftFoeAlive } from './strikeOutcome';

it('protects remaining HP but allows the final blow and non-strike resolutions', () => {
  const hit = 'Enemy HP is now 11/26.';
  expect(strikeLeftFoeAlive(hit)).toBe(true);
  expect(strikeLeftFoeAlive(hit + ' Enemy HP is now 0/26. [combat_end]')).toBe(false);
  expect(strikeLeftFoeAlive('')).toBe(false);
});

it('a miss, a blocked blow or a two-weapon hit-and-miss cannot be narrated into a win', () => {
  expect(strikeLeftFoeAlive('[Combat Action: Melee Strike using Dagger vs Rat. Attack Roll: 4 vs Defense Roll: 9. Miss! no damage dealt.]')).toBe(true);
  expect(strikeLeftFoeAlive('Attack Roll: 9 vs Block Roll: 9. Blocked by shield! Enemy HP is now 7/20.')).toBe(true);
  expect(strikeLeftFoeAlive('vs Dodge Roll: 9. Missed.')).toBe(true);
  expect(strikeLeftFoeAlive('[Combat Action: Player takes Block Stance. Next defense rolls get +4 bonus.]')).toBe(false);
});
