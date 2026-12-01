import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

function Footer() {
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <span className="brand-logo footer-logo">
            ASHEN <span className="accent-text">VEIL</span>
          </span>
          <p className="footer-copy">
            © {currentYear} ASHEN VEIL. {t('footer.rights')}
          </p>
        </div>

        <div className="footer-links">
          <a href="#koncertek">{t('nav.concerts')}</a>
          <a href="#zene">{t('nav.discography')}</a>
          <a href="#merch">{t('nav.merch')}</a>
          <a href="#galeria">{t('nav.gallery')}</a>
          <a href="#szavazas">{t('nav.poll')}</a>
          <a href="#rolunk">{t('footer.about')}</a>
          <a href="#kapcsolat">{t('nav.booking')}</a>
          <Link to="/epk">{t('footer.epk')}</Link>
          <Link to="/admin/login" className="footer-admin">{t('footer.admin')}</Link>
        </div>
      </div>
    </footer>
  );
}

export default Footer;