// Cloud save sync.
//
// Design: localStorage remains the WORKING COPY — the game reads and writes it
// synchronously on every turn, so play stays fast and works offline. This module
// mirrors a slot up to the Worker on a debounce (and at key moments), and can
// pull a slot back down. Only the server revision can authorize a replacement.
//
// Guests / sandbox players have no account, so isBackendConfigured + an active
// session are required for any of this to run; otherwise everything stays local.
import storage from './storage';
import { API_URL, isBackendConfigured, getToken, notifySessionExpired } from './authApi';

// The per-slot storage keys that make up a save. Mirrors useGameState.
export const SLOT_KEYS = [
  'character', 'active_gm_id', 'gm_energies', 'history', 'journal',
  'handoff_state', 'skill_tally', 'active_adventure_id', 'safety_state',
  'next_roll_modifier', 'current_location', 'dropped_items', 'npc_memory',
  'active_enemy', 'counter_opportunities', 'combat_stance', 'region_memory',
  'adventure_summaries', 'pre_adventure_character', 'last_check',
  'enemy_attacks_queue',
];

// `history` is by far the largest field, and old turns have no gameplay value
// once the context window has moved past them (the game caps context at 8/25
// turns). Only the raw transcript is trimmed — everything that carries lasting
// state is synced in full: `journal` (story so far / major events),
// `npc_memory` (relationships, trust/fear, known facts), `region_memory`,
// `adventure_summaries`, and `character.storyEvents`.
const MAX_SYNCED_HISTORY = 100;

// Highest slot index the game supports.
const MAX_SLOTS = 8;

// Gem cost of unlocking an extra character slot. Must match the server, which
// is authoritative — this copy is only used for wording the prompt.
const SLOT_COST = 5;
const SAVE_OWNER_KEY = 'local_save_owner_id';
const GUEST_OWNER = 'guest';

const authHeaders = () => {
  const h = { 'Content-Type': 'application/json' };
  const t = getToken();
  if (t) h.Authorization = `Bearer ${t}`;
  return h;
};

// Session-bearing requests work with either Better Auth's bearer token
// (email/password) or the cross-subdomain session cookie (Google/Facebook).
const canSync = () => isBackendConfigured;

/** Read a slot out of local storage into a plain object. */
export function collectSlot(slotIndex, extra = {}) {
  const data = { ...extra };
  for (const key of SLOT_KEYS) {
    const v = storage.get(`slot_${slotIndex}_${key}`);
    if (v !== null && v !== undefined) data[key] = v;
  }
  if (Array.isArray(data.history)) {
    // Count encoded bytes, retaining the newest contiguous transcript that fits.
    // Never trim character or world state to make room for narration.
    const history = data.history.slice(-MAX_SYNCED_HISTORY);
    data.history = [];
    const encoder = new TextEncoder();
    let remaining = 512 * 1024 - encoder.encode(JSON.stringify(data)).length;
    for (let i = history.length - 1; i >= 0; i--) {
      remaining -= encoder.encode(JSON.stringify(history[i])).length + (data.history.length ? 1 : 0);
      if (remaining < 0) break;
      data.history.unshift(history[i]);
    }
  }
  return data;
}

/** Write a downloaded slot back into local storage. */
export function applySlot(slotIndex, data) {
  if (typeof data?.character?.name !== 'string' || !data.character.name.trim()) return false;
  storage.takeOverSlot(slotIndex); // the player chose to replace this slot
  storage.remove(`slot_${slotIndex}_dice_roll_log`);
  for (const key of SLOT_KEYS) {
    if (key in data) storage.set(`slot_${slotIndex}_${key}`, data[key]);
    else storage.remove(`slot_${slotIndex}_${key}`);
  }
  return true;
}

export function clearLocalSlot(slotIndex) {
  storage.takeOverSlot(slotIndex);
  storage.remove(`slot_${slotIndex}_dice_roll_log`);
  cancelSlotSync(slotIndex);
  conflicts.delete(slotIndex);
  reportSave(slotIndex,null);
  storage.remove(`slot_${slotIndex}_sync_pending`);
  storage.remove(uploadsKey(slotIndex));
  for (const key of SLOT_KEYS) {
    storage.remove(`slot_${slotIndex}_${key}`);
    storage.remove(`shatteredsaga_slot_${slotIndex}_${key}`);
  }
  storage.remove(`slot_${slotIndex}_local_updated_at`);
  storage.remove(`slot_${slotIndex}_cloud_synced_at`);
}

