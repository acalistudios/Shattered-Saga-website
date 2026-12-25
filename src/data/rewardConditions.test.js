import { describe, expect, it } from 'vitest';
import { ADVENTURE_REWARD_MODELS } from './progressionRewards';
import { REWARD_CONDITIONS, describeSpecialRewards } from './rewardConditions';

const rewards = Object.values(ADVENTURE_REWARD_MODELS).flatMap((m) => [
  ...(m.openingRewards || []), ...(m.recommendedSpecialRewards || []),
]);

describe('reward conditions', () => {
  it('explains every outcome a reward depends on, and nothing else', () => {
    const used = new Set(rewards.flatMap((r) => r.requires || []));
    expect([...used].filter((id) => !REWARD_CONDITIONS[id])).toEqual([]);
    expect(Object.keys(REWARD_CONDITIONS).filter((id) => !used.has(id))).toEqual([]);
  });
  it('gives the GM the id, the reward and the plain meaning', () => {
    const text = describeSpecialRewards(ADVENTURE_REWARD_MODELS.drowned_market.recommendedSpecialRewards);
    expect(text).toContain('Pearl Memory Scale: earned by evacuation_justice = the council');
    expect(describeSpecialRewards([])).toBe('none');
  });
});
