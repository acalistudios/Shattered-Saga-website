import { describe, expect, it, vi } from 'vitest';
import { loadOrOfferReload } from './lazyScreen';

describe('a screen that is downloaded separately', () => {
  it('is asked for once more after a failure', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ default: 'Screen' });
    expect((await loadOrOfferReload(load, 0)).default).toBe('Screen');
    expect(load).toHaveBeenCalledTimes(2);
  });
  it('ends in a reload button, never an endless wait', async () => {
    const load = vi.fn().mockRejectedValue(new Error('gone'));
    expect((await loadOrOfferReload(load, 0)).default).toBeTypeOf('function');
    expect(load).toHaveBeenCalledTimes(2);
  });
});
