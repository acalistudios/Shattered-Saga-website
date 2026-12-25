import { clearLostEquipment } from './items';

// A hero's stash lives in the hero, so it is saved to the cloud with them. Until
// 2026-12-25 it sat in browser settings: shared by every hero and account on the
// device, and lost with the browser's data.

export const MAX_WITHDRAW_PACK = 20;
export const stashOf = (character) => (Array.isArray(character?.stash) ? character.stash : []);
const without = (list, index) => list.filter((_, i) => i !== index);

export function depositToStash(character, item) {
  const at = character.inventory.indexOf(item);
  if (at === -1) return character;
  const inventory = without(character.inventory, at);
  return { ...character, inventory, equipment: clearLostEquipment(character.equipment, inventory, item), stash: [...stashOf(character), item] };
}

/** Removes the item at `index`, or nothing if the stash has changed since it was drawn. */
function takeFromStash(character, index, item) {
  return stashOf(character)[index] === item ? without(stashOf(character), index) : null;
}

export function withdrawFromStash(character, index, item) {
  const stash = takeFromStash(character, index, item);
  if (!stash || character.inventory.length >= MAX_WITHDRAW_PACK) return character;
  return { ...character, stash, inventory: [...character.inventory, item] };
}

export function sellFromStash(character, index, item, priceCp) {
  const stash = takeFromStash(character, index, item);
  if (!stash) return character;
  const purse = character.currency || {};
  const total = (purse.gp ?? purse.gold ?? 0) * 100 + (purse.sp ?? 0) * 10 + (purse.cp ?? 0) + priceCp;
  const gp = Math.floor(total / 100);
  return { ...character, stash, currency: { ...purse, gp, gold: gp, sp: Math.floor((total % 100) / 10), cp: total % 10 } };
}

/** Items from the old shared chest. Nobody knows whose they were, so the player picks the hero. */
export const adoptItems = (character, items) => ({ ...character, stash: [...stashOf(character), ...items] });
