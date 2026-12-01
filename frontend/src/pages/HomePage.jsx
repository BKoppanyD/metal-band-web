import { useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Concerts from '../components/Concerts';
import Discography from '../components/Discography';
import MerchSection from '../components/MerchSection';
import GallerySection from '../components/GallerySection';
import FanPollSection from '../components/FanPollSection';
import About from '../components/About';
import NewsletterSection from '../components/NewsletterSection';
import Contact from '../components/Contact';
import Footer from '../components/Footer';
import { Reveal, useCardSpotlight } from '../components/Reveal';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { getReleases, getSettings } from '../services/api';

function HomePage() {
  useCardSpotlight();
  const { isVisible, openPlayer } = useAudioPlayer();
  const { t } = useLanguage();

  const [releases, setReleases] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loadingReleases, setLoadingReleases] = useState(true);
  const [releasesError, setReleasesError] = useState(false);

  useEffect(() => {
    let active = true;
    async function fetchHomeData() {
      try {
        setLoadingReleases(true);
        const [releaseData, settingsData] = await Promise.all([
          getReleases(),
          getSettings().catch(() => null)
        ]);
        if (active) {
          setReleases(releaseData);
          setSettings(settingsData);
          setReleasesError(false);
        }
      } catch (err) {
        if (active) setReleasesError(true);
      } finally {
        if (active) setLoadingReleases(false);
      }
    }
    fetchHomeData();
    return () => { active = false; };
  }, []);

  return (
    <div className={`site-wrapper ${isVisible ? 'has-mini-player' : ''}`}>
      <Navbar />
      <main>
        <Hero latestRelease={releases[0] || null} settings={settings} />
        <Reveal><Concerts /></Reveal>
        <Reveal delay={60}>
          <Discography releases={releases} loading={loadingReleases} error={releasesError} />
        </Reveal>
        <Reveal delay={60}><MerchSection /></Reveal>
        <Reveal delay={60}><GallerySection /></Reveal>
        <Reveal delay={60}><FanPollSection /></Reveal>
        <Reveal delay={60}><About /></Reveal>
        <Reveal delay={60}><NewsletterSection /></Reveal>
        <Reveal delay={60}><Contact /></Reveal>
      </main>
      <Footer />

      {!isVisible && (
        <button
          type="button"
          className="floating-player-trigger"
          onClick={openPlayer}
          title={t('hero.openPlayerTitle')}
        >
          <Disc3 size={18} />
          <span>Player</span>
        </button>
      )}
    </div>
  );
}

export default HomePage;