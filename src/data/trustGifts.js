// Keepsakes that earn a trainer's trust (Hans, 2026-12-25). A trainer cares for
// two particular things and politely declines anything else. One lies hidden in
// their own adventure and one in another; the road can turn up any that were
// missed, so no trainer is ever out of reach. Keepsakes cannot be bought or sold.
// Each entry: [keepsake, adventure it is found in], twice, then the tavern hint.
export const TRUST_GIFTS = {
  'Ilyra of the Fivefold Font': [['Chipped Font Basin Tile', 'elemental_crucible'], ['Abbey Rain Chime', 'merrin_abbey_plague_bells'], 'Ilyra mends the old font piece by piece, and stops for any sound of water.'],
  'Vance Coalhand': [['Grandfather Coalhand\'s Tongs', 'ashveil_keep'], ['Basalt Whetstone', 'obsidian_vault'], 'The Coalhand tongs were lost when the keep fell. Vance is also forever hunting a stone that holds an edge.'],
  'Martha Greaves': [['Child\'s Painted Top', 'ashveil_keep'], ['Milltown Recipe Card', 'thorn_treaty'], 'Martha keeps a shelf for the toys the children left behind, and trades recipes with anyone.'],
  'Dermot Greaves': [['Founder\'s Ale Mug', 'ashveil_keep'], ['Colosseum Ticket Stub', 'iron_colosseum'], 'The inn\'s very first mug is still up at the keep, or so Dermot Greaves swears. News of the arena is welcome too.'],
  'Mirra Fen': [['Pressed Cave Bloom', 'saltblood_mines'], ['Infirmary Herb Almanac', 'merrin_abbey_plague_bells'], 'Mirra presses flowers that grow without sun, and envies the abbey its books.'],
  'Old Salk': [['Loaded Knucklebones', 'saltblood_mines'], ['Smuggler\'s Tin Whistle', 'greywash_bandit_crown'], 'Old Salk had a set of bones that never lost, until a guard took them. Smugglers\' tunes still raise a smile.'],
  'Krag': [['Miners\' Drum Skin', 'saltblood_mines'], ['Victor\'s Paper Garland', 'iron_colosseum'], 'Krag used to drum for the shift, and likes a thing won before a crowd.'],
  'Hask of Basalt Ridge': [['Prospector\'s Lucky Geode', 'obsidian_vault'], ['Miner\'s Tally Stick', 'saltblood_mines'], 'Hask left a lucky geode somewhere under the ridge, and respects anyone who worked a seam.'],
  'Breka': [['Clan Forge Token', 'obsidian_vault'], ['Bent Arena Horseshoe', 'iron_colosseum'], 'Breka never speaks of the token her clan lost in the vault. She laughs at anything bent by bare hands.'],
  'Faelar': [['Waterlogged Star Primer', 'sunken_spire'], ['Forest Name-Song Leaf', 'thorn_treaty'], 'Faelar learned to read from a primer that went down with the library, and collects the names of trees.'],
  'Naelia the Diver': [['Mother-Shell Diving Weight', 'sunken_spire'], ['Harbor Bell Rope Knot', 'drowned_market'], 'Naelia dropped her first diving weight in the flooded stacks. She collects sailors\' knots.'],
  'Pell Windledger': [['Windrunner Route Pennant', 'astral_sky'], ['Peddler\'s Road Ledger', 'greywash_bandit_crown'], 'Pell flies a pennant for every route but one, and reads other traders\' ledgers for pleasure.'],
  'Sora': [['Braided Kite Tail', 'astral_sky'], ['Masquerade Ribbon', 'glass_orchard_masquerade'], 'Sora\'s kite came down among the isles. A ribbon tied on for luck comes before every leap.'],
  'Gearwise Noma': [['Singing Clockwork Beetle', 'clockwork_conservatory'], ['Drowned Pocket Watch', 'drowned_market'], 'Noma once built a beetle that sang. It walked off. A stopped watch is just as hard for Noma to pass by.'],
  'Vian': [['Steam Organ Reed', 'clockwork_conservatory'], ['Masked Player\'s Script', 'glass_orchard_masquerade'], 'Vian says the tavern organ is one reed short of beautiful, and never tires of plays.'],
  'Corwin Vell': [['First Expedition Compass Case', 'frostfire_crypt'], ['Border Scout\'s Whittled Fox', 'thorn_treaty'], 'Corwin still hopes to find something of the first expedition, and whittles on long nights.'],
  'Crypt-keeper Silas': [['Rubbing of the First Rune', 'frostfire_crypt'], ['Drowned Epitaph Slate', 'sunken_spire'], 'Silas collects last words, and the first ones too.'],
  'Savax the Locker-Keeper': [['Retired Champion\'s Buckle', 'iron_colosseum'], ['Voss Drill Manual', 'ashveil_keep'], 'Savax keeps something from every champion who walked out alive. One is missing. Old drill books are welcome too.'],
  'Mirel Voss': [['Perfumed Blackmail Note', 'iron_colosseum'], ['Orchard Guest List Scrap', 'glass_orchard_masquerade'], 'Mirel Voss values paper above gold, if it has the right names on it.'],
  'Garr': [['Broken Beast Collar', 'iron_colosseum'], ['Spider-Leg Trap Spring', 'blackroot_hollow'], 'Garr brags of the beast that broke its collar, and pays attention to clever traps.'],
  'Etta Bramble': [['Grandmother\'s Bramble Thimble', 'blackroot_hollow'], ['Abbey Quilt Square', 'merrin_abbey_plague_bells'], 'Etta lost a thimble in the hollow, and has been one square short of a quilt for years.'],
  'Kessa Voss': [['Notched Hunter\'s Tally Fang', 'blackroot_hollow'], ['Monster Hunter\'s Field Notes', 'ashveil_keep'], 'Kessa cuts a notch for each hunt, and will read anything written about monsters.'],
  'Huld': [['Hand-Carved Hound Whistle', 'blackroot_hollow'], ['Warden\'s Horse Brass', 'thorn_treaty'], 'Huld\'s old hound only came to one whistle. Horses are the other soft spot.'],
  'Jory Pike': [['Crooked Milestone Charm', 'greywash_bandit_crown'], ['Hollow Traveler\'s Spoon', 'blackroot_hollow'], 'Jory Pike touched a milestone charm before each trip, and has been unlucky since it was lost. A good road spoon helps.'],
  'Candle Nix': [['Wax-Sealed Skeleton Key Mold', 'greywash_bandit_crown'], ['Ghost Bazaar Token', 'drowned_market'], 'Candle Nix is after a certain mold, and would do anything to see the ghost market.'],
  'Dermot': [['Marked Deck of Cards', 'greywash_bandit_crown'], ['Forged Noble Seal', 'glass_orchard_masquerade'], 'The Greywash Dermot is no innkeeper. Bring something false and well made.'],
  'Sister Elowen': [['Founder\'s Mortar', 'merrin_abbey_plague_bells'], ['Silver Font Ladle', 'elemental_crucible'], 'Sister Elowen says the best mortar in the abbey has been missing since the bells rang. Font silver is a fair second.'],
  'Eamon': [['Bell-Ringer\'s Worn Glove', 'merrin_abbey_plague_bells'], ['Shrine Candle Stub', 'elemental_crucible'], 'Eamon rang the bells before all this, and still lights a candle for the others.'],
  'Lord Julian': [['Orchard Glassblower\'s First Pear', 'glass_orchard_masquerade'], ['Opera Glass of the Noble Gallery', 'iron_colosseum'], 'Lord Julian can tell a first work from a copy at twenty paces, and never forgets a box at the arena.'],
  'Velvet Min': [['Servant Passage Map Fan', 'glass_orchard_masquerade'], ['Silent Slippers', 'greywash_bandit_crown'], 'Velvet Min admires anything that helps a person leave unseen.'],
  'Mother-of-Pearl Jax': [['Two-Faced Harbor Scale', 'drowned_market'], ['Library Fine Notice', 'sunken_spire'], 'Jax adores a debt nobody can ever pay, and a scale that lies both ways.'],
  'Ghostly Bill': [['Bill\'s Unmailed Letter', 'drowned_market'], ['Three-Sided Coin', 'elemental_crucible'], 'Ghostly Bill meant to post a letter the night the water came, and still calls every coin toss.'],
  'Alda Reed': [['Milltown Muster Horn', 'thorn_treaty'], ['Frostglen Snow Goggles', 'frostfire_crypt'], 'A horn sounded the day the villages stood together. Someone hid it, and Alda wants it back. Winter gear is prized in Milltown too.'],
  'Fletcher': [['Owl-Marked Fletching Jig', 'thorn_treaty'], ['Sky-Hawk Tail Feather', 'astral_sky'], 'Fletcher\'s best jig had an owl on it. Birds get more talk there than people do.'],
  // The next seven are written from names and skills only (their adventures were not yet played).
  'Nell Gearwise': [['Apprentice\'s First Padlock', 'brass_plague_tinkertown'], ['Conservatory Brass Rose', 'clockwork_conservatory'], 'Nell gave a first padlock away and regrets it. Fine brasswork is another weakness.'],
  'Baker Pell': [['Flour-Dusted Remedy Book', 'brass_plague_tinkertown'], ['Jar of Font Yeast', 'elemental_crucible'], 'Baker Pell mislaid the book with every cure and every crust in it. The font\'s yeast is the stuff of legend.'],
  'Gizmo': [['Wind-Up Tin Mouse', 'brass_plague_tinkertown'], ['Lucky Spider Marble', 'blackroot_hollow'], 'Gizmo is looking for a mouse. A tin one. Marbles are also acceptable.'],
  'Elder Thomas': [['First Harvest Ribbon', 'harvest_hill_hunger'], ['Old Border Handshake Cord', 'thorn_treaty'], 'Elder Thomas remembers the first harvest fair, and every promise made at it.'],
  'Tarn Barley': [['Farmhand\'s Seed Tin', 'harvest_hill_hunger'], ['Frost-Dried Moonwort', 'frostfire_crypt'], 'Tarn Barley can name any seed, except the ones in a tin that went missing. Rare herbs help.'],
  'Sister Clara': [['Choir Tuning Fork', 'mirror_war_saint_orra'], ['Astral Prayer Beads', 'astral_sky'], 'Sister Clara cannot start the hymn without the right note, nor end it without beads.'],
  'Cale of the Vestry': [['Embroidered Vestment Scrap', 'mirror_war_saint_orra'], ['Gilded Rune Stencil', 'obsidian_vault'], 'Cale mends what others would burn, and admires a clean line.'],
};

const KEEPSAKE_OWNER = new Map(Object.entries(TRUST_GIFTS).flatMap(([trainer, gifts]) => gifts.slice(0, 2).map(([item]) => [item, trainer])));
export const isKeepsake = (item) => KEEPSAKE_OWNER.has(item);
