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

  it('validates roomLocks, questSteps, and sideQuests against authored rooms and items', () => {
    for (const adv of ADVENTURES_LIST) {
      if (adv.roomLocks) {
        for (const room of Object.keys(adv.roomLocks)) {
          expect(adv.settings, `${adv.id} roomLock "${room}"`).toContain(room);
        }
      }
      if (adv.questSteps) {
        const ids = adv.questSteps.map(s => s.id);
        expect(new Set(ids).size, `${adv.id} unique questStep IDs`).toBe(ids.length);
      }
      if (adv.sideQuests) {
        const ids = adv.sideQuests.map(q => q.id);
        expect(new Set(ids).size, `${adv.id} unique sideQuest IDs`).toBe(ids.length);
        for (const sq of adv.sideQuests) {
          if (sq.reward?.item) {
            const det = getItemDetails(sq.reward.item);
            expect(det.properties || det.desc, `${adv.id} sideQuest item "${sq.reward.item}"`).toBeTruthy();
          }
        }
      }
    }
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
