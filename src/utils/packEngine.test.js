import { describe, it, expect } from 'vitest';
import { dropCharacterPack, droppedPackNote, pickUpCharacterPack, forfeitDroppedPack, movePackTo, wantsPackBack, wantsPackDown } from './packEngine';
import { calculateWeightAndVolume } from './items';

describe('packEngine (Drop Pack / Pick Up Pack)', () => {
  const makeHero = () => ({
    attributes: { power: 2, vigor: 2 },
    equipment: {
      hand_right: 'Iron Greatsword',
      body: 'Leather Armor',
      backpack: 'Small Backpack',
    },
    inventory: [
      'Iron Greatsword',
      'Leather Armor',
      'Small Backpack',
      'Bedroll',
      'Rations (5)',
      'Waterskin',
      'Frost-Wolf Pelt',
      'Iron Ingot',
      'Iron Ingot',
    ],
    progression: {},
  });

  it('tells the GM where the dropped pack lies', () => {
    const { character: light } = dropCharacterPack(makeHero(), { adventureId: 'vault', location: 'Lava Tube' });
    expect(droppedPackNote(light, 'vault', 'Lava Tube')).toMatch(/lies here/);
    expect(droppedPackNote(light, 'vault', 'Altar')).toMatch(/not here: they set it down in Lava Tube/);
    expect(droppedPackNote(light, 'mines', 'Lava Tube')).toBe('');
    expect(droppedPackNote(makeHero(), 'vault', 'Lava Tube')).toBe('');
  });

  it('keeps equipped weapons and armor while moving backpack + unequipped items to droppedPack', () => {
    const hero = makeHero();
    const before = calculateWeightAndVolume(hero);
    const { character: light, dropped } = dropCharacterPack(hero, {
      adventureId: 'saltblood_mines',
      location: 'Supply Depot',
    });

    expect(dropped).toEqual({
      adventureId: 'saltblood_mines',
      location: 'Supply Depot',
      backpack: 'Small Backpack',
      items: ['Bedroll', 'Rations (5)', 'Waterskin', 'Frost-Wolf Pelt', 'Iron Ingot', 'Iron Ingot'],
    });
    expect(light.equipment.hand_right).toBe('Iron Greatsword');
    expect(light.equipment.body).toBe('Leather Armor');
    expect(light.equipment.backpack).toBeNull();
    expect(light.inventory).toEqual(['Iron Greatsword', 'Leather Armor']);
    const after = calculateWeightAndVolume(light);
    expect(after.totalWeight).toBeLessThan(before.totalWeight);
    expect(after.totalVolume).toBe(0);
  });

  it('recovers and re-equips the pack only in the same adventure and room', () => {
    const { character: light } = dropCharacterPack(makeHero(), {
      adventureId: 'saltblood_mines',
      location: 'Supply Depot',
    });

    // Wrong room refuses recovery
    const wrongRoom = pickUpCharacterPack(light, {
      adventureId: 'saltblood_mines',
      location: 'Prisoner Barracks',
    });
    expect(wrongRoom.recovered).toBeNull();
    expect(wrongRoom.character.progression.droppedPack).toBeTruthy();

    // Right room restores all items and re-equips the backpack
    const { character: restored, recovered } = pickUpCharacterPack(light, {
      adventureId: 'saltblood_mines',
      location: 'Supply Depot',
    });
    expect(recovered?.backpack).toBe('Small Backpack');
    expect(restored.equipment.backpack).toBe('Small Backpack');
    expect(restored.inventory).toHaveLength(9);
    expect(restored.progression.droppedPack).toBeNull();
  });

  it('forfeits the dropped pack cleanly if the player flees without grabbing it', () => {
    const { character: light } = dropCharacterPack(makeHero(), {
      adventureId: 'saltblood_mines',
      location: 'Supply Depot',
    });
    const { character: fled, lost } = forfeitDroppedPack(light);
    expect(lost?.items).toHaveLength(6);
    expect(fled.progression.droppedPack).toBeNull();
  });

  it('caps extreme overload roll penalty at -6 instead of uncapped -21', () => {
    const heavilyOverloaded = {
      attributes: { power: 1, vigor: 1 },
      equipment: {},
      inventory: Array.from({ length: 20 }, () => 'Iron Ingot'),
    };
    const enc = calculateWeightAndVolume(heavilyOverloaded);
    expect(enc.isOverloaded).toBe(true);
    expect(enc.rollModifier).toBe(-6);
  });
});

describe('wantsPackDown', () => {
  it('knows when the player sets the pack down, and whether they walked first', () => {
    expect(wantsPackDown('I go into the feast hall, set my pack by the door and greet the room.')).toEqual({ moving: true });
    for (const yes of ['I drop my pack and draw.', 'I lean my heavy pack against the wall.', 'I shrug off my pack.', 'I put the pack on the floor.', 'I set my pack down by the rail.']) expect(wantsPackDown(yes), yes).toEqual({ moving: false });
  });
  it('leaves it alone otherwise', () => {
    for (const no of ['I put my pack back on.', 'I put my pack on and go.', 'I drop the key into my pack.', 'I put the rope in my pack.', 'I never set my pack down.', 'I lead the pack horse.', '"Drop your pack!"', 'I look around.']) expect(wantsPackDown(no), no).toBeNull();
  });
  it('moves the pack to the room walked into', () => {
    const { character } = dropCharacterPack({ inventory: ['Rope'], equipment: { backpack: 'Small Backpack' } }, { adventureId: 'a', location: 'Road' });
    expect(pickUpCharacterPack(movePackTo(character, 'Hall'), { adventureId: 'a', location: 'Hall' }).recovered.items).toEqual(['Rope']);
  });
});

describe('wantsPackBack', () => {
  it('knows when the player takes the pack up again in their own words', () => {
    for (const yes of ['I pull the pack back on and walk Tobiah to the benches.', 'I collect my sledge and my pack.', 'I pick up my backpack.', 'Shouldering nothing, I grab the pack and run!']) expect(wantsPackBack(yes), yes).toBe(true);
  });
  it('leaves it alone otherwise', () => {
    for (const no of ['I leave my pack where it lies.', 'I take a rope from my pack.', 'I grab the rope out of my pack.', 'I run without stopping to grab my pack.', "I don't pick up my pack.", 'I tell Nyssa, "Grab my pack!"', 'I set my pack down by the rail.', 'I get behind my pack.', 'I look around.']) expect(wantsPackBack(no), no).toBe(false);
  });
});
