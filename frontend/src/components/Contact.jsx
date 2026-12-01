import { useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, Send, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { sendMessage } from '../services/api';

const INITIAL_FORM = {
  sender_name: '',
  sender_email: '',
  category: 'booking',
  subject: '',
  message: ''
};

function Contact() {
  const { t } = useLanguage();
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', key: '' });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback({ type: '', key: '' });

    if (formData.message.trim().length < 10) {
      setFeedback({ type: 'error', key: 'contact.minLengthError' });
      return;
    }

    try {
      setSubmitting(true);
      await sendMessage(formData);
      setFeedback({ type: 'success', key: 'contact.success' });
      setFormData(INITIAL_FORM);
    } catch (err) {
      setFeedback({ type: 'error', key: 'contact.error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="kapcsolat" className="section section-alt">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">{t('contact.eyebrow')}</span>
          <h2 className="section-title">{t('contact.title')}</h2>
          <p className="section-description">{t('contact.description')}</p>
        </div>

        <div className="contact-layout">
          <div className="contact-info-column">
            <div className="info-card">
              <div className="info-card-icon"><Users size={20} /></div>
              <h3>{t('contact.bookingTitle')}</h3>
              <p>{t('contact.bookingDesc')}</p>
              <a href="mailto:berekoppany@gmail.com" className="info-highlight accent-text">
                berekoppany@gmail.com
              </a>
            </div>

            <div className="info-card">
              <div className="info-card-icon"><Mail size={20} /></div>
              <h3>{t('contact.pressTitle')}</h3>
              <p>{t('contact.pressDesc')}</p>
              <a href="mailto:berekoppany@gmail.com" className="info-highlight accent-text">
                berekoppany@gmail.com
              </a>
            </div>
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="sender_name">{t('contact.nameLabel')}</label>
                <input
                  id="sender_name"
                  name="sender_name"
                  type="text"
                  required
                  placeholder={t('contact.namePlaceholder')}
                  value={formData.sender_name}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="sender_email">{t('contact.emailLabel')}</label>
                <input
                  id="sender_email"
                  name="sender_email"
                  type="email"
                  required
                  placeholder={t('contact.emailPlaceholder')}
                  value={formData.sender_email}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="category">{t('contact.categoryLabel')}</label>
                <select id="category" name="category" value={formData.category} onChange={handleChange}>
                  <option value="booking">{t('contact.categories.booking')}</option>
                  <option value="press">{t('contact.categories.press')}</option>
                  <option value="fan">{t('contact.categories.fan')}</option>
                  <option value="other">{t('contact.categories.other')}</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="subject">{t('contact.subjectLabel')}</label>
                <input
                  id="subject"
                  name="subject"
                  type="text"
                  required
                  placeholder={t('contact.subjectPlaceholder')}
                  value={formData.subject}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="message">{t('contact.messageLabel')}</label>
              <textarea
                id="message"
                name="message"
                rows="5"
                required
                placeholder={t('contact.messagePlaceholder')}
                value={formData.message}
                onChange={handleChange}
              />
            </div>

            {feedback.key && (
              <div className={`form-feedback ${feedback.type === 'success' ? 'feedback-success' : 'feedback-error'}`}>
                {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                <span>{t(feedback.key)}</span>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              <Send size={17} />
              <span>{submitting ? t('contact.submitting') : t('contact.submit')}</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default Contact;