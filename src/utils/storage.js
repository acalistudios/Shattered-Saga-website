import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

let memoryCache = {};
let isInitialized = false;

// Outstanding async Capacitor writes/removes. A page reload abandons pending
// promises, so anything that reloads right after changing storage (sign-out)
// must `await storage.settle()` first, or the old values come back on init.
const pending = new Set();
const track = (promise) => {
  pending.add(promise);
  promise.finally(() => pending.delete(promise));
  return promise;
};

// --- one writer per character slot ---------------------------------------
// Tabs share localStorage but each keeps its own copy of the game in memory.
// Without a guard, an older tab writes its old character next to a newer tab's
// cloud revision; the next load then uploads the old copy as if it were
// current, silently undoing progress. So each slot carries a version stamp
// that changes with every write. A tab whose stamp is out of date is stale: it
// can no longer write that slot, and must reload to pick up the newer progress.
export const SLOT_STALE_EVENT = 'saga:slot-stale';
const SLOT_KEY_RE = /^shatteredsaga_slot_(\d+)_/;
const STAMP_RE = /^shatteredsaga_stamp_slot_(\d+)$/;
const stampKey = (slot) => `shatteredsaga_stamp_slot_${slot}`;
const tabId = Math.random().toString(36).slice(2, 10);
let writes = 0;
const seenStamps = new Map(); // slot -> stamp this tab last loaded or wrote
const staleSlots = new Set();
const readStamp = (slot) => {
  try { return localStorage.getItem(stampKey(slot)); } catch { return null; }
};
const slotOf = (fullKey) => Number(fullKey.match(SLOT_KEY_RE)?.[1]) || null;
const markStale = (slot) => {
  if (staleSlots.has(slot)) return;
  staleSlots.add(slot);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(SLOT_STALE_EVENT, { detail: slot }));
};
const isStale = (slot) => {
  if (!staleSlots.has(slot) && readStamp(slot) !== (seenStamps.get(slot) ?? null)) markStale(slot);
  return staleSlots.has(slot);
};
/** True if this tab may write the key; stamps the slot when the value changes. */
const claimWrite = (fullKey, serialized) => {
  const slot = slotOf(fullKey);
  if (!slot) return true;
  if (isStale(slot)) return false;
  try {
    // Re-saving what is already stored (every page load does) is not progress
    // and must not push aside the tab that is actually being played.
    if (localStorage.getItem(fullKey) === serialized) return true;
    // A bare "last played" time is rewritten on load; it is not progress.
    if (fullKey.endsWith('_local_updated_at')) return true;
    const stamp = `${tabId}:${++writes}`;
    localStorage.setItem(stampKey(slot), stamp);
    seenStamps.set(slot, stamp);
  } catch { /* the write itself reports storage failures */ }
  return true;
};
const watchOtherTabs = () => {
  if (typeof window === 'undefined') return;
  window.addEventListener('storage', (event) => {
    const slot = Number(event.key?.match(STAMP_RE)?.[1]);
    if (slot) isStale(slot);
  });
};

// Sign-in moved off Supabase in 2026; nothing reads what it left on the device.
const OLD_SIGN_IN = /^(CapacitorStorage\.)?(supabase_session_token|(shatteredsaga_)?mock_supabase_profile_.*)$/;
const forgetOldSignIn = () => {
  try {
    Object.keys(localStorage).filter((key) => OLD_SIGN_IN.test(key)).forEach((key) => localStorage.removeItem(key));
  } catch { /* storage is blocked; there is nothing to forget */ }
};

const normalizeKey = (key) => {
  if (key.startsWith('shatteredsaga_') || key.startsWith('shattered_')) {
    return key;
  }
  return `shatteredsaga_${key}`;
};

const mapPortraitIndex = (index) => {
  if (index >= 474 && index <= 545) {
    return index - 108; // Map duplicate Sheets 13 & 14 (474-545) back to original Sheets 10 & 11 (366-437)
  }
  if (index >= 690 && index <= 725) {
    return index - 252; // Map duplicate Sheet 19 (690-725) back to original Sheet 12 (438-473)
  }
  return index;
};

const normalizePortraitUrl = (url) => {
  if (typeof url !== 'string') return url;
  const match = url.match(/\/portraits\/portrait_(\d+)\.(jpg|png)/);
  if (match) {
    const index = parseInt(match[1], 10);
    const mappedIndex = mapPortraitIndex(index);
    if (mappedIndex !== index) {
      return `/portraits/portrait_${mappedIndex}.jpg`;
    }
  }
  return url;
};

const normalizePortraitData = (val) => {
  if (val && typeof val === 'object') {
    if (val.portraitUrl) {
      val.portraitUrl = normalizePortraitUrl(val.portraitUrl);
    }
    if (val.portraitSeed !== undefined) {
      val.portraitSeed = mapPortraitIndex(val.portraitSeed);
    }
  }
  return val;
};

