import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import {
  createProduct,
  deleteProduct,
  getProducts,
  resolveAssetUrl,
  updateProduct
} from '../services/api';

const EMPTY_PRODUCT_FORM = {
  name: '',
  category: 'tshirt',
  price: '10900',
  description: '',
  image_url: '',
  buy_url: '',
  availability: 'available',
  is_active: true
};

const CATEGORY_LABELS = {
  tshirt: 'Póló',
  hoodie: 'Pulóver',
  music: 'Zene / CD',
  accessory: 'Kiegészítő'
};

const AVAILABILITY_LABELS = {
  available: 'Elérhető',
  limited: 'Limitált',
  sold_out: 'Elfogyott'
};

function formatPrice(amount) {
  return `${Number(amount || 0).toLocaleString('hu-HU')} Ft`;
}

function AdminMerchTab({ onNotice, onUnauthorized, onProductsChange }) {
  const imageInputRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT_FORM);
  const [imageMode, setImageMode] = useState('file');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getProducts(true);
      setProducts(data);
      if (onProductsChange) {
        onProductsChange(data);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült betölteni a merch termékeket.');
    } finally {
      setLoading(false);
    }
  }, [onNotice, onProductsChange, onUnauthorized]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const clearImageFile = () => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview('');
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_PRODUCT_FORM);
    setImageMode('file');
    clearImageFile();
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      onNotice('error', 'A termékkép túl nagy (maximum 5 MB).');
      clearImageFile();
      return;
    }

    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    clearImageFile();

    const isExternal = /^https?:\/\//i.test(product.image_url || '');
    setImageMode(isExternal ? 'url' : 'file');

    setForm({
      name: product.name || '',
      category: product.category || 'tshirt',
      price: String(product.price || 0),
      description: product.description || '',
      image_url: isExternal ? product.image_url : '',
      buy_url: product.buy_url || '',
      availability: product.availability || 'available',
      is_active: Boolean(product.is_active)
    });

    setImagePreview(resolveAssetUrl(product.image_url));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!editingId && imageMode === 'file' && !imageFile) {
      onNotice('error', 'Válassz ki egy termékképet a gépedről.');
      return;
    }

    if (imageMode === 'url' && !form.image_url.trim()) {
      onNotice('error', 'Add meg a termékkép URL címét.');
      return;
    }

    if (!form.buy_url.trim()) {
      onNotice('error', 'Add meg a külső vásárlási linket.');
      return;
    }

    const formData = new FormData();
    formData.append('name', form.name.trim());
    formData.append('category', form.category);
    formData.append('price', String(form.price));
    formData.append('description', form.description.trim());
    formData.append('buy_url', form.buy_url.trim());
    formData.append('availability', form.availability);
    formData.append('is_active', String(form.is_active));

    if (imageMode === 'file' && imageFile) {
      formData.append('image', imageFile);
    } else if (imageMode === 'url' && form.image_url.trim()) {
      formData.append('image_url', form.image_url.trim());
    }

    try {
      setSaving(true);
      if (editingId) {
        const updated = await updateProduct(editingId, formData);
        const nextList = products.map((item) =>
          item.id === editingId ? updated : item
        );
        setProducts(nextList);
        if (onProductsChange) onProductsChange(nextList);
        onNotice('success', `"${updated.name}" sikeresen módosítva.`);
        resetForm();
      } else {
        const created = await createProduct(formData);
        const nextList = [created, ...products];
        setProducts(nextList);
        if (onProductsChange) onProductsChange(nextList);
        onNotice('success', `"${created.name}" hozzáadva a főoldali merch szekcióhoz.`);
        resetForm();
      }
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice(
        'error',
        err.response?.data?.message || 'Hiba történt a merch termék mentése közben.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a merch terméket?\n${product.name} (${formatPrice(product.price)})`
    );
    if (!confirmed) return;

    try {
      await deleteProduct(product.id);
      const nextList = products.filter((item) => item.id !== product.id);
      setProducts(nextList);
      if (onProductsChange) onProductsChange(nextList);
      if (editingId === product.id) {
        resetForm();
      }
      onNotice('success', 'Merch termék sikeresen törölve.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült törölni a terméket.');
    }
  };

  const activePreview =
    imageMode === 'url' ? form.image_url.trim() : imagePreview;

  return (
    <section className="admin-concerts-layout">
      <div className="admin-panel-card">
        <div className="admin-panel-header">
          <h2>{editingId ? 'Merch szerkesztése' : 'Új merch feltöltése'}</h2>
          {editingId && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={resetForm}
            >
              <X size={15} />
              <span>Mégse</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="merch-name">Termék neve *</label>
            <input
              id="merch-name"
              name="name"
              type="text"
              required
              placeholder="Pl. Hollow Frequencies Oversized Póló"
              value={form.name}
              onChange={handleChange}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="merch-category">Kategória *</label>
              <select
                id="merch-category"
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                <option value="tshirt">Póló</option>
                <option value="hoodie">Pulóver</option>
                <option value="music">Zene / CD / Vinyl</option>
                <option value="accessory">Kiegészítő</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="merch-price">Ár (Ft) *</label>
              <input
                id="merch-price"
                name="price"
                type="number"
                min="100"
                required
                value={form.price}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="merch-buy-url">Külső vásárlási link *</label>
            <input
              id="merch-buy-url"
              name="buy_url"
              type="url"
              required
              placeholder="https://partnerwebshop.hu/termek/..."
              value={form.buy_url}
              onChange={handleChange}
            />
            <span className="field-hint">
              A vendégek a „Megvásárlás” gombra kattintva közvetlenül erre az oldalra jutnak.
            </span>
          </div>

          <div className="form-group">
            <label htmlFor="merch-availability">Elérhetőség</label>
            <select
              id="merch-availability"
              name="availability"
              value={form.availability}
              onChange={handleChange}
            >
              <option value="available">Elérhető</option>
              <option value="limited">Limitált kiadás</option>
              <option value="sold_out">Elfogyott (gomb letiltva)</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="merch-desc">Rövid leírás (opcionális)</label>
            <textarea
              id="merch-desc"
              name="description"
              rows="3"
              placeholder="Anyagvastagság, szabás, elérhető méretek leírása..."
              value={form.description}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Termékkép *</label>
            <div className="cover-mode-toggle">
              <button
                type="button"
                className={`cover-mode-btn ${imageMode === 'file' ? 'active' : ''}`}
                onClick={() => setImageMode('file')}
              >
                <Upload size={15} />
                <span>Fájl feltöltése</span>
              </button>
              <button
                type="button"
                className={`cover-mode-btn ${imageMode === 'url' ? 'active' : ''}`}
                onClick={() => {
                  setImageMode('url');
                  clearImageFile();
                }}
              >
                <Link2 size={15} />
                <span>Külső URL</span>
              </button>
            </div>
          </div>

          {imageMode === 'file' ? (
            <div className="form-group">
              <label htmlFor="merch-image-file" className="file-upload-zone">
                <Upload size={20} className="accent-text" />
                <span className="file-upload-title">
                  {imageFile
                    ? imageFile.name
                    : editingId
                    ? 'Új kép feltöltése (opcionális, a régi marad)'
                    : 'Kattints termékkép kiválasztásához'}
                </span>
                <span className="field-hint">JPG, PNG, WEBP vagy GIF • Maximum 5 MB</span>
              </label>
              <input
                ref={imageInputRef}
                id="merch-image-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="file-input-hidden"
                onChange={handleFileChange}
              />
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="merch-image-url">Termékkép URL *</label>
              <input
                id="merch-image-url"
                name="image_url"
                type="url"
                required
                placeholder="https://..."
                value={form.image_url}
                onChange={handleChange}
              />
            </div>
          )}

          {activePreview && (
            <div className="release-preview-box">
              <img
                src={activePreview}
                alt="Termékkép előnézet"
                className="release-preview-img"
              />
              <span className="muted-text">Termékkép előnézet</span>
            </div>
          )}

          <label className="checkbox-toggle-row">
            <input
              type="checkbox"
              name="is_active"
              checked={form.is_active}
              onChange={handleChange}
            />
            <span>Megjelenítés a publikus főoldalon</span>
          </label>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={saving}
          >
            <Plus size={17} />
            <span>
              {saving
                ? 'Mentés...'
                : editingId
                ? 'Módosítások mentése'
                : 'Merch közzététele'}
            </span>
          </button>
        </form>
      </div>

      <div className="admin-panel-card">
        <div className="admin-panel-header">
          <h2>
            <ShoppingBag size={18} className="accent-text inline-icon" /> Hirdetett Merch
            Termékek ({products.length})
          </h2>
        </div>

        {loading ? (
          <div className="state-box">Merch termékek betöltése...</div>
        ) : products.length === 0 ? (
          <div className="state-box">Még nincs feltöltött merch termék.</div>
        ) : (
          <div className="admin-list">
            {products.map((product) => (
              <article key={product.id} className="admin-release-item">
                <div className="admin-release-left">
                  <img
                    src={resolveAssetUrl(product.image_url)}
                    alt={product.name}
                    className="admin-release-thumb"
                  />
                  <div className="admin-release-info">
                    <div className="admin-concert-top">
                      <span className="release-type">
                        {CATEGORY_LABELS[product.category] || product.category}
                      </span>
                      <span className="admin-concert-date">
                        {formatPrice(product.price)}
                      </span>
                      <span
                        className={`merch-admin-badge badge-${
                          product.availability || 'available'
                        }`}
                      >
                        {AVAILABILITY_LABELS[product.availability] || 'Elérhető'}
                      </span>
                      {!Boolean(product.is_active) && (
                        <span className="category-badge">Rejtett</span>
                      )}
                    </div>

                    <h3 className="admin-concert-title">{product.name}</h3>

                    {product.buy_url && (
                      <a
                        href={product.buy_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="admin-ticket-link inline-link"
                      >
                        <ExternalLink size={12} />
                        <span>{product.buy_url}</span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="admin-item-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => startEdit(product)}
                  >
                    <Pencil size={14} />
                    <span>Szerkesztés</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(product)}
                  >
                    <Trash2 size={14} />
                    <span>Törlés</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminMerchTab;