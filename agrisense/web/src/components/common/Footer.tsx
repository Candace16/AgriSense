import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Brand } from './Navbar';
export function Footer() {
  const { t } = useTranslation();
  return <footer className="cd-footer"><Brand /><nav><Link to="/dashboard">{t('nav.dashboard')}</Link><Link to="/simple">{t('nav.simpleMode')}</Link><Link to="/about">{t('nav.about')}</Link></nav></footer>;
}
