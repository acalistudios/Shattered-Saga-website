import { describe, it, expect } from 'vitest';
import { actionTime, FIVE_MINUTES, ONE_MINUTE, TEN_MINUTES, TEN_SECONDS } from './actionTime';

const CRAFT = 0.5, SMITH = 1;
describe('action time', () => {
  it('pulls a lever in seconds, whatever the skill', () => {
    for (const requested of [true, false]) {
      expect(actionTime('I pull the lever hard', CRAFT, { requested })).toBe(TEN_SECONDS);
      expect(actionTime('I throw the switch', SMITH, { requested })).toBe(TEN_SECONDS);
    }
  });
  it('keeps full time for real work the player chose', () => {
    expect(actionTime('I repair the cracked axle', CRAFT)).toBe(CRAFT);
    expect(actionTime('I forge a new hinge', SMITH)).toBe(SMITH);
    expect(actionTime('I repair the lever', SMITH)).toBe(SMITH);
  });
  it('keeps a roll the GM calls for short', () => {
    expect(actionTime('I repair the pipe', SMITH, { requested: true })).toBe(TEN_MINUTES);
    expect(actionTime('I search the desk', TEN_MINUTES, { requested: true })).toBe(FIVE_MINUTES);
    expect(actionTime('I steady the beam', CRAFT, { requested: true })).toBe(ONE_MINUTE);
  });
  it('never exceeds the skill table, and ignores spoken words', () => {
    expect(actionTime('I search the desk', ONE_MINUTE)).toBe(ONE_MINUTE);
    expect(actionTime('"Forge ahead!" I pull the chain', CRAFT)).toBe(TEN_SECONDS);
  });
});
