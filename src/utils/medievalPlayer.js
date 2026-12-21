import { modes } from '../data/medievalScore.js';

const tau = Math.PI * 2;
const harmonics = {
  lute: [1, .56, .31, .13, .07, .11, .04],
  viol: [1, .38, .26, .17, .12, .08, .055, .04],
  pipe: [1, .09, .21, .035, .04],
  bell: [1, .45, .28, .12, .06],
};

export function voice(ctx, instrument, midi, duration) {
  const rate = 24000;
  const buffer = ctx.createBuffer(1, Math.ceil(duration * rate), rate);
  const samples = buffer.getChannelData(0);
  const pitch = 440 * 2 ** ((midi - 69) / 12);
  const bowed = instrument === 'viol';
  const pipe = instrument === 'pipe';
  const bell = instrument === 'bell';
  const drum = instrument === 'drum';
  const attack = bowed ? .31 : pipe ? .095 : .004;
  const decay = bowed || pipe ? .15 : bell ? 1.35 : drum ? 7 : 2.8;
  let phase = 0;
  let breath = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const noise = Math.random() * 2 - 1;
    breath += .23 * (noise - breath);
    const vibrato = bowed || pipe ? .003 * Math.sin(30 * t) * Math.min(1, t * 2) : 0;
    phase += tau * pitch / rate * (1 + vibrato + (drum ? 1.4 * Math.exp(-35 * t) : 0));
    let wave = 0;
    if (drum) {
      wave = Math.sin(phase) + .34 * Math.sin(phase * 1.59) + noise * .48 * Math.exp(-32 * t);
    } else {
      const partials = harmonics[instrument];
      for (let h = 0; h < partials.length; h++) {
        const ratio = bell ? [1, 2.01, 2.72, 4.08, 5.43][h] : h + 1;
        wave += partials[h] * Math.sin(phase * ratio) * Math.exp(-h * t * (bowed || pipe ? .04 : .83));
      }
      if (bowed) wave += .32 * Math.sin(phase * 1.004);
      wave += breath * (pipe ? .09 : bowed ? .04 : .38 * Math.exp(-48 * t));
    }
    const envelope = Math.min(1, t / attack) * Math.exp(-t * decay)
      * Math.min(1, (duration - t) / (bowed || pipe ? .28 : .04));
    samples[i] = wave * envelope * .43;
  }
  return buffer;
}

export function barNotes(score, bar) {
  const { root, mode, beats, lead, call, answer, town, intensity } = score;
  const beat = 60 / score.tempo;
  const degree = d => root + modes[mode][(d + 70) % 7] + 12 * Math.floor(d / 7);
  const section = Math.floor(bar / 8) % 4;
  const chord = [[0, -2, -3, -1], [0, 2, -2, -3], [-3, -2, 0, -1], [0, -3, -2, 0]][section][Math.floor(bar % 8 / 2)];
  const notes = [];
  const add = (at, instrument, midi, length, level) => notes.push({ at: at * beat, instrument, midi, length, level });
  const dark = mode === 'dark' || mode === 'minor';
  const dance = town || score.key === 'tavern';
  const battle = intensity === 2 || score.key === 'arena';
  const steps = battle || dance || intensity ? 2 : 1;
  const arp = section === 2 ? [0, 4, 7, 2, 4, 2] : [0, 4, 2, 7, 4, 2];
  add(0, 'viol', degree(chord) - 12, beats * beat + .36, dark ? .34 : .24);
  if (!dance && bar % 2 === 0) add(0, 'viol', root + 7, 2 * beats * beat + .4, .13);
  for (let i = 0; i < beats * steps; i++) {
    if (score.key === 'camp' && i > 0) continue;
    if (dark && !intensity && i === 1) continue;
    const d = arp[(i + (bar % 2 ? 2 : 0)) % arp.length];
    add(i / steps, 'lute', degree(chord + d), 1.8, i % steps ? .18 : .32);
  }
  // Leave space for the strings in the middle eight, then answer an octave down.
  const phrase = (bar % 4 < 2) !== (section === 1) ? call : answer;
  if (section !== 2 || bar % 4 < 2) {
    for (let i = bar % 2 * beats; i < (bar % 2 + 1) * beats; i++) {
      if (phrase[i] === '.') continue;
      let end = i + 1;
      while (phrase[end] === '.') end++;
      const d = Number(phrase[i]) + (section === 1 ? 2 : 0);
      const instrument = battle ? 'viol' : section === 2 ? 'lute' : lead;
      const octave = section === 3 || instrument === 'viol' ? 0 : 12;
      add(i % beats + .018, instrument, degree(d) + octave,
        instrument === 'bell' ? 3.2 : instrument === 'lute' ? 2 : (end - i) * beat + .09,
        instrument === 'bell' ? .22 : .36);
    }
  }
  if (battle || dance || intensity || score.key.startsWith('region') || (dark && bar % 2 === 0)) {
    add(0, 'drum', 37, .85, battle ? .72 : .35);
    if (battle || dance) add(beats - 1, 'drum', 45, .6, .32);
    if (battle) {
      add(1.5, 'drum', 43, .65, .43);
      add(beats - .5, 'drum', 48, .55, .25);
    }
  }
  return notes;
}

export function createPlayer(ctx) {
  const master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  master.connect(limiter).connect(ctx.destination);
  const room = ctx.createConvolver();
  const impulse = ctx.createBuffer(2, 36000, 24000);
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
  }
  room.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = .23;
  room.connect(wet).connect(master);
  const cache = new Map();
  let current;
  let timer;
  let nextBar;
  let bar;
  function schedule() {
    const now = ctx.currentTime;
    if (nextBar < now) nextBar = now + .03;
    while (nextBar < now + 1) {
      for (const { at, instrument, midi, length, level } of barNotes(current.score, bar)) {
        const key = [instrument, midi, length].join(':');
        if (!cache.has(key)) {
          if (cache.size >= 128) cache.delete(cache.keys().next().value);
          cache.set(key, voice(ctx, instrument, midi, length));
        }
        const src = ctx.createBufferSource();
        src.buffer = cache.get(key);
        const gain = ctx.createGain();
        gain.gain.value = level;
        src.connect(gain).connect(current.bus);
        src.start(nextBar + at);
      }
      nextBar += current.score.beats * 60 / current.score.tempo;
      bar = (bar + 1) % 32;
    }
  }
  return {
    select(score) {
      if (current?.score.cue === score.cue) return;
      const now = ctx.currentTime;
      if (current) {
        const old = current.bus.gain;
        const level = old.value;
        old.cancelScheduledValues(now);
        old.setValueAtTime(level, now);
        old.linearRampToValueAtTime(0, now + 1.6);
      }
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0, now);
      bus.gain.linearRampToValueAtTime(1, now + (current ? 1.6 : .35));
      bus.connect(master);
      bus.connect(room);
      current = { score, bus };
      bar = 0;
      nextBar = now + .1;
      schedule();
      clearInterval(timer);
      timer = setInterval(schedule, 250);
    },
    volume(value) { master.gain.setTargetAtTime(value, ctx.currentTime, .015); },
    close() { clearInterval(timer); ctx.close(); },
  };
}
