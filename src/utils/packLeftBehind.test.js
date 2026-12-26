// A pack set down for a fight is only lost by running away. Rowan won a patrol
// and lost 14 items with it (live test, 2026-12-25).
import { describe, expect, it } from 'vitest';
import { dropCharacterPack } from './packEngine';
import { beginPatrol, describePatrolResult, finishPatrol } from './patrolEngine';
import { arenaIdFor, beginArenaBout, finishArenaBout } from './arenaEngine';

const hero = () => ({
  name: 'A', completed_adventures: ['ashveil_keep', 'iron_colosseum'], currency: { gp: 50, gold: 50, sp: 0, cp: 0 },
  inventory: ['Greatsword', 'Holy Water', 'Holy Water', 'Rations (4)', 'Small Backpack'],
  equipment: { hand_right: 'Greatsword', backpack: 'Small Backpack' },
  stats: { level: 5, hp: 20, maxHp: 20, day: 3, hour: 10, fatigue: 20, maxFatigue: 20 }, progression: {},
});
const goods = (c) => [...c.inventory].sort();
const NO_LOOT = { coinCp: 0, items: [], morality: 0 };

describe('a pack set down for a fight', () => {
  const onPatrol = () => dropCharacterPack(beginPatrol(hero(), 'hooked_eye_cultists', [], 'aethelgard'),
    { adventureId: 'patrol:hooked_eye_cultists@5', location: 'The Ambush Site' });

  it('comes along when a patrol is won or talked through, with nothing lost or copied', () => {
    const { character, dropped } = onPatrol();
    expect(character.inventory).toEqual(['Greatsword']);
    for (const outcome of ['victory', 'parley']) {
      const after = finishPatrol(character, { outcome, loot: NO_LOOT }).character;
      expect(goods(after)).toEqual(goods(hero()));
      expect(after.equipment.backpack).toBe('Small Backpack');
      expect(after.progression.droppedPack).toBeNull();
      expect(describePatrolResult({ outcome, loot: NO_LOOT }, dropped)).toContain('You pick your pack up again.');
    }
  });

  it('stays behind when the hero runs, and the log says so', () => {
    const { character, dropped } = onPatrol();
    expect(finishPatrol(character, { outcome: 'escaped', loot: null }).character.progression.droppedPack).toEqual(dropped);
    expect(describePatrolResult({ outcome: 'escaped' }, dropped)).toContain('it is lost');
    expect(describePatrolResult({ outcome: 'escaped' })).not.toContain('pack');
  });

  it('comes along from the arena, won or lost', () => {
    const { character } = dropCharacterPack(beginArenaBout(hero(), 'initiate'), { adventureId: arenaIdFor('initiate'), location: 'The Arena Sands' });
    for (const outcome of ['victory', 'defeat']) {
      const after = finishArenaBout(character, { outcome });
      expect(goods(after)).toEqual(goods(hero()));
      expect(after.equipment.backpack).toBe('Small Backpack');
      expect(after.progression.droppedPack).toBeNull();
    }
  });
});
