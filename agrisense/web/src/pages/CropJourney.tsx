import { useRef, type ReactNode, type CSSProperties } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import '../styles/crop-journey.css';

const leaves = [
  {height:18, length:43, tilt:-27}, {height:26, length:45, tilt:-14},
  {height:40, length:50, tilt:-32}, {height:55, length:42, tilt:-36},
  {height:67, length:35, tilt:-42}, {height:77, length:28, tilt:-48},
];

function Crop() {
  return <div className="cj-growth">
    <div className="cj-seed"/>
    <div className="cj-plant">
      <div className="cj-stalk"/>
      {leaves.map(({height,length,tilt},i)=><div key={height} className={'cj-node '+(i%2?'cj-left':'')}
        style={{bottom:height+'%',width:length+'%'}}>
        <div className="cj-blade" style={{'--tilt':tilt+'deg',animationDelay:(1.15+i*.37)+'s'} as CSSProperties}/>
      </div>)}
      <div className="cj-ear">{Array.from({length:10},(_,i)=><i key={i} style={{bottom:(i*8)+'%'}}/>)}</div>
    </div>
    <div className="cj-scanner"><i/></div>
  </div>;
}

export default function CropJourney({total,healthy,disease,children}:{total:number;healthy:number;disease:number;children:ReactNode}) {
  const {t} = useTranslation();
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const {scrollYProgress} = useScroll({target:ref,offset:['start start','end start']});
  const drift = useTransform(scrollYProgress,[0,1],[0,-38]);
  return <main ref={ref} className="crop-journey">
    <div className="cj-world" aria-hidden="true"><div className="cj-sticky">
      <motion.div className="cj-atmosphere" style={{y:reduced?0:drift}}>
        <div className="cj-sun"/><div className="cj-rays"/><div className="cj-ridge far"/><div className="cj-ridge near"/>
      </motion.div>
      <Crop/>
      <div className="cj-pollen">{Array.from({length:15},(_,i)=><i key={i} style={{left:(9+i*29%85)+'%',top:(13+i*17%76)+'%',animationDelay:(i*.16)+'s'}}/>)}</div>
    </div></div>
    <div className="cj-content">
      <header><h1>{t('nav.dashboard')}</h1><Link className="cj-action" to="/scan">{t('nav.scan')} <span aria-hidden="true">↗</span></Link></header>
      <dl className="cj-metrics">{[[t('records.total'),total],[t('records.healthy'),healthy],[t('records.disease'),disease]].map(([name,n])=>
        <div key={name}><dt>{name}</dt><dd>{n}</dd></div>)}</dl>
      <section className="cj-records"><h2>{t('records.recent')}</h2>{children}</section>
      <nav className="cj-links"><Link to="/heatmap">{t('nav.heatmap')} ↗</Link><Link to="/guide">{t('records.guide')} ↗</Link></nav>
      <p className="cj-message">{t('journeyMessage')}</p>
    </div>
  </main>;
}
