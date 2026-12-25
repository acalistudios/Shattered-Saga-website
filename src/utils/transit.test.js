import { describe, expect, it } from 'vitest';
import { crossingChance, whoSells } from './transit';
import { MAP_NODES, REGION_TRANSIT_CHALLENGES } from '../data/cartography';

describe('region crossings', () => {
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
