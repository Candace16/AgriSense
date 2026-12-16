import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { WarningAlertIcon, WheatIcon } from '../common/Icons';
import type { DashboardAlert } from '../../mocks/dashboardData';

export function OutbreakAlertCard({ alert }: { alert: DashboardAlert }) {
  const { i18n } = useTranslation();
  const hi = i18n.language === 'hi';
  return <section className="cd-board-panel cd-alert">
    <h2><WarningAlertIcon size={22}/>{hi ? 'प्रकोप चेतावनी' : 'Outbreak Alert'}</h2>
    <strong>{hi ? alert.diseaseHi : alert.diseaseEn}</strong>
    <p>{alert.zone}, {alert.district} · {hi ? alert.cropHi : alert.cropEn}</p>
    <p>{alert.detections} {hi ? 'मामले' : 'detections'} · {alert.radiusKm} km</p>
    <details><summary>{hi ? 'परामर्श' : 'Read advisory'}</summary><p>{hi ? alert.advisoryHi : alert.advisoryEn}</p></details>
    <Link to="/heatmap">{hi ? 'मानचित्र देखें' : 'View heatmap'} →</Link><WheatIcon size={90} className="cd-alert-sprig" strokeWidth={0.8}/>
  </section>;
}
