import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, saveFailures, pushSlot, SAVE_CONFLICT_EVENT, SAVE_STATE_EVENT, queueImmediateSync, flushPendingSync } from './cloudSaves';

vi.mock('./authApi', () => ({ API_URL: 'https://example.test', isBackendConfigured: true, getToken: () => null }));
vi.mock('./storage', () => ({ default: {
  get: key => key.endsWith('_character') ? { name: 'Fixture' } : key.endsWith('_unconfirmed_uploads') ? null : 15,
  set: vi.fn(),
  remove: vi.fn(),
  isSlotStale: () => false,
} }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('batches a render, saves consecutive actions and does not upload idle tabs', async () => {
  vi.useFakeTimers();
  const events = new EventTarget();
  const states = [];
  events.addEventListener(SAVE_STATE_EVENT, e => states.push(e.detail.state));
  vi.stubGlobal('window', events);
  const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ updatedAt: 20 }) });
  vi.stubGlobal('fetch', request);
  queueImmediateSync(4);
  queueImmediateSync(4);
  await vi.advanceTimersByTimeAsync(0);
  expect(request).toHaveBeenCalledTimes(1);
  expect(states.at(-1)).toBe('Saved to cloud');
  queueImmediateSync(4);
  await flushPendingSync(4);
  await flushPendingSync(4);
  await vi.runAllTimersAsync();
  expect(request).toHaveBeenCalledTimes(2);
});

it('does not announce a save while a newer action is pending', async () => {
  vi.useFakeTimers();
  const events = new EventTarget();
  const states = [];
  events.addEventListener(SAVE_STATE_EVENT, e => states.push(e.detail.state));
  vi.stubGlobal('window', events);
  const response = { ok: true, json: async () => ({ updatedAt: 21 }) };
  let release;
  const request = vi.fn().mockResolvedValue(response)
    .mockReturnValueOnce(new Promise(resolve => { release = resolve; }));
  vi.stubGlobal('fetch', request);
  const saving = flushSync(5);
  queueImmediateSync(5);
  await vi.advanceTimersByTimeAsync(0);
  release(response);
  await saving;
  expect(states).not.toContain('Saved to cloud');
  await vi.runAllTimersAsync();
  expect(request).toHaveBeenCalledTimes(2);
  expect(states.at(-1)).toBe('Saved to cloud');
});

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
