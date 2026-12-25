import { describe, expect, it } from 'vitest';
import { needsBothHands, questGear } from './questGear';

const EMPTY = {
  head: null, neck: null, body: null, legs: null, feet: null, hands: null,
  hand_right: null, hand_left: null, ring_left: null, ring_right: null,
  backpack: null, hip_left: null, hip_right: null, hip_left_sheathed: null, hip_right_sheathed: null,
};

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
