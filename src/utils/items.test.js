import { describe, it, expect } from 'vitest';
import { GENERIC_ITEM_VALUE_BY_NAME } from '../data/economy';
import { clearLostEquipment, resaleValueCp } from './items';

describe('resaleValueCp', () => {
  it('never values part of a ration pack above the whole pack', () => {
    const pack = GENERIC_ITEM_VALUE_BY_NAME['Rations (5)'].valueCp;
    for (const n of [1, 2, 3, 4]) expect(resaleValueCp(`Rations (${n})`)).toBeLessThan(pack);
  });
  it('keeps listed prices, and gives an unlisted keepsake 1 gp', () => {
    expect(resaleValueCp('Leather Armor')).toBe(GENERIC_ITEM_VALUE_BY_NAME['Leather Armor'].valueCp);
    expect(resaleValueCp('Cinder Antler Shard')).toBe(100);
  });
});

describe('clearLostEquipment', () => {
  it('takes sold armor off', () => {
    expect(clearLostEquipment({ body: 'Leather Armor', head: null }, ['Torch'], 'Leather Armor').body).toBeNull();
  });
  it('keeps wearing a spare copy, and clears only what is gone', () => {
    expect(clearLostEquipment({ body: 'Leather Armor' }, ['Leather Armor'], 'Leather Armor').body).toBe('Leather Armor');
    const hands = clearLostEquipment({ hand_right: 'Dagger', hand_left: 'Dagger' }, ['Dagger'], 'Dagger');
    expect(Object.values(hands).filter(Boolean)).toEqual(['Dagger']);
    expect(clearLostEquipment({ hip_left: 'Scabbard', hip_left_sheathed: 'Shortsword' }, ['Scabbard'], 'Shortsword'))
      .toEqual({ hip_left: 'Scabbard', hip_left_sheathed: null });
  });
});
