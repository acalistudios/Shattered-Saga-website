import { describe, expect, it } from 'vitest';
import { crossingChance, whoSells } from './transit';
import { ADVENTURE_ECONOMY_METADATA } from '../data/adventureEconomy';
import { generateMerchantStock } from '../data/downtimeMerchants';
import { MAP_NODES, REGION_TRANSIT_CHALLENGES } from '../data/cartography';

describe('region crossings', () => {
  it('a storekeeper sells supplies, and still the sea charter and hourglass', () => {
    const etta = ADVENTURE_ECONOMY_METADATA.blackroot_hollow.merchants.find((m) => m.name === 'Etta Bramble');
    const items = generateMerchantStock(etta).map((s) => s.item);
    expect(items).toEqual(expect.arrayContaining(['Rations (5)', 'Torch', 'Chronicle Hourglass', 'Boiling Sea Charter']));
    expect(items.join()).not.toMatch(/Scroll/);
  });
  it('gives the exact odds of the roll', () => {
    expect(crossingChance([1, 1], 12)).toBe(0); // two d4 cannot reach 12
    expect(crossingChance([1, 4], 12)).toBe(15); // d4 + d10: 6 of 40
    expect(crossingChance([6], 11)).toBe(50);
  });
  it('every crossing has its safe item on sale somewhere outside that region', () => {
    for (const [region, c] of Object.entries(REGION_TRANSIT_CHALLENGES)) {
      const outside = whoSells(c.item).filter((s) => MAP_NODES[s.adventureId]?.region !== region);
      expect(outside.length, `${c.item} for ${region}`).toBeGreaterThan(0);
    }
  });
});
