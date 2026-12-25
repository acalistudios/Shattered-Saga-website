const plain = (s) => String(s || '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, '');

/**
 * The objective code a GM report stands for, or null if it matches nothing here.
 * The GM sometimes names the reward ("Unending Harvest") instead of the code that
 * earns it ("broken_pact"); the hero then finished the adventure without it.
 * A reward earned by any of several codes is recorded under the first.
 */
export function objectiveIdFor(rewardModel, claim) {
  const wanted = plain(claim);
  if (!wanted) return null;
  const rewards = rewardModel?.recommendedSpecialRewards || [];
  const code = rewards.flatMap((r) => r.requires || []).find((id) => plain(id) === wanted);
  if (code) return code;
  return rewards.find((r) => plain(r.id) === wanted || plain(r.name) === wanted)?.requires?.[0] || null;
}
