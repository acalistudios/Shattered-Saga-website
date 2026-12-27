// What a new hero owns and holds (createCharacter in useGameState).
import { calculateWeightAndVolume, getItemDetails } from './items';
import { getWeaponType, isShieldName } from '../data/gearStats';
import { needsBothHands } from './questGear';

/** Everything a new hero carries, from the professions chosen; repeats give better gear. */
export function startingGear(professions, finalSkills) {
  // Starting gear based on professions (with duplicates yielding upgrades)
  const profCounts = {};
  professions.forEach(profId => {
    profCounts[profId] = (profCounts[profId] || 0) + 1;
  });

  // All characters start with a dagger as a weapon
  const gearList = ['Bedroll', 'Rations (5)', 'Waterskin', 'Dagger'];
  
  let extraGold = 0;

  Object.entries(profCounts).forEach(([profId, count]) => {
    if (profId === 'soldier') {
      if (count === 1) gearList.push('Steel Sword', 'Iron Shield');
      else if (count === 2) gearList.push('Steel Sword', 'Steel Shield');
      else if (count === 3) gearList.push('Bastard Sword', 'Steel Shield');
      else if (count === 4) gearList.push('Bastard Sword', 'Reinforced Steel Shield');
      else gearList.push('Bastard Sword +1', 'Steel Shield +1');
    }
    else if (profId === 'scholar') {
      if (count === 1) gearList.push('Spell Book', 'Ink & Quill');
      else if (count === 2) gearList.push('Spell Book', 'Fine Ink & Quill');
      else if (count === 3) gearList.push('Enchanted Spell Tome', 'Fine Ink & Quill');
      else if (count === 4) gearList.push('Enchanted Spell Tome', 'Silver Inkwell');
      else gearList.push('Enchanted Spell Tome +1', 'Silver Inkwell');
    }
    else if (profId === 'cleric') {
      if (count === 1) gearList.push('Staff', 'Holy Emblem');
      else if (count === 2) gearList.push('Staff', 'Polished Holy Emblem');
      else if (count === 3) gearList.push('Iron-shod Staff', 'Silver Holy Symbol');
      else if (count === 4) gearList.push('Iron-shod Staff', 'Gilded Holy Symbol');
      else gearList.push('Iron-shod Staff +1', 'Gilded Holy Symbol +1');
    }
    else if (profId === 'hunter') {
      if (count === 1) gearList.push('Longbow', 'Hunting Trap');
      else if (count === 2) gearList.push('Longbow', 'Improved Hunting Trap');
      else if (count === 3) gearList.push('Composite Bow', 'Improved Hunting Trap');
      else if (count === 4) gearList.push('Composite Bow', 'Steel Hunting Trap');
      else gearList.push('Composite Bow +1', 'Steel Hunting Trap');
      gearList.push(`Arrows (${10 * count})`);
    }
    else if (profId === 'bard') {
      if (count === 1) gearList.push('Lute', 'Fop Outfit');
      else if (count === 2) gearList.push('Lute', 'Fine Silk Outfit');
      else if (count === 3) gearList.push('Masterwork Mandolin', 'Fine Silk Outfit');
      else if (count === 4) gearList.push('Masterwork Mandolin', 'Aristocrat Finery');
      else gearList.push('Masterwork Mandolin +1', 'Aristocrat Finery');
    }
    else if (profId === 'craftsman') {
      if (count === 1) gearList.push('Tool Kit', 'Leather Apron');
      else if (count === 2) gearList.push('Tool Kit', 'Reinforced Apron');
      else if (count === 3) gearList.push('Masterwork Tool Kit', 'Reinforced Apron');
      else if (count === 4) gearList.push('Masterwork Tool Kit', 'Heavy Duty Apron');
      else gearList.push('Masterwork Tool Kit +1', 'Heavy Duty Apron');
    }
    else if (profId === 'bandit') {
      if (count === 1) gearList.push('Lockpicks');
      else if (count === 2) gearList.push('Lockpicks', 'Extra Dagger');
      else if (count === 3) gearList.push('Masterwork Lockpicks', 'Dual Daggers');
      else if (count === 4) gearList.push('Masterwork Lockpicks', 'Fine Daggers (2)');
      else gearList.push('Masterwork Lockpicks', 'Dual Daggers +1');
      extraGold += count * 2.5; // Bandit extra gold (+25 silver per slot)
    }
    else if (profId === 'duelist') {
      if (count === 1) gearList.push('Short Sword');
      else if (count === 2) gearList.push('Fencing Foil');
      else if (count === 3) gearList.push('Rapier');
      else if (count === 4) gearList.push('Balanced Rapier');
      else gearList.push('Rapier +1');
    }
    else if (profId === 'farmer') {
      if (count === 1) gearList.push('Pitchfork');
      else if (count === 2) gearList.push('Heavy Pitchfork');
      else if (count === 3) gearList.push('Scythe');
      else if (count === 4) gearList.push('Iron Scythe');
      else gearList.push('Scythe +1');
    }
    else if (profId === 'healer') {
      if (count === 1) gearList.push('Bandages (5)', 'Healing Herbs');
      else if (count === 2) gearList.push('Bandages (10)', 'Healing Herbs (3)');
      else if (count === 3) gearList.push('Healer\'s Satchel', 'Poultices (5)');
      else if (count === 4) gearList.push('Healer\'s Satchel', 'Poultices (10)');
      else gearList.push('Healer\'s Satchel +1', 'Poultices (15)');
    }
    else if (profId === 'merchant') {
      if (count === 1) gearList.push('Fine Clothes', 'Pouch of Exotic Spices');
      else if (count === 2) gearList.push('Fine Clothes', 'Pouch of Exotic Spices', 'Scale and Weights');
      else if (count === 3) gearList.push('Silk Merchant Robes', 'Small Cut Gemstone');
      else if (count === 4) gearList.push('Silk Merchant Robes', 'Small Cut Gemstone', 'Gilded Scale');
      else gearList.push('Silk Merchant Robes +1', 'Golden Signet Ring');
    }
    else if (profId === 'sailor') {
      if (count === 1) gearList.push('Cutlass', 'Rope (50ft)');
      else if (count === 2) gearList.push('Cutlass', 'Silk Rope (50ft)');
      else if (count === 3) gearList.push('Boarding Axe', 'Silk Rope (50ft)');
      else if (count === 4) gearList.push('Boarding Axe', 'Spiked Grappling Hook');
      else gearList.push('Boarding Axe +1', 'Spiked Grappling Hook');
    }
    else if (profId === 'shaman') {
      if (count === 1) gearList.push('Wooden Staff', 'Fetish Charm');
      else if (count === 2) gearList.push('Wooden Staff', 'Totem Focus');
      else if (count === 3) gearList.push('Bone Staff', 'Totem Focus');
      else if (count === 4) gearList.push('Bone Staff', 'Spirit Mask');
      else gearList.push('Bone Staff +1', 'Spirit Mask +1');
    }
    else if (profId === 'guide') {
      if (count === 1) gearList.push('Hatchet', 'Local Map');
      else if (count === 2) gearList.push('Hatchet', 'Detailed Region Map');
      else if (count === 3) gearList.push('Axe', 'Detailed Region Map');
      else if (count === 4) gearList.push('Double-bitted Axe', 'Detailed Region Map');
      else gearList.push('Axe +1', 'Detailed Region Map');
    }
  });

  // Ensure characters trained in Two-Handed Weapons start with a 2H weapon
  const hasTwoHanded = gearList.some((item) => /greatsword|warhammer|battle axe|halberd|scythe|maul|staff|glaive/i.test(item));
  if ((finalSkills.heavy_weapons || 0) >= 1 && !hasTwoHanded) {
    gearList.push('Iron Greatsword');
  }
  return { items: gearList, extraGold };
}

