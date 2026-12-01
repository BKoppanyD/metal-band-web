import { useEffect, useState } from 'react';
import { ExternalLink, ShoppingBag, Tag } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getProducts, resolveAssetUrl } from '../services/api';

const FILTER_KEYS = ['all', 'tshirt', 'hoodie', 'music', 'accessory'];
const formatPrice = (amount) => `${Number(amount || 0).toLocaleString('hu-HU')} Ft`;

function MerchSection() {
  const { t } = useLanguage();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      try {
        setLoading(true);
        const data = await getProducts(false);
        if (active) { setProducts(data); setHasError(false); }
      } catch (err) {
        if (active) setHasError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProducts();
    return () => { active = false; };
  }, []);

  const filteredProducts =
    activeCategory === 'all' ? products : products.filter((item) => item.category === activeCategory);

  return (
    <section id="merch" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">{t('merch.eyebrow')}</span>
          <h2 className="section-title">{t('merch.title')}</h2>
          <p className="section-description">{t('merch.description')}</p>
        </div>

        <div className="merch-filter-bar">
          {FILTER_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className={`filter-pill-btn ${activeCategory === key ? 'active' : ''}`}
              onClick={() => setActiveCategory(key)}
            >
              {t(`merch.filters.${key}`)}
            </button>
          ))}
        </div>

        {loading && <div className="state-box">{t('merch.loading')}</div>}
        {hasError && <div className="state-box state-error">{t('merch.error')}</div>}
        {!loading && !hasError && filteredProducts.length === 0 && (
          <div className="state-box">{t('merch.empty')}</div>
        )}

        {!loading && !hasError && filteredProducts.length > 0 && (
          <div className="merch-grid">
            {filteredProducts.map((product) => {
              const isSoldOut = product.availability === 'sold_out';
              const isLimited = product.availability === 'limited';

              return (
                <article key={product.id} className={`merch-card ${isSoldOut ? 'merch-card-soldout' : ''}`}>
                  <div className="merch-image-wrap">
                    <img src={resolveAssetUrl(product.image_url)} alt={product.name} className="merch-image" loading="lazy" />
                    <span className="merch-category-tag">
                      <Tag size={12} />
                      <span>{t(`merch.badges.${product.category}`) || product.category}</span>
                    </span>
                    {isSoldOut && <span className="merch-status-ribbon ribbon-soldout">{t('merch.ribbonSoldOut')}</span>}
                    {isLimited && <span className="merch-status-ribbon ribbon-limited">{t('merch.ribbonLimited')}</span>}
                  </div>

                  <div className="merch-body">
                    <div className="merch-title-row">
                      <h3 className="merch-title">{product.name}</h3>
                      <span className="merch-price">{formatPrice(product.price)}</span>
                    </div>

                    {product.description && <p className="merch-description">{product.description}</p>}

                    <div className="merch-footer-row">
                      <span className={`merch-availability-text ${isSoldOut ? 'avail-soldout' : isLimited ? 'avail-limited' : 'avail-ok'}`}>
                        {isSoldOut ? t('merch.availSoldOut') : isLimited ? t('merch.availLimited') : t('merch.availOk')}
                      </span>

                      {isSoldOut || !product.buy_url ? (
                        <button type="button" className="btn btn-outline btn-sm" disabled>
                          <ShoppingBag size={15} />
                          <span>{t('merch.soldOutBtn')}</span>
                        </button>
                      ) : (
                        <a href={product.buy_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                          <ShoppingBag size={15} />
                          <span>{t('merch.buyBtn')}</span>
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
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

export default MerchSection;