import { describe, expect, it } from 'vitest';
import { ADVENTURE_REWARD_MODELS, getAdventureRewardModel } from '../data/progressionRewards';
import { objectiveIdFor } from './outcomeClaims';

describe('objectives the GM reports', () => {
  const hill = getAdventureRewardModel('harvest_hill_hunger');
  it('counts the code, the reward name or the reward id', () => {
    for (const claim of ['broken_pact', 'Broken Pact', 'Unending Harvest', 'unending_harvest']) expect(objectiveIdFor(hill, claim), claim).toBe('broken_pact');
  });
  it('ignores anything else', () => {
    for (const claim of ['', 'made_up', 'Dawnbound Sickle +3', 'harvest']) expect(objectiveIdFor(hill, claim), claim).toBeNull();
    expect(objectiveIdFor(null, 'broken_pact')).toBeNull();
  });
  it('resolves every signature reward by code and by name', () => {
    for (const [id, model] of Object.entries(ADVENTURE_REWARD_MODELS)) {
      for (const reward of model.recommendedSpecialRewards || []) {
        for (const code of reward.requires || []) expect(objectiveIdFor(model, code), `${id}: ${code}`).toBe(code);
        if (reward.requires?.length) expect(objectiveIdFor(model, reward.name), `${id}: ${reward.name}`).toBe(reward.requires[0]);
      }
    }
  });
});
