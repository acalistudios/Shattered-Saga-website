import { beforeEach, describe, expect, it, vi } from 'vitest';

const kept = vi.hoisted(() => new Map());
vi.mock('./storage', () => ({ default: { get: (k, d = null) => (kept.has(k) ? kept.get(k) : d), set: (k, v) => kept.set(k, v) } }));
import { changeLocalProfile, localProfile, signInLocally } from './localProfile';

describe('the pretend account for work without a server', () => {
  beforeEach(() => { kept.clear(); vi.stubGlobal('window', { dispatchEvent: () => {} }); });
  it('exists only once someone has signed in, and keeps its changes', () => {
    expect(localProfile()).toBeNull();
    changeLocalProfile(() => ({ energy_balance: 5 }));
    expect(kept.size).toBe(0);
    signInLocally('a@example.test', 'A');
    expect(localProfile()).toMatchObject({ email: 'a@example.test', energy_balance: 100, subscription_tier: 'free' });
    changeLocalProfile((p) => ({ energy_balance: p.energy_balance - 8 }));
    expect(localProfile().energy_balance).toBe(92);
    signInLocally('b@example.test', 'B');
    expect(localProfile().energy_balance).toBe(100);
  });
});
