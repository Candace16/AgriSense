import { useTranslation } from 'react-i18next';
import { PILOT_NODES } from '../../mocks/dashboardData';
import { TerraceHillIcon } from '../common/Icons';

export function NodeClusterStatus() {
  const { i18n } = useTranslation();
  const hi = i18n.language === 'hi';
  const status = { training: hi ? 'प्रशिक्षण' : 'Training', idle: hi ? 'उपलब्ध' : 'Idle', syncing: hi ? 'सिंक जारी' : 'Syncing' };
  return <section className="cd-board-panel"><h2>{hi ? 'भागीदार नोड' : 'Participating Nodes'}</h2>
    {PILOT_NODES.map(node => <details key={node.id} className="cd-ledger-row">
      <summary><TerraceHillIcon size={18}/><span>{node.name}</span><small>{status[node.status]}</small></summary>
      <p>{node.village} · {node.altitude} · {node.crops.join(', ')}<br/>{node.localSamples} {hi ? 'स्थानीय नमूने' : 'local samples'} · {node.lastRoundContribution}</p>
    </details>)}
  </section>;
}
