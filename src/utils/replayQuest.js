// Replaying a finished quest costs one Chronicle Hourglass.
import { ADVENTURES_LIST } from '../data/adventures';
import { getMerchantType, MERCHANT_POOLS } from '../data/downtimeMerchants';

const HOURGLASS = 'Chronicle Hourglass';
const isHourglass = (item) => String(item).toLowerCase().includes('chronicle hourglass');

export const hasHourglass = (character) => (character?.inventory || []).some(isHourglass);

export const spendHourglass = (character) => {
  const inventory = [...(character.inventory || [])];
  const at = inventory.findIndex(isHourglass);
  if (at !== -1) inventory.splice(at, 1);
  return { ...character, inventory };
};

/** Where to buy one, naming only traders in towns the player has already opened. */
export const hourglassHint = (character) => {
  const done = character?.completed_adventures || [];
  const sellers = ADVENTURES_LIST.filter((a) => done.includes(a.id)).flatMap((a) => (a.merchants || [])
    .filter((m) => MERCHANT_POOLS[getMerchantType(m)]?.some((s) => s.item === HOURGLASS))
    .map((m) => `${m.name} (${a.name})`));
  return `You need a ${HOURGLASS} to replay a finished quest. ${sellers.length
    ? `Visit Town to buy one from ${sellers.join(' or ')}.`
    : 'No town you have opened sells one yet; a trader further along your journey does.'}`;
};
