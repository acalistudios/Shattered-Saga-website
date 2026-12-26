import { getItemDetails } from './items';
import { getWeaponType } from '../data/gearStats';

/**
 * True for a weapon that leaves no hand free for a shield or a second blade.
 * The weapon table decides, so this always agrees with the item's own text.
 */
export const needsBothHands = (itemName) =>
  Boolean(itemName) && getItemDetails(itemName).slot === 'hand' && getWeaponType(itemName)?.hands === 2;

const OTHER_HAND = { hand_right: 'hand_left', hand_left: 'hand_right' };

/** Put an item in a slot. Whatever it leaves no hand for goes back to the pack. */
export function wearItem(equipment, slotName, itemName) {
  const next = { ...equipment, [slotName]: itemName };
  const other = OTHER_HAND[slotName];
  if (other && next[other] && (needsBothHands(itemName) || needsBothHands(next[other]))) next[other] = null;
  return next;
}

/** A patrol or a bout begins with the hero's own gear; only empty slots are filled from the pack. */
export const armFromPack = (character) => ({ ...character, equipment: questGear(character.equipment, character.inventory, NO_GEAR) });

/**
 * Saves from before the rule may hold a shield or second weapon beside a
 * two-handed one. The two-handed weapon stays; the other goes to the pack
 * (worn items are normally listed there already, so it is added only if missing).
 */
export function settleHands(equipment, inventory = []) {
  const { hand_right: right, hand_left: left } = equipment || {};
  if (!right || !left || (!needsBothHands(right) && !needsBothHands(left))) return { equipment, inventory };
  const freed = needsBothHands(right) ? 'hand_left' : 'hand_right';
  const item = equipment[freed];
  const copiesNeeded = Object.values(equipment).filter((worn) => worn === item).length;
  const owned = inventory.filter((name) => name === item).length;
  return {
    equipment: { ...equipment, [freed]: null },
    inventory: owned >= copiesNeeded ? inventory : [...inventory, item],
  };
}

const NO_GEAR = {
  head: null, neck: null, body: null, legs: null, feet: null, hands: null,
  hand_right: null, hand_left: null, ring_left: null, ring_right: null,
  backpack: null, hip_left: null, hip_right: null, hip_left_sheathed: null, hip_right_sheathed: null,
};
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

  Object.assign(gear, settleHands(gear, inventory).equipment);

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