// A player's own AI keys spend their money, so they leave with the player.
function forgetByokKeys() {
  const saved = storage.get('settings');
  if (!saved) return;
  storage.set('settings', { ...saved, keys: {}, userApiKey: '', byokKeys: {}, engineTier: saved.engineTier === 'byok' ? 'free' : saved.engineTier });
}

/** Sign-out, or a different account on this device: nothing of the last player's stays. */
export function clearLocalSlots() {
  forgetByokKeys();
  for (let i = 1; i <= MAX_SLOTS; i++) clearLocalSlot(i);
  storage.remove('active_slot_index');
  storage.remove('shatteredsaga_active_slot_index');
  storage.remove('shatteredsaga_auto_load_game');
  storage.remove('shatteredsaga_auto_start_creation');
}

export function setLocalSaveOwner(ownerId) {
  if (ownerId && ownerId !== storage.get(SAVE_OWNER_KEY)) {
    // Never auto-upload a guest's unsaved checkpoints into a new account.
    for (let i=1;i<=MAX_SLOTS;i++) {
      if (storage.get(pendingKey(i))===true) storage.set(pendingKey(i),false);
    }
  }
  storage.set(SAVE_OWNER_KEY, ownerId || GUEST_OWNER);
}

export function prepareLocalSlotsForAccount(accountId) {
  if (!accountId) return;
  const currentOwner = storage.get(SAVE_OWNER_KEY);

  // Once a device has been used by a real account, another account must start
  // from its own cloud copy. Unmarked legacy/guest saves are left in place so
  // the login reconciliation can offer to claim them instead of deleting them.
  if (currentOwner && currentOwner !== GUEST_OWNER && currentOwner !== accountId) {
    clearLocalSlots();
  }

  setLocalSaveOwner(accountId);
}

/**
 * True when this device's local slots belong to a different real account
 * than `accountId`. Seeing that mid-session means the identity changed under
 * us (e.g. a stale bearer token fell back to another user's cookie session),
 * so the in-memory character must not be written into the new account's
 * slots (grok-bot S3).
 */
export function localSlotsOwnedByOtherAccount(accountId) {
  if (!accountId) return false;
  const currentOwner = storage.get(SAVE_OWNER_KEY);
  return !!currentOwner && currentOwner !== GUEST_OWNER && currentOwner !== accountId;
}

export function prepareLocalSlotsForGuest() {
  setLocalSaveOwner(GUEST_OWNER);
}

/** Slot metadata for every cloud save (small response). */
export async function listCloudSlots() {
  if (!canSync()) return [];
  try {
    const res = await fetch(`${API_URL}/api/saves`, { headers: authHeaders(), credentials: 'include' });
    if (!res.ok) throw new Error('Cloud account unavailable');
    const d = await res.json();
    if (d.ownerId !== storage.get(SAVE_OWNER_KEY) || !Array.isArray(d.slots)) throw new Error('Account changed');
    return d.slots;
  } catch {
    throw new Error('Could not verify cloud saves.');
  }
}

export const SAVE_CONFLICT_EVENT = 'saga:save-conflict';
export const SAVE_STATE_EVENT = 'saga:save-state';
function publishState(slot, state) {
  window.dispatchEvent(new CustomEvent(SAVE_STATE_EVENT, { detail: { slot, state } }));
}
const conflicts = new Set();
const failures = new Map();
const pendingKey = slot => `slot_${slot}_sync_pending`;
export const hasSaveConflict = slot => conflicts.has(slot);
function pauseSlot(slot) {
  conflicts.add(slot);
  cancelSlotSync(slot);
  reportSave(slot,'Cloud progress differs. Uploads paused.');
}
export function retryPendingSaves() {
  for(let slot=1;slot<=MAX_SLOTS;slot++){
    if(storage.get(pendingKey(slot))===true && !forceInFlight.has(slot)) queueImmediateSync(slot);
  }
}
export function hasPendingSaves() {
  return Array.from({length:MAX_SLOTS},(_,index)=>index+1).some(i=>storage.get(pendingKey(i))===true);
}
export function markPending(slot) {
  storage.set(pendingKey(slot),true);
}
export const saveFailures = () => [...failures.entries()];
function reportSave(slot, message) {
  if (message) failures.set(slot, message);
  else if (!failures.delete(slot)) return;
  window.dispatchEvent(new CustomEvent(SAVE_CONFLICT_EVENT, { detail: slot }));
}

