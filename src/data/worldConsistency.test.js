import { describe, it, expect } from 'vitest';
import { ADVENTURES_LIST } from './adventures';
import { ADVENTURE_ECONOMY_METADATA } from './adventureEconomy';
import { describeGear } from './gearStats';
import { getItemDetails } from '../utils/items';
import { sanitizePlayerNpcDesc } from '../utils/playerInput';

describe('world consistency & quality guardrails (all 18 adventures)', () => {
  it('has zero raw "Ask the player" or "the player" leaks in adventure intros and NPC descriptions', () => {
    for (const adv of ADVENTURES_LIST) {
      expect(adv.startingPrompt, `${adv.id} startingPrompt`).not.toMatch(/Ask the player/i);
      expect(adv.startingPrompt, `${adv.id} startingPrompt`).not.toMatch(/\bthe player\b/i);
      for (const npc of adv.npcs || []) {
        const sanitized = sanitizePlayerNpcDesc(npc.desc || '');
        expect(sanitized.length, `${adv.id} NPC ${npc.name} sanitized desc`).toBeGreaterThan(10);
        expect(sanitized, `${adv.id} NPC ${npc.name}`).not.toMatch(/\bthe player\b/i);
      }
    }
  });

  it('enforces 8-14 rooms, secretRooms variety, 5+ questSteps, 3+ sideQuests, and valid roomLocks across all 18 adventures', () => {
    expect(ADVENTURES_LIST).toHaveLength(18);
    const secretTypeCounts = { both: 0, treasure: 0, danger: 0 };
    for (const adv of ADVENTURES_LIST) {
      expect(adv.settings?.length, `${adv.id} room count`).toBeGreaterThanOrEqual(8);
      expect(adv.settings?.length, `${adv.id} room count`).toBeLessThanOrEqual(14);
      const secrets = Object.entries(adv.secretRooms || {});
      expect(secrets.length, `${adv.id} secretRooms`).toBeGreaterThanOrEqual(1);
      for (const [roomName, cfg] of secrets) {
        expect(adv.settings, `${adv.id} secretRoom "${roomName}"`).toContain(roomName);
        expect(adv.settings, `${adv.id} secretRoom parent "${cfg.parentRoom}"`).toContain(cfg.parentRoom);
        expect(['both', 'treasure', 'danger']).toContain(cfg.type);
        secretTypeCounts[cfg.type] += 1;
      }
      expect(adv.questSteps?.length, `${adv.id} questSteps`).toBeGreaterThanOrEqual(5);
      expect(adv.sideQuests?.length, `${adv.id} sideQuests`).toBeGreaterThanOrEqual(3);
      expect(Object.keys(adv.roomLocks || {}).length, `${adv.id} roomLocks`).toBeGreaterThanOrEqual(1);
      for (const room of Object.keys(adv.roomLocks || {})) {
        expect(adv.settings, `${adv.id} roomLock "${room}"`).toContain(room);
      }
      const stepIds = adv.questSteps.map(s => s.id);
      expect(new Set(stepIds).size, `${adv.id} unique questStep IDs`).toBe(stepIds.length);
      const sqIds = adv.sideQuests.map(q => q.id);
      expect(new Set(sqIds).size, `${adv.id} unique sideQuest IDs`).toBe(sqIds.length);
      for (const sq of adv.sideQuests) {
        if (sq.reward?.item) {
          const det = getItemDetails(sq.reward.item);
          expect(det.properties || det.desc, `${adv.id} sideQuest item "${sq.reward.item}"`).toBeTruthy();
        }
      }
    }
    expect(secretTypeCounts.both).toBeGreaterThan(0);
    expect(secretTypeCounts.treasure).toBeGreaterThan(0);
    expect(secretTypeCounts.danger).toBeGreaterThan(0);
  });

  it('prevents out-of-region transit charters from appearing in Region 1 mines', () => {
    const saltblood = ADVENTURE_ECONOMY_METADATA.saltblood_mines;
    const allItems = (saltblood?.merchants || []).flatMap(m => (m.sells || []).map(s => s.item));
    expect(allItems).not.toContain('Boiling Sea Charter');
  });

  it('ensures key shop staples always have non-empty descriptions', () => {
    for (const staple of ['Lockpicks', 'Rope (50 ft)', 'Bedroll', 'Waterskin', 'Everwarm Elixir', 'Holy Water', 'Holy Emblem', 'Poultice', 'Healing Herbs', 'Rations (5)']) {
      const det = getItemDetails(staple);
      const text = describeGear(staple) || det?.properties || det?.desc || '';
      expect(text, `Description for ${staple}`).toBeTruthy();
    }
  });
});
