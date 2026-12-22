import { useCallback, useEffect, useMemo, useState } from 'react';
import {useTranslation} from 'react-i18next';
import {Link} from 'react-router-dom';
import {useAccount} from '../components/common/AccountSession';
import {useField} from '../components/common/FieldSession';
import {AtlasMap} from './AtlasMap';
import {DAY, mergeNews, recentScans, regionAt, spatialIndex, weeks, type News, type Observation, type Scan, type Shapes} from './atlasData';
import {useAtlasFeed} from './useAtlasFeed';
import '../styles/atlas.css';

const minute=60000;
const national='IN';

export default function RegionalAtlas() {
  const {t,i18n}=useTranslation();
  const {point}=useField(), {user}=useAccount();
  const shapes=useAtlasFeed<Shapes>('/api/v1/regional/boundaries',24*60*minute);
  const reports=useAtlasFeed<{reports:Observation[];checked:string}>('/api/v1/regional/reports',minute);
  const personal=useAtlasFeed<{scans:Scan[]}>(user?'/api/v1/account/records':null,minute,user?.id);
  const country=useAtlasFeed<News>('/api/v1/regional/news',minute);
  const index=useMemo(()=>shapes.data?spatialIndex(shapes.data):[],[shapes.data]);
  const home=useMemo(()=>point?regionAt(index,point.lat,point.lon):undefined,[index,point]);
  const [choice,setChoice]=useState<string>();
  useEffect(()=>setChoice(undefined),[point]);
  const selected=choice??home??national;
  const select=useCallback((code:string)=>setChoice(code),[]);
  const regional=useAtlasFeed<News>(selected!==national?'/api/v1/regional/news?region='+encodeURIComponent(selected):null,minute);
  const feed=selected===national?country:regional;
  const allRegions=useMemo(()=>[...(shapes.data?.features??[])].sort((a,b)=>a.properties.name.localeCompare(b.properties.name)),[shapes.data]);
  const name=allRegions.find(f=>f.properties.code===selected)?.properties.name??t('atlas.india');
  const now=Date.now();
  const observations=useMemo(()=>{
    const own=recentScans(personal.data?.scans??[],personal.at??Date.now());
    return [...reports.data?.reports??[],...own].map(r=>({...r,region:regionAt(index,r.lat,r.lon)}));
  },[reports.data,personal.data,personal.at,index]);
  const counts=useMemo(()=>{
    const totals=new Map<string,number>();
    for(const r of observations)if(r.region)totals.set(r.region,(totals.get(r.region)??0)+r.count);
    return totals;
  },[observations]);
  const localRecords=useMemo(()=>observations.filter(r=>r.region && (selected===national || r.region===selected)),[observations,selected]);
  const articles=useMemo(()=>mergeNews(country.data?.articles??[],regional.data?.articles??[],selected),
    [country.data,regional.data,selected]);
  const coverage=useMemo(()=>new Set([...country.data?.articles??[],...regional.data?.articles??[]].flatMap(a=>a.mentions)),[country.data,regional.data]);
  const trend=weeks(articles.map(a=>({date:a.published,count:1})),now), scanTrend=weeks(localRecords,now);
  const peak=Math.max(1,...trend,...scanTrend);
  const count=localRecords.reduce((n,r)=>n+r.count,0);
  const rows=[...localRecords].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
  const dates=new Intl.DateTimeFormat(i18n.language,{month:'short',day:'numeric',timeZone:'UTC'});
  const date=(value:string)=>dates.format(new Date(value));
  const reportsReady=Boolean(personal.data&&reports.data);
  const reportError=personal.error||reports.error;
  const feedError=feed.error||feed.data?.state==='unavailable'||feed.data?.state==='stale';
  const newsReady=feed.data?.checked!=null;
  return <main className="regional-atlas">
    <header className="atlas-header"><div><h1>{t('nav.heatmap')}</h1><p>{t('atlas.subtitle')}</p></div>
      <label>{t('atlas.region')}<select value={selected} onChange={e=>select(e.target.value)}>
        <option value={national}>{t('atlas.india')}</option>{allRegions.map(r=><option key={r.properties.code} value={r.properties.code}>{r.properties.name}</option>)}
      </select></label></header>
    <div className="atlas-layout">
      <section className="atlas-left">
        {shapes.data?<AtlasMap shapes={shapes.data} selected={selected} onSelect={select} point={point} observations={observations} counts={counts} coverage={coverage}/>:
          <div className="atlas-map-wait" role="status">{shapes.error?<button onClick={shapes.retry}>{t('atlas.retry')}</button>:t('atlas.loading')}</div>}
        <div className="atlas-legend"><strong>{t('atlas.recorded')}</strong>
          {[['#c0d3bd','0'],['#f8cc78','1–4'],['#ef9253','5–14'],['#ce533a','15+']].map(([color,label])=><span key={label}><i style={{background:color}}/>{label}</span>)}
          <span className="atlas-news-key">{t('atlas.mention')}</span></div>
        <section className="atlas-ledger"><h2>{t('atlas.reports')}</h2>
          {reportError && <p role="status">{t('atlas.reportsError')} <button onClick={()=>{reports.retry();personal.retry()}}>{t('account.refresh')}</button></p>}
          {rows.length?<ul>{rows.map((r,i)=><li key={i}><time>{date(r.date)}</time><div><strong>{r.disease}</strong><small>{r.crop} · {t(r.personal?'atlas.own':'atlas.regional')}</small></div><b>×{r.count}</b></li>)}</ul>:
          !reportError && <p>{t(reportsReady?'atlas.emptyReports':'atlas.loading')}</p>}
          <Link to="/scan">{t('nav.scan')} ↗</Link></section>
      </section>
      <aside className="atlas-panel" aria-label={name} key={selected}>
        <header><h2>{name}</h2><p>{t('atlas.window')}</p></header>
        <dl className="atlas-totals"><div><dt>{t('atlas.recorded')}</dt><dd>{reportsReady?count:'—'}</dd></div>
          <div><dt>{t('atlas.headlines')}</dt><dd>{newsReady||articles.length?articles.length:'—'}</dd></div></dl>
        <section className="atlas-trends"><h3>{t('atlas.trends')}</h3>
          <div className="atlas-bars">{trend.map((n,i)=><div key={i}>
            <div className="atlas-pair">
              <span className="obs" data-count={reportsReady?scanTrend[i]:"—"} style={{height:Math.max(2,64*scanTrend[i]/peak)}}>{reportsReady?scanTrend[i]:'—'}</span>
              <span className="press" data-count={newsReady||n?n:"—"} style={{height:Math.max(2,64*n/peak)}}>{newsReady||n?n:'—'}</span>
            </div><time>{dates.format(new Date((Math.floor(now/DAY)-27+i*7)*DAY))}</time>
          </div>)}</div>
          <p className="atlas-series"><i/>{t('atlas.recorded')} <i/>{t('atlas.headlines')}</p>
        </section>
        <section className="atlas-press"><h3>{t('atlas.news')}</h3>
          {feedError && <p role="status">{t(newsReady?'atlas.stale':'atlas.newsError')} <button onClick={feed.retry}>{t('account.refresh')}</button></p>}
          {!articles.length && !feedError && <p>{t(newsReady?'atlas.emptyNews':'atlas.loading')}</p>}
          {articles.length>0 && <ul>{articles.map(a=><li key={a.url+a.title}><small>{a.source} · <time dateTime={a.published}>{date(a.published)}</time></small>
            <a href={a.url} target="_blank" rel="noopener noreferrer">{a.title} ↗</a></li>)}</ul>}
          {feed.data?.checked && <small>{t('atlas.checked')} {new Date(feed.data.checked).toLocaleString(i18n.language)}</small>}
        </section>
      </aside>
    </div>
  </main>;
}
