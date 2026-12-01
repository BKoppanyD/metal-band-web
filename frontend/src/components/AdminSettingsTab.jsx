import { useEffect, useRef, useState } from 'react';
import { Clock, Film, Save, Trash2, Upload } from 'lucide-react';
import {
  deleteHeroVideo,
  getSettings,
  resolveAssetUrl,
  updateSettings,
  uploadHeroVideo
} from '../services/api';

function toDatetimeLocalValue(mysqlDate) {
  if (!mysqlDate) return '';
  return String(mysqlDate).replace(' ', 'T').slice(0, 16);
}

function AdminSettingsTab({ onNotice, onUnauthorized }) {
  const videoInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const [heroVideoUrl, setHeroVideoUrl] = useState('');
  const [form, setForm] = useState({
    countdown_enabled: true,
    countdown_title_hu: '',
    countdown_title_en: '',
    countdown_target_date: '',
    countdown_cta_label_hu: '',
    countdown_cta_label_en: '',
    countdown_cta_url: '#koncertek'
  });

  useEffect(() => {
    let active = true;

    async function fetchCurrent() {
      try {
        setLoading(true);
        const data = await getSettings();
        if (!active) return;

        setHeroVideoUrl(data.hero_video_url || '');
        setForm({
          countdown_enabled: Boolean(data.countdown_enabled),
          countdown_title_hu: data.countdown_title_hu || '',
          countdown_title_en: data.countdown_title_en || '',
          countdown_target_date: toDatetimeLocalValue(data.countdown_target_date),
          countdown_cta_label_hu: data.countdown_cta_label_hu || '',
          countdown_cta_label_en: data.countdown_cta_label_en || '',
          countdown_cta_url: data.countdown_cta_url || '#koncertek'
        });
      } catch (err) {
        if (err.response?.status === 401) {
          onUnauthorized();
          return;
        }
        onNotice('error', 'Nem sikerült betölteni a megjelenési beállításokat.');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchCurrent();

    return () => {
      active = false;
    };
  }, [onNotice, onUnauthorized]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSaveSettings = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const updated = await updateSettings(form);
      setForm({
        countdown_enabled: Boolean(updated.countdown_enabled),
        countdown_title_hu: updated.countdown_title_hu || '',
        countdown_title_en: updated.countdown_title_en || '',
        countdown_target_date: toDatetimeLocalValue(updated.countdown_target_date),
        countdown_cta_label_hu: updated.countdown_cta_label_hu || '',
        countdown_cta_label_en: updated.countdown_cta_label_en || '',
        countdown_cta_url: updated.countdown_cta_url || '#koncertek'
      });
      onNotice('success', 'A visszaszámláló és Hero beállítások sikeresen mentve.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice(
        'error',
        err.response?.data?.message || 'Hiba történt a beállítások mentése közben.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleVideoFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      onNotice('error', 'A videófájl túl nagy (maximum 50 MB).');
      event.target.value = '';
      return;
    }

    try {
      setUploadingVideo(true);
      const updated = await uploadHeroVideo(file);
      setHeroVideoUrl(updated.hero_video_url || '');
      onNotice('success', 'Hero háttérvideó sikeresen feltöltve és aktiválva.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice(
        'error',
        err.response?.data?.message || 'Nem sikerült feltölteni a videót.'
      );
    } finally {
      setUploadingVideo(false);
      if (videoInputRef.current) {
        videoInputRef.current.value = '';
      }
    }
  };

  const handleRemoveVideo = async () => {
    const confirmed = window.confirm(
      'Biztosan törlöd a Hero háttérvideót? Ezután a sötét animált háttér jelenik meg.'
    );
    if (!confirmed) return;

    try {
      setUploadingVideo(true);
      await deleteHeroVideo();
      setHeroVideoUrl('');
      onNotice('success', 'Hero háttérvideó eltávolítva.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült eltávolítani a háttérvideót.');
    } finally {
      setUploadingVideo(false);
    }
  };

  if (loading) {
    return <div className="state-box">Megjelenési beállítások betöltése...</div>;
  }

  return (
    <section className="admin-concerts-layout">
      <div className="admin-panel-card">
        <div className="admin-panel-header">
          <h2>
            <Clock size={18} className="accent-text inline-icon" /> Élő Visszaszámláló
          </h2>
        </div>

        <form onSubmit={handleSaveSettings}>
          <label className="checkbox-toggle-row">
            <input
              type="checkbox"
              name="countdown_enabled"
              checked={form.countdown_enabled}
              onChange={handleChange}
            />
            <span>Visszaszámláló megjelenítése a Hero szekcióban</span>
          </label>

          <div className="form-group">
            <label htmlFor="countdown_title_hu">Cím (Magyar)</label>
            <input
              id="countdown_title_hu"
              name="countdown_title_hu"
              type="text"
              placeholder='Pl. ÚJ SINGLE PREMIER — "ASTRAL DECAY"'
              value={form.countdown_title_hu}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="countdown_title_en">Cím (Angol)</label>
            <input
              id="countdown_title_en"
              name="countdown_title_en"
              type="text"
              placeholder='Pl. NEW SINGLE PREMIERE — "ASTRAL DECAY"'
              value={form.countdown_title_en}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="countdown_target_date">Cél dátum és időpont</label>
            <input
              id="countdown_target_date"
              name="countdown_target_date"
              type="datetime-local"
              value={form.countdown_target_date}
              onChange={handleChange}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="countdown_cta_label_hu">Gomb szöveg (HU)</label>
              <input
                id="countdown_cta_label_hu"
                name="countdown_cta_label_hu"
                type="text"
                value={form.countdown_cta_label_hu}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="countdown_cta_label_en">Gomb szöveg (EN)</label>
              <input
                id="countdown_cta_label_en"
                name="countdown_cta_label_en"
                type="text"
                value={form.countdown_cta_label_en}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="countdown_cta_url">CTA Link (#koncertek vagy https://...)</label>
            <input
              id="countdown_cta_url"
              name="countdown_cta_url"
              type="text"
              value={form.countdown_cta_url}
              onChange={handleChange}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={saving}
          >
            <Save size={16} />
            <span>{saving ? 'Mentés...' : 'Beállítások mentése'}</span>
          </button>
        </form>
      </div>

      <div className="admin-panel-card">
        <div className="admin-panel-header">
          <h2>
            <Film size={18} className="accent-text inline-icon" /> Hero Háttérvideó
          </h2>
        </div>

        <p className="muted-text" style={{ marginBottom: '18px' }}>
          Tölts fel egy rövid (5–15 mp), 1080p vagy 720p MP4/WEBM koncert- vagy
          kliprészletet. A nyitóoldalon némítva, automatikusan loopolva és sötét
          film-grain réteggel fog futni.
        </p>

        {heroVideoUrl ? (
          <div className="admin-video-preview-wrap">
            <video
              src={resolveAssetUrl(heroVideoUrl)}
              className="admin-video-preview"
              autoPlay
              loop
              muted
              playsInline
              controls
            />

            <div className="admin-item-actions" style={{ marginTop: '14px' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => videoInputRef.current?.click()}
                disabled={uploadingVideo}
              >
                <Upload size={15} />
                <span>{uploadingVideo ? 'Feltöltés...' : 'Videó cseréje'}</span>
              </button>

              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleRemoveVideo}
                disabled={uploadingVideo}
              >
                <Trash2 size={15} />
                <span>Videó törlése</span>
              </button>
            </div>
          </div>
        ) : (
          <label htmlFor="hero-video-upload" className="file-upload-zone">
            <Upload size={26} className="accent-text" />
            <span className="file-upload-title">
              {uploadingVideo
                ? 'Videó feltöltése folyamatban...'
                : 'Kattints MP4 vagy WEBM videó feltöltéséhez'}
            </span>
            <span className="field-hint">Maximum 50 MB • Automatikusan loopolt háttér</span>
          </label>
        )}

        <input
          ref={videoInputRef}
          id="hero-video-upload"
          type="file"
          accept="video/mp4,video/webm"
          className="file-input-hidden"
          onChange={handleVideoFileSelect}
          disabled={uploadingVideo}
        />
      </div>
    </section>
  );
}

export default AdminSettingsTab;