import { expect, it } from 'vitest';
import { ADVENTURES_LIST } from '../data/adventures';
import { EXCLUSIVE_STOCK, MERCHANT_POOLS } from '../data/downtimeMerchants';
import { shopPriceCp } from '../data/economy';
import { sellBaseCp } from './resale';

it('no trader values an item above what another trader charges for it', () => {
  const sold = [
    ...Object.values(EXCLUSIVE_STOCK).flat().map((r) => [r.item, r.priceCp]),
    ...Object.values(MERCHANT_POOLS).flat().map((e) => [e.item, shopPriceCp(e.item)]),
    ...ADVENTURES_LIST.flatMap((a) => a.merchants || []).flatMap((m) => m.sells || []).map((s) => [s.item, shopPriceCp(s.item, s.priceCp)]),
  ];
  expect(sold.length).toBeGreaterThan(100);
  expect(sold.filter(([item, price]) => sellBaseCp(item) > price)).toEqual([]);
  expect(shopPriceCp('Iron Shield')).toBe(250);
});
