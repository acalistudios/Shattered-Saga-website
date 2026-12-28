// Penalties that apply to the player's weapon attacks (Hans 2026-11-18).
//
// Hunger, exhaustion and a heavy load already slowed skill checks and (hunger,
// exhaustion) defences; attack rolls ignored all three. They now apply to
// melee strikes, ranged shots and counter-attacks too, as do the player's
// combat conditions (utils/conditions.js: stunned, blinded, prone, frightened).

import { calculateWeightAndVolume } from './items';
import { conditionMods, conditionText } from './conditions';

/**
 * An attack roll's total and its explanation, built from the same list so the
 * parts shown always add up to the total. `dice` are always shown; `mods` (luck,
 * morality, weapon...) only when they are not zero. Damage bonuses do not belong
 * here: listing them made rolls look 2 or 3 higher than they were.
 */
export function explainAttackRoll(dice, mods = [], penalty = { total: 0, text: '' }) {
  const used = mods.filter(([, n]) => n);
  const total = [...dice, ...used].reduce((sum, [, n]) => sum + n, 0) + (penalty.total || 0);
  const parts = [
    ...dice.map(([label, n]) => `${label}: ${n}`),
    ...used.map(([label, n]) => `${label}: ${n > 0 ? '+' : ''}${n}`),
  ];
  if (penalty.total) parts.push(`Penalties: ${penalty.text}`);
  return { total, text: parts.join(', ') };
}

export function getAttackPenalty(character) {
  const starvation = character?.daysWithoutFood || 0;
  const stats = character?.stats || {};
  const fatigue = stats.fatigue !== undefined ? stats.fatigue : stats.maxFatigue;
  const exhaustion = fatigue < 0 ? Math.floor(Math.abs(fatigue) * 2) : 0;
  const load = -(calculateWeightAndVolume(character).rollModifier || 0); // rollModifier is <= 0
  const conditions = -conditionMods(stats.statuses).attack; // >= 0
  const parts = [];
  if (starvation) parts.push(`hunger -${starvation}`);
  if (exhaustion) parts.push(`exhaustion -${exhaustion}`);
  if (load) parts.push(`heavy load -${load}`);
  if (conditions) parts.push(conditionText(stats.statuses, 'attack'));
  return { total: -(starvation + exhaustion + load + conditions) || 0, text: parts.join(', '), starvation, exhaustion, load, conditions };
}
