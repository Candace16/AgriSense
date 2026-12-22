import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { newField, ports, water } from './irrigation';

export default function FarmGame() {
  const {t} = useTranslation();
  const [field,setField] = useState(newField);
  const {wet,won} = water(field.tiles,field.turns);
  function rotate(index:number) {
    if (won) return;
    setField(previous=>({...previous,moves:previous.moves+1,
      turns:previous.turns.map((v,i)=>i===index?v+1:v)}));
  }
  return <main className={'irrigation '+(won?'harvest':'')}>
    <div className="ir-sky" aria-hidden="true"/><div className="ir-flies" aria-hidden="true">{Array.from({length:16},(_,i)=><i key={i} style={{left:(i*31%100)+'%',top:(i*17%95)+'%',animationDelay:-i*.43+'s'}}/>)}</div>
    <div className="ir-layout"><header className="ir-story"><h1>{t('field.game')}</h1><p>{t('field.rules')}</p>
      <dl><div><dt>{t('field.moves')}</dt><dd>{field.moves}</dd></div><div><dt>{t('field.water')}</dt><dd>{wet.size} / {field.tiles.filter(Boolean).length}</dd></div></dl>
      <p className="ir-win" role="status">{won?t('field.won'):''}</p>
      <button className="ir-next" onClick={()=>setField(newField())}>{t('field.new')} ↻</button>
    </header>
    <section className="ir-stage" aria-label={t('field.game')}><div className="ir-board">
      {field.tiles.map((tile,i)=>{
        if (!tile) return <div className="ir-plot planted" aria-hidden="true" key={i}><i/><i/><i/></div>;
        const mask=ports(tile,field.turns[i]);
        const directions=['↑','→','↓','←'].filter((_,d)=>mask&(1<<d)).join(' ');
        return <button key={i} className={'ir-plot pipe '+(wet.has(i)?'wet ':'')+(i===0?'spring':i===15?'outlet':'')}
          disabled={won} aria-label={t('field.turn')+' '+(Math.floor(i/4)+1)+', '+(i%4+1)+' '+directions} onClick={()=>rotate(i)}>
          <span className="ir-fitting" style={{transform:'rotate('+field.turns[i]*90+'deg)'}}>
            {[0,1,2,3].map(d=>tile&(1<<d)?<i key={d} style={{transform:'rotate('+d*90+'deg)'}}/>:null)}
            <b/></span>
          {i===0 && <small aria-hidden="true">➜</small>}{i===15 && <small aria-hidden="true">🌾</small>}
        </button>;
      })}
    </div></section></div>
  </main>;
}
