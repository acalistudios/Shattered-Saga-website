import { describe, it, expect } from 'vitest';
import { acceptedWager, countRoll, offeredBet, placeWager, settleWager, wagerLimitCp, wagerReminder, wagerVerdict } from './wager';

const hero = (gp = 200, level = 16) => ({ stats: { level }, currency: { gp, sp: 0, cp: 0 }, progression: {}, completed_adventures: [] });
const said = (content) => [{ role: 'user', content }];
const bet = { history: said('I bet 20 gold on myself') };
const open = (extra = {}) => ({ stakeCp: 2000, good: 0, bad: 0, status: 'open', inFight: false, ...extra });

describe('bets', () => {
  it('opens only when the player offered one, once, on a first run', () => {
    expect(acceptedWager(hero(), 'a', { amount: 20 }, { history: said('I walk on') })).toBeNull();
    expect(acceptedWager(hero(), 'a', { amount: 20 }, bet)).toMatchObject({ stakeCp: 2000, status: 'open' });
    expect(acceptedWager({ ...hero(), completed_adventures: ['a'] }, 'a', { amount: 20 }, bet)).toBeNull();
    const after = settleWager(placeWager(hero(), 'a', open()), 'a', 'lost');
    expect(acceptedWager(after, 'a', { amount: 20 }, bet)).toBeNull();
  });
  it('limits the stake to the house limit and the purse', () => {
    expect(acceptedWager(hero(900), 'a', { amount: 500 }, bet).stakeCp).toBe(wagerLimitCp(16));
    expect(acceptedWager(hero(3), 'a', { amount: 20 }, bet).stakeCp).toBe(300);
    expect(acceptedWager(hero(0), 'a', { amount: 20 }, bet)).toBeNull();
    expect(wagerLimitCp(99)).toBe(wagerLimitCp(18));
  });
  it('pays a win, keeps a loss, returns a tie, and settles only once', () => {
    const placed = placeWager(hero(), 'a', open());
    expect(placed.currency.gp).toBe(180);
    expect(settleWager(placed, 'a', 'won').currency.gp).toBe(220);
    expect(settleWager(placed, 'a', 'lost').currency.gp).toBe(180);
    expect(settleWager(placed, 'a', 'returned').currency.gp).toBe(200);
    expect(settleWager(settleWager(placed, 'a', 'won'), 'a', 'won').currency.gp).toBe(220);
  });
  it('is settled by dice: first to two outside a fight, easy checks ignored', () => {
    const roll = (w, success, difficulty = 'professional') => countRoll(w, { type: 'skill_check', success, difficulty });
    expect(roll(open(), true, 'novice').good).toBe(0);
    const one = roll(open(), true);
    expect(wagerVerdict(one)).toBeNull();
    expect(wagerVerdict(roll(one, true))).toBe('won');
    expect(wagerVerdict(roll(roll(one, false), false))).toBe('lost');
  });
  it('in a fight waits for the end, whatever the GM says', () => {
    const w = countRoll(countRoll(open({ inFight: true }), { type: 'combat_attack', hit: true }), { type: 'combat_attack', hit: true });
    expect(wagerVerdict(w)).toBeNull();
    expect(wagerVerdict(w, { fightOver: true })).toBe('won');
    expect(wagerVerdict(open({ inFight: true }), { fightOver: true })).toBe('returned');
    expect(wagerVerdict(open({ inFight: true, bad: 3 }), { foeSlain: true })).toBe('won');
    expect(wagerVerdict(w, { playerDown: true })).toBe('lost');
  });
  it('tells the GM the rules only when betting comes up', () => {
    expect(wagerReminder(hero(), 'a', said('I open the door'))).toBe('');
    expect(offeredBet(said('[Bet Placed: 20 gp.] I go on'))).toBe(false);
    expect(wagerReminder(hero(), 'a', bet.history)).toMatch(/\[wager: N gp/);
    expect(wagerReminder(placeWager(hero(), 'a', open()), 'a', [])).toMatch(/Do not say who won/);
  });
});
