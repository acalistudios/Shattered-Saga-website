import { describe, it, expect } from 'vitest';
import {
  buyPackAnimal,
  loadToSaddlebag,
  unloadFromSaddlebag,
  fleePackAnimalOnCombat,
  rejoinPackAnimal,
  getPackAnimal,
} from './packAnimalEngine';

describe('packAnimalEngine (Pack Mule & Draft Horse)', () => {
  const makeHero = (gp = 50) => ({
    currency: { gp, sp: 0, cp: 0, gold: gp },
    equipment: { hand_right: 'Steel Sword', backpack: 'Small Backpack' },
    inventory: ['Steel Sword', 'Small Backpack', 'Frost-Wolf Pelt', 'Iron Ingot'],
    progression: {},
  });

  it('buys a Pack Mule for 15 gp, loads saddlebags, bolts on combat, and rejoins after', () => {
    const bought = buyPackAnimal(makeHero(20), 'pack_mule');
    expect(bought.ok).toBe(true);
    expect(bought.character.currency.gp).toBe(5);
    expect(getPackAnimal(bought.character)).toMatchObject({
      type: 'pack_mule',
      capacity: 12,
      status: 'following',
    });

    // Load item into saddlebags
    const loaded = loadToSaddlebag(bought.character, 'Frost-Wolf Pelt');
    expect(loaded.ok).toBe(true);
    expect(loaded.character.inventory).not.toContain('Frost-Wolf Pelt');
    expect(getPackAnimal(loaded.character).saddlebags).toEqual(['Frost-Wolf Pelt']);

    // Combat starts -> mule bolts to safety and saddlebags are inaccessible in the field
    const bolted = fleePackAnimalOnCombat(loaded.character);
    expect(bolted.fled).toBe(true);
    expect(getPackAnimal(bolted.character).status).toBe('fled');
    expect(unloadFromSaddlebag(bolted.character, 0).reason).toBe('fled');

    // Rejoin after adventure/patrol or in town -> saddlebags accessible again
    const rejoined = rejoinPackAnimal(bolted.character);
    expect(rejoined.rejoined).toBe(true);
    expect(getPackAnimal(rejoined.character).status).toBe('following');

    const unloaded = unloadFromSaddlebag(rejoined.character, 0);
    expect(unloaded.ok).toBe(true);
    expect(unloaded.character.inventory).toContain('Frost-Wolf Pelt');
  });

  it('preserves existing saddlebag items when upgrading from Pack Mule to Draft Horse', () => {
    const mule = buyPackAnimal(makeHero(50), 'pack_mule').character;
    const loaded = loadToSaddlebag(mule, 'Iron Ingot').character;
    const upgraded = buyPackAnimal(loaded, 'draft_horse');
    expect(upgraded.ok).toBe(true);
    expect(upgraded.character.currency.gp).toBe(5); // 50 - 15 - 30
    expect(getPackAnimal(upgraded.character)).toMatchObject({
      type: 'draft_horse',
      capacity: 20,
      saddlebags: ['Iron Ingot'],
    });
  });
});
