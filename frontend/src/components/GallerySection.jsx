import { useEffect, useState } from 'react';
import { Calendar, Camera, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getGalleryImages, resolveAssetUrl } from '../services/api';

const FILTER_KEYS = ['all', 'Live', 'Studio', 'Backstage'];

function GallerySection() {
  const { t } = useLanguage();
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    let active = true;
    async function fetchGallery() {
      try {
        setLoading(true);
        const data = await getGalleryImages();
        if (active) { setImages(data); setHasError(false); }
      } catch (err) {
        if (active) setHasError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchGallery();
    return () => { active = false; };
  }, []);

  const filteredImages =
    activeCategory === 'all' ? images : images.filter((img) => img.category === activeCategory);

  const isLightboxOpen = lightboxIndex !== null && lightboxIndex >= 0 && lightboxIndex < filteredImages.length;

  useEffect(() => {
    if (!isLightboxOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setLightboxIndex(null);
      else if (event.key === 'ArrowRight') setLightboxIndex((prev) => (prev + 1) % filteredImages.length);
      else if (event.key === 'ArrowLeft') setLightboxIndex((prev) => (prev - 1 + filteredImages.length) % filteredImages.length);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [filteredImages.length, isLightboxOpen]);

  const currentImage = isLightboxOpen ? filteredImages[lightboxIndex] : null;

  return (
    <section id="galeria" className="section section-alt">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">{t('gallery.eyebrow')}</span>
          <h2 className="section-title">{t('gallery.title')}</h2>
          <p className="section-description">{t('gallery.description')}</p>
        </div>

        <div className="merch-filter-bar">
          {FILTER_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className={`filter-pill-btn ${activeCategory === key ? 'active' : ''}`}
              onClick={() => { setActiveCategory(key); setLightboxIndex(null); }}
            >
              {t(`gallery.filters.${key}`)}
            </button>
          ))}
        </div>

        {loading && <div className="state-box">{t('gallery.loading')}</div>}
        {hasError && <div className="state-box state-error">{t('gallery.error')}</div>}
        {!loading && !hasError && filteredImages.length === 0 && (
          <div className="state-box">{t('gallery.empty')}</div>
        )}

        {!loading && !hasError && filteredImages.length > 0 && (
          <div className="gallery-grid">
            {filteredImages.map((img, index) => (
              <article
                key={img.id}
                className="gallery-card"
                onClick={() => setLightboxIndex(index)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLightboxIndex(index); }
                }}
              >
                <div className="gallery-image-wrap">
                  <img src={resolveAssetUrl(img.image_url)} alt={img.caption || img.category} className="gallery-image" loading="lazy" />
                  <span className="gallery-cat-badge"><Camera size={12} /><span>{img.category}</span></span>
                  <div className="gallery-hover-overlay">
                    <div className="gallery-zoom-icon"><Maximize2 size={18} /></div>
                    <div className="gallery-overlay-text">
                      {img.caption && <p className="gallery-caption">{img.caption}</p>}
                      {img.event_date && (
                        <span className="gallery-date"><Calendar size={12} /><span>{img.event_date}</span></span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {currentImage && (
        <div className="lightbox-backdrop" role="dialog" aria-modal="true" onClick={() => setLightboxIndex(null)}>
          <div className="lightbox-topbar" onClick={(e) => e.stopPropagation()}>
            <span className="lightbox-counter">
              {lightboxIndex + 1} / {filteredImages.length} • {currentImage.category}
            </span>
            <button type="button" className="vault-close-btn" onClick={() => setLightboxIndex(null)} aria-label={t('gallery.close')}>
              <X size={20} />
            </button>
          </div>

          {filteredImages.length > 1 && (
            <button
              type="button"
              className="lightbox-nav-btn lightbox-prev"
              aria-label={t('gallery.prev')}
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) => (prev - 1 + filteredImages.length) % filteredImages.length);
              }}
            >
              <ChevronLeft size={28} />
            </button>
          )}

          <figure className="lightbox-stage" onClick={(e) => e.stopPropagation()}>
            <img src={resolveAssetUrl(currentImage.image_url)} alt={currentImage.caption || currentImage.category} className="lightbox-img" />
            {(currentImage.caption || currentImage.event_date) && (
              <figcaption className="lightbox-caption">
                <strong>{currentImage.caption || currentImage.category}</strong>
                {currentImage.event_date && <span className="muted-text">{currentImage.event_date}</span>}
              </figcaption>
            )}
          </figure>

          {filteredImages.length > 1 && (
            <button
              type="button"
              className="lightbox-nav-btn lightbox-next"
              aria-label={t('gallery.next')}
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) => (prev + 1) % filteredImages.length);
              }}
            >
              <ChevronRight size={28} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default GallerySection;