// Closing the tab mid-upload can leave the server holding this device's save
// without this device knowing. Each upload therefore carries a random id, kept
// here until the server confirms it, so the device can recognise its own save
// instead of treating it as someone else's progress.
const uploadsKey = slot => `slot_${slot}_unconfirmed_uploads`;
async function adoptOwnUpload(slot) {
  const mine = storage.get(uploadsKey(slot)) || [];
  const owner = storage.get(SAVE_OWNER_KEY);
  if (!mine.length) return false;
  try {
    const res = await fetch(`${API_URL}/api/saves/${slot}`, { headers: authHeaders(), credentials: 'include' });
    if (!res.ok) return false;
    const d = await res.json();
    if (d.ownerId !== owner || storage.get(SAVE_OWNER_KEY) !== owner) return false;
    if (!Number.isSafeInteger(d.updatedAt) || !mine.includes(d.data?._upload)) return false;
    storage.set(`slot_${slot}_cloud_synced_at`, d.updatedAt);
    return true;
  } catch {
    return false;
  }
}

/** Push one slot to the cloud. Returns true on success. */
export async function pushSlot(slotIndex, mayRetry = true) {
  if (conflicts.has(slotIndex)) return false;
  if (!canSync()) return false;
  // Another tab holds newer progress; this copy must never reach the cloud.
  if (storage.isSlotStale(slotIndex)) return false;
  const uploadId = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const data = collectSlot(slotIndex, { _upload: uploadId });
  if (!data.character?.name) return false; // nothing worth syncing yet
  const lastSynced = Number(storage.get(`slot_${slotIndex}_cloud_synced_at`) || 0);
  const ownerId = storage.get(SAVE_OWNER_KEY);
  if (!ownerId || ownerId === GUEST_OWNER) return false;
  const payload = { data, charName: data.character.name, ownerId };
  storage.set(pendingKey(slotIndex),true);
  storage.set(uploadsKey(slotIndex), [...(storage.get(uploadsKey(slotIndex)) || []), uploadId].slice(-20));
  if (lastSynced > 0) payload.expectedUpdatedAt = lastSynced;
  try {
    const res = await fetch(`${API_URL}/api/saves/${slotIndex}`, {
      method: 'PUT',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      // Record the server's timestamp for this upload, so the next sign-in
      // recognises the cloud copy as the one this device sent and doesn't ask.
      const d = await res.json().catch(() => ({}));
      if (storage.get(SAVE_OWNER_KEY)!==ownerId) return false;
      if (!Number.isSafeInteger(d.updatedAt)) throw new Error('Missing save revision');
      storage.set(`slot_${slotIndex}_cloud_synced_at`, d.updatedAt);
      storage.remove(uploadsKey(slotIndex));
      conflicts.delete(slotIndex);
      reportSave(slotIndex, null);
      if (!forceTimers.has(slotIndex)) {
        storage.set(pendingKey(slotIndex),false);
        publishState(slotIndex, 'Saved to cloud');
      }
      return true;
    }
    if (storage.get(SAVE_OWNER_KEY)!==ownerId) return false;
    if (res.status === 401) {
      reportSave(slotIndex, 'Session expired.');
      notifySessionExpired('saves');
      return false;
    }
    // Never adopt the other writer's revision as permission to overwrite it.
    if (res.status === 409) {
      if (mayRetry && await adoptOwnUpload(slotIndex)) return pushSlot(slotIndex, false);
      pauseSlot(slotIndex);
    } else {
      reportSave(slotIndex, res.status === 413 ? 'Save too large for cloud sync.' : 'Cloud upload failed.');
    }
    return false;
  } catch {
    reportSave(slotIndex, 'Cloud upload not confirmed. Check your connection.');
    return false;
  }
}

/** Pull one slot from the cloud into local storage. */
export async function pullSlot(slotIndex) {
  if (!canSync()) return false;
  const owner = storage.get(SAVE_OWNER_KEY);
  try {
    const res = await fetch(`${API_URL}/api/saves/${slotIndex}`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return false;
    const d = await res.json();
    if (!Number.isSafeInteger(d.updatedAt) || d.ownerId!==owner || storage.get(SAVE_OWNER_KEY)!==owner) return false;
    const applied = applySlot(slotIndex, d.data);
    if (applied) {
      storage.set(pendingKey(slotIndex),false);
      storage.remove(uploadsKey(slotIndex));
      storage.set(`slot_${slotIndex}_cloud_synced_at`, d.updatedAt);
      conflicts.delete(slotIndex);
      reportSave(slotIndex, null);
    }
    return applied;
  } catch {
    return false;
  }
}

export async function deleteCloudSlot(slotIndex) {
  cancelSlotSync(slotIndex);
  if (!canSync()) return false;
  try {
    while(forceInFlight.has(slotIndex))await forceInFlight.get(slotIndex);
    if (conflicts.has(slotIndex)) return false;
    const res = await fetch(`${API_URL}/api/saves/${slotIndex}`, {
      method: 'DELETE',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ownerId:storage.get(SAVE_OWNER_KEY),expectedUpdatedAt:Number(storage.get(`slot_${slotIndex}_cloud_synced_at`)||0)}),
    });
    if (res.status===409) pauseSlot(slotIndex);
    return res.ok;
  } catch {
    return false;
  }
}

