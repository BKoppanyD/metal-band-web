import { useEffect, useState } from 'react';
import {
  Check, Clock, Copy, Disc3, FileText, Music2, Pause, Play, Sliders, Sparkles, Volume2, X
} from 'lucide-react';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { getTracksByRelease, resolveAssetUrl } from '../services/api';

const formatLyricsText = (raw) => (raw ? String(raw).replace(/\\n/g, '\n') : '');

function LyricsVaultModal({ release, onClose }) {
  const { currentTrack, isPlaying, playTrack, togglePlay } = useAudioPlayer();
  const { t } = useLanguage();

  const [tracks, setTracks] = useState([]);
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!release) return undefined;
    let active = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);

    async function fetchTracks() {
      try {
        setLoading(true);
        setHasError(false);
        const data = await getTracksByRelease(release.id);
        if (active) {
          setTracks(data);
          setSelectedTrack(data[0] || null);
        }
      } catch (err) {
        if (active) setHasError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchTracks();
    return () => {
      active = false;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, release]);

  if (!release) return null;

  const mapToPlayerTrack = (track) => ({
    id: `track-${track.id}`,
    title: track.title,
    artist: 'ASHEN VEIL',
    releaseTitle: `${release.title} (${release.release_year})`,
    coverUrl: release.cover_url,
    audioUrl: track.audio_url || null,
    isDemo: !track.audio_url
  });

  const handlePlayInMiniPlayer = (track) => {
    const playerId = `track-${track.id}`;
    if (currentTrack?.id === playerId) {
      togglePlay();
      return;
    }
    const mapped = tracks.map(mapToPlayerTrack);
    const target = mapped.find((item) => item.id === playerId);
    if (target) playTrack(target, mapped);
  };

  const handleCopyLyrics = async () => {
    if (!selectedTrack?.lyrics) return;
    try {
      await navigator.clipboard.writeText(formatLyricsText(selectedTrack.lyrics));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Clipboard nem elérhető
    }
  };

  const selectedPlayerId = selectedTrack ? `track-${selectedTrack.id}` : null;
  const isSelectedPlaying = Boolean(selectedPlayerId) && currentTrack?.id === selectedPlayerId && isPlaying;

  return (
    <div className="vault-backdrop" role="dialog" aria-modal="true" aria-label={`${release.title} Lyrics Vault`} onClick={onClose}>
      <div className="vault-modal" onClick={(e) => e.stopPropagation()}>
        <div className="vault-topbar">
          <div className="vault-topbar-title">
            <Disc3 size={20} className="accent-text" />
            <span>LYRICS VAULT • {release.title}</span>
          </div>
          <button type="button" className="vault-close-btn" onClick={onClose} aria-label={t('vault.close')}>
            <X size={20} />
          </button>
        </div>

        <div className="vault-body">
          <aside className="vault-sidebar">
            <div className="vault-release-hero">
              <img src={resolveAssetUrl(release.cover_url)} alt={release.title} className="vault-cover" />
              <div className="vault-release-meta">
                <span className="release-type">{release.release_type} • {release.release_year}</span>
                <h2>{release.title}</h2>
                <span className="muted-text">{tracks.length} {t('vault.tracksCount')}</span>
              </div>
            </div>

            <div className="vault-tracklist-section">
              <span className="stat-label">TRACKLIST</span>
              {loading && <div className="vault-empty-note">{t('vault.loadingTracks')}</div>}
              {hasError && <div className="vault-empty-note state-error">{t('vault.errorTracks')}</div>}
              {!loading && !hasError && tracks.length === 0 && (
                <div className="vault-empty-note">{t('vault.emptyTracks')}</div>
              )}

              {!loading && !hasError && tracks.length > 0 && (
                <ul className="vault-tracklist">
                  {tracks.map((track) => {
                    const isActive = selectedTrack?.id === track.id;
                    const isTrackPlaying = currentTrack?.id === `track-${track.id}` && isPlaying;

                    return (
                      <li
                        key={track.id}
                        className={`vault-track-row ${isActive ? 'active' : ''}`}
                        onClick={() => { setSelectedTrack(track); setCopied(false); }}
                      >
                        <button
                          type="button"
                          className={`vault-track-play ${isTrackPlaying ? 'playing' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTrack(track);
                            handlePlayInMiniPlayer(track);
                          }}
                        >
                          {isTrackPlaying ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                        <span className="vault-track-num">{String(track.track_number).padStart(2, '0')}</span>
                        <div className="vault-track-name-wrap">
                          <span className="vault-track-name">{track.title}</span>
                          {track.audio_url && (
                            <span className="vault-audio-dot"><Volume2 size={12} /><span>Audio</span></span>
                          )}
                        </div>
                        <span className="vault-track-duration">{track.duration}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          <section className="vault-content">
            {loading ? (
              <div className="state-box">{t('vault.loading')}</div>
            ) : !selectedTrack ? (
              <div className="state-box">{t('vault.selectPrompt')}</div>
            ) : (
              <div className="vault-detail">
                <div className="vault-detail-header">
                  <div>
                    <span className="section-eyebrow">TRACK #{String(selectedTrack.track_number).padStart(2, '0')}</span>
                    <h3 className="vault-detail-title">{selectedTrack.title}</h3>
                  </div>

                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePlayInMiniPlayer(selectedTrack)}>
                    {isSelectedPlaying ? <Pause size={16} /> : <Play size={16} />}
                    <span>
                      {isSelectedPlaying
                        ? t('vault.pause')
                        : selectedTrack.audio_url
                        ? t('vault.playInPlayer')
                        : t('vault.demoPreview')}
                    </span>
                  </button>
                </div>

                <div className="vault-meta-pills">
                  <span className="vault-meta-pill"><Clock size={14} /><span>{selectedTrack.duration}</span></span>
                  {selectedTrack.tuning && (
                    <span className="vault-meta-pill"><Sliders size={14} /><span>{t('vault.tuning')}: {selectedTrack.tuning}</span></span>
                  )}
                  <span className={`vault-meta-pill ${selectedTrack.audio_url ? 'vault-pill-accent' : ''}`}>
                    <Music2 size={14} />
                    <span>{selectedTrack.audio_url ? t('vault.audioReady') : t('vault.synthPreview')}</span>
                  </span>
                </div>

                {selectedTrack.credits && (
                  <div className="vault-info-block">
                    <span className="vault-block-label"><Sparkles size={14} /><span>{t('vault.creditsLabel')}</span></span>
                    <p>{selectedTrack.credits}</p>
                  </div>
                )}

                {selectedTrack.story && (
                  <div className="vault-info-block">
                    <span className="vault-block-label"><Disc3 size={14} /><span>{t('vault.storyLabel')}</span></span>
                    <p>{selectedTrack.story}</p>
                  </div>
                )}

                <div className="vault-lyrics-box">
                  <div className="vault-lyrics-header">
                    <span className="vault-block-label"><FileText size={14} /><span>{t('vault.lyricsLabel')}</span></span>
                    {selectedTrack.lyrics && (
                      <button type="button" className="vault-copy-btn" onClick={handleCopyLyrics}>
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copied ? t('vault.copied') : t('vault.copy')}</span>
                      </button>
                    )}
                  </div>

                  {selectedTrack.lyrics ? (
                    <pre className="vault-lyrics-text">{formatLyricsText(selectedTrack.lyrics)}</pre>
                  ) : (
                    <p className="muted-text">{t('vault.noLyrics')}</p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default LyricsVaultModal;