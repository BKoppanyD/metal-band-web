import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Disc3,
  Eye,
  EyeOff,
  FileText,
  Link2,
  ListMusic,
  LogOut,
  Mail,
  MousePointerClick,
  Music2,
  Pencil,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sliders,
  Trash2,
  Upload,
  X,
  Youtube
} from 'lucide-react';
import AdminSettingsTab from '../components/AdminSettingsTab';
import AdminTracksPanel from '../components/AdminTracksPanel';
import AdminMerchTab from '../components/AdminMerchTab';
import AdminGalleryTab from '../components/AdminGalleryTab';
import AdminEpkTab from '../components/AdminEpkTab';
import AdminCommunityTab from '../components/AdminCommunityTab';
import AdminAnalyticsTab from '../components/AdminAnalyticsTab';
import {
  createConcert,
  createRelease,
  deleteConcert,
  deleteMessage,
  deleteRelease,
  getConcerts,
  getGalleryImages,
  getMessages,
  getProducts,
  getReleases,
  getSubscribers,
  resolveAssetUrl,
  updateConcert,
  updateMessageReadStatus
} from '../services/api';

const EMPTY_CONCERT_FORM = {
  event_date: '',
  city: '',
  venue: '',
  country: 'Magyarország',
  ticket_url: '',
  status: 'active'
};

const EMPTY_RELEASE_FORM = {
  title: '',
  release_type: 'Single',
  release_year: String(new Date().getFullYear()),
  cover_url: '',
  spotify_embed_url: '',
  youtube_embed_url: ''
};

const CATEGORY_LABELS = {
  booking: 'Booking',
  press: 'Sajtó',
  fan: 'Rajongói',
  other: 'Egyéb'
};

const STATUS_LABELS = {
  active: 'Aktív',
  sold_out: 'Sold Out',
  cancelled: 'Elmarad'
};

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

function normalizeSpotifyEmbedUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.includes('open.spotify.com/embed/')) return trimmed;

  const match = trimmed.match(
    /open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|artist)\/([a-zA-Z0-9]+)/
  );
  if (match) {
    return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`;
  }
  return trimmed;
}

function normalizeYoutubeEmbedUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.includes('youtube.com/embed/')) return trimmed;

  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (watchMatch) {
    return `https://www.youtube.com/embed/${watchMatch[1]}`;
  }

  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch) {
    return `https://www.youtube.com/embed/${shortMatch[1]}`;
  }

  return trimmed;
}

