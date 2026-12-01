import { useState } from 'react';
import { AlertCircle, Bell, CheckCircle2, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { subscribeNewsletter } from '../services/api';

function NewsletterSection() {
  const { lang, t } = useLanguage();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', key: '' });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback({ type: '', key: '' });

    const trimmed = email.trim();
    if (!trimmed) return;

    try {
      setSubmitting(true);
      await subscribeNewsletter(trimmed, lang);
      setFeedback({ type: 'success', key: 'newsletter.success' });
      setEmail('');
    } catch (err) {
      if (err.response?.status === 409) {
        setFeedback({ type: 'error', key: 'newsletter.duplicate' });
      } else {
        setFeedback({ type: 'error', key: 'newsletter.error' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="vip" className="section section-alt newsletter-section">
      <div className="container">
        <div className="newsletter-card">
          <div className="newsletter-text">
            <span className="section-eyebrow">
              <Sparkles size={14} className="inline-icon" /> {t('newsletter.eyebrow')}
            </span>
            <h2 className="newsletter-title">{t('newsletter.title')}</h2>
            <p className="section-description">{t('newsletter.description')}</p>
          </div>

          <form className="newsletter-form" onSubmit={handleSubmit}>
            <div className="newsletter-input-group">
              <input
                type="email"
                required
                placeholder={t('newsletter.placeholder')}
                aria-label={t('newsletter.placeholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Bell size={16} />
                <span>{submitting ? t('newsletter.submitting') : t('newsletter.submit')}</span>
              </button>
            </div>

            {feedback.key && (
              <div
                className={`form-feedback ${feedback.type === 'success' ? 'feedback-success' : 'feedback-error'}`}
                style={{ marginTop: '14px', marginBottom: 0 }}
              >
                {feedback.type === 'success' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
                <span>{t(feedback.key)}</span>
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}

export default NewsletterSection;