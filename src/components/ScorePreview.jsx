import { useState } from 'react';
import useAudioPlayer from '../hooks/useAudioPlayer';
import { themeIds, moods } from '../data/medievalScore';
import { ADVENTURE_MUSIC } from '../data/adventureMusic';

const labels = { menu: 'Title', world: 'Continent', region1: 'Aethelgard', region2: 'Ignis Ridge',
  region3: 'Frostfire Glacier', region4: 'Sapphire Deep' };

export default function ScorePreview() {
  const [id, select] = useState('saltblood_mines');
  const [variant, setVariant] = useState('exploration');
  const town = variant === 'town' || variant === 'inn';
  const audio = useAudioPlayer({
    screen: town ? 'adventure_selection' : 'play', adventure: id,
    hub: town && { id, tavern: variant === 'inn' },
    fighting: variant === 'climax',
    history: variant === 'tension' ? [{ role: 'model', content: '[tension]' }] : [],
  });
  return (
    <main className="h-dvh overflow-y-auto bg-slate-950 text-slate-100">
      <div className="max-w-xl mx-auto p-5 sm:p-10 space-y-6">
        <h1 className="text-2xl font-serif text-amber-300">Shattered Saga</h1>
        <label className="block">Setting
          <select className="block w-full p-3 mt-2 bg-slate-800" value={id} onChange={e => select(e.target.value)}>
            {themeIds.map(key => <option key={key} value={key}>
              {ADVENTURE_MUSIC[key]?.name || labels[key] || key.replaceAll('_', ' ')}
            </option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          {[...moods, 'town', 'inn'].map(v => <button key={v} type="button" aria-pressed={v === variant}
            className="capitalize px-3 py-2 rounded bg-slate-800 aria-pressed:bg-amber-400 aria-pressed:text-black"
            onClick={() => setVariant(v)}>{v}</button>)}
        </div>
        <h2 className="text-xl font-serif">{audio.currentTrack.title}</h2>
        <div className="flex items-center gap-5">
          <button type="button" className="rounded bg-amber-400 text-black px-5 py-3" onClick={audio.togglePlay}>
            {audio.isPlaying ? 'Pause' : 'Play'}
          </button>
          <input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={audio.volume}
            onChange={e => audio.setVolume(e.target.value)} />
          {audio.isMuted && <button onClick={audio.toggleMute}>Unmute</button>}
        </div>
        <p className="text-sm text-slate-400">{Math.round(audio.currentTrack.durationSeconds)} seconds per loop</p>
      </div>
    </main>
  );
}