function AdminDashboardPage() {
  const navigate = useNavigate();
  const adminUsername = localStorage.getItem('admin_username') || 'admin';
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('analytics');
  const [concerts, setConcerts] = useState([]);
  const [releases, setReleases] = useState([]);
  const [products, setProducts] = useState([]);
  const [galleryImages, setGalleryImages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const [concertForm, setConcertForm] = useState(EMPTY_CONCERT_FORM);
  const [editingConcertId, setEditingConcertId] = useState(null);
  const [savingConcert, setSavingConcert] = useState(false);

  const [releaseForm, setReleaseForm] = useState(EMPTY_RELEASE_FORM);
  const [coverMode, setCoverMode] = useState('file');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState('');
  const [savingRelease, setSavingRelease] = useState(false);
  const [managingTracksRelease, setManagingTracksRelease] = useState(null);

  const [notice, setNotice] = useState({ type: '', text: '' });

  const handleLogout = useCallback(() => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_username');
    navigate('/admin/login', { replace: true });
  }, [navigate]);

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text });
  }, []);

  useEffect(() => {
    return () => {
      if (coverPreviewUrl) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
    };
  }, [coverPreviewUrl]);

  const loadAllData = useCallback(async () => {
    try {
      setLoading(true);
      const [
        concertData,
        releaseData,
        productData,
        galleryData,
        subscriberData,
        messageData
      ] = await Promise.all([
        getConcerts(),
        getReleases(),
        getProducts(true),
        getGalleryImages(),
        getSubscribers(),
        getMessages()
      ]);
      setConcerts(concertData);
      setReleases(releaseData);
      setProducts(productData);
      setGalleryImages(galleryData);
      setSubscribers(subscriberData);
      setMessages(messageData);
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        return;
      }
      showNotice('error', 'Nem sikerült betölteni az admin adatokat.');
    } finally {
      setLoading(false);
    }
  }, [handleLogout, showNotice]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // --- KONCERTEK ---
  const handleConcertInputChange = (event) => {
    const { name, value } = event.target;
    setConcertForm((prev) => ({ ...prev, [name]: value }));
  };

  const startEditConcert = (concert) => {
    setEditingConcertId(concert.id);
    setConcertForm({
      event_date: concert.event_date ? concert.event_date.slice(0, 10) : '',
      city: concert.city || '',
      venue: concert.venue || '',
      country: concert.country || 'Magyarország',
      ticket_url: concert.ticket_url || '',
      status: concert.status || 'active'
    });
    setNotice({ type: '', text: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditConcert = () => {
    setEditingConcertId(null);
    setConcertForm(EMPTY_CONCERT_FORM);
  };

  const handleConcertSubmit = async (event) => {
    event.preventDefault();
    setNotice({ type: '', text: '' });

    try {
      setSavingConcert(true);
      if (editingConcertId) {
        const updated = await updateConcert(editingConcertId, concertForm);
        setConcerts((prev) =>
          prev
            .map((item) => (item.id === editingConcertId ? updated : item))
            .sort((a, b) => a.event_date.localeCompare(b.event_date))
        );
        showNotice('success', 'A koncert adatai sikeresen frissültek.');
        cancelEditConcert();
      } else {
        const created = await createConcert(concertForm);
        setConcerts((prev) =>
          [...prev, created].sort((a, b) => a.event_date.localeCompare(b.event_date))
        );
        showNotice('success', 'Új koncert sikeresen hozzáadva.');
        setConcertForm(EMPTY_CONCERT_FORM);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        return;
      }
      const apiMessage =
        err.response?.data?.message || 'Hiba történt a koncert mentése közben.';
      showNotice('error', apiMessage);
    } finally {
      setSavingConcert(false);
    }
  };

  const handleDeleteConcert = async (concert) => {
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a koncertet?\n${concert.event_date} – ${concert.city} (${concert.venue})`
    );
    if (!confirmed) return;

    try {
      await deleteConcert(concert.id);
      setConcerts((prev) => prev.filter((item) => item.id !== concert.id));
      if (editingConcertId === concert.id) {
        cancelEditConcert();
      }
      showNotice('success', 'Koncert sikeresen törölve.');
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        return;
      }
      showNotice('error', 'Nem sikerült törölni a koncertet.');
    }
  };

  // --- DISZKOGRÁFIA / KIADVÁNYOK ---
  const handleReleaseInputChange = (event) => {
    const { name, value } = event.target;
    setReleaseForm((prev) => ({ ...prev, [name]: value }));
  };

  const clearSelectedFile = () => {
    if (coverPreviewUrl) {
      URL.revokeObjectURL(coverPreviewUrl);
    }
    setCoverFile(null);
    setCoverPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCoverFileChange = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;

    if (selected.size > 5 * 1024 * 1024) {
      showNotice('error', 'A kiválasztott kép túl nagy (maximum 5 MB).');
      clearSelectedFile();
      return;
    }

    if (coverPreviewUrl) {
      URL.revokeObjectURL(coverPreviewUrl);
    }

    setCoverFile(selected);
    setCoverPreviewUrl(URL.createObjectURL(selected));
    setNotice({ type: '', text: '' });
  };

  const handleCoverModeSwitch = (mode) => {
    setCoverMode(mode);
    if (mode === 'url') {
      clearSelectedFile();
    } else {
      setReleaseForm((prev) => ({ ...prev, cover_url: '' }));
    }
  };

  const handleReleaseSubmit = async (event) => {
    event.preventDefault();
    setNotice({ type: '', text: '' });

    if (coverMode === 'file' && !coverFile) {
      showNotice('error', 'Válassz ki egy borítóképet a gépedről.');
      return;
    }

    if (coverMode === 'url' && !releaseForm.cover_url.trim()) {
      showNotice('error', 'Add meg a borítókép URL címét.');
      return;
    }

    const formData = new FormData();
    formData.append('title', releaseForm.title.trim());
    formData.append('release_type', releaseForm.release_type);
    formData.append('release_year', String(releaseForm.release_year));
    formData.append(
      'spotify_embed_url',
      normalizeSpotifyEmbedUrl(releaseForm.spotify_embed_url)
    );
    formData.append(
      'youtube_embed_url',
      normalizeYoutubeEmbedUrl(releaseForm.youtube_embed_url)
    );

    if (coverMode === 'file' && coverFile) {
      formData.append('cover', coverFile);
    } else {
      formData.append('cover_url', releaseForm.cover_url.trim());
    }

    try {
      setSavingRelease(true);
      const created = await createRelease(formData);
      setReleases((prev) =>
        [created, ...prev].sort(
          (a, b) => b.release_year - a.release_year || b.id - a.id
        )
      );
      setReleaseForm(EMPTY_RELEASE_FORM);
      clearSelectedFile();
      showNotice('success', `"${created.title}" sikeresen hozzáadva a diszkográfiához.`);
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        return;
      }
      const apiMessage =
        err.response?.data?.message || 'Hiba történt a kiadvány mentése közben.';
      showNotice('error', apiMessage);
    } finally {
      setSavingRelease(false);
    }
  };

  const handleDeleteRelease = async (release) => {
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a kiadványt és minden hozzá tartozó dalt?\n${release.title} (${release.release_type}, ${release.release_year})`
    );
    if (!confirmed) return;

    try {
      await deleteRelease(release.id);
      setReleases((prev) => prev.filter((item) => item.id !== release.id));
      if (managingTracksRelease?.id === release.id) {
        setManagingTracksRelease(null);
      }
      showNotice('success', 'Kiadvány sikeresen törölve.');
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        return;
      }
      showNotice('error', 'Nem sikerült törölni a kiadványt.');
    }
  };

  const handleTracksCountChange = useCallback((releaseId, nextCount) => {
    setReleases((prev) =>
      prev.map((item) =>
        item.id === releaseId ? { ...item, track_count: nextCount } : item
      )
    );
  }, []);

  // --- ÜZENETEK ---
  const handleToggleMessageRead = async (msg) => {
    const nextReadState = !Boolean(msg.is_read);
    try {
      const updated = await updateMessageReadStatus(msg.id, nextReadState);
      setMessages((prev) =>
        prev.map((item) => (item.id === msg.id ? updated : item))
      );
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        return;
      }
      showNotice('error', 'Nem sikerült módosítani az üzenet állapotát.');
    }
  };

  const handleDeleteMessage = async (msg) => {
    const confirmed = window.confirm(
      `Biztosan törlöd ${msg.sender_name} üzenetét ("${msg.subject}")?`
    );
    if (!confirmed) return;

    try {
      await deleteMessage(msg.id);
      setMessages((prev) => prev.filter((item) => item.id !== msg.id));
      showNotice('success', 'Üzenet sikeresen törölve.');
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
        return;
      }
      showNotice('error', 'Nem sikerült törölni az üzenetet.');
    }
  };

  const activeConcertsCount = concerts.filter((c) => c.status === 'active').length;
  const unreadMessagesCount = messages.filter((m) => !Boolean(m.is_read)).length;
  const activePreviewSrc =
    coverMode === 'file' ? coverPreviewUrl : releaseForm.cover_url.trim();

  const selfLoadedTabs = [
    'analytics',
    'settings',
    'merch',
    'gallery',
    'epk',
    'community'
  ];

  return (
    <div className="admin-wrapper">
      <header className="admin-topbar">
        <div className="container admin-topbar-inner">
          <div className="admin-topbar-brand">
            <span className="brand-logo">
              ASHEN <span className="accent-text">VEIL</span>
            </span>
            <span className="admin-pill">ADMIN PANEL v2.0</span>
          </div>

          <div className="admin-topbar-actions">
            <span className="admin-user-tag">Bejelentkezve: {adminUsername}</span>

            <Link to="/" className="btn btn-outline btn-sm">
              <ArrowLeft size={15} />
              <span>Publikus oldal</span>
            </Link>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={loadAllData}
              title="Adatok frissítése"
            >
              <RefreshCw size={15} />
            </button>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleLogout}
            >
              <LogOut size={15} />
              <span>Kilépés</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container admin-main">
        <section className="admin-stats-grid admin-stats-five">
          <div className="admin-stat-card">
            <span className="stat-label">AKTÍV KONCERTEK</span>
            <strong className="admin-stat-number">{activeConcertsCount}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">KIADVÁNYOK</span>
            <strong className="admin-stat-number">{releases.length}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">MERCH TERMÉKEK</span>
            <strong className="admin-stat-number">{products.length}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">VIP FELIRATKOZÓK</span>
            <strong className="admin-stat-number">{subscribers.length}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="stat-label">OLVASATLAN ÜZENET</span>
            <strong className="admin-stat-number accent-text">
              {unreadMessagesCount}
            </strong>
          </div>
        </section>

        {notice.text && (
          <div
            className={`form-feedback ${
              notice.type === 'success' ? 'feedback-success' : 'feedback-error'
            }`}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{notice.text}</span>
            <button
              type="button"
              className="notice-close-btn"
              aria-label="Értesítés bezárása"
              onClick={() => setNotice({ type: '', text: '' })}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="admin-tabs">
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('analytics');
              setManagingTracksRelease(null);
            }}
          >
            <BarChart3 size={17} />
            <span>Analitika</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'concerts' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('concerts');
              setManagingTracksRelease(null);
            }}
          >
            <Calendar size={17} />
            <span>Koncertek ({concerts.length})</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'releases' ? 'active' : ''}`}
            onClick={() => setActiveTab('releases')}
          >
            <Disc3 size={17} />
            <span>Diszkográfia &amp; Dalok ({releases.length})</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'merch' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('merch');
              setManagingTracksRelease(null);
            }}
          >
            <ShoppingBag size={17} />
            <span>Merch ({products.length})</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'gallery' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('gallery');
              setManagingTracksRelease(null);
            }}
          >
            <Camera size={17} />
            <span>Galéria ({galleryImages.length})</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'community' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('community');
              setManagingTracksRelease(null);
            }}
          >
            <ListMusic size={17} />
            <span>Szavazás &amp; VIP ({subscribers.length})</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'epk' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('epk');
              setManagingTracksRelease(null);
            }}
          >
            <FileText size={17} />
            <span>EPK</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'messages' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('messages');
              setManagingTracksRelease(null);
            }}
          >
            <Mail size={17} />
            <span>Üzenetek ({messages.length})</span>
            {unreadMessagesCount > 0 && (
              <span className="unread-counter">{unreadMessagesCount} új</span>
            )}
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('settings');
              setManagingTracksRelease(null);
            }}
          >
            <Sliders size={17} />
            <span>Megjelenés &amp; Hero</span>
          </button>
        </div>

        {loading && !selfLoadedTabs.includes(activeTab) ? (
          <div className="state-box">Adatok betöltése...</div>
        ) : activeTab === 'analytics' ? (
          <AdminAnalyticsTab
            onNotice={showNotice}
            onUnauthorized={handleLogout}
          />
        ) : activeTab === 'concerts' ? (
          <section className="admin-concerts-layout">
            <div className="admin-panel-card">
              <div className="admin-panel-header">
                <h2>
                  {editingConcertId ? 'Koncert szerkesztése' : 'Új koncert hozzáadása'}
                </h2>
                {editingConcertId && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={cancelEditConcert}
                  >
                    <X size={15} />
                    <span>Mégse</span>
                  </button>
                )}
              </div>

              <form onSubmit={handleConcertSubmit}>
                <div className="form-group">
                  <label htmlFor="event_date">Dátum *</label>
                  <input
                    id="event_date"
                    name="event_date"
                    type="date"
                    required
                    value={concertForm.event_date}
                    onChange={handleConcertInputChange}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="city">Város *</label>
                    <input
                      id="city"
                      name="city"
                      type="text"
                      required
                      placeholder="Pl. Budapest"
                      value={concertForm.city}
                      onChange={handleConcertInputChange}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="country">Ország *</label>
                    <input
                      id="country"
                      name="country"
                      type="text"
                      required
                      placeholder="Magyarország"
                      value={concertForm.country}
                      onChange={handleConcertInputChange}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="venue">Helyszín / Klub *</label>
                  <input
                    id="venue"
                    name="venue"
                    type="text"
                    required
                    placeholder="Pl. Barba Negra Blue Stage"
                    value={concertForm.venue}
                    onChange={handleConcertInputChange}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="ticket_url">Jegylink (opcionális)</label>
                    <input
                      id="ticket_url"
                      name="ticket_url"
                      type="url"
                      placeholder="https://tixa.hu/..."
                      value={concertForm.ticket_url}
                      onChange={handleConcertInputChange}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="status">Státusz</label>
                    <select
                      id="status"
                      name="status"
                      value={concertForm.status}
                      onChange={handleConcertInputChange}
                    >
                      <option value="active">Aktív</option>
                      <option value="sold_out">Sold Out</option>
                      <option value="cancelled">Elmarad</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-full"
                  disabled={savingConcert}
                >
                  <Plus size={17} />
                  <span>
                    {savingConcert
                      ? 'Mentés...'
                      : editingConcertId
                      ? 'Módosítások mentése'
                      : 'Koncert felvétele'}
                  </span>
                </button>
              </form>
            </div>

            <div className="admin-panel-card">
              <div className="admin-panel-header">
                <h2>Rögzített koncertdátumok</h2>
              </div>

              {concerts.length === 0 ? (
                <div className="state-box">Még nincs rögzített koncert az adatbázisban.</div>
              ) : (
                <div className="admin-list">
                  {concerts.map((concert) => (
                    <article key={concert.id} className="admin-concert-item">
                      <div className="admin-concert-meta">
                        <div className="admin-concert-top">
                          <span className="admin-concert-date">
                            {concert.event_date}
                          </span>
                          <span
                            className={`status-badge status-${
                              concert.status === 'sold_out'
                                ? 'soldout'
                                : concert.status
                            }`}
                          >
                            {STATUS_LABELS[concert.status] || concert.status}
                          </span>
                          <span className="platform-chip">
                            <MousePointerClick size={12} />
                            <span>{Number(concert.ticket_clicks || 0)} klikk</span>
                          </span>
                        </div>
                        <h3 className="admin-concert-title">
                          {concert.city}, {concert.country}
                        </h3>
                        <p className="muted-text">{concert.venue}</p>
                        {concert.ticket_url && (
                          <a
                            href={concert.ticket_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="admin-ticket-link"
                          >
                            {concert.ticket_url}
                          </a>
                        )}
                      </div>

                      <div className="admin-item-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => startEditConcert(concert)}
                          title="Koncert szerkesztése"
                        >
                          <Pencil size={15} />
                          <span>Szerkesztés</span>
                        </button>

                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteConcert(concert)}
                          title="Koncert törlése"
                        >
                          <Trash2 size={15} />
                          <span>Törlés</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : activeTab === 'releases' ? (
          managingTracksRelease ? (
            <AdminTracksPanel
              release={managingTracksRelease}
              onClose={() => setManagingTracksRelease(null)}
              onNotice={showNotice}
              onUnauthorized={handleLogout}
              onTracksCountChange={handleTracksCountChange}
            />
          ) : (
            <section className="admin-concerts-layout">
              <div className="admin-panel-card">
                <div className="admin-panel-header">
                  <h2>Új kiadvány hozzáadása</h2>
                </div>

                <form onSubmit={handleReleaseSubmit}>
                  <div className="form-group">
                    <label htmlFor="release-title">Cím *</label>
                    <input
                      id="release-title"
                      name="title"
                      type="text"
                      required
                      placeholder="Pl. Hollow Frequencies"
                      value={releaseForm.title}
                      onChange={handleReleaseInputChange}
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="release-type">Típus *</label>
                      <select
                        id="release-type"
                        name="release_type"
                        value={releaseForm.release_type}
                        onChange={handleReleaseInputChange}
                      >
                        <option value="Single">Single</option>
                        <option value="EP">EP</option>
                        <option value="Album">Album</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="release-year">Megjelenés éve *</label>
                      <input
                        id="release-year"
                        name="release_year"
                        type="number"
                        min="1990"
                        max="2100"
                        required
                        value={releaseForm.release_year}
                        onChange={handleReleaseInputChange}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Borítókép forrása *</label>
                    <div className="cover-mode-toggle">
                      <button
                        type="button"
                        className={`cover-mode-btn ${coverMode === 'file' ? 'active' : ''}`}
                        onClick={() => handleCoverModeSwitch('file')}
                      >
                        <Upload size={15} />
                        <span>Fájl feltöltése</span>
                      </button>
                      <button
                        type="button"
                        className={`cover-mode-btn ${coverMode === 'url' ? 'active' : ''}`}
                        onClick={() => handleCoverModeSwitch('url')}
                      >
                        <Link2 size={15} />
                        <span>Külső URL</span>
                      </button>
                    </div>
                  </div>

                  {coverMode === 'file' ? (
                    <div className="form-group">
                      <label htmlFor="release-cover-file" className="file-upload-zone">
                        <Upload size={22} className="accent-text" />
                        <span className="file-upload-title">
                          {coverFile
                            ? coverFile.name
                            : 'Kattints borítókép kiválasztásához'}
                        </span>
                        <span className="field-hint">
                          JPG, PNG, WEBP vagy GIF • Maximum 5 MB
                        </span>
                      </label>
                      <input
                        ref={fileInputRef}
                        id="release-cover-file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="file-input-hidden"
                        onChange={handleCoverFileChange}
                      />
                    </div>
                  ) : (
                    <div className="form-group">
                      <label htmlFor="release-cover-url">Borítókép URL *</label>
                      <input
                        id="release-cover-url"
                        name="cover_url"
                        type="url"
                        required
                        placeholder="https://..."
                        value={releaseForm.cover_url}
                        onChange={handleReleaseInputChange}
                      />
                    </div>
                  )}

                  {activePreviewSrc && (
                    <div className="release-preview-box">
                      <img
                        src={activePreviewSrc}
                        alt="Borító előnézet"
                        className="release-preview-img"
                      />
                      <div className="release-preview-meta">
                        <span className="muted-text">Borítókép előnézet</span>
                        {coverMode === 'file' && coverFile && (
                          <button
                            type="button"
                            className="remove-file-btn"
                            onClick={clearSelectedFile}
                          >
                            Kép eltávolítása
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="form-group">
                    <label htmlFor="release-spotify">Spotify link (opcionális)</label>
                    <input
                      id="release-spotify"
                      name="spotify_embed_url"
                      type="url"
                      placeholder="https://open.spotify.com/track/..."
                      value={releaseForm.spotify_embed_url}
                      onChange={handleReleaseInputChange}
                    />
                    <span className="field-hint">
                      Sima Spotify dal/album linket is bemásolhatsz, automatikusan lejátszóvá alakítja.
                    </span>
                  </div>

                  <div className="form-group">
                    <label htmlFor="release-youtube">YouTube link (opcionális)</label>
                    <input
                      id="release-youtube"
                      name="youtube_embed_url"
                      type="url"
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={releaseForm.youtube_embed_url}
                      onChange={handleReleaseInputChange}
                    />
                    <span className="field-hint">
                      Sima YouTube videólinket (youtube.com vagy youtu.be) is elfogad.
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary btn-full"
                    disabled={savingRelease}
                  >
                    <Plus size={17} />
                    <span>{savingRelease ? 'Feltöltés és mentés...' : 'Kiadvány felvétele'}</span>
                  </button>
                </form>
              </div>

              <div className="admin-panel-card">
                <div className="admin-panel-header">
                  <h2>Megjelent dalok és lemezek</h2>
                </div>

                {releases.length === 0 ? (
                  <div className="state-box">Még nincs rögzített kiadvány az adatbázisban.</div>
                ) : (
                  <div className="admin-list">
                    {releases.map((release) => (
                      <article key={release.id} className="admin-release-item">
                        <div className="admin-release-left">
                          <img
                            src={resolveAssetUrl(release.cover_url)}
                            alt={`${release.title} borító`}
                            className="admin-release-thumb"
                          />
                          <div className="admin-release-info">
                            <div className="admin-concert-top">
                              <span className="release-type">{release.release_type}</span>
                              <span className="message-time">{release.release_year}</span>
                            </div>
                            <h3 className="admin-concert-title">{release.title}</h3>
                            <div className="admin-release-links">
                              <span className="platform-chip platform-chip-accent">
                                <BookOpen size={13} />
                                <span>{Number(release.track_count || 0)} dal</span>
                              </span>
                              {release.spotify_embed_url && (
                                <span className="platform-chip">
                                  <Music2 size={13} />
                                  <span>Spotify</span>
                                </span>
                              )}
                              {release.youtube_embed_url && (
                                <span className="platform-chip">
                                  <Youtube size={13} />
                                  <span>YouTube</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="admin-item-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setManagingTracksRelease(release)}
                          >
                            <BookOpen size={15} />
                            <span>Dalok &amp; Szövegek</span>
                          </button>

                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteRelease(release)}
                            title="Kiadvány törlése"
                          >
                            <Trash2 size={15} />
                            <span>Törlés</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )
        ) : activeTab === 'merch' ? (
          <AdminMerchTab
            onNotice={showNotice}
            onUnauthorized={handleLogout}
            onProductsChange={setProducts}
          />
        ) : activeTab === 'gallery' ? (
          <AdminGalleryTab
            onNotice={showNotice}
            onUnauthorized={handleLogout}
            onGalleryChange={setGalleryImages}
          />
        ) : activeTab === 'community' ? (
          <AdminCommunityTab
            onNotice={showNotice}
            onUnauthorized={handleLogout}
            onSubscribersChange={setSubscribers}
          />
        ) : activeTab === 'epk' ? (
          <AdminEpkTab
            onNotice={showNotice}
            onUnauthorized={handleLogout}
          />
        ) : activeTab === 'messages' ? (
          <section className="admin-panel-card">
            <div className="admin-panel-header">
              <h2>Booking és kapcsolati üzenetek</h2>
            </div>

            {messages.length === 0 ? (
              <div className="state-box">Még nem érkezett üzenet az űrlapon keresztül.</div>
            ) : (
              <div className="admin-messages-list">
                {messages.map((msg) => {
                  const isRead = Boolean(msg.is_read);
                  return (
                    <article
                      key={msg.id}
                      className={`admin-message-card ${
                        isRead ? 'message-read' : 'message-unread'
                      }`}
                    >
                      <div className="admin-message-header">
                        <div className="admin-message-badges">
                          {!isRead && <span className="unread-dot-label">ÚJ</span>}
                          <span className="category-badge">
                            {CATEGORY_LABELS[msg.category] || msg.category}
                          </span>
                          <span className="message-time">
                            {formatDateTime(msg.created_at)}
                          </span>
                        </div>

                        <div className="admin-item-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleToggleMessageRead(msg)}
                          >
                            {isRead ? <EyeOff size={15} /> : <Eye size={15} />}
                            <span>
                              {isRead ? 'Olvasatlan' : 'Olvasottnak jelöl'}
                            </span>
                          </button>

                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteMessage(msg)}
                          >
                            <Trash2 size={15} />
                            <span>Törlés</span>
                          </button>
                        </div>
                      </div>

                      <h3 className="admin-message-subject">{msg.subject}</h3>

                      <div className="admin-message-sender">
                        <strong>{msg.sender_name}</strong>
                        <span>•</span>
                        <a href={`mailto:${msg.sender_email}`}>{msg.sender_email}</a>
                      </div>

                      <p className="admin-message-body">{msg.message}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          <AdminSettingsTab
            onNotice={showNotice}
            onUnauthorized={handleLogout}
          />
        )}
      </main>
    </div>
  );
}

export default AdminDashboardPage;