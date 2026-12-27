import { describe, it, expect } from 'vitest';
import { startingGear, startingEquipment } from './startingGear';
import { calculateWeightAndVolume } from './items';
import { PROFESSIONS_LIST } from '../data/gms';

const newHero = (...professions) => {
  const skills = {};
  professions.forEach((id) => PROFESSIONS_LIST.find((p) => p.id === id).skills.forEach((s) => { skills[s] = (skills[s] || 0) + 1; }));
  const { items, extraGold } = startingGear(professions, skills);
  return { items, extraGold, worn: startingEquipment(items, skills), skills };
};

describe('a new hero', () => {
  it('holds the weapon they are trained in, not the spare dagger', () => {
    expect(newHero('soldier').worn).toMatchObject({ hand_right: 'Iron Greatsword', hand_left: null });
    expect(newHero('duelist', 'duelist', 'soldier').worn).toMatchObject({ hand_right: 'Steel Sword', hand_left: 'Iron Shield' });
    expect(newHero('hunter', 'healer', 'scholar').worn.hand_right).toBe('Longbow');
    expect(newHero('cleric').worn).toMatchObject({ hand_right: 'Staff', neck: 'Holy Emblem' });
    expect(newHero('scholar').worn.hand_right).toBe('Dagger');
  });

  it('is never overloaded with one or three professions, even at Power 1', () => {
    const ids = PROFESSIONS_LIST.map((p) => p.id);
    const heavy = [];
    const check = (pick) => {
      const { items, worn } = newHero(...pick);
      if (calculateWeightAndVolume({ inventory: items, equipment: { ...worn, backpack: 'Small Backpack' }, attributes: { power: 1, vigor: 1 } }).isOverloaded) heavy.push(pick.join('+'));
    };
    ids.forEach((a, i) => { check([a]); ids.slice(i).forEach((b, j) => ids.slice(i + j).forEach((c) => check([a, b, c]))); });
    expect(heavy).toEqual([]);
  });

  it('gets bandit coin and better gear for repeats', () => {
    expect(newHero('bandit', 'bandit').extraGold).toBe(5);
    expect(newHero('soldier', 'soldier', 'soldier').items).toContain('Bastard Sword');
  });
});
