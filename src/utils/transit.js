import { ADVENTURES_LIST } from '../data/adventures';
import { MERCHANT_POOLS, getMerchantType } from '../data/downtimeMerchants';

// Largest result of each die an attribute score rolls on a crossing.
// Scores above 6 add a smaller die to the d20.
const ATTRIBUTE_DICE = { 1: [4], 2: [6], 3: [8], 4: [10], 5: [12], 6: [20], 7: [20, 4], 8: [20, 6], 9: [20, 8], 10: [20, 10] };
export const attributeDice = (score) => ATTRIBUTE_DICE[Math.max(1, Math.min(10, Math.floor(score) || 1))];

/** Exact percentage chance that the attributes' dice add up to the difficulty or more. */
export function crossingChance(scores, difficulty) {
  let totals = new Map([[0, 1]]);
  for (const sides of scores.flatMap(attributeDice)) {
    const next = new Map();
    for (const [sum, p] of totals) {
      for (let face = 1; face <= sides; face++) next.set(sum + face, (next.get(sum + face) || 0) + p / sides);
    }
    totals = next;
  }
  let win = 0;
  for (const [sum, p] of totals) if (sum >= difficulty) win += p;
  return Math.round(win * 100);
}

/** Merchants who stock the item, in their own list or their trade's, as [{ merchant, place, adventureId }]. */
export function whoSells(item) {
  return ADVENTURES_LIST.flatMap((adv) => (adv.merchants || [])
    .filter((m) => (m.sells || []).some((e) => e.item === item)
      || (MERCHANT_POOLS[getMerchantType(m)] || []).some((e) => e.item === item && e.baseChance >= 1))
    .map((m) => ({ merchant: m.name, place: adv.name, adventureId: adv.id })));
}
