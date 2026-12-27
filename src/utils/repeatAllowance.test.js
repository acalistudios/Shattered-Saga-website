import { describe, it, expect } from 'vitest';
import { ADVENTURES_LIST } from '../data/adventures';
import { getAllowance, spendAllowance, refillText, isCampaignFinished, REFILL_DAYS } from './repeatAllowance';
import { beginPatrol, finishPatrol, getPatrolAllowance } from './patrolEngine';
import { ARENA_BRACKETS, beginArenaBout, finishArenaBout, getArenaAllowance, arenaBlockReason } from './arenaEngine';
import { arrivalResources } from './arrival';

const ALL = ADVENTURES_LIST.map(a => a.id);
const veteran = (over = {}) => ({
  completed_adventures: ALL, currency: { gp: 500, gold: 500 }, inventory: ['Rations (9)'], equipment: {},
  stats: { level: 19, hp: 50, maxHp: 50, fatigue: 27.5, maxFatigue: 27.5, day: 40, hour: 9 }, progression: {}, ...over,
});
const onDay = (c, day) => ({ ...c, stats: { ...c.stats, day, hp: 50, fatigue: 27.5 } });
const bout = (c, id, outcome = 'victory') => finishArenaBout(beginArenaBout(c, id), { outcome });
const patrol = c => finishPatrol(beginPatrol(c, 'highway_bandit_ambush'), { outcome: 'escaped', loot: null }).character;

describe('patrols and bouts after the campaign', () => {
  it('refill seven days after the first one used, and not a day sooner', () => {
    for (const [use, left] of [[patrol, getPatrolAllowance], [c => bout(c, 'initiate'), getArenaAllowance]]) {
      const once = use(veteran());
      const spent = use(onDay(once, 43)); // the second one does not push the refill back
      expect(left(spent)).toMatchObject({ remaining: 0, refillInDays: 4 });
      expect(left(onDay(spent, 40 + REFILL_DAYS - 1))).toMatchObject({ remaining: 0, refillInDays: 1 });
      const later = onDay(spent, 40 + REFILL_DAYS);
      expect(left(later).remaining).toBe(2);
      expect(left(use(later))).toMatchObject({ remaining: 1, refillInDays: 7 });
      expect(left(onDay(spent, 400)).remaining).toBe(2); // never banked
    }
  });

  it('lets a veteran reach the top brackets', () => {
    let c = veteran();
    ARENA_BRACKETS.forEach((b, i) => {
      if (i === 2) {
        expect(arenaBlockReason(c, b.id)).toMatch(/They refill in 7 days/);
        c = onDay(c, 47);
      }
      expect(arenaBlockReason(c, b.id)).toBe('');
      c = bout(c, b.id);
    });
    expect(c.progression.arena).toMatchObject({ highestWon: 3, wins: 4 });
  });

  it('does not count days while an adventure is still open', () => {
    const c = veteran({ completed_adventures: ALL.slice(1) });
    expect(isCampaignFinished(c)).toBe(false);
    const spent = onDay(patrol(patrol(c)), 900);
    expect(getPatrolAllowance(spent)).toMatchObject({ remaining: 0, refillInDays: null });
    expect(refillText(getPatrolAllowance(spent))).toMatch(/Complete an adventure/);
    expect(getPatrolAllowance({ ...spent, completed_adventures: ALL }).remaining).toBe(2);
  });

  it('refills a counter saved before the rule once, then counts normally', () => {
    const old = veteran({ progression: { k: { completions: ALL.length, used: 2 } } });
    const now = getAllowance(old, 'k', () => 2);
    expect(now.remaining).toBe(2);
    expect(spendAllowance(old, now)).toEqual({ completions: ALL.length, used: 1, since: 40 });
  });
});

describe('arriving somewhere', () => {
  const max = { fatigue: 27.5, arcane: 4, divine: 7 };
  const tired = { fatigue: 13.8, arcaneSP: 0, divineSP: 5 };
  it('starts an adventure rested, but a finished place gives nothing until the hero rests', () => {
    expect(arrivalResources(tired, max, false)).toMatchObject({ fatigue: 27.5, arcaneSP: 4, divineSP: 7 });
    expect(arrivalResources(tired, max, true)).toEqual({ fatigue: 13.8, maxFatigue: 27.5, arcaneSP: 0, maxArcaneSP: 4, divineSP: 5, maxDivineSP: 7 });
  });
  it('keeps an exhausted hero exhausted, never exceeds the maximum, and copes with old saves', () => {
    expect(arrivalResources({ fatigue: -2, arcaneSP: 9 }, max, true)).toMatchObject({ fatigue: -2, arcaneSP: 4, divineSP: 7 });
  });
});
