import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { RECENT_DASHBOARD_SCANS } from '../../mocks/dashboardData';

export function RecentScansFeed() {
  const { i18n } = useTranslation();
  const hi = i18n.language === 'hi';
  return <section className="cd-board-panel"><div className="cd-panel-head"><h2>{hi ? 'हाल के स्कैन' : 'Recent Scans'}</h2><Link to="/history">{hi ? 'इतिहास देखें' : 'View history'} →</Link></div>
    {RECENT_DASHBOARD_SCANS.map(scan => <details key={scan.id} className="cd-ledger-row">
      <summary><img src={scan.thumbnailSvg} alt="" width="26" height="26"/><span>{hi ? scan.cropHi : scan.cropEn}</span><b>{hi ? scan.diseaseHi : scan.diseaseEn.split(' (')[0]}</b></summary>
      <p>{Math.round(scan.confidence * 100)}% · {scan.village}, {scan.district} · {scan.timestamp}<br/>{scan.confirmedBy || (hi ? 'समीक्षा लंबित' : 'Review pending')}</p>
    </details>)}
  </section>;
}
