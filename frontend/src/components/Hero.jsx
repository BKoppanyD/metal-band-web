import { Calendar, Headphones, Music2, Youtube } from 'lucide-react';
import Countdown from './Countdown';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { resolveAssetUrl } from '../services/api';

function Hero({ latestRelease, settings }) {
  const { playSynthDemo } = useAudioPlayer();
  const { t } = useLanguage();

  const releaseTitle = latestRelease?.title || 'Hollow Frequencies';
  const releaseType = latestRelease?.release_type || 'Single';
  const releaseYear = latestRelease?.release_year || 2026;
  const heroVideoSrc = settings?.hero_video_url ? resolveAssetUrl(settings.hero_video_url) : '';

  return (
    <section id="top" className="hero">
      {heroVideoSrc ? (
        <video key={heroVideoSrc} className="hero-bg-video" src={heroVideoSrc} autoPlay loop muted playsInline />
      ) : (
        <div className="hero-bg-glow hero-ambient-motion" aria-hidden="true" />
      )}

      <div className="hero-video-vignette" aria-hidden="true" />
      <div className="hero-film-grain" aria-hidden="true" />
      <div className="hero-grid-overlay" aria-hidden="true" />

      <div className="container hero-content">
        <div className="hero-badge">
          <span className="pulse-dot" />
          <span>
            {t('hero.newPrefix')} {releaseType.toUpperCase()} • {releaseYear} — {releaseTitle}
          </span>
        </div>

        <h1 className="hero-title">
          ASHEN <span className="accent-text">VEIL</span>
        </h1>

        <p className="hero-subtitle">{t('hero.subtitle')}</p>

        <div className="hero-actions">
          <a href="#koncertek" className="btn btn-primary">
            <Calendar size={18} />
            <span>{t('hero.tourDates')}</span>
          </a>

          <button type="button" className="btn btn-outline" onClick={playSynthDemo}>
            <Headphones size={18} />
            <span>{t('hero.audioPlayer')}</span>
          </button>

          <a href="#zene" className="btn btn-outline">
            <Music2 size={18} />
            <span>Spotify</span>
          </a>

          <a href="#zene" className="btn btn-outline">
            <Youtube size={18} />
            <span>YouTube</span>
          </a>
        </div>

        <Countdown settings={settings} />

        <div className="hero-stats">
          <div className="hero-stat-item">
            <span className="stat-label">{t('hero.statLatest')}</span>
            <span className="stat-value">{releaseTitle}</span>
          </div>
          <div className="hero-stat-divider" />
          <div className="hero-stat-item">
            <span className="stat-label">{t('hero.statGenre')}</span>
            <span className="stat-value">{t('hero.statGenreVal')}</span>
          </div>
          <div className="hero-stat-divider" />
          <div className="hero-stat-item">
            <span className="stat-label">{t('hero.statBooking')}</span>
            <span className="stat-value">{t('hero.statBookingVal')}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;