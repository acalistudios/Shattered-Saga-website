import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, saveFailures, pushSlot, SAVE_CONFLICT_EVENT } from './cloudSaves';

vi.mock('./authApi', () => ({ API_URL: 'https://example.test', isBackendConfigured: true, getToken: () => null }));
vi.mock('./storage', () => ({ default: {
  get: key => key.endsWith('_character') ? { name: 'Fixture' } : 15,
  set: vi.fn(),
} }));
afterEach(() => vi.unstubAllGlobals());

it('serializes checkpoint writes and pauses only the conflicting slot', async () => {
  const events = new EventTarget();
  const warn = vi.fn();
  events.addEventListener(SAVE_CONFLICT_EVENT, warn);
  vi.stubGlobal('window', events);
  const request = vi.fn().mockResolvedValue({ ok: false, status: 409 });
  vi.stubGlobal('fetch', request);
  await Promise.all([flushSync(7), flushSync(7)]);
  expect(request).toHaveBeenCalledTimes(1);
  expect(saveFailures()[0][0]).toBe(7);
  expect(warn.mock.calls[0][0].detail).toBe(7);
  request.mockResolvedValueOnce({ ok: false, status: 413 });
  await pushSlot(8);
  expect(request).toHaveBeenCalledTimes(2);
  expect(saveFailures()[1][1]).toContain('too large');
  request.mockResolvedValueOnce({ ok: true, json: async () => ({ updatedAt: 20 }) });
  await pushSlot(8);
  expect(saveFailures().map(([slot]) => slot)).toEqual([7]);
});
