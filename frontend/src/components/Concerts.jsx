import { useEffect, useState } from 'react';
import { ExternalLink, MapPin, Ticket } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getConcerts, trackConcertClick } from '../services/api';

const MONTHS = {
  hu: ['JAN', 'FEB', 'MÁR', 'ÁPR', 'MÁJ', 'JÚN', 'JÚL', 'AUG', 'SZE', 'OKT', 'NOV', 'DEC'],
  en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
};

function parseDateParts(dateStr, lang) {
  if (!dateStr) return { day: '--', month: '---', year: '----' };
  const [year, month, day] = dateStr.split('-');
  const list = MONTHS[lang] || MONTHS.hu;
  return { day: day || '--', month: list[Number(month) - 1] || '---', year: year || '----' };
}

function Concerts() {
  const { lang, t } = useLanguage();
  const [concerts, setConcerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;
    async function fetchConcerts() {
      try {
        setLoading(true);
        const data = await getConcerts();
        if (active) {
          setConcerts(data);
          setHasError(false);
        }
      } catch (err) {
        if (active) setHasError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchConcerts();
    return () => { active = false; };
  }, []);

  const handleTicketClick = (concertId) => {
    trackConcertClick(concertId).catch(() => {
      // Kattintásmérés hibája sosem akadályozhatja a jegyvásárlást
    });
  };

  return (
    <section id="koncertek" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">{t('concerts.eyebrow')}</span>
          <h2 className="section-title">{t('concerts.title')}</h2>
          <p className="section-description">{t('concerts.description')}</p>
        </div>

        {loading && <div className="state-box">{t('concerts.loading')}</div>}
        {hasError && <div className="state-box state-error">{t('concerts.error')}</div>}

        {!loading && !hasError && concerts.length === 0 && (
          <div className="state-box">{t('concerts.empty')}</div>
        )}

        {!loading && !hasError && concerts.length > 0 && (
          <div className="concerts-list">
            {concerts.map((concert) => {
              const dateParts = parseDateParts(concert.event_date, lang);
              const isSoldOut = concert.status === 'sold_out';
              const isCancelled = concert.status === 'cancelled';

              return (
                <article key={concert.id} className={`concert-row ${isCancelled ? 'concert-cancelled' : ''}`}>
                  <div className="concert-date">
                    <span className="concert-day">{dateParts.day}</span>
                    <div className="concert-month-year">
                      <span className="concert-month">{dateParts.month}</span>
                      <span className="concert-year">{dateParts.year}</span>
                    </div>
                  </div>

                  <div className="concert-info">
                    <h3 className="concert-city">
                      {concert.city}
                      <span className="concert-country"> • {concert.country}</span>
                    </h3>
                    <p className="concert-venue">
                      <MapPin size={15} />
                      <span>{concert.venue}</span>
                    </p>
                  </div>

                  <div className="concert-action">
                    {isSoldOut && <span className="status-badge status-soldout">{t('concerts.soldOut')}</span>}
                    {isCancelled && <span className="status-badge status-cancelled">{t('concerts.cancelled')}</span>}

                    {concert.status === 'active' && concert.ticket_url && (
                      <a
                        href={concert.ticket_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleTicketClick(concert.id)}
                      >
                        <Ticket size={16} />
                        <span>{t('concerts.tickets')}</span>
                        <ExternalLink size={14} />
                      </a>
                    )}

                    {concert.status === 'active' && !concert.ticket_url && (
                      <span className="status-badge status-active">{t('concerts.doorTickets')}</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default Concerts;