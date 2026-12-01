import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Camera, Check, Copy, Download, FileText, Globe, Image as ImageIcon,
  Layers, Mail, Music2, Shield, Sparkles, Users
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  getEpkAssets, getEpkDownloadUrl, getReleases, getSettings, resolveAssetUrl
} from '../services/api';

const ASSET_ICONS = {
  rider: FileText,
  stageplot: Layers,
  logo: Sparkles,
  photo: Camera,
  other: FileText
};

const isImageUrl = (url) => /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(url || '');

function EpkPage() {
  const { lang, setLang, t, pick } = useLanguage();
  const [settings, setSettings] = useState(null);
  const [assets, setAssets] = useState([]);
  const [latestRelease, setLatestRelease] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    let active = true;
    async function loadEpkData() {
      try {
        setLoading(true);
        const [settingsData, assetData, releaseData] = await Promise.all([
          getSettings(),
          getEpkAssets(),
          getReleases().catch(() => [])
        ]);
        if (active) {
          setSettings(settingsData);
          setAssets(assetData);
          setLatestRelease(releaseData[0] || null);
        }
      } catch (err) {
        // Fallback adatokkal renderel
      } finally {
        if (active) setLoading(false);
      }
    }
    loadEpkData();
    return () => { active = false; };
  }, []);

  const handleCopy = async (key, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch (err) {
      // Clipboard nem elérhető
    }
  };

  const shortBio = pick(settings, 'band_bio_short') || t('about.description');
  const longBio = pick(settings, 'band_bio_long') || shortBio;
  const bookingEmail = settings?.booking_email || 'berekoppany@gmail.com';
  const pressEmail = settings?.press_email || 'berekoppany@gmail.com';

  return (
    <div className="epk-page">
      <header className="admin-topbar">
        <div className="container admin-topbar-inner">
          <div className="admin-topbar-brand">
            <Link to="/" className="brand-logo">
              ASHEN <span className="accent-text">VEIL</span>
            </Link>
            <span className="admin-pill">ELECTRONIC PRESS KIT</span>
          </div>

          <div className="admin-topbar-actions">
            <div className="lang-switcher" role="group" aria-label="Language switcher">
              <Globe size={14} className="lang-icon" />
              <button type="button" className={`lang-btn ${lang === 'hu' ? 'active' : ''}`} onClick={() => setLang('hu')}>
                HU
              </button>
              <button type="button" className={`lang-btn ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')}>
                EN
              </button>
            </div>

            <Link to="/" className="btn btn-outline btn-sm">
              <ArrowLeft size={15} />
              <span>{t('epk.home')}</span>
            </Link>
            <a href={`mailto:${bookingEmail}`} className="btn btn-primary btn-sm">
              <Mail size={15} />
              <span>{t('epk.bookingBtn')}</span>
            </a>
            <Link to="/admin/login" className="nav-admin-link">
              <Shield size={14} />
              <span>{t('nav.admin')}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="container epk-main">
        <section className="epk-hero-card">
          <span className="section-eyebrow">{t('epk.eyebrow')}</span>
          <h1 className="epk-title">ASHEN <span className="accent-text">VEIL</span> — PRESS KIT</h1>
          <p className="epk-lead">{shortBio}</p>

          <div className="epk-stats-grid">
            <div className="epk-stat-box">
              <span className="stat-label">{t('epk.statListeners')}</span>
              <strong className="admin-stat-number accent-text">{settings?.epk_stats_monthly_listeners || '18 500+'}</strong>
            </div>
            <div className="epk-stat-box">
              <span className="stat-label">{t('epk.statStreams')}</span>
              <strong className="admin-stat-number">{settings?.epk_stats_total_streams || '420 000+'}</strong>
            </div>
            <div className="epk-stat-box">
              <span className="stat-label">{t('epk.statShows')}</span>
              <strong className="admin-stat-number">{settings?.epk_stats_shows_played || '65+'}</strong>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="state-box">{t('epk.loading')}</div>
        ) : (
          <>
            <section className="epk-section">
              <div className="epk-bio-grid">
                <article className="admin-panel-card">
                  <div className="admin-panel-header">
                    <h2>{t('epk.shortBioTitle')}</h2>
                    <button type="button" className="vault-copy-btn" onClick={() => handleCopy('short', shortBio)}>
                      {copiedKey === 'short' ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedKey === 'short' ? t('epk.copied') : t('epk.copy')}</span>
                    </button>
                  </div>
                  <p className="epk-bio-text">{shortBio}</p>
                </article>

                <article className="admin-panel-card">
                  <div className="admin-panel-header">
                    <h2>{t('epk.longBioTitle')}</h2>
                    <button type="button" className="vault-copy-btn" onClick={() => handleCopy('long', longBio)}>
                      {copiedKey === 'long' ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedKey === 'long' ? t('epk.copied') : t('epk.copy')}</span>
                    </button>
                  </div>
                  <p className="epk-bio-text">{longBio}</p>
                </article>
              </div>
            </section>

            <section className="epk-section">
              <div className="section-header" style={{ marginBottom: '28px' }}>
                <span className="section-eyebrow">{t('epk.downloadsEyebrow')}</span>
                <h2 className="section-title">{t('epk.downloadsTitle')}</h2>
                <p className="section-description">{t('epk.downloadsDesc')}</p>
              </div>

              {assets.length === 0 ? (
                <div className="state-box">{t('epk.emptyAssets')}</div>
              ) : (
                <div className="epk-assets-grid">
                  {assets.map((asset) => {
                    const IconComp = ASSET_ICONS[asset.asset_type] || FileText;
                    const typeLabel = t(`epk.assetTypes.${asset.asset_type}`) || asset.asset_type;
                    const showPreview = isImageUrl(asset.file_url);

                    return (
                      <article key={asset.id} className="epk-asset-card">
                        <div className="epk-asset-preview">
                          {showPreview ? (
                            <img src={resolveAssetUrl(asset.file_url)} alt={asset.title} className="epk-asset-img" loading="lazy" />
                          ) : (
                            <div className="epk-asset-icon-fallback"><IconComp size={36} className="accent-text" /></div>
                          )}
                          <span className="merch-category-tag"><IconComp size={12} /><span>{typeLabel}</span></span>
                        </div>

                        <div className="epk-asset-body">
                          <div className="epk-asset-top">
                            <h3>{asset.title}</h3>
                            {asset.file_size_label && <span className="category-badge">{asset.file_size_label}</span>}
                          </div>
                          {asset.description && <p className="muted-text" style={{ fontSize: '0.88rem' }}>{asset.description}</p>}
                          <div className="epk-asset-actions">
                            <a href={getEpkDownloadUrl(asset.id)} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm btn-full">
                              <Download size={15} />
                              <span>{t('epk.downloadBtn')}</span>
                            </a>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {latestRelease && latestRelease.spotify_embed_url && (
              <section className="epk-section">
                <div className="admin-panel-card">
                  <div className="admin-panel-header">
                    <h2>
                      <Music2 size={18} className="accent-text inline-icon" /> {t('epk.latestRelease')}:{' '}
                      {latestRelease.title} ({latestRelease.release_year})
                    </h2>
                  </div>
                  <iframe
                    title={`${latestRelease.title} Spotify`}
                    src={latestRelease.spotify_embed_url}
                    width="100%"
                    height="152"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="spotify-iframe"
                  />
                </div>
              </section>
            )}

            <section className="epk-section">
              <div className="epk-contact-grid">
                <div className="info-card">
                  <div className="info-card-icon"><Users size={20} /></div>
                  <h3>{t('epk.bookingTitle')}</h3>
                  <p>{t('epk.bookingDesc')}</p>
                  <a href={`mailto:${bookingEmail}`} className="info-highlight accent-text">{bookingEmail}</a>
                </div>

                <div className="info-card">
                  <div className="info-card-icon"><ImageIcon size={20} /></div>
                  <h3>{t('epk.pressTitle')}</h3>
                  <p>{t('epk.pressDesc')}</p>
                  <a href={`mailto:${pressEmail}`} className="info-highlight accent-text">{pressEmail}</a>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default EpkPage;