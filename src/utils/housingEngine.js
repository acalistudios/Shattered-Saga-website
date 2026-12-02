// Pure engine for Town Housing & Safe Storage (rent a room/lockbox or buy a
// permanent safe house in any unlocked town hub).
// Stored items live in character.progression.housing[hubId].chest so they are
// safe from both death gear-loss and captivity confiscation (e.g. Saltblood).

export const HOUSE_BUY_PRICE_CP = 3500;  // 35 gp permanent ownership
export const HOUSE_RENT_PRICE_CP = 500;  // 5 gp for 14 in-game days
export const HOUSE_RENT_DAYS = 14;

export const getPurseCp = (currency = {}) =>
  Math.max(0, Math.round((currency.gp ?? currency.gold ?? 0) * 100 + (currency.sp || 0) * 10 + (currency.cp || 0)));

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

export function getHubHousingStatus(character, hubId) {
  const today = character?.stats?.day ?? 1;
  const entry = character?.progression?.housing?.[hubId] || null;
  const owned = Boolean(entry?.owned);
  const rentUntilDay = Number(entry?.rentUntilDay || 0);
  const rented = !owned && rentUntilDay >= today;
  const rentDaysLeft = rented ? Math.max(1, rentUntilDay - today + 1) : 0;
  const chest = Array.isArray(entry?.chest) ? entry.chest : [];
  return {
    owned,
    rented,
    active: owned || rented,
    rentUntilDay,
    rentDaysLeft,
    chest,
    hasLockedItems: !owned && !rented && chest.length > 0,
  };
}

export function buyTownHouse(character, hubId, hubName = hubId) {
  if (!character || !hubId) return { ok: false, reason: 'invalid', character };
  const status = getHubHousingStatus(character, hubId);
  if (status.owned) return { ok: false, reason: 'already_owned', character };
  const purse = getPurseCp(character.currency);
  if (purse < HOUSE_BUY_PRICE_CP) return { ok: false, reason: 'insufficient_gold', character };

  const prevHousing = character.progression?.housing || {};
  const prevEntry = prevHousing[hubId] || {};
  const label = `${hubName} Safe House`;
  const prevStrongholds = Array.isArray(character.strongholds) ? character.strongholds : [];
  const nextStrongholds = prevStrongholds.includes(label) ? prevStrongholds : [...prevStrongholds, label];

  return {
    ok: true,
    character: {
      ...character,
      currency: setPurseCp(character.currency, purse - HOUSE_BUY_PRICE_CP),
      strongholds: nextStrongholds,
      progression: {
        ...(character.progression || {}),
        housing: {
          ...prevHousing,
          [hubId]: {
            ...prevEntry,
            owned: true,
            chest: Array.isArray(prevEntry.chest) ? prevEntry.chest : [],
          },
        },
      },
    },
  };
}

export function rentTownRoom(character, hubId) {
  if (!character || !hubId) return { ok: false, reason: 'invalid', character };
  const status = getHubHousingStatus(character, hubId);
  if (status.owned) return { ok: false, reason: 'already_owned', character };
  const purse = getPurseCp(character.currency);
  if (purse < HOUSE_RENT_PRICE_CP) return { ok: false, reason: 'insufficient_gold', character };

  const today = character.stats?.day ?? 1;
  const baseDay = status.rented ? status.rentUntilDay : (today - 1);
  const nextRentUntil = baseDay + HOUSE_RENT_DAYS;
  const prevHousing = character.progression?.housing || {};
  const prevEntry = prevHousing[hubId] || {};

  return {
    ok: true,
    rentUntilDay: nextRentUntil,
    character: {
      ...character,
      currency: setPurseCp(character.currency, purse - HOUSE_RENT_PRICE_CP),
      progression: {
        ...(character.progression || {}),
        housing: {
          ...prevHousing,
          [hubId]: {
            ...prevEntry,
            owned: false,
            rentUntilDay: nextRentUntil,
            chest: Array.isArray(prevEntry.chest) ? prevEntry.chest : [],
          },
        },
      },
    },
  };
}

export function restAtTownHome(character, hubId) {
  if (!character || !hubId) return { ok: false, reason: 'invalid', character };
  const status = getHubHousingStatus(character, hubId);
  if (!status.active) return { ok: false, reason: 'no_housing', character };

  const stats = character.stats || {};
  let nextHour = (stats.hour ?? 12) + 8;
  let nextDay = stats.day ?? 1;
  while (nextHour >= 24) {
    nextHour -= 24;
    nextDay += 1;
  }

  return {
    ok: true,
    character: {
      ...character,
      daysWithoutFood: 0,
      stats: {
        ...stats,
        hp: stats.maxHp ?? stats.hp ?? 10,
        fatigue: stats.maxFatigue ?? stats.fatigue ?? 15,
        arcaneSP: stats.maxArcaneSP ?? stats.arcaneSP ?? 0,
        divineSP: stats.maxDivineSP ?? stats.divineSP ?? 0,
        bleedingTier: 0,
        day: nextDay,
        hour: nextHour,
      },
    },
  };
}

export function depositToTownChest(character, hubId, itemName) {
  if (!character || !hubId || !itemName) return { ok: false, reason: 'invalid', character };
  const status = getHubHousingStatus(character, hubId);
  if (!status.active) return { ok: false, reason: 'no_housing', character };

  const inv = Array.isArray(character.inventory) ? [...character.inventory] : [];
  const idx = inv.indexOf(itemName);
  if (idx === -1) return { ok: false, reason: 'not_found', character };
  inv.splice(idx, 1);

  // Unequip one copy if we deposited the last equipped copy of this item
  const nextEquipment = { ...(character.equipment || {}) };
  const remainingInInv = inv.filter((i) => i === itemName).length;
  const equippedCopies = Object.values(nextEquipment).filter((v) => v === itemName).length;
  if (equippedCopies > remainingInInv) {
    const slot = Object.entries(nextEquipment).find(([, v]) => v === itemName)?.[0];
    if (slot) nextEquipment[slot] = null;
  }

  const prevHousing = character.progression?.housing || {};
  const prevEntry = prevHousing[hubId] || {};
  return {
    ok: true,
    character: {
      ...character,
      inventory: inv,
      equipment: nextEquipment,
      progression: {
        ...(character.progression || {}),
        housing: {
          ...prevHousing,
          [hubId]: {
            ...prevEntry,
            chest: [...status.chest, itemName],
          },
        },
      },
    },
  };
}

export function withdrawFromTownChest(character, hubId, chestIndex) {
  if (!character || !hubId) return { ok: false, reason: 'invalid', character };
  const status = getHubHousingStatus(character, hubId);
  if (!status.active) return { ok: false, reason: 'no_housing', character };
  if (chestIndex < 0 || chestIndex >= status.chest.length) return { ok: false, reason: 'not_found', character };

  const nextChest = [...status.chest];
  const [itemName] = nextChest.splice(chestIndex, 1);
  const prevHousing = character.progression?.housing || {};
  const prevEntry = prevHousing[hubId] || {};

  return {
    ok: true,
    itemName,
    character: {
      ...character,
      inventory: [...(character.inventory || []), itemName],
      progression: {
        ...(character.progression || {}),
        housing: {
          ...prevHousing,
          [hubId]: {
            ...prevEntry,
            chest: nextChest,
          },
        },
      },
    },
  };
}
