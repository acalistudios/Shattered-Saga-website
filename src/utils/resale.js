import { ADVENTURES_LIST } from '../data/adventures';
import { EXCLUSIVE_STOCK, MERCHANT_POOLS } from '../data/downtimeMerchants';
import { shopPriceCp } from '../data/economy';
import { resaleValueCp } from './items';

// The cheapest list price of everything any trader sells. Traders set their own
// prices for rare goods, and some were under half of what others paid for them:
// a 6 gp Relic Amulet resold for 12.5 gp, without limit (audit, 2026-12-25).
const cheapest = new Map();
const note = (item, cp) => { if (!(cheapest.get(item) <= cp)) cheapest.set(item, cp); };
for (const list of Object.values(EXCLUSIVE_STOCK)) for (const rare of list) note(rare.item, rare.priceCp);
for (const pool of Object.values(MERCHANT_POOLS)) for (const entry of pool) note(entry.item, shopPriceCp(entry.item));
for (const adventure of ADVENTURES_LIST)
  for (const merchant of adventure.merchants || [])
    for (const sold of merchant.sells || []) note(sold.item, shopPriceCp(sold.item, sold.priceCp));

/** What traders value an item at when buying it from the player: never more than a shop asks for it. */
export const sellBaseCp = (itemName) => Math.min(resaleValueCp(itemName), cheapest.get(itemName) ?? Infinity);