const storage = {
  /**
   * Exposes whether the storage has finished loading.
   */
  isInitialized: () => isInitialized,

  /**
   * Initializes the storage by loading all relevant keys from Capacitor Preferences
   * and localStorage into a fast in-memory cache.
   */
  init: async () => {
    if (isInitialized) return;
    for (let slot = 1; slot <= 8; slot++) seenStamps.set(slot, readStamp(slot));
    watchOtherTabs();
    forgetOldSignIn();
    try {
      // 1. Fetch all keys from Capacitor Preferences (native platforms only;
      // Preferences.getKeys() is not implemented on web).
      if (Capacitor.isNativePlatform()) {
        const { keys } = await Preferences.getKeys();
        for (const key of keys) {
          const cleanKey = key.startsWith('_cap_') ? key.substring(5) : key;
          if (cleanKey.startsWith('shatteredsaga_') || cleanKey.startsWith('shattered_')) {
            const { value } = await Preferences.get({ key: cleanKey });
            try {
              memoryCache[cleanKey] = value !== null ? JSON.parse(value) : null;
            } catch {
              memoryCache[cleanKey] = value;
            }
          }
        }
      }

      // 2. Fallback / Sync from localStorage (for web-only execution or migration)
      Object.keys(localStorage).forEach(key => {
        const cleanKey = key.startsWith('_cap_') ? key.substring(5) : key;
        if (cleanKey.startsWith('shatteredsaga_') || cleanKey.startsWith('shattered_')) {
          if (!(cleanKey in memoryCache)) {
            const raw = localStorage.getItem(key);
            try {
              memoryCache[cleanKey] = raw !== null ? JSON.parse(raw) : null;
            } catch {
              memoryCache[cleanKey] = raw;
            }
          }
        }
      });

      isInitialized = true;
      console.log('[Storage] Initialized memory cache from Capacitor/LocalStorage. Keys:', Object.keys(memoryCache));
    } catch (e) {
      console.error('[Storage] Capacitor preferences init failed, falling back to localStorage:', e);
      // LocalStorage only fallback
      Object.keys(localStorage).forEach(key => {
        const cleanKey = key.startsWith('_cap_') ? key.substring(5) : key;
        if (cleanKey.startsWith('shatteredsaga_') || cleanKey.startsWith('shattered_')) {
          const raw = localStorage.getItem(key);
          try {
            memoryCache[cleanKey] = raw !== null ? JSON.parse(raw) : null;
          } catch {
            memoryCache[cleanKey] = raw;
          }
        }
      });
      isInitialized = true;
    }
  },

  /**
   * Synchronous get from the in-memory cache.
   */
  get: (key, defaultValue = null) => {
    const fullKey = normalizeKey(key);
    let val = null;
    if (fullKey in memoryCache && memoryCache[fullKey] !== null) {
      val = memoryCache[fullKey];
    } else {
      // Fallback in case sync read is hit before init finishes
      let raw = null;
      try {
        raw = localStorage.getItem(fullKey);
        if (raw === null) {
          raw = localStorage.getItem(`_cap_${fullKey}`);
        }
        if (raw !== null) {
          val = JSON.parse(raw);
        }
      } catch {
        val = raw;
      }
    }
    if (val !== null) {
      return normalizePortraitData(val);
    }
    return defaultValue;
  },

  /**
   * Synchronously sets memory cache and asynchronously writes to Capacitor + localStorage.
   */
  set: (key, value) => {
    const fullKey = normalizeKey(key);
    const normalizedValue = normalizePortraitData(value);
    memoryCache[fullKey] = normalizedValue;
    if (!claimWrite(fullKey, JSON.stringify(normalizedValue))) return false;

    // Async Capacitor write
    track(Preferences.set({ key: fullKey, value: JSON.stringify(normalizedValue) }).catch(err => {
      console.error(`[Storage] Capacitor set failed for key ${fullKey}:`, err);
    }));

    // Sync localStorage write (keeps DevTools storage tab inspectable)
    try {
      localStorage.setItem(fullKey, JSON.stringify(normalizedValue));
    } catch (e) {
      console.error(`[Storage] LocalStorage write failed for key ${fullKey}:`, e);
    }
    return true;
  },

  /**
   * Synchronously removes from memory cache and asynchronously deletes from Capacitor + localStorage.
   */
  remove: (key) => {
    const fullKey = normalizeKey(key);
    delete memoryCache[fullKey];
    if (!claimWrite(fullKey, null)) return false;

    // Async Capacitor remove
    track(Preferences.remove({ key: fullKey }).catch(err => {
      console.error(`[Storage] Capacitor remove failed for key ${fullKey}:`, err);
    }));

    // Sync localStorage remove
    try {
      localStorage.removeItem(fullKey);
    } catch (e) {
      console.error(`[Storage] LocalStorage remove failed for key ${fullKey}:`, e);
    }
    return true;
  },

  /** True once another tab has saved newer progress to this slot. */
  isSlotStale: (slot) => isStale(Number(slot)),

  /**
   * Deliberately replace a slot whatever other tabs hold: sign-out, a confirmed
   * delete, or loading the cloud copy. Other tabs become stale instead.
   */
  takeOverSlot: (slot) => {
    const stamp = `${tabId}:${++writes}`;
    try { localStorage.setItem(stampKey(slot), stamp); } catch { /* unavailable */ }
    seenStamps.set(Number(slot), stamp);
    staleSlots.delete(Number(slot));
  },

  /** Resolves once every pending Capacitor write/remove has finished. */
  settle: async () => {
    while (pending.size) await Promise.allSettled([...pending]);
  },

  /**
   * Clears all campaign and game data.
   */
  clearAll: () => {
    memoryCache = {};
    seenStamps.clear();
    staleSlots.clear();

    // Async Capacitor clear for our keys (native only)
    if (Capacitor.isNativePlatform()) {
      Preferences.getKeys().then(({ keys }) => {
        keys.forEach(key => {
          if (key.startsWith('shatteredsaga_') || key.startsWith('shattered_')) {
            Preferences.remove({ key }).catch(() => {});
          }
        });
      }).catch(() => {});
    }

    // Sync localStorage clear
    try {
      Object.keys(localStorage).forEach(key => {
        // In a browser, Capacitor keeps a second copy of everything under its own prefix.
        const name = key.replace(/^CapacitorStorage\./, '');
        if (name.startsWith('shatteredsaga_') || name.startsWith('shattered_')) {
          localStorage.removeItem(key);
        }
      });
      return true;
    } catch (e) {
      console.error('[Storage] Error clearing game storage:', e);
      return false;
    }
  }
};

export default storage;
