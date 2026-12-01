import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Download,
  ListMusic,
  Plus,
  RotateCcw,
  Save,
  Trash2
} from 'lucide-react';
import {
  addPollOption,
  deletePollOption,
  deleteSubscriber,
  exportSubscribersCsvBlob,
  getPoll,
  getSubscribers,
  resetPollVotes,
  updatePollQuestion
} from '../services/api';

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('hu-HU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function AdminCommunityTab({ onNotice, onUnauthorized, onSubscribersChange }) {
  const [subTab, setSubTab] = useState('poll'); // 'poll' | 'subscribers'
  const [loading, setLoading] = useState(true);

  const [poll, setPoll] = useState(null);
  const [questionHu, setQuestionHu] = useState('');
  const [questionEn, setQuestionEn] = useState('');
  const [savingQuestion, setSavingQuestion] = useState(false);

  const [songTitle, setSongTitle] = useState('');
  const [albumLabel, setAlbumLabel] = useState('');
  const [addingOption, setAddingOption] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [subscribers, setSubscribers] = useState([]);
  const [exportingCsv, setExportingCsv] = useState(false);

  const loadCommunityData = useCallback(async () => {
    try {
      setLoading(true);
      const [pollData, subData] = await Promise.all([
        getPoll(),
        getSubscribers()
      ]);
      setPoll(pollData);
      setQuestionHu(pollData.question_hu || '');
      setQuestionEn(pollData.question_en || '');
      setSubscribers(subData);
      if (onSubscribersChange) onSubscribersChange(subData);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült betölteni a szavazás és VIP lista adatait.');
    } finally {
      setLoading(false);
    }
  }, [onNotice, onSubscribersChange, onUnauthorized]);

  useEffect(() => {
    loadCommunityData();
  }, [loadCommunityData]);

  // --- POLL ---
  const handleSaveQuestion = async (event) => {
    event.preventDefault();
    if (!questionHu.trim()) {
      onNotice('error', 'A magyar szavazási kérdés kötelező.');
      return;
    }

    try {
      setSavingQuestion(true);
      const updated = await updatePollQuestion({
        poll_question_hu: questionHu.trim(),
        poll_question_en: questionEn.trim()
      });
      setPoll((prev) =>
        prev
          ? {
              ...prev,
              question_hu: updated.question_hu,
              question_en: updated.question_en
            }
          : prev
      );
      onNotice('success', 'Szavazási kérdés sikeresen frissítve.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült menteni a kérdést.');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleAddOption = async (event) => {
    event.preventDefault();
    if (!songTitle.trim()) {
      onNotice('error', 'Add meg a dal címét.');
      return;
    }

    try {
      setAddingOption(true);
      const created = await addPollOption({
        song_title: songTitle.trim(),
        album_label: albumLabel.trim()
      });
      setPoll((prev) =>
        prev ? { ...prev, options: [...prev.options, created] } : prev
      );
      setSongTitle('');
      setAlbumLabel('');
      onNotice('success', `"${created.song_title}" hozzáadva a szavazáshoz.`);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült hozzáadni az opciót.');
    } finally {
      setAddingOption(false);
    }
  };

  const handleDeleteOption = async (option) => {
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a dalt a szavazásból?\n${option.song_title}`
    );
    if (!confirmed) return;

    try {
      await deletePollOption(option.id);
      setPoll((prev) => {
        if (!prev) return prev;
        const nextOptions = prev.options.filter((item) => item.id !== option.id);
        const nextTotal = nextOptions.reduce(
          (sum, item) => sum + Number(item.votes_count || 0),
          0
        );
        return { ...prev, options: nextOptions, total_votes: nextTotal };
      });
      onNotice('success', 'Dal eltávolítva a szavazásból.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült törölni a szavazási opciót.');
    }
  };

  const handleResetVotes = async () => {
    const confirmed = window.confirm(
      'Biztosan lenullázod az összes eddigi szavazatot és új fordulót indítasz?'
    );
    if (!confirmed) return;

    try {
      setResetting(true);
      const res = await resetPollVotes();
      setPoll(res.poll);
      localStorage.removeItem('ashen_veil_poll_voted_id');
      onNotice('success', 'Minden szavazat nullázva — elindult az új forduló.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült nullázni a szavazást.');
    } finally {
      setResetting(false);
    }
  };

  // --- VIP SUBSCRIBERS ---
  const handleDeleteSubscriber = async (sub) => {
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a feliratkozót?\n${sub.email}`
    );
    if (!confirmed) return;

    try {
      await deleteSubscriber(sub.id);
      const nextSubs = subscribers.filter((item) => item.id !== sub.id);
      setSubscribers(nextSubs);
      if (onSubscribersChange) onSubscribersChange(nextSubs);
      onNotice('success', 'Feliratkozó törölve.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült törölni a feliratkozót.');
    }
  };

  const handleExportCsv = async () => {
    try {
      setExportingCsv(true);
      const blob = await exportSubscribersCsvBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ashen-veil-vip-subscribers.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onNotice('success', 'CSV fájl sikeresen letöltve (UTF-8 Excel-kompatibilis).');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült exportálni a CSV fájlt.');
    } finally {
      setExportingCsv(false);
    }
  };

  return (
    <div className="admin-tracks-wrapper">
      <div className="admin-subtabs">
        <button
          type="button"
          className={`admin-tab-btn ${subTab === 'poll' ? 'active' : ''}`}
          onClick={() => setSubTab('poll')}
        >
          <ListMusic size={16} />
          <span>Setlist Szavazás ({poll?.options?.length || 0} dal)</span>
        </button>

        <button
          type="button"
          className={`admin-tab-btn ${subTab === 'subscribers' ? 'active' : ''}`}
          onClick={() => setSubTab('subscribers')}
        >
          <Bell size={16} />
          <span>VIP Feliratkozók ({subscribers.length})</span>
        </button>
      </div>

      {loading ? (
        <div className="state-box">Közösségi adatok betöltése...</div>
      ) : subTab === 'poll' ? (
        <section className="admin-concerts-layout">
          <div className="admin-panel-card">
            <div className="admin-panel-header">
              <h2>Új dal hozzáadása</h2>
            </div>

            <form onSubmit={handleAddOption} style={{ marginBottom: '26px' }}>
              <div className="form-group">
                <label htmlFor="poll-song-title">Dal címe *</label>
                <input
                  id="poll-song-title"
                  type="text"
                  required
                  placeholder="Pl. Astral Decay"
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="poll-album-label">Kiadvány / Album (opcionális)</label>
                <input
                  id="poll-album-label"
                  type="text"
                  placeholder="Pl. Single (2026)"
                  value={albumLabel}
                  onChange={(e) => setAlbumLabel(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={addingOption}
              >
                <Plus size={16} />
                <span>{addingOption ? 'Hozzáadás...' : 'Dal hozzáadása'}</span>
              </button>
            </form>

            <div className="admin-panel-header">
              <h2>Szavazás kérdése</h2>
            </div>

            <form onSubmit={handleSaveQuestion}>
              <div className="form-group">
                <label htmlFor="poll-q-hu">Kérdés (Magyar) *</label>
                <input
                  id="poll-q-hu"
                  type="text"
                  required
                  value={questionHu}
                  onChange={(e) => setQuestionHu(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="poll-q-en">Question (English)</label>
                <input
                  id="poll-q-en"
                  type="text"
                  value={questionEn}
                  onChange={(e) => setQuestionEn(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-outline btn-full"
                disabled={savingQuestion}
              >
                <Save size={15} />
                <span>{savingQuestion ? 'Mentés...' : 'Kérdés mentése'}</span>
              </button>
            </form>
          </div>

          <div className="admin-panel-card">
            <div className="admin-panel-header">
              <h2>Élő állás ({poll?.total_votes || 0} szavazat)</h2>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleResetVotes}
                disabled={resetting}
              >
                <RotateCcw size={14} />
                <span>{resetting ? 'Nullázás...' : 'Szavazás nullázása'}</span>
              </button>
            </div>

            {!poll || poll.options.length === 0 ? (
              <div className="state-box">Még nincs felvett dal a szavazásban.</div>
            ) : (
              <div className="admin-list">
                {poll.options.map((opt) => {
                  const votes = Number(opt.votes_count || 0);
                  const pct =
                    poll.total_votes > 0
                      ? Math.round((votes / poll.total_votes) * 100)
                      : 0;

                  return (
                    <article key={opt.id} className="admin-concert-item">
                      <div className="admin-concert-meta" style={{ flex: 1 }}>
                        <div className="admin-concert-top">
                          <span className="admin-concert-date">{pct}%</span>
                          <span className="category-badge">{votes} szavazat</span>
                        </div>
                        <h3 className="admin-concert-title">{opt.song_title}</h3>
                        {opt.album_label && (
                          <p className="muted-text" style={{ fontSize: '0.84rem' }}>
                            {opt.album_label}
                          </p>
                        )}
                        <div className="admin-poll-bar-track">
                          <div
                            className="admin-poll-bar-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="admin-item-actions">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteOption(opt)}
                          title="Dal törlése"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="admin-panel-card">
          <div className="admin-panel-header">
            <h2>VIP Drop-értesítő Feliratkozók ({subscribers.length})</h2>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleExportCsv}
              disabled={exportingCsv || subscribers.length === 0}
            >
              <Download size={15} />
              <span>{exportingCsv ? 'Exportálás...' : 'CSV Export (Excel)'}</span>
            </button>
          </div>

          {subscribers.length === 0 ? (
            <div className="state-box">Még nincs feliratkozó a VIP listán.</div>
          ) : (
            <div className="admin-list">
              {subscribers.map((sub) => (
                <article key={sub.id} className="admin-concert-item">
                  <div className="admin-concert-meta">
                    <div className="admin-concert-top">
                      <span className="category-badge">
                        {String(sub.language || 'hu').toUpperCase()}
                      </span>
                      <span className="message-time">
                        {formatDateTime(sub.created_at)}
                      </span>
                    </div>
                    <h3 className="admin-concert-title" style={{ textTransform: 'none' }}>
                      {sub.email}
                    </h3>
                  </div>

                  <div className="admin-item-actions">
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteSubscriber(sub)}
                    >
                      <Trash2 size={14} />
                      <span>Törlés</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default AdminCommunityTab;