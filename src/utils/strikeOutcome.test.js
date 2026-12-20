import { expect, it } from 'vitest';
import { strikeLeftFoeAlive } from './strikeOutcome';

it('protects remaining HP but allows the final blow and non-strike resolutions', () => {
  const hit = 'Enemy HP is now 11/26.';
  expect(strikeLeftFoeAlive(hit)).toBe(true);
  expect(strikeLeftFoeAlive(hit + ' Enemy HP is now 0/26. [combat_end]')).toBe(false);
  expect(strikeLeftFoeAlive('')).toBe(false);
});
