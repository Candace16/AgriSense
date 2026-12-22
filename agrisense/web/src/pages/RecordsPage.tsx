import CropJourney from './CropJourney';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { accountRequest } from '../api/account';
import { useAccount } from '../components/common/AccountSession';
import { LeafLoading } from '../components/common/LeafMotion';

type SavedScan = { key: string; summary: string; guidance: string | null; symptoms: string | null; date: string; status: string | null; class_id: string | null;
  lat: number | null; lon: number | null; latency_ms: number | null };
type Records = { scans: SavedScan[]; model: { model_loaded: boolean; release_id: string | null; model_status: string };
  rounds: {round:number; strategy:string; nodes:number; date:string | null}[] };
const titles: Record<string,string> = {dashboard:'nav.dashboard',history:'nav.history',heatmap:'nav.heatmap',
  'model-health':'nav.modelHealth','fl-console':'nav.training'};

export default function RecordsPage({view}: {view:string}) {
  const {user} = useAccount();
  const {t,i18n} = useTranslation();
  const [records,setRecords] = useState<Records>();
  const [error,setError] = useState(false);
  const [revision,setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    if (!user) return;
    setError(false);
    accountRequest<Records>('records',undefined,user.id).then(data => { if (active) setRecords(data); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  },[user,revision]);
  if (error) return <main className="cd-gate"><p role="alert">{t('account.errors.offline')}</p>
    <button className="cd-button" onClick={() => setRevision(revision + 1)}>{t('account.refresh')}</button></main>;
  if (!records) return <LeafLoading/>;
  const {scans, model, rounds} = records;
  const dated = (date:string) => new Date(date).toLocaleString(i18n.language);
  const healthy = scans.filter(s => s.class_id?.endsWith('___healthy'));
  const disease = scans.filter(s => s.class_id && !s.class_id.endsWith('___healthy'));
  const history = view === 'dashboard' ? scans.slice(0,5) : scans;
  const timings = scans.flatMap(s => s.latency_ms === null ? [] : [s.latency_ms]);
  const list = <>
      {history.length ? <ul className="cd-record-list">{history.map(s => <li key={s.key}>{s.guidance ? <details><summary>{s.summary}</summary>
        {s.guidance !== s.summary && <p>{s.guidance}</p>}
        {s.symptoms && <p><strong>{t('scan.typicalSymptoms')}</strong><br/>{s.symptoms}</p>}</details> : <strong>{s.summary}</strong>}
        <time dateTime={s.date}>{dated(s.date)}</time></li>)}</ul> : <p>{t('records.empty')}</p>}
      {view === 'dashboard' && scans.length > 5 && <Link to="/history">{t('nav.history')} →</Link>}
    </>;
  if (view === 'dashboard') return <CropJourney total={scans.length} healthy={healthy.length} disease={disease.length}>{list}</CropJourney>;
  return <main className={"cd-notebook field-view field-"+view}><h1 className="cd-page-title">{t(titles[view])}</h1>
    {view === 'history' && list}
    {view === 'model-health' && <dl className="cd-record-list"><div><dt>{t('records.status')}</dt>
      <dd>{model.model_loaded ? t('records.ready') : model.model_status}</dd></div>
      {model.release_id && <div><dt>{t('records.release')}</dt><dd>{model.release_id}</dd></div>}
      <div><dt>{t('records.latency')}</dt><dd>{timings.length ? Math.round(timings.reduce((sum,n)=>sum+n,0)/timings.length)+' ms' : t('records.empty')}</dd></div></dl>}
    {view === 'fl-console' && (rounds.length ? <ul className="cd-record-list">{rounds.map(r => <li key={r.round}>
      <strong>{t('records.round')} {r.round} · {r.strategy}</strong><span>{t('records.nodes')}: {r.nodes}</span>
      {r.date && <time>{dated(r.date)}</time>}</li>)}</ul> : <p>{t('records.noRounds')}</p>)}
  </main>;
}
