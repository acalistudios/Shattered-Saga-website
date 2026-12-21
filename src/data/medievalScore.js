// Root (MIDI), tempo, beats per bar, mode, lead, two answering phrases.
// Digits are scale degrees above the tonic; dots hold the previous note.
const themes = {
  camp: ['Keep the Embers', 50, 64, 3, 'major', 'lute', '4..210', '2.4.10'],
  menu: ['The Broken Seal', 50, 74, 4, 'dorian', 'viol', '0.42.315', '7.654.20'],
  world: ['Beyond the Compass', 48, 86, 3, 'mix', 'pipe', '024.57', '8654.2'],
  region1: ['The West Road', 50, 98, 3, 'dorian', 'pipe', '024542', '135.42'],
  region2: ['Cinder Pass', 45, 82, 4, 'dark', 'viol', '01.04.53', '642.310.'],
  region3: ['Snow on the Cairns', 47, 68, 4, 'minor', 'bell', '7..425.4', '3.210.1.'],
  region4: ['A Sail at Dawn', 53, 90, 3, 'mix', 'pipe', '4.6754', '2.3410'],
  crossing: ['The Far Bank', 48, 91, 4, 'minor', 'viol', '04.345.4', '61.312.1'],
  arena: ['The Red Standard', 45, 116, 4, 'dark', 'viol', '004.3431', '005.6410'],
  tavern: ['A Penny for the Piper', 55, 122, 3, 'mix', 'pipe', '234754', '535210'],
  market: ['Under Linen Awnings', 50, 100, 4, 'mix', 'lute', '012.4532', '531.4210'],
  gutterstone_warren: ['Crooked Steps', 48, 112, 3, 'dorian', 'lute', '020431', '453120'],
  emberdeep_hold: ['Anvil Song', 45, 84, 4, 'dorian', 'viol', '00.425.3', '4.310.40'],
  silverlight_refuge: ['Silver Boughs', 53, 73, 3, 'major', 'bell', '745.24', '865.42'],
  pearlgate_grotto: ['Shell Lanterns', 50, 80, 3, 'dorian', 'pipe', '5.4276', '4.2102'],
  hightether_aerie: ['Kites Above the Crags', 55, 94, 3, 'mix', 'pipe', '47.865', '74.320'],
  ashveil_keep: ['Yew and Ash', 50, 66, 4, 'minor', 'viol', '0..421.0', '6.543.10'],
  saltblood_mines: ['Beneath the Red Vein', 45, 61, 4, 'dark', 'viol', '01..04.1', '3.1.0..4'],
  elemental_crucible: ['Five Lights', 52, 78, 5, 'dorian', 'bell', '024.57.542', '135.64.210'],
  clockwork_conservatory: ['The Brass Pendulum', 50, 103, 3, 'minor', 'lute', '042415', '364231'],
  sunken_spire: ['Bells Below', 48, 68, 3, 'dorian', 'bell', '7.42.5', '6.31.0'],
  greywash_bandit_crown: ['Dust on the Rein', 47, 103, 4, 'dorian', 'pipe', '0244.352', '1124.310'],
  thorn_treaty: ['Briar Oath', 53, 79, 3, 'dorian', 'pipe', '025.42', '647.54'],
  harvest_hill_hunger: ['The Empty Sheaf', 45, 70, 5, 'dark', 'viol', '0.101.453.', '6.434.210.'],
  mirror_war_saint_orra: ['Silver Vigil', 50, 72, 3, 'minor', 'bell', '024.76', '674.20'],
  obsidian_vault: ['The Basalt Door', 43, 73, 4, 'dark', 'viol', '0.041..3', '54.10.40'],
  iron_colosseum: ['Sand and Iron', 46, 98, 4, 'dorian', 'viol', '04.045.6', '54.431.0'],
  brass_plague_tinkertown: ['The Bent Cog', 49, 110, 5, 'minor', 'lute', '02414.3632', '14153.4210'],
  frostfire_crypt: ['A Flame in Ice', 47, 65, 4, 'minor', 'bell', '7.645..2', '4.213..0'],
  blackroot_hollow: ['Threads in the Dark', 46, 69, 5, 'dark', 'lute', '01.04.1.03', '54.31.0.10'],
  merrin_abbey_plague_bells: ['Vespers', 48, 62, 4, 'dorian', 'bell', '4..354.2', '1..230.4'],
  astral_sky: ['The Last Firmament', 53, 77, 3, 'major', 'pipe', '247.98', '765.42'],
  drowned_market: ['The Ebbing Quay', 50, 76, 3, 'minor', 'viol', '4.2104', '6.5421'],
  glass_orchard_masquerade: ['The Glass Pavane', 52, 96, 3, 'minor', 'lute', '247542', '136431'],
};

export const modes = {
  minor: [0,2,3,5,7,8,10], dark: [0,1,3,5,7,8,10], dorian: [0,2,3,5,7,9,10],
  major: [0,2,4,5,7,9,11], mix: [0,2,4,5,7,9,10],
};
export const moods = ['exploration', 'tension', 'climax'];
export const themeIds = Object.keys(themes);

export function scoreFor(key, mood = 'exploration', town = false) {
  if (!Object.hasOwn(themes, key)) key = town ? 'market' : 'world';
  const [title, root, bpm, beats, mode, lead, call, answer] = themes[key];
  const intensity = moods.indexOf(mood);
  const tempo = town ? Math.max(86, bpm + 9) : bpm + [0, 9, 29][intensity];
  return {
    key, id: mood, cue: [key, mood, town].join(':'),
    title: town ? title + ' (Village Air)' : title + ['', ' (Vigil)', ' (Battle)'][intensity],
    root: root + (town ? 5 : 0), tempo, beats, town, intensity,
    mode: town ? (mode === 'dark' ? 'dorian' : 'mix') : mode,
    lead: town ? (lead === 'lute' ? 'pipe' : 'lute') : lead,
    call, answer, durationSeconds: 32 * beats * 60 / tempo,
  };
}

export function sceneFor({ screen, adventure, hub, map, patrol, arena, roaming, fighting, history, camp }) {
  if (screen === 'adventure_selection') {
    if (!hub) return scoreFor(map || 'world');
    const local = scoreFor(hub.id, 'exploration', true);
    if (!hub.tavern) return local;
    const reel = scoreFor('tavern');
    return { ...reel, root: local.root, answer: local.call.slice(0, 6), cue: 'inn:' + local.key,
      title: local.title.replace('(Village Air)', '(Tavern Reel)') };
  }
  if (screen !== 'play') return scoreFor('menu');
  if (camp) return scoreFor('camp');
  const key = arena ? 'arena' : patrol ? patrol.regionId || 'region1' : adventure;
  if (fighting) return scoreFor(key, 'climax');
  if (roaming && !patrol && !arena) return scoreFor(key, 'exploration', true);
  const line = history?.findLast(m => m.role === 'model')?.content || '';
  return scoreFor(key, /\[(tension|hazard|stealth_start)\b/i.test(line) ? 'tension' : 'exploration');
}
