// Items an ending's text promises by name (adventures.js `rewards`), paid by
// the engine when the adventure is claimed. Endings that only re-describe a
// special reward's choice (e.g. forging with the Fire Core) are left out.
export const ENDING_ITEMS = {
  ashveil_keep: { dark: ['Demon-Cult Amulet'] },
  blackroot_hollow: { purge: ['Queen Venom Vial'], relocate: ['Spider-Silk Bundle'], harvest: ['Queen Venom Vial'] },
  thorn_treaty: { peace: ['Living Thorn Charm'], sideForest: ['Living Thorn Charm'], exploit: ['False Boundary Map'] },
  glass_orchard_masquerade: { prevent: ['Glass Secret Fruit'], expose: ['Master Mask List'], join: ['Glass Thorn Dagger'] },
  greywash_bandit_crown: { sweep: ['Bandit Cache Key'], expose: ['Sealed Funding Letters'] },
  sunken_spire: { freeVaelin: ['Amulet of Tide-Taming'] },
  merrin_abbey_plague_bells: { cure: ["Healer's Abbey Satchel"], exorcise: ['Blessed Bell Clapper'] },
  drowned_market: { breakCurse: ['Blue-Lantern Charm'] },
  clockwork_conservatory: { saveBaron: ['Aether-Wrench'] },
  obsidian_vault: { stabilize: ['Flame-ward Shield +2'], steal: ['Fire Core'] },
  iron_colosseum: { winFreedom: ['Champion Maul +2', "Durn's Arena Plate"], escape: ['Underworks Key'] },
  brass_plague_tinkertown: { disable: ['Masterwork Tool Kit +1'] },
  mirror_war_saint_orra: { shatter: ['Mirror Shard Charm'], judge: ['Reflection Testimony'], use: ['Silvered Rapier +1'] },
  astral_sky: { stabilize: ['Astral Gravity Compass'] },
  frostfire_crypt: { contain: ['Runic Ice-Chisel'] },
  harvest_hill_hunger: { breakPact: ['Shrine Pact Stone'], continuePact: ['Root-Heart Seed'] },
};

const low = (s) => String(s || '').toLowerCase();

/** The adventure's own spelling of an ending id (tags arrive in lower case), or null. */
export const knownEnding = (adventure, id) =>
  Object.keys(adventure?.rewards || {}).find(key => low(key) === low(id)) || null;

/**
 * Items owed for the ending reached, minus those already carried. One
 * adventure has one ending: if several were recorded, the last one counts.
 */
export function endingItemsOwed(adventure, recordedEndings = [], inventory = []) {
  const ending = recordedEndings.map(id => knownEnding(adventure, id)).filter(Boolean).at(-1);
  const owned = new Set(inventory.map(item => low(typeof item === 'string' ? item : item?.name)));
  return (ENDING_ITEMS[adventure?.id]?.[ending] || []).filter(item => !owned.has(low(item)));
}
