import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Link2, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  deleteGalleryImage,
  getGalleryImages,
  resolveAssetUrl,
  uploadGalleryImages
} from '../services/api';

const CATEGORIES = ['Live', 'Studio', 'Backstage'];

function AdminGalleryTab({ onNotice, onUnauthorized, onGalleryChange }) {
  const fileInputRef = useRef(null);

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [filterCat, setFilterCat] = useState('all');
  const [uploadMode, setUploadMode] = useState('file'); // 'file' | 'url'
  const [category, setCategory] = useState('Live');
  const [caption, setCaption] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [externalUrl, setExternalUrl] = useState('');

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  const loadImages = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getGalleryImages();
      setImages(data);
      if (onGalleryChange) onGalleryChange(data);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült betölteni a galéria képeit.');
    } finally {
      setLoading(false);
    }
  }, [onGalleryChange, onNotice, onUnauthorized]);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const clearQueuedFiles = () => {
    previews.forEach((p) => URL.revokeObjectURL(p.url));
    setSelectedFiles([]);
    setPreviews([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFilesSelect = (event) => {
    const fileList = Array.from(event.target.files || []);
    if (fileList.length === 0) return;

    const validFiles = [];
    for (const file of fileList) {
      if (file.size > 8 * 1024 * 1024) {
        onNotice('error', `"${file.name}" túl nagy (maximum 8 MB/kép).`);
        continue;
      }
      validFiles.push(file);
    }

    const combined = [...selectedFiles, ...validFiles].slice(0, 12);
    previews.forEach((p) => URL.revokeObjectURL(p.url));

    setSelectedFiles(combined);
    setPreviews(
      combined.map((file) => ({
        name: file.name,
        url: URL.createObjectURL(file)
      }))
    );

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeQueuedFile = (indexToRemove) => {
    const nextFiles = selectedFiles.filter((_, idx) => idx !== indexToRemove);
    previews.forEach((p) => URL.revokeObjectURL(p.url));

    setSelectedFiles(nextFiles);
    setPreviews(
      nextFiles.map((file) => ({
        name: file.name,
        url: URL.createObjectURL(file)
      }))
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (uploadMode === 'file' && selectedFiles.length === 0) {
      onNotice('error', 'Válassz ki legalább egy képet a gépedről.');
      return;
    }

    if (uploadMode === 'url' && !externalUrl.trim()) {
      onNotice('error', 'Add meg a kép URL címét.');
      return;
    }

    const formData = new FormData();
    formData.append('category', category);
    formData.append('caption', caption.trim());
    formData.append('event_date', eventDate);

    if (uploadMode === 'file') {
      selectedFiles.forEach((file) => {
        formData.append('images', file);
      });
    } else {
      formData.append('image_url', externalUrl.trim());
    }

    try {
      setUploading(true);
      const createdList = await uploadGalleryImages(formData);
      const nextImages = [...createdList, ...images];
      setImages(nextImages);
      if (onGalleryChange) onGalleryChange(nextImages);

      clearQueuedFiles();
      setCaption('');
      setEventDate('');
      setExternalUrl('');
      onNotice(
        'success',
        `${createdList.length} új fotó sikeresen feltöltve a galériába.`
      );
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice(
        'error',
        err.response?.data?.message || 'Hiba történt a képek feltöltése közben.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (img) => {
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a fotót a galériából?\n${img.caption || img.category}`
    );
    if (!confirmed) return;

    try {
      await deleteGalleryImage(img.id);
      const nextImages = images.filter((item) => item.id !== img.id);
      setImages(nextImages);
      if (onGalleryChange) onGalleryChange(nextImages);
      onNotice('success', 'Fotó sikeresen törölve.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült törölni a fotót.');
    }
  };

  const visibleImages =
    filterCat === 'all'
      ? images
      : images.filter((item) => item.category === filterCat);

  return (
    <section className="admin-concerts-layout">
      <div className="admin-panel-card">
        <div className="admin-panel-header">
          <h2>Fotók feltöltése</h2>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="gal-category">Kategória *</label>
              <select
                id="gal-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="gal-date">Dátum (opcionális)</label>
              <input
                id="gal-date"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="gal-caption">Képaláírás (opcionális)</label>
            <input
              id="gal-caption"
              type="text"
              placeholder="Pl. Barba Negra koncert – fotó: ..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Forrás *</label>
            <div className="cover-mode-toggle">
              <button
                type="button"
                className={`cover-mode-btn ${uploadMode === 'file' ? 'active' : ''}`}
                onClick={() => setUploadMode('file')}
              >
                <Upload size={15} />
                <span>Több kép feltöltése</span>
              </button>
              <button
                type="button"
                className={`cover-mode-btn ${uploadMode === 'url' ? 'active' : ''}`}
                onClick={() => {
                  setUploadMode('url');
                  clearQueuedFiles();
                }}
              >
                <Link2 size={15} />
                <span>Külső URL</span>
              </button>
            </div>
          </div>

          {uploadMode === 'file' ? (
            <div className="form-group">
              <label htmlFor="gallery-multi-files" className="file-upload-zone">
                <Upload size={22} className="accent-text" />
                <span className="file-upload-title">
                  {selectedFiles.length > 0
                    ? `${selectedFiles.length} kép kiválasztva (kattints továbbihoz)`
                    : 'Kattints 1–12 kép kiválasztásához egyszerre'}
                </span>
                <span className="field-hint">JPG, PNG, WEBP • Maximum 8 MB / kép</span>
              </label>
              <input
                ref={fileInputRef}
                id="gallery-multi-files"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="file-input-hidden"
                onChange={handleFilesSelect}
              />

              {previews.length > 0 && (
                <div className="multi-preview-grid">
                  {previews.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="multi-preview-item">
                      <img src={item.url} alt={item.name} />
                      <button
                        type="button"
                        className="multi-preview-remove"
                        onClick={() => removeQueuedFile(idx)}
                        title="Eltávolítás a listából"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="gal-url">Kép URL *</label>
              <input
                id="gal-url"
                type="url"
                required
                placeholder="https://..."
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={uploading}
          >
            <Plus size={17} />
            <span>
              {uploading
                ? 'Feltöltés folyamatban...'
                : uploadMode === 'file' && selectedFiles.length > 1
                ? `${selectedFiles.length} kép feltöltése`
                : 'Fotó feltöltése'}
            </span>
          </button>
        </form>
      </div>

      <div className="admin-panel-card">
        <div className="admin-panel-header">
          <h2>
            <Camera size={18} className="accent-text inline-icon" /> Galéria képek (
            {images.length})
          </h2>

          <select
            className="order-status-select"
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            aria-label="Kategória szűrés"
          >
            <option value="all">Összes kategória</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="state-box">Galéria betöltése...</div>
        ) : visibleImages.length === 0 ? (
          <div className="state-box">Nincs megjeleníthető kép ebben a kategóriában.</div>
        ) : (
          <div className="admin-gallery-grid">
            {visibleImages.map((img) => (
              <article key={img.id} className="admin-gallery-card">
                <div className="admin-gallery-img-wrap">
                  <img
                    src={resolveAssetUrl(img.image_url)}
                    alt={img.caption || img.category}
                  />
                  <span className="gallery-cat-badge">{img.category}</span>
                </div>
                <div className="admin-gallery-card-body">
                  <p className="admin-gallery-caption">
                    {img.caption || 'Nincs képaláírás'}
                  </p>
                  <div className="admin-gallery-card-footer">
                    <span className="message-time">{img.event_date || ''}</span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(img)}
                      title="Kép törlése"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminGalleryTab;