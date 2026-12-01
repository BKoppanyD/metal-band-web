import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Menu, Shield, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#top" className="brand-logo" onClick={closeMenu}>
          ASHEN <span className="accent-text">VEIL</span>
        </a>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <a href="#koncertek" onClick={closeMenu}>{t('nav.concerts')}</a>
          <a href="#zene" onClick={closeMenu}>{t('nav.discography')}</a>
          <a href="#merch" onClick={closeMenu}>{t('nav.merch')}</a>
          <a href="#galeria" onClick={closeMenu}>{t('nav.gallery')}</a>
          <a href="#szavazas" onClick={closeMenu}>{t('nav.poll')}</a>
          <a href="#rolunk" onClick={closeMenu}>{t('nav.about')}</a>
          <a href="#kapcsolat" onClick={closeMenu}>{t('nav.booking')}</a>
          <Link to="/epk" onClick={closeMenu}>{t('nav.epk')}</Link>

          <div className="lang-switcher" role="group" aria-label="Language switcher">
            <Globe size={14} className="lang-icon" />
            <button
              type="button"
              className={`lang-btn ${lang === 'hu' ? 'active' : ''}`}
              onClick={() => setLang('hu')}
            >
              HU
            </button>
            <button
              type="button"
              className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>

          <Link to="/admin/login" className="nav-admin-link" onClick={closeMenu}>
            <Shield size={15} />
            <span>{t('nav.admin')}</span>
          </Link>
        </nav>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label={t('nav.openMenu')}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </header>
  );
}

export default Navbar;