const EMPTY = {
  head: null, neck: null, body: null, legs: null, feet: null, hands: null,
  hand_right: null, hand_left: null, ring_left: null, ring_right: null,
  backpack: null, hip_left: null, hip_right: null,
  hip_left_sheathed: null, hip_right_sheathed: null,
};

/**
 * What of it is worn from the first minute, so Drop Pack never takes it. The
 * hero holds the weapon they are best trained in; the dagger everyone owns
 * used to win because it came first, so a Soldier began with sword and shield
 * in the pack. On a tie: profession gear before the dagger, melee before bows.
 */
export function startingEquipment(items, skills = {}) {
  const worn = { ...EMPTY };
  for (const item of items) {
    const { slot } = getItemDetails(item);
    if (['backpack', 'neck', 'body', 'head', 'feet', 'hands', 'legs'].includes(slot) && !worn[slot]) worn[slot] = item;
  }
  const rank = (item) => {
    const type = getWeaponType(item);
    return [skills[type.skill] || 0, item === 'Dagger' ? 0 : 1, type.ranged ? 0 : 1];
  };
  const better = (a, b) => { const i = a.findIndex((v, n) => v !== b[n]); return i !== -1 && a[i] > b[i]; };
  for (const item of items) {
    if (getItemDetails(item).slot !== 'hand' || isShieldName(item) || !getWeaponType(item)) continue;
    if (!worn.hand_right || better(rank(item), rank(worn.hand_right))) worn.hand_right = item;
  }
  const shield = items.find(isShieldName);
  if (shield && !needsBothHands(worn.hand_right)) worn.hand_left = shield;
  return worn;
}

const isSpareArm = (item) => isShieldName(item) || !!getWeaponType(item);
const ESSENTIAL = /^(bedroll|rations|waterskin|arrows)/i;

/**
 * Splits the gear so nobody sets out overloaded (Hans, 2026-12-27): what is
 * too much goes to the Stash. Never what is worn, nor food and bedding; spare
 * weapons and shields go first, then the bulkiest. Only Elders reach this.
 */
export function splitStartingLoad(items, worn, attributes) {
  const inventory = [...items];
  const stash = [];
  const load = () => calculateWeightAndVolume({ inventory, equipment: { ...worn, backpack: worn.backpack || 'Small Backpack' }, attributes });
  let now = load();
  const bulk = (item) => { const d = getItemDetails(item); return Math.max(d.weight / now.maxWeight, d.volume / now.maxVolume); };
  while (now.isOverloaded) {
    const [next] = inventory
      .filter((item) => !Object.values(worn).includes(item) && !ESSENTIAL.test(item))
      .sort((a, b) => isSpareArm(b) - isSpareArm(a) || bulk(b) - bulk(a));
    if (!next) break;
    inventory.splice(inventory.indexOf(next), 1);
    stash.push(next);
    now = load();
  }
  return { inventory, stash };
}
