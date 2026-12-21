import { useEffect, useRef, useState } from 'react';
import { ADVENTURE_MUSIC } from '../data/adventureMusic';
import { moods, sceneFor, scoreFor } from '../data/medievalScore';
import { createPlayer } from '../utils/medievalPlayer';

const outside = ['menu', 'world', 'region1', 'region2', 'region3', 'region4', 'crossing', 'market', 'tavern', 'arena'];

export default function useAudioPlayer(scene) {
  const [volume, setLevel] = useState(() => {
    const raw = Number(localStorage.getItem('shattered_saga_volume') ?? .5);
    return Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : .5;
  });
  const [isMuted, setMuted] = useState(() => localStorage.getItem('shattered_saga_muted') === 'true');
  const [isPlaying, setPlaying] = useState(false);
  const [override, choose] = useState(null);
  const engine = useRef(null);
  const auto = sceneFor(scene);
  const manual = override?.scene === auto.cue ? override.track : null;
  const currentTrack = manual || auto;
  const musicMood = currentTrack.id;
  const fallback = (scene.screen === 'play' && ADVENTURE_MUSIC[scene.adventure]?.tracks.find(t => t.id === musicMood)?.src)
    || (scene.screen === 'adventure_selection' ? '/audio/soundtrack/map_theme.mp3' : '/audio/soundtrack/main_menu.mp3');

  useEffect(() => {
    if (override && !manual) choose(null);
  }, [override, manual]);

  // Allocate the audio context only inside the first user gesture.
  const start = () => {
    if (!engine.current) {
      try {
        const context = new AudioContext();
        const player = createPlayer(context);
        engine.current = { player, context };
      } catch {
        const audio = new Audio();
        audio.loop = true;
        engine.current = { audio };
      }
    }
    const { context, player, audio } = engine.current;
    if (player) {
      player.volume(isMuted ? 0 : volume);
      player.select(currentTrack);
    } else {
      audio.volume = isMuted ? 0 : volume;
      if (audio.getAttribute('src') !== fallback) audio.src = fallback;
    }
    (context ? context.resume() : audio.play()).then(() => setPlaying(true), () => setPlaying(false));
  };

  useEffect(() => {
    const { player, audio } = engine.current || {};
    player?.volume(isMuted ? 0 : volume);
    if (audio) audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  useEffect(() => {
    const { player, audio } = engine.current || {};
    if (player && isPlaying) player.select(currentTrack);
    if (audio && audio.getAttribute('src') !== fallback) {
      audio.setAttribute('src', fallback);
      if (isPlaying) audio.play().catch(() => setPlaying(false));
    }
  }, [currentTrack, fallback, isPlaying]);

  useEffect(() => () => {
    engine.current?.player?.close();
    engine.current?.audio?.pause();
    engine.current = null;
  }, []);

  function togglePlay() {
    if (!isPlaying) return start();
    engine.current?.context?.suspend();
    engine.current?.audio?.pause();
    setPlaying(false);
  }

  function setMusicMood(id) {
    choose({ scene: auto.cue, track: scoreFor(auto.key, id, auto.town) });
  }
  function skip(direction) {
    if (scene.screen === 'play') return setMusicMood(moods[(moods.indexOf(musicMood) + direction + 3) % 3]);
    const index = Math.max(0, outside.indexOf(currentTrack.key));
    choose({ scene: auto.cue, track: scoreFor(outside[(index + direction + outside.length) % outside.length]) });
  }
  return {
    isPlaying, volume, isMuted, currentTrack, musicMood, togglePlay, setMusicMood,
    automatic: !manual, followScene: () => choose(null),
    skipForward: () => skip(1), skipBackward: () => skip(-1),
    forceStart: () => { if (!engine.current) start(); },
    setVolume(value) {
      const level = Math.min(1, Math.max(0, Number(value)));
      setLevel(level);
      localStorage.setItem('shattered_saga_volume', String(level));
    },
    toggleMute() {
      setMuted(!isMuted);
      localStorage.setItem('shattered_saga_muted', String(!isMuted));
    },
  };
}
