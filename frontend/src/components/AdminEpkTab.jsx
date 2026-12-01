import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  FileText,
  Link2,
  Plus,
  Save,
  Trash2,
  Upload
} from 'lucide-react';
import {
  createEpkAsset,
  deleteEpkAsset,
  getEpkAssets,
  getEpkDownloadUrl,
  getSettings,
  updateSettings
} from '../services/api';

const ASSET_TYPE_LABELS = {
  rider: 'Technikai Rider (PDF)',
  stageplot: 'Stageplot (PDF / PNG)',
  logo: 'Hivatalos Logó (PNG / SVG)',
  photo: 'Sajtófotó (JPG / PNG)',
  other: 'Egyéb anyag (ZIP / PDF)'
};

const EMPTY_ASSET_FORM = {
  title: '',
  asset_type: 'rider',
  description: '',
  file_url: ''
};

function AdminEpkTab({ onNotice, onUnauthorized }) {
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [savingBio, setSavingBio] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(false);

  const [bioForm, setBioForm] = useState({
    band_bio_short_hu: '',
    band_bio_short_en: '',
    band_bio_long_hu: '',
    band_bio_long_en: '',
    epk_stats_monthly_listeners: '',
    epk_stats_total_streams: '',
    epk_stats_shows_played: '',
    booking_email: '',
    press_email: ''
  });

  const [assets, setAssets] = useState([]);
  const [assetForm, setAssetForm] = useState(EMPTY_ASSET_FORM);
  const [uploadMode, setUploadMode] = useState('file');
  const [selectedFile, setSelectedFile] = useState(null);

  const loadEpkAdminData = useCallback(async () => {
    try {
      setLoading(true);
      const [settingsData, assetsData] = await Promise.all([
        getSettings(),
        getEpkAssets()
      ]);

      setBioForm({
        band_bio_short_hu: settingsData.band_bio_short_hu || '',
        band_bio_short_en: settingsData.band_bio_short_en || '',
        band_bio_long_hu: settingsData.band_bio_long_hu || '',
        band_bio_long_en: settingsData.band_bio_long_en || '',
        epk_stats_monthly_listeners: settingsData.epk_stats_monthly_listeners || '',
        epk_stats_total_streams: settingsData.epk_stats_total_streams || '',
        epk_stats_shows_played: settingsData.epk_stats_shows_played || '',
        booking_email: settingsData.booking_email || '',
        press_email: settingsData.press_email || ''
      });
      setAssets(assetsData);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült betölteni az EPK adatokat.');
    } finally {
      setLoading(false);
    }
  }, [onNotice, onUnauthorized]);

  useEffect(() => {
    loadEpkAdminData();
  }, [loadEpkAdminData]);

  const handleBioChange = (event) => {
    const { name, value } = event.target;
    setBioForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveBio = async (event) => {
    event.preventDefault();
    try {
      setSavingBio(true);
      await updateSettings(bioForm);
      onNotice('success', 'EPK biográfia, statisztikák és elérhetőségek mentve.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült menteni az EPK szövegeket.');
    } finally {
      setSavingBio(false);
    }
  };

  const handleAssetInputChange = (event) => {
    const { name, value } = event.target;
    setAssetForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      onNotice('error', 'A fájl túl nagy (maximum 20 MB).');
      event.target.value = '';
      return;
    }

    setSelectedFile(file);
  };

  const handleUploadAsset = async (event) => {
    event.preventDefault();

    if (!assetForm.title.trim()) {
      onNotice('error', 'Add meg a letölthető fájl címét.');
      return;
    }

    if (uploadMode === 'file' && !selectedFile) {
      onNotice('error', 'Válassz ki egy fájlt feltöltésre.');
      return;
    }

    if (uploadMode === 'url' && !assetForm.file_url.trim()) {
      onNotice('error', 'Add meg a külső letöltési linket.');
      return;
    }

    const formData = new FormData();
    formData.append('title', assetForm.title.trim());
    formData.append('asset_type', assetForm.asset_type);
    formData.append('description', assetForm.description.trim());

    if (uploadMode === 'file' && selectedFile) {
      formData.append('file', selectedFile);
    } else {
      formData.append('file_url', assetForm.file_url.trim());
    }

    try {
      setUploadingAsset(true);
      const created = await createEpkAsset(formData);
      setAssets((prev) => [created, ...prev]);
      setAssetForm(EMPTY_ASSET_FORM);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      onNotice('success', `"${created.title}" hozzáadva az EPK oldalhoz.`);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice(
        'error',
        err.response?.data?.message || 'Hiba történt az EPK fájl feltöltése közben.'
      );
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleDeleteAsset = async (asset) => {
    const confirmed = window.confirm(
      `Biztosan törlöd ezt az EPK fájlt?\n${asset.title}`
    );
    if (!confirmed) return;

    try {
      await deleteEpkAsset(asset.id);
      setAssets((prev) => prev.filter((item) => item.id !== asset.id));
      onNotice('success', 'EPK fájl törölve.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült törölni az EPK fájlt.');
    }
  };

  if (loading) {
    return <div className="state-box">EPK kezelő betöltése...</div>;
  }

  return (
    <div className="admin-tracks-wrapper">
      <div className="admin-tracks-banner">
        <div>
          <span className="section-eyebrow">ELECTRONIC PRESS KIT</span>
          <h2 className="admin-tracks-release-title">
            Szervezői és Sajtó Oldal Kezelése
          </h2>
        </div>

        <Link
          to="/epk"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary btn-sm"
        >
          <ExternalLink size={15} />
          <span>/epk oldal megnyitása</span>
        </Link>
      </div>

      <section className="admin-concerts-layout">
        <div className="admin-panel-card">
          <div className="admin-panel-header">
            <h2>Letölthető EPK fájl feltöltése</h2>
          </div>

          <form onSubmit={handleUploadAsset}>
            <div className="form-group">
              <label htmlFor="epk-title">Fájl megnevezése *</label>
              <input
                id="epk-title"
                name="title"
                type="text"
                required
                placeholder="Pl. Technikai Rider & Input Lista 2026"
                value={assetForm.title}
                onChange={handleAssetInputChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="epk-type">Kategória *</label>
              <select
                id="epk-type"
                name="asset_type"
                value={assetForm.asset_type}
                onChange={handleAssetInputChange}
              >
                {Object.entries(ASSET_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="epk-desc">Rövid leírás (opcionális)</label>
              <input
                id="epk-desc"
                name="description"
                type="text"
                placeholder="Pl. 16 csatornás IEM setup + stageplot PDF"
                value={assetForm.description}
                onChange={handleAssetInputChange}
              />
            </div>

            <div className="form-group">
              <label>Fájl forrása *</label>
              <div className="cover-mode-toggle">
                <button
                  type="button"
                  className={`cover-mode-btn ${uploadMode === 'file' ? 'active' : ''}`}
                  onClick={() => setUploadMode('file')}
                >
                  <Upload size={15} />
                  <span>Feltöltés gépről</span>
                </button>
                <button
                  type="button"
                  className={`cover-mode-btn ${uploadMode === 'url' ? 'active' : ''}`}
                  onClick={() => {
                    setUploadMode('url');
                    setSelectedFile(null);
                  }}
                >
                  <Link2 size={15} />
                  <span>Külső link</span>
                </button>
              </div>
            </div>

            {uploadMode === 'file' ? (
              <div className="form-group">
                <label htmlFor="epk-file-input" className="file-upload-zone">
                  <Upload size={22} className="accent-text" />
                  <span className="file-upload-title">
                    {selectedFile
                      ? selectedFile.name
                      : 'PDF, PNG, SVG, JPG, WEBP vagy ZIP kiválasztása'}
                  </span>
                  <span className="field-hint">Maximum 20 MB</span>
                </label>
                <input
                  ref={fileInputRef}
                  id="epk-file-input"
                  type="file"
                  accept=".pdf,.png,.svg,.jpg,.jpeg,.webp,.zip"
                  className="file-input-hidden"
                  onChange={handleFileSelect}
                />
              </div>
            ) : (
              <div className="form-group">
                <label htmlFor="epk-file-url">Külső fájl URL *</label>
                <input
                  id="epk-file-url"
                  name="file_url"
                  type="url"
                  required
                  placeholder="https://drive.google.com/..."
                  value={assetForm.file_url}
                  onChange={handleAssetInputChange}
                />
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={uploadingAsset}
            >
              <Plus size={17} />
              <span>{uploadingAsset ? 'Feltöltés...' : 'EPK fájl hozzáadása'}</span>
            </button>
          </form>

          <div style={{ marginTop: '28px' }}>
            <div className="admin-panel-header">
              <h2>Feltöltött EPK anyagok ({assets.length})</h2>
            </div>

            {assets.length === 0 ? (
              <div className="state-box">Még nincs feltöltött EPK dokumentum.</div>
            ) : (
              <div className="admin-list">
                {assets.map((asset) => (
                  <article key={asset.id} className="admin-concert-item">
                    <div className="admin-concert-meta">
                      <div className="admin-concert-top">
                        <span className="release-type">
                          {ASSET_TYPE_LABELS[asset.asset_type] || asset.asset_type}
                        </span>
                        {asset.file_size_label && (
                          <span className="message-time">{asset.file_size_label}</span>
                        )}
                      </div>
                      <h3 className="admin-concert-title">{asset.title}</h3>
                      {asset.description && (
                        <p className="muted-text" style={{ fontSize: '0.84rem' }}>
                          {asset.description}
                        </p>
                      )}
                    </div>

                    <div className="admin-item-actions">
                      <a
                        href={getEpkDownloadUrl(asset.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-sm"
                        title="Letöltés"
                      >
                        <Download size={14} />
                      </a>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteAsset(asset)}
                        title="Törlés"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="admin-panel-card">
          <div className="admin-panel-header">
            <h2>
              <FileText size={18} className="accent-text inline-icon" /> Biográfia,
              Statisztikák és Elérhetőségek
            </h2>
          </div>

          <form onSubmit={handleSaveBio}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="epk_stats_monthly_listeners">Havi hallgató</label>
                <input
                  id="epk_stats_monthly_listeners"
                  name="epk_stats_monthly_listeners"
                  type="text"
                  value={bioForm.epk_stats_monthly_listeners}
                  onChange={handleBioChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="epk_stats_total_streams">Összes stream</label>
                <input
                  id="epk_stats_total_streams"
                  name="epk_stats_total_streams"
                  type="text"
                  value={bioForm.epk_stats_total_streams}
                  onChange={handleBioChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="epk_stats_shows_played">Koncertek száma</label>
                <input
                  id="epk_stats_shows_played"
                  name="epk_stats_shows_played"
                  type="text"
                  value={bioForm.epk_stats_shows_played}
                  onChange={handleBioChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="booking_email">Booking e-mail</label>
                <input
                  id="booking_email"
                  name="booking_email"
                  type="email"
                  value={bioForm.booking_email}
                  onChange={handleBioChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="press_email">Sajtó e-mail</label>
              <input
                id="press_email"
                name="press_email"
                type="email"
                value={bioForm.press_email}
                onChange={handleBioChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="band_bio_short_hu">Rövid biográfia (Magyar)</label>
              <textarea
                id="band_bio_short_hu"
                name="band_bio_short_hu"
                rows="3"
                value={bioForm.band_bio_short_hu}
                onChange={handleBioChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="band_bio_long_hu">Hosszú biográfia (Magyar)</label>
              <textarea
                id="band_bio_long_hu"
                name="band_bio_long_hu"
                rows="5"
                value={bioForm.band_bio_long_hu}
                onChange={handleBioChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="band_bio_short_en">Short Bio (English)</label>
              <textarea
                id="band_bio_short_en"
                name="band_bio_short_en"
                rows="3"
                value={bioForm.band_bio_short_en}
                onChange={handleBioChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="band_bio_long_en">Full Bio (English)</label>
              <textarea
                id="band_bio_long_en"
                name="band_bio_long_en"
                rows="5"
                value={bioForm.band_bio_long_en}
                onChange={handleBioChange}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={savingBio}
            >
              <Save size={16} />
              <span>{savingBio ? 'Mentés...' : 'EPK adatok mentése'}</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default AdminEpkTab;