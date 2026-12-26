import { describe, expect, it } from 'vitest';
import { armFromPack, needsBothHands, questGear, settleHands, wearItem } from './questGear';
import { validateCharacterSchema } from '../hooks/useGameState';

const EMPTY = {
  head: null, neck: null, body: null, legs: null, feet: null, hands: null,
  hand_right: null, hand_left: null, ring_left: null, ring_right: null,
  backpack: null, hip_left: null, hip_right: null, hip_left_sheathed: null, hip_right_sheathed: null,
};

describe('a two-handed weapon leaves no hand for anything else', () => {
  const hands = (gear) => [gear.hand_right, gear.hand_left];

  it.each(['Greatsword', 'Battle Axe', 'War Scythe', 'Halberd', 'Quarterstaff', 'Longbow', "Kaelen's Tempered Sledge"])('%s takes both', (item) => {
    expect(needsBothHands(item)).toBe(true);
    expect(hands(wearItem({ ...EMPTY, hand_right: 'Dagger', hand_left: 'Iron Shield' }, 'hand_right', item))).toEqual([item, null]);
    expect(hands(wearItem({ ...EMPTY, hand_right: item }, 'hand_left', 'Iron Shield'))).toEqual([null, 'Iron Shield']);
  });
  it.each(['Dagger', 'Longsword', 'Iron Shield', 'Spear', 'Torch', 'Leather Boots', '', null])('%s does not', (item) => {
    expect(needsBothHands(item)).toBe(false);
  });
  it('leaves one-handed pairs and other slots alone', () => {
    expect(hands(wearItem({ ...EMPTY, hand_right: 'Longsword' }, 'hand_left', 'Iron Shield'))).toEqual(['Longsword', 'Iron Shield']);
    expect(hands(wearItem({ ...EMPTY, hand_right: 'Greatsword' }, 'feet', 'Leather Boots'))).toEqual(['Greatsword', null]);
  });
  it('corrects an older save and never loses the item', () => {
    const worn = { ...EMPTY, hand_right: 'Greatsword', hand_left: 'Iron Shield' };
    expect(settleHands(worn, ['Greatsword', 'Iron Shield'])).toEqual({ equipment: { ...worn, hand_left: null }, inventory: ['Greatsword', 'Iron Shield'] });
    expect(settleHands(worn, ['Greatsword']).inventory).toEqual(['Greatsword', 'Iron Shield']);
    expect(hands(settleHands({ ...EMPTY, hand_right: 'Dagger', hand_left: 'Halberd' }, ['Dagger', 'Halberd']).equipment)).toEqual([null, 'Halberd']);
    const loaded = validateCharacterSchema({ name: 'Old', equipment: worn, inventory: ['Greatsword', 'Iron Shield'] });
    expect([hands(loaded.equipment), loaded.inventory]).toEqual([['Greatsword', null], ['Greatsword', 'Iron Shield']]);
  });
  it('starts an adventure with the weapon and not the shield', () => {
    expect(hands(questGear({ ...EMPTY, hand_right: 'Greatsword', hand_left: 'Iron Shield' }, ['Greatsword', 'Iron Shield'], EMPTY))).toEqual(['Greatsword', null]);
  });
});

describe('a patrol or an arena bout', () => {
  it('arms a hero whose hands are empty, and changes nothing the player chose', () => {
    const hero = { name: 'A', inventory: ['Greatsword', 'Small Backpack', 'Dagger'], equipment: { ...EMPTY } };
    expect(armFromPack(hero).equipment).toMatchObject({ hand_right: 'Greatsword', hand_left: null, backpack: 'Small Backpack' });
    const chosen = { ...hero, equipment: { ...EMPTY, hand_right: 'Dagger', backpack: 'Small Backpack' } };
    expect(armFromPack(chosen)).toEqual(chosen);
  });
});

describe('gear at the start of an adventure', () => {
  it('keeps what the player chose to wear', () => {
    const pack = ['Dagger', 'Longsword', 'Wooden Shield', 'Small Backpack', 'Medium Backpack', 'Leather Armor', 'Steel Chainmail'];
    const worn = { ...EMPTY, hand_right: 'Longsword', hand_left: 'Wooden Shield', backpack: 'Medium Backpack', body: 'Steel Chainmail' };
    expect(questGear(worn, pack, EMPTY)).toEqual(worn);
  });
  it('leaves a hand empty when the other holds something', () => {
    const gear = questGear({ ...EMPTY, hand_right: 'Longsword' }, ['Longsword', 'Dagger'], EMPTY);
    expect([gear.hand_right, gear.hand_left]).toEqual(['Longsword', null]);
  });
  it('dresses a hero who wears nothing, and fills empty armor slots', () => {
    const gear = questGear(EMPTY, ['Leather Boots', 'Longsword', 'Dagger', 'Silver Ring'], EMPTY);
    expect(gear).toMatchObject({ feet: 'Leather Boots', hand_right: 'Longsword', hand_left: 'Dagger', ring_left: 'Silver Ring', backpack: 'Small Backpack' });
  });
  it('gives a two-handed weapon both hands', () => {
    expect(needsBothHands("Kaelen's Tempered Sledge")).toBe(true);
    expect(needsBothHands('Dagger')).toBe(false);
    expect(questGear(EMPTY, ['Greatsword', 'Dagger'], EMPTY)).toMatchObject({ hand_right: 'Greatsword', hand_left: null });
  });
  it('does not wear what is no longer owned, nor one item twice', () => {
    const gear = questGear({ ...EMPTY, hand_right: 'Dagger', hand_left: 'Dagger', body: 'Steel Chainmail' }, ['Dagger'], EMPTY);
    expect(gear).toMatchObject({ hand_right: 'Dagger', hand_left: null, body: null });
  });
});
