import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import storage from './storage';
import {
  applySlot, clearLocalSlot, clearLocalSlots, collectSlot, deleteCloudSlot, flushSync, hasSaveConflict,
  pullSlot, reconcileOnLogin, retryPendingSaves, saveFailures, setLocalSaveOwner,
} from './cloudSaves';

vi.mock('./authApi', () => ({ API_URL: 'https://example.test', isBackendConfigured: true, getToken: () => null }));
const stale = vi.hoisted(() => ({ tab: false }));
vi.mock('./storage', () => {
  const values = new Map();
  return { default: { get: k => values.get(k), set: (k,v) => values.set(k,v), remove: k => values.delete(k), takeOverSlot: () => {}, isSlotStale: () => stale.tab } };
});
const response = body => ({ ok: true, json: async () => body });
const copy = { character: { name:'Demo', stats:{ level:8 } } };
const remote = { ownerId:'alice', updatedAt:101, data:copy };
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('fetch',vi.fn());
  storage.set('local_save_owner_id','alice');
  storage.set('slot_2_character',copy.character);
  storage.set('slot_2_cloud_synced_at',100);
  storage.set('slot_2_local_updated_at',99999999);
  storage.set('slot_2_active_enemy',{hp:5});
});
afterEach(() => {
  clearLocalSlot(2);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('fits multibyte history in 512 KiB without dropping world state or changing the local transcript',()=>{
  const history=Array.from({length:100},(_,i)=>({content:'\u00e9'.repeat(4000),i}));
  storage.set('slot_2_history',history);
  const data=collectSlot(2);
  expect(new TextEncoder().encode(JSON.stringify(data)).length).toBeLessThanOrEqual(512*1024);
  expect(data.history.at(-1).i).toBe(99);
  expect(data.history.length).toBeGreaterThan(60);
  expect(data.active_enemy.hp).toBe(5);
  expect(storage.get('slot_2_history')).toHaveLength(100);
});

it('retries a dropped connection once online and only for pending slots',async()=>{
  fetch.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(response(remote));
  expect(await flushSync(2)).toBe(false);
  expect(storage.get('slot_2_sync_pending')).toBe(true);
  retryPendingSaves();
  await vi.runAllTimersAsync();
  retryPendingSaves();
  await vi.runAllTimersAsync();
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toMatchObject({ownerId:'alice',expectedUpdatedAt:100});
  expect(storage.get('slot_2_cloud_synced_at')).toBe(101);
  expect(saveFailures()).toEqual([]);
});

it('offers a newer revision regardless of clock skew and pauses a declined restore',async()=>{
  fetch.mockResolvedValueOnce(response({ownerId:'alice',slots:[{slot_index:2,char_name:'Demo',updated_at:101}]}));
  const confirm=vi.fn(()=>false);
  await reconcileOnLogin({confirm});
  expect(confirm).toHaveBeenCalledOnce();
  expect(hasSaveConflict(2)).toBe(true);
  expect(await flushSync(2)).toBe(false);
  expect(await deleteCloudSlot(2)).toBe(false);
  expect(fetch).toHaveBeenCalledOnce();
  fetch.mockResolvedValueOnce(response(remote));
  expect(await pullSlot(2)).toBe(true);
  expect(storage.get('slot_2_active_enemy')).toBeUndefined();
  expect(storage.get('slot_2_cloud_synced_at')).toBe(101);
  expect(hasSaveConflict(2)).toBe(false);
});

it('rejects corrupt and foreign data without replacing local progress',async()=>{
  expect(applySlot(2,{})).toBe(false);
  fetch.mockResolvedValueOnce(response({...remote,ownerId:'bob'}));
  expect(await pullSlot(2)).toBe(false);
  expect(storage.get('slot_2_active_enemy')).toEqual({hp:5});
  fetch.mockRejectedValueOnce(new Error('offline'));
  await expect(reconcileOnLogin({confirm:vi.fn()})).rejects.toThrow();
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('does not automatically claim another guest checkpoint on sign-in',async()=>{
  storage.set('local_save_owner_id','guest');
  storage.set('slot_2_sync_pending',true);
  setLocalSaveOwner('alice');
  retryPendingSaves();
  await vi.runAllTimersAsync();
  expect(fetch).not.toHaveBeenCalled();
});

it('requires the known revision for deletion and retains local data on conflict',async()=>{
  fetch.mockResolvedValueOnce({ok:false,status:409});
  expect(await deleteCloudSlot(2)).toBe(false);
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ownerId:'alice',expectedUpdatedAt:100});
  expect(storage.get('slot_2_character')).toEqual(copy.character);
  expect(hasSaveConflict(2)).toBe(true);
});

it('never uploads from a tab that another tab has overtaken',async()=>{
  stale.tab=true;
  expect(await flushSync(2)).toBe(false);
  stale.tab=false;
  expect(fetch).not.toHaveBeenCalled();
});

it('recognizes its own upload when the reply was lost, and sends what came after',async()=>{
  fetch.mockRejectedValueOnce(new Error('tab closed'));
  await flushSync(2);
  const lost=JSON.parse(fetch.mock.calls[0][1].body).data;
  fetch.mockClear();
  fetch.mockResolvedValueOnce({ok:false,status:409})
    .mockResolvedValueOnce(response({ownerId:'alice',updatedAt:101,data:lost}))
    .mockResolvedValueOnce(response({updatedAt:102}));
  expect(await flushSync(2)).toBe(true);
  expect(JSON.parse(fetch.mock.calls[2][1].body).expectedUpdatedAt).toBe(101);
  expect(storage.get('slot_2_cloud_synced_at')).toBe(102);
  expect(hasSaveConflict(2)).toBe(false);
});

it('does not ask about its own upload at sign-in, but still asks about another device',async()=>{
  fetch.mockRejectedValueOnce(new Error('tab closed'));
  await flushSync(2);
  const lost=JSON.parse(fetch.mock.calls[0][1].body).data;
  const list=response({ownerId:'alice',slots:[{slot_index:2,char_name:'Demo',updated_at:101}]});
  const confirm=vi.fn(()=>false);
  fetch.mockResolvedValueOnce(list).mockResolvedValueOnce(response({ownerId:'alice',updatedAt:101,data:lost}));
  await reconcileOnLogin({confirm});
  expect(confirm).not.toHaveBeenCalled();
  expect(storage.get('slot_2_sync_pending')).toBe(true);
  storage.set('slot_2_cloud_synced_at',100);
  fetch.mockResolvedValueOnce(list).mockResolvedValueOnce(response({ownerId:'alice',updatedAt:101,data:{...lost,_upload:'other device'}}));
  await reconcileOnLogin({confirm});
  expect(confirm).toHaveBeenCalledOnce();
});

it('clearing the device for the next player erases AI keys but not other settings', () => {
  storage.set('settings', { engineTier: 'byok', byokProvider: 'openai', userApiKey: 'x', keys: { oracle: 'x' }, byokKeys: { openai: 'x' }, strongholdChest: ['Rope'] });
  clearLocalSlots();
  expect(storage.get('settings')).toEqual({ engineTier: 'free', byokProvider: 'openai', userApiKey: '', keys: {}, byokKeys: {}, strongholdChest: ['Rope'] });
});
