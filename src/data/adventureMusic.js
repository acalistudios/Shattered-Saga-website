// Curated regional dark-fantasy orchestral soundtrack (CC BY 4.0 — Kevin MacLeod, incompetech.com).
// Loudness-normalized (-16 LUFS) MP3s live in public/audio/soundtrack/.

const REGION_SUITES = {
  region1: {
    exploration: { src: '/audio/soundtrack/r1_exploration.mp3', durationSeconds: 220 },
    tension: { src: '/audio/soundtrack/r1_tension.mp3', durationSeconds: 199 },
    climax: { src: '/audio/soundtrack/r1_climax.mp3', durationSeconds: 376 },
  },
  region2: {
    exploration: { src: '/audio/soundtrack/r2_exploration.mp3', durationSeconds: 208 },
    tension: { src: '/audio/soundtrack/r2_tension.mp3', durationSeconds: 172 },
    climax: { src: '/audio/soundtrack/r2_climax.mp3', durationSeconds: 199 },
  },
  region3: {
    exploration: { src: '/audio/soundtrack/r3_exploration.mp3', durationSeconds: 221 },
    tension: { src: '/audio/soundtrack/r3_tension.mp3', durationSeconds: 239 },
    climax: { src: '/audio/soundtrack/r3_climax.mp3', durationSeconds: 165 },
  },
  region4: {
    exploration: { src: '/audio/soundtrack/r4_exploration.mp3', durationSeconds: 152 },
    tension: { src: '/audio/soundtrack/r4_tension.mp3', durationSeconds: 251 },
    climax: { src: '/audio/soundtrack/r4_climax.mp3', durationSeconds: 156 },
  },
};

function makeSuite(name, region, palette) {
  const suite = REGION_SUITES[region] || REGION_SUITES.region1;
  return {
    name,
    palette,
    tracks: [
      {
        id: 'exploration',
        title: `${name} - Exploration`,
        src: suite.exploration.src,
        usage: 'General room exploration, travel, investigation, and low-danger roleplay.',
        durationSeconds: suite.exploration.durationSeconds,
      },
      {
        id: 'tension',
        title: `${name} - Tension`,
        src: suite.tension.src,
        usage: 'Stealth, traps, hostile negotiations, hazards, and rising danger.',
        durationSeconds: suite.tension.durationSeconds,
      },
      {
        id: 'climax',
        title: `${name} - Climax`,
        src: suite.climax.src,
        usage: 'Boss fights, escape sequences, arena bouts, ritual finales, and decisive encounters.',
        durationSeconds: suite.climax.durationSeconds,
      },
    ],
  };
}

export const ADVENTURE_MUSIC = {
  elemental_crucible: makeSuite('The Elemental Crucible', 'region1', ['fivefold shrine', 'ritual bells', 'elemental choir']),
  ashveil_keep: makeSuite('Ashveil Keep', 'region1', ['haunted keep', 'low choir', 'funeral drum']),
  saltblood_mines: makeSuite('The Saltblood Mines', 'region1', ['chains', 'mine hammers', 'red-vein dread']),
  clockwork_conservatory: makeSuite('The Clockwork Conservatory', 'region1', ['ticking brass', 'chamber strings', 'pendulum pulse']),
  sunken_spire: makeSuite('Whispers of the Sunken Spire', 'region1', ['water bells', 'submerged choir', 'tidal pulse']),
  greywash_bandit_crown: makeSuite('The Bandit Crown of Greywash Road', 'region1', ['road folk', 'iron drums', 'outlaw tension']),
  thorn_treaty: makeSuite('The Thorn Treaty', 'region1', ['deep forest', 'woodland strings', 'ancient pact']),
  harvest_hill_hunger: makeSuite('The Hunger Under Harvest Hill', 'region1', ['autumn dread', 'hollow reeds', 'ritual tension']),
  mirror_war_saint_orra: makeSuite('The Mirror War of Saint Orra', 'region1', ['cathedral glass', 'echoing choir', 'silver duel']),

  obsidian_vault: makeSuite('The Obsidian Vault', 'region2', ['basalt', 'ember drones', 'molten percussion']),
  iron_colosseum: makeSuite('The Iron Colosseum', 'region2', ['arena brass', 'war drums', 'crowd roar']),
  brass_plague_tinkertown: makeSuite('The Brass Plague of Tinkertown', 'region2', ['steam pipes', 'industrial percussion', 'clockwork alarm']),

  frostfire_crypt: makeSuite('The Frostfire Crypt', 'region3', ['glacial wind', 'icy strings', 'undead march']),
  blackroot_hollow: makeSuite('The Webbed Cavern of Blackroot Hollow', 'region3', ['cavern drip', 'tense strings', 'brood ambush']),
  merrin_abbey_plague_bells: makeSuite('The Plague Bells of Merrin Abbey', 'region3', ['abbey bells', 'somber choir', 'plague vigil']),

  astral_sky: makeSuite('Citadel of the Astral Sky', 'region4', ['celestial pads', 'wind chimes', 'planar climax']),
  drowned_market: makeSuite('The Drowned Market of Bellweather Quay', 'region4', ['ghost quay', 'abyssal strings', 'sea bargain']),
  glass_orchard_masquerade: makeSuite('The Glass Orchard Masquerade', 'region4', ['glass harmonica', 'masked waltz', 'blade intrigue']),
};
