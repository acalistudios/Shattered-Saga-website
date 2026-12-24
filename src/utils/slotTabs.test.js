// @vitest-environment node
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false } }));
vi.mock('@capacitor/preferences', () => ({ Preferences: { set: async () => {}, remove: async () => {} } }));

// One Map shared by every "tab"; each tab is its own copy of the storage module.
let disk;
const openTab = async () => {
  vi.resetModules();
  const tab = (await import('./storage')).default;
  await tab.init();
  return tab;
};
const onDisk = key => JSON.parse(disk.get(`shatteredsaga_${key}`) ?? 'null');

beforeAll(() => import('./storage'), 30000); // compile once, outside any test's time limit
beforeEach(() => {
  disk = new Map();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.stubGlobal('window', new EventTarget());
  // Object.keys(localStorage) lists the stored keys in a browser.
  vi.stubGlobal('localStorage', new Proxy({}, {
    ownKeys: () => [...disk.keys()],
    getOwnPropertyDescriptor: (_, key) => (disk.has(key) ? { enumerable: true, configurable: true } : undefined),
    get: (_, method) => ({
      getItem: key => disk.get(key) ?? null,
      setItem: (key, value) => disk.set(key, String(value)),
      removeItem: key => disk.delete(key),
    })[method],
  }));
  disk.set('shatteredsaga_slot_2_character', JSON.stringify({ name: 'Demo', gold: 10 }));
  disk.set('shatteredsaga_slot_2_cloud_synced_at', '100');
});

it('never lets an older tab replace progress saved by a newer one', async () => {
  const a = await openTab();
  const b = await openTab();
  a.set('slot_2_character', { name: 'Demo', gold: 50 });
  a.set('slot_2_cloud_synced_at', 200);
  const stale = vi.fn();
  window.addEventListener('saga:slot-stale', stale);

  b.set('slot_2_character', { name: 'Demo', gold: 9 });
  b.remove('slot_2_journal');

  expect(onDisk('slot_2_character').gold).toBe(50);
  expect(onDisk('slot_2_cloud_synced_at')).toBe(200);
  expect(b.isSlotStale(2)).toBe(true);
  expect(a.isSlotStale(2)).toBe(false);
  expect(stale).toHaveBeenCalled();
  // Reloading picks up the newer progress and can write again.
  const reloaded = await openTab();
  reloaded.set('slot_2_character', { name: 'Demo', gold: 51 });
  expect(onDisk('slot_2_character').gold).toBe(51);
});

it('opening or re-saving identical data does not displace the playing tab', async () => {
  const a = await openTab();
  a.set('slot_2_character', { name: 'Demo', gold: 11 });
  const b = await openTab();
  b.set('slot_2_character', { name: 'Demo', gold: 11 });
  a.set('slot_2_character', { name: 'Demo', gold: 12 });
  expect(a.isSlotStale(2)).toBe(false);
  expect(onDisk('slot_2_character').gold).toBe(12);
});

it('keeps slots and shared settings independent', async () => {
  const a = await openTab();
  const b = await openTab();
  a.set('slot_2_character', { name: 'Demo', gold: 50 });
  b.set('slot_3_character', { name: 'Other' });
  b.set('settings', { volume: 1 });
  expect(b.isSlotStale(3)).toBe(false);
  expect(onDisk('slot_3_character').name).toBe('Other');
  expect(onDisk('settings')).toEqual({ volume: 1 });
});

it('a deliberate replacement (sign-out, cloud restore) works from an older tab', async () => {
  const a = await openTab();
  const b = await openTab();
  a.set('slot_2_character', { name: 'Demo', gold: 50 });
  b.takeOverSlot(2);
  b.remove('slot_2_character');
  expect(onDisk('slot_2_character')).toBeNull();
  a.set('slot_2_character', { name: 'Demo', gold: 51 });
  expect(onDisk('slot_2_character')).toBeNull();
  expect(a.isSlotStale(2)).toBe(true);
});
