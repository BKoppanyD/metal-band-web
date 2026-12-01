import { useEffect, useState } from 'react';
import { BookOpen, Disc3, Music2, Play, Youtube } from 'lucide-react';
import LyricsVaultModal from './LyricsVaultModal';
import { useLanguage } from '../context/LanguageContext';
import { resolveAssetUrl } from '../services/api';

function Discography({ releases, loading, error }) {
  const { t } = useLanguage();
  const [selectedRelease, setSelectedRelease] = useState(null);
  const [activePlatform, setActivePlatform] = useState('spotify');
  const [vaultRelease, setVaultRelease] = useState(null);

  useEffect(() => {
    if (releases.length > 0 && !selectedRelease) {
      const first = releases[0];
      setSelectedRelease(first);
      if (first.spotify_embed_url) setActivePlatform('spotify');
      else if (first.youtube_embed_url) setActivePlatform('youtube');
    }
  }, [releases, selectedRelease]);

  const handleSelectRelease = (release) => {
    setSelectedRelease(release);
    if (activePlatform === 'spotify' && !release.spotify_embed_url && release.youtube_embed_url) {
      setActivePlatform('youtube');
    } else if (activePlatform === 'youtube' && !release.youtube_embed_url && release.spotify_embed_url) {
      setActivePlatform('spotify');
    }
  };

  return (
    <section id="zene" className="section section-alt">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">{t('discography.eyebrow')}</span>
          <h2 className="section-title">{t('discography.title')}</h2>
          <p className="section-description">{t('discography.description')}</p>
        </div>

        {loading && <div className="state-box">{t('discography.loading')}</div>}
        {error && <div className="state-box state-error">{t('discography.error')}</div>}

        {!loading && !error && releases.length > 0 && (
          <>
            <div className="releases-grid">
              {releases.map((release) => {
                const isSelected = selectedRelease?.id === release.id;
                const trackCount = Number(release.track_count || 0);

                return (
                  <article
                    key={release.id}
                    className={`release-card ${isSelected ? 'release-card-active' : ''}`}
                    onClick={() => handleSelectRelease(release)}
                  >
                    <div className="release-cover-wrapper">
                      <img src={resolveAssetUrl(release.cover_url)} alt={release.title} className="release-cover" loading="lazy" />
                      <div className="release-cover-overlay">
                        <span className="play-pill">
                          <Play size={16} />
                          <span>{t('discography.play')}</span>
                        </span>
                      </div>
                    </div>

                    <div className="release-body">
                      <div className="release-meta">
                        <span className="release-type">{release.release_type}</span>
                        <span className="release-year">{release.release_year}</span>
                      </div>
                      <h3 className="release-title">{release.title}</h3>

                      <button
                        type="button"
                        className="release-vault-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setVaultRelease(release);
                        }}
                      >
                        <BookOpen size={15} />
                        <span>
                          Lyrics Vault {trackCount > 0 ? `(${trackCount} ${t('discography.tracksUnit')})` : ''}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {selectedRelease && (
              <div className="player-panel">
                <div className="player-header">
                  <div className="player-now-playing">
                    <Disc3 size={20} className="accent-text" />
                    <div>
                      <span className="player-label">{t('discography.selectedRelease')}</span>
                      <h3 className="player-title">
                        {selectedRelease.title} ({selectedRelease.release_year})
                      </h3>
                    </div>
                  </div>

                  <div className="platform-switcher">
                    <button type="button" className="platform-btn" onClick={() => setVaultRelease(selectedRelease)}>
                      <BookOpen size={16} />
                      <span>{t('discography.lyricsBtn')}</span>
                    </button>

                    {selectedRelease.spotify_embed_url && (
                      <button
                        type="button"
                        className={`platform-btn ${activePlatform === 'spotify' ? 'active' : ''}`}
                        onClick={() => setActivePlatform('spotify')}
                      >
                        <Music2 size={16} />
                        <span>Spotify</span>
                      </button>
                    )}

                    {selectedRelease.youtube_embed_url && (
                      <button
                        type="button"
                        className={`platform-btn ${activePlatform === 'youtube' ? 'active' : ''}`}
                        onClick={() => setActivePlatform('youtube')}
                      >
                        <Youtube size={16} />
                        <span>YouTube</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="player-frame-container">
                  {activePlatform === 'spotify' && selectedRelease.spotify_embed_url && (
                    <iframe
                      title={`${selectedRelease.title} Spotify`}
                      src={selectedRelease.spotify_embed_url}
                      width="100%"
                      height="152"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="spotify-iframe"
                    />
                  )}

                  {activePlatform === 'youtube' && selectedRelease.youtube_embed_url && (
                    <div className="youtube-aspect">
                      <iframe
                        title={`${selectedRelease.title} YouTube`}
                        src={selectedRelease.youtube_embed_url}
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}

                  {!selectedRelease.spotify_embed_url && !selectedRelease.youtube_embed_url && (
                    <p className="muted-text">{t('discography.noEmbed')}</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {vaultRelease && <LyricsVaultModal release={vaultRelease} onClose={() => setVaultRelease(null)} />}
    </section>
  );
}

export default Discography;