/** Spend gems server-side. Returns the new balance, or null if refused. */
export async function spendGems(amount, reason = '') {
  if (!canSync()) return null;
  try {
    const res = await fetch(`${API_URL}/api/gems/spend`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ amount, reason }),
    });
    if (!res.ok) return null;
    const d = await res.json();
    return typeof d.gems === 'number' ? d.gems : null;
  } catch {
    return null;
  }
}

/**
 * Buy a gem-store item. The server prices it by id (Shattered-Saga-api, src/store.ts).
 * Returns { gems, item } on success, or null if refused or offline.
 */
export async function buyStoreItem(itemId) {
  if (!canSync()) return null;
  try {
    const res = await fetch(`${API_URL}/api/store/buy`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ itemId }),
    });
    if (!res.ok) return null;
    const d = await res.json();
    return typeof d.gems === 'number' && typeof d.item === 'string' ? { gems: d.gems, item: d.item } : null;
  } catch {
    return null;
  }
}

/** Unlock a save slot with gems (server validates cost and balance). */
export async function unlockSlot(slotIndex) {
  if (!canSync()) return null;
  try {
    const res = await fetch(`${API_URL}/api/slots/unlock`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ slot: slotIndex }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// --- debounced background sync -------------------------------------------

const timers = new Map();

/**
 * Queue a slot for upload. Repeated calls reset the timer, so a burst of turns
 * results in one upload once play settles rather than one request per keystroke.
 */
export function queueSync(slotIndex, delayMs = 15000) {
  if (!canSync()) return;
  clearTimeout(timers.get(slotIndex));
  timers.set(slotIndex, setTimeout(() => {
    timers.delete(slotIndex);
    pushSlot(slotIndex);
  }, delayMs));
}

/** Force any pending upload to happen now (adventure end, exit, logout). */
export async function flushSync(slotIndex) {
  cancelSlotSync(slotIndex);
  while (forceInFlight.has(slotIndex)) await forceInFlight.get(slotIndex);
  const upload = pushSlot(slotIndex);
  forceInFlight.set(slotIndex, upload);
  try {
    return await upload;
  } finally {
    forceInFlight.delete(slotIndex);
  }
}

const forceTimers = new Map();
const forceInFlight = new Map();

/** Cancel any queued debounced or immediate upload for a slot (e.g. on delete). */
export function cancelSlotSync(slotIndex) {
  clearTimeout(timers.get(slotIndex));
  timers.delete(slotIndex);
  clearTimeout(forceTimers.get(slotIndex));
  forceTimers.delete(slotIndex);
}

/**
 * Persist a gameplay checkpoint as soon as possible. If several state slices
 * change in the same turn, collapse them into one upload; if an upload is
 * already running, schedule one more pass so the latest local state wins.
 */
export function queueImmediateSync(slotIndex, delayMs = 0) {
  if (!canSync() || conflicts.has(slotIndex)) return;
  storage.set(pendingKey(slotIndex),true);
  publishState(slotIndex, 'Saving...');
  clearTimeout(forceTimers.get(slotIndex));
  forceTimers.set(slotIndex, setTimeout(async () => {
    forceTimers.delete(slotIndex);
    if (forceInFlight.has(slotIndex)) {
      queueImmediateSync(slotIndex, 100);
      return;
    }
    await flushSync(slotIndex);
  }, delayMs));
}

// Only drain an existing checkpoint. Backgrounding an idle tab must not write.
export function flushPendingSync(slotIndex) {
  if (forceTimers.has(slotIndex) || (!forceInFlight.has(slotIndex) && storage.get(pendingKey(slotIndex))===true)) return flushSync(slotIndex);
  return forceInFlight.get(slotIndex);
}

// --- login reconciliation -------------------------------------------------

const localCharName = (i) => storage.get(`slot_${i}_character`)?.name || null;
const localUpdatedAt = (i) => Number(storage.get(`slot_${i}_local_updated_at`) || 0);
const isSynced = (i) => !!storage.get(`slot_${i}_cloud_synced_at`);

const fmtDate = (ms) =>
  ms ? new Date(Number(ms)).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'unknown date';

/** Move a slot's local data to another slot index (used to make room). */
function moveLocalSlot(from, to) {
  for (const key of SLOT_KEYS) {
    const v = storage.get(`slot_${from}_${key}`);
    if (v !== null && v !== undefined) storage.set(`slot_${to}_${key}`, v);
    storage.remove(`slot_${from}_${key}`);
  }
  const stamp = storage.get(`slot_${from}_local_updated_at`);
  storage.remove(pendingKey(from));
  storage.remove(uploadsKey(from));
  storage.remove(`slot_${to}_cloud_synced_at`);
  if (stamp) storage.set(`slot_${to}_local_updated_at`, stamp);
  storage.remove(`slot_${from}_local_updated_at`);
  storage.remove(`slot_${from}_cloud_synced_at`);
}

/**
 * Reconcile local saves against the cloud, once per login.
 *
 * ORDER MATTERS: every local character that has never been backed up is
 * uploaded FIRST, before anything is pulled down. An earlier version pulled
 * first, which meant a player with local characters signing into an account
 * holding different characters either destroyed their local ones (unrecoverable
 * — they had never been synced) or kept them and never synced them at all.
 * Nothing is overwritten here until it exists in the cloud.
 *
 * `confirm` is injected so this module stays UI-agnostic and testable.
 */
export async function reconcileOnLogin({ confirm, unlockedSlots = [1, 2], gems = 0, onBuySlot }) {
  if (!canSync()) return { restored: [], uploaded: [], relocated: [], unsaved: [] };

  const cloud = await listCloudSlots();
  const cloudByIndex = new Map(cloud.map((s) => [s.slot_index, s]));
  const occupied = new Set(cloud.map((s) => s.slot_index));
  const result = { restored: [], uploaded: [], relocated: [], unsaved: [] };

  // Slots the player actually owns. Extra slots are bought with gems, so we
  // never silently place a character into one they haven't paid for.
  let owned = new Set(unlockedSlots);
  let gemBalance = gems;

  const freeOwnedSlot = () => {
    for (let i = 1; i <= MAX_SLOTS; i++) {
      if (owned.has(i) && !occupied.has(i) && !localCharName(i)) return i;
    }
    return null;
  };

  /**
   * Called when a character has nowhere to go. Never deletes anything — offers
   * to buy a slot, and otherwise leaves the character on this device so the
   * player can decide (delete someone, or buy a slot) from the menu.
   */
  const tryMakeRoom = async (name) => {
    const nextLocked = (() => {
      for (let i = 1; i <= MAX_SLOTS; i++) if (!owned.has(i)) return i;
      return null;
    })();

    if (nextLocked == null) {
      await confirm(
        `"${name}" can't be saved to your account — all ${MAX_SLOTS} character slots are full.\n\n` +
        `It stays safe on this device. To sync it, delete a character you no longer want from the main menu.`
      );
      return null;
    }

    if (gemBalance < SLOT_COST) {
      await confirm(
        `"${name}" needs another character slot to sync, which costs ${SLOT_COST} gems — you have ${gemBalance}.\n\n` +
        `It stays safe on this device. Buy gems or free a slot from the main menu, then sign in again.`
      );
      return null;
    }

    const buy = await confirm(
      `"${name}" needs another character slot to save to your account.\n\n` +
      `Unlock a new slot for ${SLOT_COST} gems? (You have ${gemBalance}.)\n` +
      `Choose Cancel to leave it on this device instead — nothing will be deleted.`
    );
    if (!buy || !onBuySlot) return null;

    const res = await onBuySlot(nextLocked);
    if (!res?.ok) return null;
    if (Array.isArray(res.unlockedSlots)) owned = new Set(res.unlockedSlots);
    if (typeof res.gems === 'number') gemBalance = res.gems;
    return freeOwnedSlot();
  };

  // --- Phase 1: back up local-only characters before anything is replaced ---
  for (let i = 1; i <= MAX_SLOTS; i++) {
    const name = localCharName(i);
    if (!name || isSynced(i)) continue;

    const cloudHere = cloudByIndex.get(i);

    if (!cloudHere) {
      if (storage.get(pendingKey(i))===true) continue;
      const okToUpload = await confirm(
        `Save "${name}" (slot ${i}, last played ${fmtDate(localUpdatedAt(i))}) to your account?\n\n` +
        `It currently exists only on this device.`
      );
      if (okToUpload && (await pushSlot(i))) {
        occupied.add(i);
        result.uploaded.push({ slot: i, name });
      }
      continue;
    }

    if (cloudHere.char_name === name) continue; // same character, nothing to protect

    // Slot taken in the cloud by a DIFFERENT character. Relocate the local one
    // to a free slot so both survive.
    let free = freeOwnedSlot();
    if (free == null) free = await tryMakeRoom(name);
    if (free == null) {
      result.unsaved.push({ slot: i, name });
      continue;
    }
    const okToMove = await confirm(
      `Slot ${i} holds "${name}" here (last played ${fmtDate(localUpdatedAt(i))}), ` +
      `but your account has "${cloudHere.char_name}" (saved ${fmtDate(cloudHere.updated_at)}) in that slot.\n\n` +
      `Move "${name}" to slot ${free} and save it to your account? Both characters are kept.`
    );
    if (!okToMove) continue;

    moveLocalSlot(i, free);
    if (await pushSlot(free)) {
      occupied.add(free);
      result.relocated.push({ from: i, to: free, name });
    }
  }

  // --- Phase 2: restore cloud saves that are newer than this device ---
  for (const s of cloud) {
    const i = s.slot_index;
    const name = localCharName(i);
    const localAt = localUpdatedAt(i);

    // Nothing here now (possibly just relocated away) — restore silently.
    if (!name) {
      if (await pullSlot(i)) result.restored.push({ slot: i, name: s.char_name });
      else throw new Error('Cloud download failed.');
      continue;
    }
    // Same character and the cloud copy is the one this device last uploaded
    // or downloaded. The server stamps uploads a moment after local play, so
    // without this every reload asked to "restore" this device's own save.
    if (s.char_name === name && s.updated_at === Number(storage.get(`slot_${i}_cloud_synced_at`) || 0)) continue;

    // The newer cloud copy may be this device's own last upload, confirmed too
    // late for it to hear. Anything played since is still marked for upload.
    if (await adoptOwnUpload(i)) continue;

    const okToPull = await confirm(
      `Slot ${i}: your account has "${s.char_name}" saved ${fmtDate(s.updated_at)}.\n` +
      `This device has "${name}" last played ${fmtDate(localAt)}.\n\n` +
      `Load the version from your account? The copy on this device will be replaced.`
    );
    if (okToPull && (await pullSlot(i))) result.restored.push({ slot: i, name: s.char_name });
    else pauseSlot(i);
  }

  return result;
}
