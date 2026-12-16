import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CameraShutterIcon, LeafIcon, LockPrivacyIcon, ShieldSafeIcon, WheatIcon } from '../common/Icons';

const features = [
  ['detection', '/scan', ShieldSafeIcon], ['health', '/dashboard', LeafIcon],
  ['friendly', '/simple', WheatIcon], ['privacy', '/about', LockPrivacyIcon],
] as const;

export function HeroSection() {
  const { t } = useTranslation();
  return <>
    <section className="cd-hero">
      <div className="cd-hero-photo"><img src="/images/crop-leaf.webp" fetchPriority="high" alt={t('home.leafAlt')} />
        <div className="cd-reticle" aria-hidden="true"><i/><i/><i/><i/></div>
        <div className="cd-specimen-card"><div className="cd-example-head"><span className="cd-leaf-medallion"><LeafIcon size={21}/></span><div><small>{t('scan.demoExample')}</small><strong>{t('home.example')}</strong></div></div>
          <div className="cd-example-score"><span>{t('scan.confidence')}</span><b>92%</b></div>
        </div>
      </div>
      <div className="cd-hero-inner"><div className="cd-intro">
        <p className="cd-kicker"><LeafIcon size={15}/>{t('home.eyebrow')}</p>
        <h1>{t('home.title1')}<br/>{t('home.title2')}</h1>
        <p className="cd-hero-description">{t('home.description')}</p>
        <div className="cd-actions"><Link to="/scan" className="cd-button primary"><CameraShutterIcon size={18}/>{t('home.scan')}</Link><a className="cd-button" href="#approach">{t('home.learn')}</a></div>
      </div></div>
    </section>
    <div id="features" className="cd-features">{features.map(([id,url,Icon]) => <Link key={id} to={url}><span className="cd-feature-icon"><Icon size={24}/></span><span><strong>{t('home.'+id)}</strong><small>{t('home.'+id+'Note')}</small></span></Link>)}</div>
    <section id="approach" className="cd-approach"><img loading="lazy" src="/images/field-farmer.webp" alt={t('home.farmAlt')}/><div><h2>{t('home.approach')}</h2><p>{t('home.approachText')}</p><Link to="/about">{t('home.approachLink')} <span aria-hidden="true">→</span></Link></div><WheatIcon className="cd-approach-sprig" size={120} strokeWidth={0.75}/></section>
  </>;
}
