import { useState, useEffect, useRef } from 'react';
import { ADVENTURE_MUSIC } from '../data/adventureMusic';

export const GLOBAL_THEMES = [
  { id: 'main_menu', title: 'Shattered Saga Main Theme', file: '/audio/adventures/ashveil_keep/exploration.mp3', durationSeconds: 60 },
  { id: 'map_theme', title: 'Continent Map Theme', file: '/audio/adventures/astral_sky/exploration.mp3', durationSeconds: 60 },
  { id: 'loading_theme', title: 'Through the Veil (Loading)', file: '/audio/adventures/clockwork_conservatory/tension.mp3', durationSeconds: 60 }
];

export default function useAudioPlayer(screen, activeAdventureId, isLoading, history = []) {
  // Load preferences from localStorage
  const [volume, setVolumeState] = useState(() => {
    const saved = localStorage.getItem('shattered_saga_volume');
    return saved !== null ? parseFloat(saved) : 0.5;
  });

  const [isMuted, setIsMuted] = useState(() => {
    const saved = localStorage.getItem('shattered_saga_muted');
    return saved !== null ? saved === 'true' : false;
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [musicMood, setMusicMoodState] = useState('exploration'); // 'exploration' | 'tension' | 'climax'
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [manualOverride, setManualOverride] = useState(false);

  const audioRef = useRef(null);
  const nextAudioRef = useRef(null);
  const fadeIntervalRef = useRef(null);
  const userVolumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Initialize dual audio decks for seamless crossfades
  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.volume = isMuted ? 0 : volume;
    audioRef.current = audio;

    const deckB = new Audio();
    deckB.loop = true;
    deckB.volume = 0;
    nextAudioRef.current = deckB;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => {
      if (audioRef.current?.paused && nextAudioRef.current?.paused) {
        setIsPlaying(false);
      }
    };
    audio.onplay = handlePlay;
    audio.onpause = handlePause;
    deckB.onplay = handlePlay;
    deckB.onpause = handlePause;

    return () => {
      audio.pause();
      deckB.pause();
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    };
  }, []);

  // Save volume preference changes
  const setVolume = (newVal) => {
    const parsed = Math.max(0, Math.min(1, newVal));
    setVolumeState(parsed);
    userVolumeRef.current = parsed;
    localStorage.setItem('shattered_saga_volume', parsed.toString());
    if (audioRef.current && !isMuted) {
      audioRef.current.volume = parsed;
    }
  };

  // Toggle mute
  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    localStorage.setItem('shattered_saga_muted', nextMuted.toString());
    if (audioRef.current) {
      audioRef.current.volume = nextMuted ? 0 : volume;
    }
  };

  // Toggle play/pause
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch((err) => {
        console.warn('Audio play blocked or failed:', err);
      });
    }
  };

  // Skip to next track
  const skipForward = () => {
    setManualOverride(true);
    if (activeAdventureId && ADVENTURE_MUSIC[activeAdventureId]) {
      const moods = ['exploration', 'tension', 'climax'];
      const nextIdx = (moods.indexOf(musicMood) + 1) % moods.length;
      setMusicMood(moods[nextIdx]);
    } else {
      const nextIndex = (currentTrackIndex + 1) % GLOBAL_THEMES.length;
      changeTrack(nextIndex, GLOBAL_THEMES[nextIndex].file);
    }
  };

  // Skip to previous track
  const skipBackward = () => {
    setManualOverride(true);
    if (activeAdventureId && ADVENTURE_MUSIC[activeAdventureId]) {
      const moods = ['exploration', 'tension', 'climax'];
      const prevIdx = (moods.indexOf(musicMood) - 1 + moods.length) % moods.length;
      setMusicMood(moods[prevIdx]);
    } else {
      const prevIndex = (currentTrackIndex - 1 + GLOBAL_THEMES.length) % GLOBAL_THEMES.length;
      changeTrack(prevIndex, GLOBAL_THEMES[prevIndex].file);
    }
  };

  // Track changer with a true dual-deck 1.2s smooth crossfade (no dead-air pause)
  const changeTrack = (index, fileSrc) => {
    if (!audioRef.current) return;

    setCurrentTrackIndex(index);

    const targetSrc = window.location.origin + fileSrc;
    if (audioRef.current.src === targetSrc) return;

    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }

    const oldDeck = audioRef.current;
    const newDeck = nextAudioRef.current;
    const isCurrentlyPlaying = !oldDeck.paused;

    if (isCurrentlyPlaying && newDeck) {
      newDeck.pause();
      newDeck.src = fileSrc;
      newDeck.load();
      newDeck.volume = 0;

      const startVol = oldDeck.volume;
      const totalSteps = 24; // 24 * 50ms = 1.2s smooth crossfade
      let step = 0;

      newDeck.play()
        .then(() => {
          // Swap active/standby deck refs immediately so volume/mute controls target the incoming track
          audioRef.current = newDeck;
          nextAudioRef.current = oldDeck;

          fadeIntervalRef.current = setInterval(() => {
            step++;
            const t = Math.min(1, step / totalSteps);
            const liveTarget = isMutedRef.current ? 0 : userVolumeRef.current;
            newDeck.volume = Math.min(1, Math.max(0, liveTarget * t));
            oldDeck.volume = Math.min(1, Math.max(0, startVol * (1 - t)));

            if (step >= totalSteps) {
              clearInterval(fadeIntervalRef.current);
              fadeIntervalRef.current = null;
              oldDeck.pause();
              oldDeck.volume = 0;
              newDeck.volume = isMutedRef.current ? 0 : userVolumeRef.current;
            }
          }, 50);
        })
        .catch((err) => {
          console.warn('Crossfade play failed:', err);
        });
    } else {
      oldDeck.src = fileSrc;
      oldDeck.load();
      oldDeck.volume = isMutedRef.current ? 0 : userVolumeRef.current;
    }
  };

  // Set music mood and transition tracks
  const setMusicMood = (mood) => {
    if (!activeAdventureId || !ADVENTURE_MUSIC[activeAdventureId]) return;
    setMusicMoodState(mood);

    const tracks = ADVENTURE_MUSIC[activeAdventureId].tracks;
    const trackIndex = tracks.findIndex(t => t.id === mood);
    if (trackIndex !== -1) {
      changeTrack(trackIndex, tracks[trackIndex].src);
    }
  };

  // Reactive mood selection from GM history tags
  useEffect(() => {
    if (!activeAdventureId || history.length === 0) return;

    // Find the last model message in history
    let lastModelMsg = '';
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].role === 'model') {
        lastModelMsg = history[i].content || '';
        break;
      }
    }

    if (!lastModelMsg) return;

    if (lastModelMsg.includes('[combat_start]') || lastModelMsg.includes('[combat]') || lastModelMsg.includes('[battle_start]')) {
      setMusicMood('climax');
    } else if (lastModelMsg.includes('[combat_end]') || lastModelMsg.includes('[victory]') || lastModelMsg.includes('[rest]')) {
      setMusicMood('exploration');
    } else if (lastModelMsg.includes('[tension]') || lastModelMsg.includes('[hazard]') || lastModelMsg.includes('[stealth_start]')) {
      setMusicMood('tension');
    }
  }, [history, activeAdventureId]);

  // Determine current active track based on screen & adventureId.
  // Never interrupt the active soundtrack just because the AI GM is thinking (`isLoading`).
  useEffect(() => {
    if (manualOverride) return;

    if (screen === 'splash' || screen === 'gm_selection' || screen === 'character_creation') {
      changeTrack(0, GLOBAL_THEMES[0].file); // main menu theme
    } else if (screen === 'adventure_selection') {
      changeTrack(1, GLOBAL_THEMES[1].file); // map theme
    } else if (screen === 'play') {
      // If we entered play mode, default to exploration track of active adventure
      if (activeAdventureId && ADVENTURE_MUSIC[activeAdventureId]) {
        const tracks = ADVENTURE_MUSIC[activeAdventureId].tracks;
        const moodIdx = ['exploration', 'tension', 'climax'].indexOf(musicMood);
        const idx = moodIdx !== -1 ? moodIdx : 0;
        changeTrack(idx, tracks[idx].src);
      } else {
        changeTrack(0, GLOBAL_THEMES[0].file); // fallback free roam
      }
    }
  }, [screen, activeAdventureId, musicMood, manualOverride]);

  // Reset override when transitioning screens
  useEffect(() => {
    setManualOverride(false);
  }, [screen, activeAdventureId]);

  // Document listener helper to bypass autoplay blocking
  const forceStart = () => {
    if (audioRef.current && audioRef.current.paused) {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.log('Autoplay play deferred:', err));
    }
  };

  // Compile current track details
  let currentTrack;
  if (activeAdventureId && ADVENTURE_MUSIC[activeAdventureId]) {
    const tracks = ADVENTURE_MUSIC[activeAdventureId].tracks;
    const moodIdx = ['exploration', 'tension', 'climax'].indexOf(musicMood);
    currentTrack = tracks[moodIdx !== -1 ? moodIdx : 0];
  } else {
    const idx = Math.min(GLOBAL_THEMES.length - 1, Math.max(0, currentTrackIndex));
    currentTrack = {
      id: GLOBAL_THEMES[idx].id,
      title: GLOBAL_THEMES[idx].title,
      src: GLOBAL_THEMES[idx].file,
      durationSeconds: GLOBAL_THEMES[idx].durationSeconds
    };
  }

  return {
    isPlaying,
    volume,
    isMuted,
    currentTrack,
    musicMood,
    setVolume,
    toggleMute,
    togglePlay,
    setMusicMood,
    skipForward,
    skipBackward,
    forceStart
  };
}
