// What the player must do in the story for the GM to record each reward outcome.
// The GM used to see only the bare id ("tether_sky"), so it rarely recorded one:
// 3 of 13 adventures paid their signature reward in a full playtest.
// Every id used in a reward's `requires` needs a line here (see the test).
export const REWARD_CONDITIONS = {
  heroic: 'all three children are rescued and Malachar is bound again beneath the keep',
  vanquish: 'all three children are rescued and Malachar is destroyed or banished for good',
  free_prisoners: "the player organizes, leads or protects the prisoners' escape from the mine",
  survive_forced_labor: 'the player endures the forced labor and gets out without abandoning the other prisoners',
  harvest_silk: 'the player gathers usable spider silk from the hollow, by any means',
  peaceful_resolution: 'the villages and the forest end the conflict by agreement instead of bloodshed',
  join_plot: "the player knowingly joins the Vesper Knife's assassination plot",
  awakened_font: 'the player faces the Mirror of Affinity and awakens their own element, whatever they do with the font',
  redeem_tamsin: 'Tamsin is won over and gives up banditry, instead of being killed or jailed',
  purify_bell: 'the plague bell is cleansed or the Bell Grief is released, so the bell no longer spreads the sickness',
  tame_tides: 'the player masters the tidal siphons and settles the archive so that Vaelin or its records are saved',
  evacuation_justice: 'the council is held to account for selling the evacuation bells, or the drowned are given the truth and justice they were denied',
  solve_chrono_dials: 'the astrolabe or time dials are solved or realigned, so the conservatory does not melt down',
  forge_heart: 'the player forges or tempers a weapon, shield or armor with the Fire Core',
  reconciled_mirror: 'the originals and their reflections are reconciled or fairly judged, instead of one side being wiped out',
  grand_championship: "the player wins the arena's final championship match",
  defeat_durn_ashjaw: 'the player beats Champion Durn, by a win, a knockout or a yield',
  reprogram_network: "Matron 12's network is repaired or reprogrammed to serve peacefully, instead of being destroyed or sold",
  tether_sky: 'the sky-bridge anchors hold and the Focal Core is settled for the good of all (stabilized, bound or released), instead of claimed for power',
  awaken_crypt: "the player gains control of the Frostfire Heart's power, by claiming it or by containing it",
  begin_harvest_hill: 'the adventure has begun',
  broken_pact: 'the yearly sacrifice ends for good: the pact is broken or the Hunger is slain',
};

/** The reward list for the GM prompt: what each reward is and, in plain words, what earns it. */
export function describeSpecialRewards(rewards = []) {
  const lines = rewards.map((r) => {
    const ways = (r.requires || []).map((id) => `${id} = ${REWARD_CONDITIONS[id] || 'see the id'}`);
    return `- ${r.name}: earned by ${ways.join('; OR ')}`;
  });
  return lines.length ? `\n${lines.join('\n')}` : 'none';
}
