import { describe, it, expect } from 'vitest';
import { hasHourglass, spendHourglass, hourglassHint } from './replayQuest';

describe('replaying a finished quest', () => {
  it('spends one hourglass and nothing else', () => {
    const hero = { inventory: ['Dagger', 'Chronicle Hourglass', 'Chronicle Hourglass'] };
    expect(spendHourglass(hero).inventory).toEqual(['Dagger', 'Chronicle Hourglass']);
    expect(hasHourglass(spendHourglass({ inventory: ['Chronicle Hourglass'] }))).toBe(false);
    expect(spendHourglass({ inventory: ['Dagger'] }).inventory).toEqual(['Dagger']);
  });
  it('names a real seller in a town the player has opened, and no other', () => {
    const hint = hourglassHint({ completed_adventures: ['ashveil_keep', 'drowned_market'] });
    expect(hint).toContain('Mother-of-Pearl Jax');
    expect(hint).not.toContain('Mirel Voss');
    expect(hourglassHint({ completed_adventures: ['blackroot_hollow'] })).toContain('Etta Bramble');
    expect(hourglassHint({ completed_adventures: ['ashveil_keep'] })).toContain('further along');
  });
});
