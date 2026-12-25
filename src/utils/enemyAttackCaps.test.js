import { describe, it, expect } from 'vitest';
import * as DATA from '../data/adventures';
import { SKILLS_LIST } from '../data/gms';
import { MAX_ATTACKS_PER_REPLY, authoredAttackDice, capEnemyAttack, capEnemyAttacks, damageDice, highestRoll } from './enemyAttackCaps';

const adventures = Object.values(DATA).find((v) => Array.isArray(v) && v[0]?.npcs);
const crypt = { npcs: adventures.find((a) => a.id === 'frostfire_crypt').npcs, skills: SKILLS_LIST };
const attack = (name, diceExpr, damageExpr) => ({ name, diceExpr, damageExpr, vsSkill: 'Block', damageType: 'edged', weapon: null });

describe('enemy attack caps', () => {
  it('reads dice from the foe sheet', () => {
    const wraith = crypt.npcs.find((n) => n.name.startsWith('Kaelen-Ghar'));
    expect(authoredAttackDice(wraith, wraith.stats.attacks[0], SKILLS_LIST)).toBe('d12+d4+1+4d2');
    expect(damageDice('1d10 edged or piercing')).toBe('1d10');
    expect(damageDice('1d8/fire')).toBe('1d8');
  });

  it('brings an overpowered attack down to the sheet', () => {
    const hit = capEnemyAttack(attack('Frostbite Spiders', '5d20', '4d12'), crypt);
    expect(hit.diceExpr).toBe('d6+d2+1+2d2');
    expect(hit.damageExpr).toBe('1d4');
  });

  it('leaves an attack within the sheet exactly as the GM wrote it', () => {
    const fair = attack('Kaelen-Ghar (Wraith)', 'Power d12 + Coordination d4 + HeavyWeapons 4d2', '1d10');
    expect(capEnemyAttack(fair, crypt)).toEqual(fair);
  });

  it('caps fatigue on its own scale', () => {
    expect(capEnemyAttack(attack('Kaelen-Ghar (Wraith)', '2d6', '9 Fatigue'), crypt).damageExpr).toBe('2 Fatigue');
  });

  it('limits a foe with no sheet, and the number of attacks', () => {
    const wild = capEnemyAttack(attack('Nameless Horror', '20d20', '10d10'), crypt);
    expect([wild.diceExpr, wild.damageExpr]).toEqual(['2d10+2d2', '1d10']);
    expect(capEnemyAttacks(Array(9).fill(attack('Rat', '1d6', '1d4')), crypt)).toHaveLength(MAX_ATTACKS_PER_REPLY);
  });

  it('every authored attack has dice the cap can use', () => {
    const bad = adventures.flatMap((a) => a.npcs).flatMap((n) => (n.stats?.attacks || [])
      .filter((k) => k.skill !== 'Hazard' && !(highestRoll(authoredAttackDice(n, k, SKILLS_LIST)) > 0)).map((k) => `${n.name}: ${k.skill}`));
    expect(bad).toEqual([]);
  });
});
