import { getItemDetails } from './items';

const BOTH_HANDS_RE = /\b(greatsword|greataxe|halberd|glaive|maul|sledge|warhammer|polearm|quarterstaff|longbow|shortbow|composite bow|crossbow)\b/i;

/** True for a weapon that leaves no hand free for a shield or a second blade. */
export const needsBothHands = (itemName) =>
  Boolean(itemName) && Boolean(getItemDetails(itemName).twoHanded || BOTH_HANDS_RE.test(itemName));

const PAIRED = { ring: ['ring_left', 'ring_right'], hip: ['hip_left', 'hip_right'] };

/**
 * What the hero wears as an adventure begins: everything already worn, as long as
 * it is still owned, with empty slots filled from the pack. Hands are filled only
 * when both are empty, so the player's own choice of weapon and shield stands.
 * (Every start used to discard the lot and dress the hero again in pack order.)
 */
export function questGear(worn = {}, inventory = [], emptyEquipment = {}) {
  const free = [...inventory];
  const take = (item) => {
    const i = free.indexOf(item);
    if (i !== -1) free.splice(i, 1);
    return i !== -1;
  };
  const gear = { ...emptyEquipment };
  for (const slot of Object.keys(gear)) {
    if (worn?.[slot] && take(worn[slot])) gear[slot] = worn[slot];
  }

  const armUp = !gear.hand_right && !gear.hand_left;
  for (const item of [...free]) {
    const { slot } = getItemDetails(item);
    if (!slot) continue;
    if (slot === 'hand') {
      if (!armUp) continue;
      if (!gear.hand_right) gear.hand_right = item;
      else if (!gear.hand_left && !needsBothHands(gear.hand_right) && !needsBothHands(item)) gear.hand_left = item;
      continue;
    }
    const target = (PAIRED[slot] || [slot]).find((s) => gear[s] === null);
    if (target) gear[target] = item;
  }
  gear.backpack = gear.backpack || 'Small Backpack';
  return gear;
}
