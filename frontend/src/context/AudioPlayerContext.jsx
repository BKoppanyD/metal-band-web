import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { resolveAssetUrl } from '../services/api';

const AudioPlayerContext = createContext(null);

const DEMO_TRACK = {
  id: 'synth-demo',
  title: 'Hollow Frequencies (Atmoszféra Demo)',
  artist: 'ASHEN VEIL',
  releaseTitle: 'Web Audio Live Preview',
  coverUrl:
    'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=400&q=80',
  audioUrl: null,
  isDemo: true
};

export function AudioPlayerProvider({ children }) {
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const mediaSourceRef = useRef(null);
  const demoNodesRef = useRef(null);
  const demoTimerRef = useRef(null);

  const [playlist, setPlaylist] = useState([DEMO_TRACK]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const ensureAudioGraph = useCallback(() => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!audioCtxRef.current) {
      const ctx = new AudioContextClass();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.8;
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    }

    if (audioRef.current && !mediaSourceRef.current) {
      try {
        const source = audioCtxRef.current.createMediaElementSource(audioRef.current);
        source.connect(analyserRef.current);
        mediaSourceRef.current = source;
      } catch (err) {
        // Már csatlakoztatva van ehhez az elemhez
      }
    }

    return {
      ctx: audioCtxRef.current,
      analyser: analyserRef.current
    };
  }, []);

  const stopSynthDemo = useCallback(() => {
    if (demoTimerRef.current) {
      clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }

    if (demoNodesRef.current) {
      const { oscillators, masterGain, lfo } = demoNodesRef.current;
      try {
        oscillators.forEach((osc) => osc.stop());
        if (lfo) lfo.stop();
        masterGain.disconnect();
      } catch (err) {
        // Már leállt
      }
      demoNodesRef.current = null;
    }
  }, []);

  const startSynthDemo = useCallback(async () => {
    stopSynthDemo();

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }

    const graph = ensureAudioGraph();
    if (!graph) {
      setErrorMessage('A böngésző nem támogatja a Web Audio API-t.');
      return;
    }

    const { ctx, analyser } = graph;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    // Sötét modern metal ambient drone + ritmikus sub-pulse (C-moll / F# hangulat)
    const masterGain = ctx.createGain();
    const effectiveVol = isMuted ? 0 : volume * 0.28;
    masterGain.gain.setValueAtTime(effectiveVol, ctx.currentTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, ctx.currentTime);
    filter.Q.setValueAtTime(3.2, ctx.currentTime);

    const oscSub = ctx.createOscillator();
    oscSub.type = 'sawtooth';
    oscSub.frequency.setValueAtTime(65.41, ctx.currentTime); // C2

    const oscFifth = ctx.createOscillator();
    oscFifth.type = 'triangle';
    oscFifth.frequency.setValueAtTime(98.0, ctx.currentTime); // G2

    const oscPad = ctx.createOscillator();
    oscPad.type = 'sawtooth';
    oscPad.frequency.setValueAtTime(155.56, ctx.currentTime); // Eb3
    oscPad.detune.setValueAtTime(12, ctx.currentTime);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(2.1, ctx.currentTime);
    lfoGain.gain.setValueAtTime(360, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    oscSub.connect(filter);
    oscFifth.connect(filter);
    oscPad.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(analyser);

    oscSub.start();
    oscFifth.start();
    oscPad.start();
    lfo.start();

    demoNodesRef.current = {
      oscillators: [oscSub, oscFifth, oscPad],
      masterGain,
      lfo
    };

    const demoDuration = 30;
    setDuration(demoDuration);
    setCurrentTime(0);
    setIsPlaying(true);
    setErrorMessage('');

    const startedAt = Date.now();
    demoTimerRef.current = setInterval(() => {
      const elapsed = ((Date.now() - startedAt) / 1000) % demoDuration;
      setCurrentTime(elapsed);
    }, 150);
  }, [ensureAudioGraph, isMuted, stopSynthDemo, volume]);

  const playTrack = useCallback(
    async (track, list = null) => {
      if (!track) return;

      setErrorMessage('');
      setIsVisible(true);

      if (Array.isArray(list) && list.length > 0) {
        setPlaylist(list);
        const foundIdx = list.findIndex((item) => item.id === track.id);
        setCurrentIndex(foundIdx >= 0 ? foundIdx : 0);
      }

      setCurrentTrack(track);

      if (track.isDemo || !track.audioUrl) {
        await startSynthDemo();
        return;
      }

      stopSynthDemo();

      const audioEl = audioRef.current;
      if (!audioEl) return;

      const graph = ensureAudioGraph();
      if (graph && graph.ctx.state === 'suspended') {
        await graph.ctx.resume();
      }

      const resolvedUrl = resolveAssetUrl(track.audioUrl);
      if (audioEl.src !== resolvedUrl) {
        audioEl.src = resolvedUrl;
      }
      audioEl.volume = isMuted ? 0 : volume;

      try {
        await audioEl.play();
        setIsPlaying(true);
      } catch (err) {
        setErrorMessage('Nem sikerült elindítani a hangfájlt. Ellenőrizd a formátumot.');
        setIsPlaying(false);
      }
    },
    [ensureAudioGraph, isMuted, startSynthDemo, stopSynthDemo, volume]
  );

  const playSynthDemo = useCallback(async () => {
    await playTrack(DEMO_TRACK, [DEMO_TRACK]);
  }, [playTrack]);

  const loadLocalAudioFile = useCallback(
    async (file) => {
      if (!file) return;
      const objectUrl = URL.createObjectURL(file);
      const localTrack = {
        id: `local-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ''),
        artist: 'Helyi előnézet',
        releaseTitle: 'Saját MP3 / WAV',
        coverUrl: DEMO_TRACK.coverUrl,
        audioUrl: objectUrl,
        isDemo: false
      };
      await playTrack(localTrack, [localTrack, DEMO_TRACK]);
    },
    [playTrack]
  );

  const togglePlay = useCallback(async () => {
    if (!currentTrack) {
      await playSynthDemo();
      return;
    }

    if (currentTrack.isDemo || !currentTrack.audioUrl) {
      if (isPlaying) {
        stopSynthDemo();
        setIsPlaying(false);
      } else {
        await startSynthDemo();
      }
      return;
    }

    const audioEl = audioRef.current;
    if (!audioEl) return;

    const graph = ensureAudioGraph();
    if (graph && graph.ctx.state === 'suspended') {
      await graph.ctx.resume();
    }

    if (isPlaying) {
      audioEl.pause();
      setIsPlaying(false);
    } else {
      try {
        await audioEl.play();
        setIsPlaying(true);
      } catch (err) {
        setErrorMessage('A lejátszás elindítása sikertelen.');
      }
    }
  }, [currentTrack, ensureAudioGraph, isPlaying, playSynthDemo, startSynthDemo, stopSynthDemo]);

  const playNext = useCallback(() => {
    if (playlist.length <= 1) return;
    const nextIdx = (currentIndex + 1) % playlist.length;
    setCurrentIndex(nextIdx);
    playTrack(playlist[nextIdx]);
  }, [currentIndex, playTrack, playlist]);

  const playPrev = useCallback(() => {
    if (playlist.length <= 1) return;
    const prevIdx = (currentIndex - 1 + playlist.length) % playlist.length;
    setCurrentIndex(prevIdx);
    playTrack(playlist[prevIdx]);
  }, [currentIndex, playTrack, playlist]);

  const seek = useCallback(
    (newTime) => {
      if (!currentTrack || currentTrack.isDemo || !currentTrack.audioUrl) return;
      if (audioRef.current) {
        audioRef.current.currentTime = newTime;
        setCurrentTime(newTime);
      }
    },
    [currentTrack]
  );

  const updateVolume = useCallback(
    (newVol) => {
      const clamped = Math.max(0, Math.min(1, Number(newVol)));
      setVolume(clamped);
      if (clamped > 0 && isMuted) {
        setIsMuted(false);
      }
      if (audioRef.current) {
        audioRef.current.volume = clamped;
      }
      if (demoNodesRef.current && audioCtxRef.current) {
        demoNodesRef.current.masterGain.gain.setValueAtTime(
          clamped * 0.28,
          audioCtxRef.current.currentTime
        );
      }
    },
    [isMuted]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.volume = next ? 0 : volume;
      }
      if (demoNodesRef.current && audioCtxRef.current) {
        demoNodesRef.current.masterGain.gain.setValueAtTime(
          next ? 0 : volume * 0.28,
          audioCtxRef.current.currentTime
        );
      }
      return next;
    });
  }, [volume]);

  const closePlayer = useCallback(() => {
    stopSynthDemo();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setIsVisible(false);
  }, [stopSynthDemo]);

  const openPlayer = useCallback(() => {
    setIsVisible(true);
    if (!currentTrack) {
      setCurrentTrack(DEMO_TRACK);
    }
  }, [currentTrack]);

  useEffect(() => {
    return () => {
      stopSynthDemo();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopSynthDemo]);

  return (
    <AudioPlayerContext.Provider
      value={{
        playlist,
        currentTrack,
        isVisible,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        errorMessage,
        analyserRef,
        playTrack,
        playSynthDemo,
        loadLocalAudioFile,
        togglePlay,
        playNext,
        playPrev,
        seek,
        updateVolume,
        toggleMute,
        openPlayer,
        closePlayer
      }}
    >
      {children}

      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => {
          if (playlist.length > 1) {
            playNext();
          } else {
            setIsPlaying(false);
          }
        }}
        onError={() => {
          if (currentTrack && !currentTrack.isDemo && currentTrack.audioUrl) {
            setErrorMessage('A hangfájl nem tölthető be.');
            setIsPlaying(false);
          }
        }}
      />
    </AudioPlayerContext.Provider>
  );
}

export function useAudioPlayer() {
  const context = useContext(AudioPlayerContext);
  if (!context) {
    throw new Error('useAudioPlayer csak AudioPlayerProvider-en belül használható.');
  }
  return context;
}