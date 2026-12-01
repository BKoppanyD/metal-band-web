import { useEffect, useState } from 'react';
import { ArrowRight, Flame } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

function calculateRemaining(targetDateStr) {
  if (!targetDateStr) return null;
  const targetMs = new Date(String(targetDateStr).replace(' ', 'T')).getTime();
  if (Number.isNaN(targetMs)) return null;

  const diff = targetMs - Date.now();
  if (diff <= 0) return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };

  return {
    expired: false,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60)
  };
}

const pad = (num) => String(num).padStart(2, '0');

function Countdown({ settings }) {
  const { t, pick } = useLanguage();
  const enabled = Boolean(settings?.countdown_enabled);
  const targetDate = settings?.countdown_target_date;
  const [remaining, setRemaining] = useState(() => calculateRemaining(targetDate));

  useEffect(() => {
    if (!enabled || !targetDate) {
      setRemaining(null);
      return undefined;
    }
    setRemaining(calculateRemaining(targetDate));
    const timer = setInterval(() => setRemaining(calculateRemaining(targetDate)), 1000);
    return () => clearInterval(timer);
  }, [enabled, targetDate]);

  if (!enabled || !remaining) return null;

  const title = pick(settings, 'countdown_title') || t('countdown.defaultTitle');
  const ctaLabel = pick(settings, 'countdown_cta_label') || t('countdown.defaultCta');
  const ctaUrl = settings.countdown_cta_url || '#koncertek';
  const isExternal = /^https?:\/\//i.test(ctaUrl);

  return (
    <div className="countdown-card">
      <div className="countdown-header">
        <span className="countdown-eyebrow">
          <Flame size={14} />
          <span>{title}</span>
        </span>
      </div>

      {remaining.expired ? (
        <div className="countdown-expired">
          <span className="countdown-live-badge">{t('countdown.outNow')}</span>
        </div>
      ) : (
        <div className="countdown-grid">
          <div className="countdown-unit">
            <span className="countdown-number">{pad(remaining.days)}</span>
            <span className="countdown-label">{t('countdown.days')}</span>
          </div>
          <span className="countdown-sep">:</span>
          <div className="countdown-unit">
            <span className="countdown-number">{pad(remaining.hours)}</span>
            <span className="countdown-label">{t('countdown.hours')}</span>
          </div>
          <span className="countdown-sep">:</span>
          <div className="countdown-unit">
            <span className="countdown-number">{pad(remaining.minutes)}</span>
            <span className="countdown-label">{t('countdown.minutes')}</span>
          </div>
          <span className="countdown-sep">:</span>
          <div className="countdown-unit">
            <span className="countdown-number accent-text">{pad(remaining.seconds)}</span>
            <span className="countdown-label">{t('countdown.seconds')}</span>
          </div>
        </div>
      )}

      {ctaUrl && (
        <a
          href={ctaUrl}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="countdown-cta-link"
        >
          <span>{ctaLabel}</span>
          <ArrowRight size={15} />
        </a>
      )}
    </div>
  );
}

export default Countdown;