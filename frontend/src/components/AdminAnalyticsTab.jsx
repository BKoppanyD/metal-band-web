import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  Mail,
  MousePointerClick,
  RefreshCw,
  Send,
  TrendingUp,
  Vote
} from 'lucide-react';
import { getAnalyticsOverview, sendTestEmail } from '../services/api';

const CATEGORY_LABELS = {
  booking: 'Booking / Koncert',
  press: 'Sajtó / Interjú',
  fan: 'Rajongói üzenet',
  other: 'Egyéb'
};

const MONTH_SHORT = {
  '01': 'JAN', '02': 'FEB', '03': 'MÁR', '04': 'ÁPR',
  '05': 'MÁJ', '06': 'JÚN', '07': 'JÚL', '08': 'AUG',
  '09': 'SZE', '10': 'OKT', '11': 'NOV', '12': 'DEC'
};

function formatMonthLabel(monthKey) {
  const [year, mm] = String(monthKey || '').split('-');
  return `${MONTH_SHORT[mm] || mm} '${String(year || '').slice(-2)}`;
}

function AdminAnalyticsTab({ onNotice, onUnauthorized }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [testingEmail, setTestingEmail] = useState(false);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const overview = await getAnalyticsOverview();
      setData(overview);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült betölteni az analitikai adatokat.');
    } finally {
      setLoading(false);
    }
  }, [onNotice, onUnauthorized]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleTestEmail = async () => {
    try {
      setTestingEmail(true);
      const res = await sendTestEmail();
      onNotice('success', res.message || 'Teszt értesítés sikeresen lefutott.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice(
        'error',
        err.response?.data?.message || 'Hiba történt a teszt e-mail küldése közben.'
      );
    } finally {
      setTestingEmail(false);
    }
  };

  if (loading) {
    return <div className="state-box">Analitika betöltése...</div>;
  }

  if (!data) {
    return <div className="state-box state-error">Nincs elérhető analitikai adat.</div>;
  }

  const {
    summary,
    topConcerts,
    monthlyTrend,
    messagesByCategory,
    subscribersByLanguage,
    pollResults,
    emailStatus
  } = data;

  const maxClicks = Math.max(
    1,
    ...topConcerts.map((c) => Number(c.ticket_clicks || 0))
  );

  const maxMonthlyVal = Math.max(
    1,
    ...monthlyTrend.map((m) => Math.max(m.messages, m.subscribers))
  );

  const totalCatMessages = Math.max(
    1,
    messagesByCategory.reduce((s, item) => s + item.count, 0)
  );

  const totalLangSubs = Math.max(
    1,
    subscribersByLanguage.reduce((s, item) => s + item.count, 0)
  );

  const totalPollVotes = Math.max(
    1,
    pollResults.reduce((s, item) => s + Number(item.votes_count || 0), 0)
  );

  return (
    <div className="analytics-wrapper">
      <section className="analytics-kpi-grid">
        <div className="analytics-kpi-card">
          <div className="analytics-kpi-top">
            <span className="stat-label">ÖSSZES JEGYKATTINTÁS</span>
            <MousePointerClick size={18} className="accent-text" />
          </div>
          <strong className="analytics-kpi-value accent-text">
            {summary.total_ticket_clicks.toLocaleString('hu-HU')}
          </strong>
          <span className="muted-text" style={{ fontSize: '0.8rem' }}>
            {summary.active_concerts} aktív / {summary.total_concerts} összes koncert
          </span>
        </div>

        <div className="analytics-kpi-card">
          <div className="analytics-kpi-top">
            <span className="stat-label">VIP FELIRATKOZÓK</span>
            <Bell size={18} className="accent-text" />
          </div>
          <strong className="analytics-kpi-value">
            {summary.total_subscribers.toLocaleString('hu-HU')}
          </strong>
          <span className="muted-text" style={{ fontSize: '0.8rem' }}>
            Aktív hírlevél-lista
          </span>
        </div>

        <div className="analytics-kpi-card">
          <div className="analytics-kpi-top">
            <span className="stat-label">BEÉRKEZETT ÜZENETEK</span>
            <Mail size={18} className="accent-text" />
          </div>
          <strong className="analytics-kpi-value">
            {summary.total_messages.toLocaleString('hu-HU')}
          </strong>
          <span className="muted-text" style={{ fontSize: '0.8rem' }}>
            {summary.unread_messages} olvasatlan megkeresés
          </span>
        </div>

        <div className="analytics-kpi-card">
          <div className="analytics-kpi-top">
            <span className="stat-label">SETLIST SZAVAZATOK</span>
            <Vote size={18} className="accent-text" />
          </div>
          <strong className="analytics-kpi-value">
            {summary.total_poll_votes.toLocaleString('hu-HU')}
          </strong>
          <span className="muted-text" style={{ fontSize: '0.8rem' }}>
            {summary.total_releases} kiadvány • {summary.total_tracks} dal
          </span>
        </div>
      </section>

      <section className="analytics-charts-grid">
        <div className="admin-panel-card">
          <div className="admin-panel-header">
            <h2>
              <BarChart3 size={18} className="accent-text inline-icon" /> Legnépszerűbb
              koncertek (Jegykattintások)
            </h2>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={loadAnalytics}
              title="Frissítés"
            >
              <RefreshCw size={14} />
            </button>
          </div>

          {topConcerts.length === 0 ? (
            <div className="state-box">Még nincs rögzített koncert.</div>
          ) : (
            <div className="analytics-bar-list">
              {topConcerts.map((concert, idx) => {
                const clicks = Number(concert.ticket_clicks || 0);
                const widthPct = Math.round((clicks / maxClicks) * 100);

                return (
                  <div key={concert.id} className="analytics-bar-row">
                    <div className="analytics-bar-labels">
                      <span className="analytics-bar-title">
                        <strong className="accent-text">#{idx + 1}</strong> {concert.city}{' '}
                        — {concert.venue}
                      </span>
                      <span className="analytics-bar-count">
                        {clicks} kattintás
                      </span>
                    </div>
                    <div className="analytics-bar-meta">
                      <span>{concert.event_date}</span>
                      <span>{concert.status === 'sold_out' ? 'SOLD OUT' : concert.status}</span>
                    </div>
                    <div className="analytics-bar-track">
                      <div
                        className="analytics-bar-fill"
                        style={{ width: `${Math.max(widthPct, clicks > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="admin-panel-card">
          <div className="admin-panel-header">
            <h2>
              <TrendingUp size={18} className="accent-text inline-icon" /> Havi
              aktivitás (Utolsó 6 hónap)
            </h2>
          </div>

          <div className="chart-legend">
            <span className="legend-item">
              <span className="legend-dot legend-red" />
              <span>Booking / Üzenetek</span>
            </span>
            <span className="legend-item">
              <span className="legend-dot legend-white" />
              <span>VIP Feliratkozók</span>
            </span>
          </div>

          <div className="monthly-column-chart">
            {monthlyTrend.map((point) => {
              const msgHeight = Math.round((point.messages / maxMonthlyVal) * 100);
              const subHeight = Math.round((point.subscribers / maxMonthlyVal) * 100);

              return (
                <div key={point.month} className="monthly-col-group">
                  <div className="monthly-bars-pair">
                    <div className="monthly-bar-slot" title={`${point.messages} üzenet`}>
                      <span className="monthly-bar-num">{point.messages}</span>
                      <div
                        className="monthly-bar bar-messages"
                        style={{ height: `${Math.max(msgHeight, point.messages > 0 ? 12 : 3)}%` }}
                      />
                    </div>
                    <div className="monthly-bar-slot" title={`${point.subscribers} VIP feliratkozó`}>
                      <span className="monthly-bar-num">{point.subscribers}</span>
                      <div
                        className="monthly-bar bar-subscribers"
                        style={{ height: `${Math.max(subHeight, point.subscribers > 0 ? 12 : 3)}%` }}
                      />
                    </div>
                  </div>
                  <span className="monthly-col-label">
                    {formatMonthLabel(point.month)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="analytics-breakdown-grid">
        <div className="admin-panel-card">
          <div className="admin-panel-header">
            <h2>Üzenetek kategória szerint</h2>
          </div>

          {messagesByCategory.length === 0 ? (
            <p className="muted-text">Még nem érkezett üzenet.</p>
          ) : (
            <div className="analytics-bar-list">
              {messagesByCategory.map((item) => {
                const pct = Math.round((item.count / totalCatMessages) * 100);
                return (
                  <div key={item.category} className="analytics-bar-row">
                    <div className="analytics-bar-labels">
                      <span>{CATEGORY_LABELS[item.category] || item.category}</span>
                      <strong>
                        {item.count} db ({pct}%)
                      </strong>
                    </div>
                    <div className="analytics-bar-track">
                      <div className="analytics-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="admin-panel-card">
          <div className="admin-panel-header">
            <h2>VIP nyelvek &amp; Setlist Top dalok</h2>
          </div>

          <div className="analytics-sub-block">
            <span className="stat-label">VIP FELIRATKOZÓK NYELVE</span>
            {subscribersByLanguage.length === 0 ? (
              <p className="muted-text" style={{ marginTop: '6px' }}>Nincs adat.</p>
            ) : (
              <div className="lang-split-pills">
                {subscribersByLanguage.map((item) => {
                  const pct = Math.round((item.count / totalLangSubs) * 100);
                  return (
                    <div key={item.language} className="lang-split-card">
                      <strong>{String(item.language).toUpperCase()}</strong>
                      <span>
                        {item.count} fő ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="analytics-sub-block" style={{ marginTop: '20px' }}>
            <span className="stat-label">SETLIST SZAVAZÁS ÉLMEZŐNY</span>
            <div className="analytics-bar-list" style={{ marginTop: '10px' }}>
              {pollResults.slice(0, 4).map((opt) => {
                const votes = Number(opt.votes_count || 0);
                const pct = Math.round((votes / totalPollVotes) * 100);
                return (
                  <div key={opt.id} className="analytics-bar-row">
                    <div className="analytics-bar-labels">
                      <span>{opt.song_title}</span>
                      <strong>
                        {votes} ({pct}%)
                      </strong>
                    </div>
                    <div className="analytics-bar-track">
                      <div
                        className="analytics-bar-fill bar-fill-light"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="admin-panel-card email-status-card">
        <div className="email-status-left">
          <div className="admin-concert-top">
            <span
              className={`status-badge ${
                emailStatus.configured ? 'status-active' : 'status-soldout'
              }`}
            >
              {emailStatus.configured
                ? 'VALÓDI SMTP AKTÍV'
                : 'KONZOL FALLBACK MÓD'}
            </span>
            <span className="message-time">
              Címzett: {emailStatus.managementEmail}
            </span>
          </div>

          <h3 className="admin-concert-title" style={{ marginTop: '8px' }}>
            <CheckCircle2 size={17} className="accent-text inline-icon" /> Nodemailer
            Automatikus E-mail Értesítések
          </h3>
          <p className="muted-text" style={{ fontSize: '0.88rem', marginTop: '4px' }}>
            {emailStatus.configured
              ? `SMTP szerver csatlakoztatva: ${emailStatus.host}:${emailStatus.port}. Új booking üzenet és VIP feliratkozás esetén automatikus e-mail megy ki.`
              : 'A backend/.env fájlban az SMTP mezők jelenleg üresek. A rendszer biztonságosan a backend terminálba logolja a kimenő leveleket hiba nélkül. Valódi küldéshez töltsd ki a SMTP_HOST, SMTP_USER és SMTP_PASS változókat.'}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={handleTestEmail}
          disabled={testingEmail}
        >
          <Send size={15} />
          <span>{testingEmail ? 'Küldés...' : 'Teszt e-mail küldése'}</span>
        </button>
      </section>
    </div>
  );
}

export default AdminAnalyticsTab;