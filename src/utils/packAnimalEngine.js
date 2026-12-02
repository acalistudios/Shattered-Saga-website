// Pure engine for purchasable Pack Animals (Pack Mule / Draft Horse).
// Saddlebag items live in character.progression.packAnimal.saddlebags and weigh
// 0 lb on the hero. When combat starts, the animal bolts to safety (locking
// saddlebags during the fight) and rejoins at adventure end or back in town.

import { getPurseCp } from './housingEngine';

export const PACK_ANIMALS = {
  pack_mule: {
    id: 'pack_mule',
    name: 'Pack Mule',
    icon: '🫏',
    priceCp: 1500, // 15 gp
    capacity: 12,
    desc: 'Sure-footed trail mule with sturdy saddlebags (holds 12 items at 0 lb on you). Bolts to safety in fights and rejoins you after the adventure or back in town.',
  },
  draft_horse: {
    id: 'draft_horse',
    name: 'Draft Horse',
    icon: '🐴',
    priceCp: 3000, // 30 gp
    capacity: 20,
    desc: 'Broad-backed draft horse with deep panniers (holds 20 items at 0 lb on you). Bolts to safety in fights and rejoins you after the adventure or back in town.',
  },
};

export const PACK_ANIMAL_LIST = Object.values(PACK_ANIMALS);

const setPurseCp = (currency = {}, totalCp) => {
  const clamped = Math.max(0, Math.round(totalCp));
  const gp = Math.floor(clamped / 100);
  return {
    ...currency,
    gp,
    sp: Math.floor((clamped % 100) / 10),
    cp: clamped % 10,
    gold: gp,
  };
};

export function getPackAnimal(character) {
  return character?.progression?.packAnimal || null;
}

export function buyPackAnimal(character, typeId) {
  const def = PACK_ANIMALS[typeId];
  if (!character || !def) return { ok: false, reason: 'invalid', character };
  const current = getPackAnimal(character);
  if (current?.type === def.id) return { ok: false, reason: 'already_owned', character };
  if (current && current.capacity >= def.capacity) return { ok: false, reason: 'downgrade', character };

  const purse = getPurseCp(character.currency);
  if (purse < def.priceCp) return { ok: false, reason: 'insufficient_gold', character };

  const existingBags = Array.isArray(current?.saddlebags) ? [...current.saddlebags] : [];

  return {
    ok: true,
    animal: def,
    character: {
      ...character,
      currency: setPurseCp(character.currency, purse - def.priceCp),
      progression: {
        ...(character.progression || {}),
        packAnimal: {
          type: def.id,
          name: def.name,
          icon: def.icon,
          capacity: def.capacity,
          saddlebags: existingBags,
          status: 'following',
        },
      },
    },
  };
}

export function loadToSaddlebag(character, itemName, { inTown = false } = {}) {
  const animal = getPackAnimal(character);
  if (!animal || !itemName) return { ok: false, reason: 'no_animal', character };
  if (!inTown && animal.status !== 'following') return { ok: false, reason: 'fled', character };
  const bags = Array.isArray(animal.saddlebags) ? animal.saddlebags : [];
  if (bags.length >= (animal.capacity || 12)) return { ok: false, reason: 'full', character };

  const inv = Array.isArray(character.inventory) ? [...character.inventory] : [];
  const idx = inv.indexOf(itemName);
  if (idx === -1) return { ok: false, reason: 'not_found', character };
  inv.splice(idx, 1);

  // Unequip one copy if we stowed the last equipped copy of this item
  const nextEquipment = { ...(character.equipment || {}) };
  const remainingInInv = inv.filter((i) => i === itemName).length;
  const equippedCopies = Object.values(nextEquipment).filter((v) => v === itemName).length;
  if (equippedCopies > remainingInInv) {
    const slot = Object.entries(nextEquipment).find(([, v]) => v === itemName)?.[0];
    if (slot) nextEquipment[slot] = null;
  }

  return {
    ok: true,
    character: {
      ...character,
      inventory: inv,
      equipment: nextEquipment,
      progression: {
        ...(character.progression || {}),
        packAnimal: {
          ...animal,
          status: inTown ? 'following' : animal.status,
          saddlebags: [...bags, itemName],
        },
      },
    },
  };
}

export function unloadFromSaddlebag(character, bagIndex, { inTown = false } = {}) {
  const animal = getPackAnimal(character);
  if (!animal) return { ok: false, reason: 'no_animal', character };
  if (!inTown && animal.status !== 'following') return { ok: false, reason: 'fled', character };
  const bags = Array.isArray(animal.saddlebags) ? [...animal.saddlebags] : [];
  if (bagIndex < 0 || bagIndex >= bags.length) return { ok: false, reason: 'not_found', character };

  const [itemName] = bags.splice(bagIndex, 1);
  return {
    ok: true,
    itemName,
    character: {
      ...character,
      inventory: [...(character.inventory || []), itemName],
      progression: {
        ...(character.progression || {}),
        packAnimal: {
          ...animal,
          status: inTown ? 'following' : animal.status,
          saddlebags: bags,
        },
      },
    },
  };
}

export function fleePackAnimalOnCombat(character) {
  const animal = getPackAnimal(character);
  if (!animal || animal.status !== 'following') return { fled: false, character };
  return {
    fled: true,
    animal,
    character: {
      ...character,
      progression: {
        ...(character.progression || {}),
        packAnimal: {
          ...animal,
          status: 'fled',
        },
      },
    },
  };
}

export function rejoinPackAnimal(character) {
  const animal = getPackAnimal(character);
  if (!animal || animal.status !== 'fled') return { rejoined: false, character };
  return {
    rejoined: true,
    animal,
    character: {
      ...character,
      progression: {
        ...(character.progression || {}),
        packAnimal: {
          ...animal,
          status: 'following',
        },
      },
    },
  };
}
