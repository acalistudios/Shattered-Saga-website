import { describe, it, expect } from 'vitest';
import {
  HOUSE_BUY_PRICE_CP,
  HOUSE_RENT_PRICE_CP,
  HOUSE_RENT_DAYS,
  getHubHousingStatus,
  buyTownHouse,
  rentTownRoom,
  restAtTownHome,
  depositToTownChest,
  withdrawFromTownChest,
} from './housingEngine';

describe('housingEngine (Town Housing & Safe Storage)', () => {
  const makeHero = (gp = 40, day = 1) => ({
    currency: { gp, sp: 0, cp: 0, gold: gp },
    stats: {
      hp: 4, maxHp: 18,
      fatigue: 3, maxFatigue: 20,
      arcaneSP: 1, maxArcaneSP: 6,
      divineSP: 0, maxDivineSP: 3,
      bleedingTier: 1,
      day, hour: 18,
    },
    equipment: { hand_right: 'Steel Sword', backpack: 'Small Backpack' },
    inventory: ['Steel Sword', 'Small Backpack', 'Frost-Wolf Pelt', 'Iron Ingot'],
    strongholds: [],
    progression: {},
  });

  it('rents a room for 5 gp (14 days), locks items on expiry without deleting them, and unlocks on renewal', () => {
    const hero = makeHero(12, 3);
    const rented = rentTownRoom(hero, 'ashveil_keep');
    expect(rented.ok).toBe(true);
    expect(rented.character.currency.gp).toBe(7);
    expect(getHubHousingStatus(rented.character, 'ashveil_keep')).toMatchObject({
      owned: false,
      rented: true,
      active: true,
      rentDaysLeft: HOUSE_RENT_DAYS,
    });

    // Deposit an item while rented
    const deposited = depositToTownChest(rented.character, 'ashveil_keep', 'Frost-Wolf Pelt');
    expect(deposited.ok).toBe(true);
    expect(deposited.character.inventory).not.toContain('Frost-Wolf Pelt');
    expect(getHubHousingStatus(deposited.character, 'ashveil_keep').chest).toEqual(['Frost-Wolf Pelt']);

    // Advance past lease expiry: items remain safe but locked
    const expired = { ...deposited.character, stats: { ...deposited.character.stats, day: 25 } };
    expect(getHubHousingStatus(expired, 'ashveil_keep')).toMatchObject({
      active: false,
      hasLockedItems: true,
      chest: ['Frost-Wolf Pelt'],
    });
    expect(withdrawFromTownChest(expired, 'ashveil_keep', 0).ok).toBe(false);

    // Renew rent -> items immediately accessible again
    const renewed = rentTownRoom(expired, 'ashveil_keep');
    expect(renewed.ok).toBe(true);
    const withdrawn = withdrawFromTownChest(renewed.character, 'ashveil_keep', 0);
    expect(withdrawn.ok).toBe(true);
    expect(withdrawn.character.inventory).toContain('Frost-Wolf Pelt');
  });

  it('buys a permanent safe house for 35 gp, records it in strongholds, and grants free full rest', () => {
    const poor = makeHero(20, 1);
    expect(buyTownHouse(poor, 'ashveil_keep', 'Ashveil Keep').reason).toBe('insufficient_gold');

    const rich = makeHero(40, 1);
    const bought = buyTownHouse(rich, 'ashveil_keep', 'Ashveil Keep');
    expect(bought.ok).toBe(true);
    expect(bought.character.currency.gp).toBe(5);
    expect(bought.character.strongholds).toContain('Ashveil Keep Safe House');
    expect(HOUSE_BUY_PRICE_CP).toBe(3500);
    expect(HOUSE_RENT_PRICE_CP).toBe(500);

    const rested = restAtTownHome(bought.character, 'ashveil_keep');
    expect(rested.ok).toBe(true);
    expect(rested.character.stats.hp).toBe(18);
    expect(rested.character.stats.fatigue).toBe(20);
    expect(rested.character.stats.arcaneSP).toBe(6);
    expect(rested.character.stats.divineSP).toBe(3);
    expect(rested.character.stats.bleedingTier).toBe(0);
    expect(rested.character.stats.day).toBe(2);
    expect(rested.character.stats.hour).toBe(2);
  });
});
