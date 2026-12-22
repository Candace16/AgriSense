import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CameraShutterIcon, LeafIcon, MagnifierIcon, NotebookIcon, RotateCcwIcon } from '../components/common/Icons';
import '../styles/field-story.css';

const chapters = [
  { id:'photo', Icon:LeafIcon },
  { id:'scan', Icon:CameraShutterIcon },
  { id:'result', Icon:MagnifierIcon },
  { id:'history', Icon:NotebookIcon },
] as const;

function Illustration({chapter}:{chapter:string}) {
  return <div className={'story-art art-'+chapter} aria-hidden="true">
    <div className="story-distance"/><div className="story-light"/>
    {chapter === 'history' ? <div className="story-journal"><div className="journal-leaf"/><div className="journal-page"><NotebookIcon size={32}/><i/><i/><i/><span><LeafIcon size={24}/></span></div></div> :
      <div className="story-specimen"><img src="/images/intro-leaf.webp" alt=""/>
        {chapter === 'scan' && <div className="story-reticle"><i/><i/><i/><i/><span/></div>}
        {chapter === 'result' && <div className="story-loupe"/>}
      </div>}
    <div className="story-motes">{Array.from({length:12},(_,i)=><b key={i} style={{left:(7+(i*29)%87)+'%',top:(12+(i*17)%75)+'%',animationDelay:(-i*.23)+'s'}}/>)}</div>
  </div>;
}

export function GuidePage() {
  const {t} = useTranslation();
  const [index,setIndex] = useState(0);
  const {id} = chapters[index];
  const last = index === chapters.length-1;
  return <main className="story-guide">
    <div className="story-frame">
      <header className="story-heading"><LeafIcon size={21}/><h1>{t('records.guide')}</h1><span>{index+1} / {chapters.length}</span></header>
      <div className={'story-scene scene-'+id}>
        <Illustration key={id} chapter={id}/>
        <section className="story-copy" aria-live="polite" aria-atomic="true">
          <div className="story-passage" key={id}><h2>{t('story.'+id)}</h2><p>{t('records.'+id+'Guide')}</p></div>
          <div className="story-actions">{last ? <>
            <Link className="story-next" to="/scan">{t('nav.scan')} <span aria-hidden="true">↗</span></Link>
            <button aria-label={t('story.replay')} title={t('story.replay')} onClick={()=>setIndex(0)}><RotateCcwIcon size={20}/></button>
          </> : <button className="story-next" onClick={()=>setIndex(index+1)}>{t('story.next')} <span aria-hidden="true">→</span></button>}</div>
        </section>
      </div>
      <nav className="story-timeline" aria-label={t('records.guide')}>{chapters.map(({id:step,Icon},i)=>
        <button key={step} type="button" aria-current={i===index?'step':undefined} onClick={()=>setIndex(i)}>
          <Icon size={20}/><span>{t('records.'+step+'Title')}</span></button>)}</nav>
    </div>
  </main>;
}
