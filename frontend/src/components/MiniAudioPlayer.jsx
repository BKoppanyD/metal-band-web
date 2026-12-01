import { useEffect, useRef } from 'react';
import {
  Disc3,
  FolderOpen,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { resolveAssetUrl } from '../services/api';

function formatSeconds(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function MiniAudioPlayer() {
  const {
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
    togglePlay,
    playNext,
    playPrev,
    seek,
    updateVolume,
    toggleMute,
    loadLocalAudioFile,
    closePlayer
  } = useAudioPlayer();

  const canvasRef = useRef(null);
  const filePickerRef = useRef(null);

  useEffect(() => {
    if (!isVisible) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    let rafId = null;

    const drawFrame = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const barCount = 36;
      const gap = 3;
      const barWidth = (width - gap * (barCount - 1)) / barCount;

      const analyser = analyserRef.current;

      if (analyser && isPlaying) {
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteFrequencyData(dataArray);

        for (let i = 0; i < barCount; i += 1) {
          const dataIndex = Math.floor((i / barCount) * (bufferLength * 0.75));
          const value = dataArray[dataIndex] || 0;
          const normalized = value / 255;
          const barHeight = Math.max(4, normalized * (height - 4));

          const x = i * (barWidth + gap);
          const y = height - barHeight;

          const gradient = ctx.createLinearGradient(0, height, 0, y);
          gradient.addColorStop(0, '#dc2626');
          gradient.addColorStop(0.75, '#ef4444');
          gradient.addColorStop(1, '#ffffff');

          ctx.fillStyle = gradient;
          ctx.fillRect(x, y, barWidth, barHeight);
        }
      } else {
        for (let i = 0; i < barCount; i += 1) {
          const x = i * (barWidth + gap);
          const idleHeight = 4 + Math.sin(i * 0.6) * 2;
          ctx.fillStyle = 'rgba(220, 38, 38, 0.35)';
          ctx.fillRect(x, height - idleHeight, barWidth, idleHeight);
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    drawFrame();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [analyserRef, isPlaying, isVisible]);

  if (!isVisible) {
    return null;
  }

  const hasMultipleTracks = playlist.length > 1;

  return (
    <aside className="mini-player-bar" aria-label="Audio lejátszó">
      <div className="container mini-player-inner">
        <div className="mini-player-track">
          {currentTrack?.coverUrl ? (
            <img
              src={resolveAssetUrl(currentTrack.coverUrl)}
              alt={currentTrack.title}
              className={`mini-player-cover ${isPlaying ? 'spinning-glow' : ''}`}
            />
          ) : (
            <div className="mini-player-cover-placeholder">
              <Disc3 size={22} className="accent-text" />
            </div>
          )}

          <div className="mini-player-meta">
            <strong className="mini-player-title">
              {currentTrack?.title || 'ASHEN VEIL Audio Player'}
            </strong>
            <span className="mini-player-sub">
              {errorMessage || currentTrack?.releaseTitle || 'Web Audio Visualizer'}
            </span>
          </div>
        </div>

        <div className="mini-player-center">
          <div className="mini-player-controls">
            <button
              type="button"
              className="mini-icon-btn"
              onClick={playPrev}
              disabled={!hasMultipleTracks}
              title="Előző dal"
            >
              <SkipBack size={16} />
            </button>

            <button
              type="button"
              className="mini-play-btn"
              onClick={togglePlay}
              title={isPlaying ? 'Szünet' : 'Lejátszás'}
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </button>

            <button
              type="button"
              className="mini-icon-btn"
              onClick={playNext}
              disabled={!hasMultipleTracks}
              title="Következő dal"
            >
              <SkipForward size={16} />
            </button>
          </div>

          <div className="mini-player-progress-row">
            <span className="mini-time">{formatSeconds(currentTime)}</span>
            <input
              type="range"
              min="0"
              max={duration || 30}
              step="0.1"
              value={Math.min(currentTime, duration || 30)}
              disabled={Boolean(currentTrack?.isDemo)}
              onChange={(e) => seek(Number(e.target.value))}
              className="mini-range-slider"
              aria-label="Idővonal"
            />
            <span className="mini-time">{formatSeconds(duration)}</span>
          </div>
        </div>

        <div className="mini-player-visualizer-wrap">
          <canvas
            ref={canvasRef}
            width={220}
            height={42}
            className="mini-visualizer-canvas"
          />
        </div>

        <div className="mini-player-right">
          <button
            type="button"
            className="mini-icon-btn"
            onClick={() => filePickerRef.current?.click()}
            title="Saját MP3/WAV betöltése teszthez"
          >
            <FolderOpen size={17} />
          </button>
          <input
            ref={filePickerRef}
            type="file"
            accept="audio/*"
            className="file-input-hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadLocalAudioFile(file);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            className="mini-icon-btn"
            onClick={toggleMute}
            title={isMuted ? 'Némítás feloldása' : 'Némítás'}
          >
            {isMuted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={isMuted ? 0 : volume}
            onChange={(e) => updateVolume(Number(e.target.value))}
            className="mini-volume-slider"
            aria-label="Hangerő"
          />

          <button
            type="button"
            className="mini-icon-btn"
            onClick={closePlayer}
            title="Lejátszó bezárása"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}

export default MiniAudioPlayer;