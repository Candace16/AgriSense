import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const flight = 'M -130 85 C 55 -30 145 455 353 361 S 523 238 500 300';
const ease = [0.33, 0, 0.27, 1] as const;
const flightTime = 2.45;

export function CropDetIntro({ onFinish }: { onFinish: () => void }) {
  const reduced = useReducedMotion();
  const { i18n } = useTranslation();
  useEffect(() => {
    const timer = window.setTimeout(onFinish, reduced ? 0 : 5130);
    const skip = (event: KeyboardEvent) => { if (event.key === 'Escape') onFinish(); };
    window.addEventListener('keydown', skip);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', skip); };
  }, [onFinish, reduced]);
  return <div className="cinema-intro garden-intro">
    {!reduced && <svg className="botanical-stage" viewBox="0 0 1000 600" aria-hidden="true">
      <defs><filter id="trail-light" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="3"/></filter></defs>
      <motion.g initial={{opacity:0}} animate={{opacity:[0,.85,.9,0]}} transition={{duration:3,times:[0,.18,.65,1]}}>
        {[5,1.4].map(width => <motion.path key={width} d={flight} pathLength="1" fill="none" stroke="#ffffda" strokeWidth={width} strokeLinecap="round"
          filter={width===5 ? 'url(#trail-light)' : undefined} strokeDasharray=".22 1.4"
          initial={{strokeDashoffset:.22}} animate={{strokeDashoffset:-.78}} transition={{duration:flightTime,ease}}/>)}
      </motion.g>
      {[0,1,2,3,4].map(i => <motion.g key={i} initial={{opacity:0}} animate={{opacity:[0,.8,.65,0]}} transition={{delay:.8+i*.09,duration:2.65}}>
        <g><animateMotion dur="3.3s" begin={(.65+i*.11)+'s'} fill="freeze" rotate="auto"
          path={i%2 ? 'M 282 330 Q 479 466 668 280 T 525 190' : 'M 670 252 Q 420 112 325 283 T 601 357'}/>
          <image href="/images/story-leaf.webp" x={-9+i*2} y={-8+i*3} width={11+i*2} height={18+i*3}/>
          <circle cx={15+i} cy={10-i} r="1.8" fill="#fff9cd"/>
        </g></motion.g>)}
      <g><animateMotion path={flight} dur={flightTime+'s'} fill="freeze" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines=".33 0 .27 1"/>
        <motion.g initial={{rotate:-84,scale:.52,opacity:1}} animate={{rotate:[-84,-33,10,-5,0],scale:[.52,.81,1.05,1,.69],opacity:[1,1,1,1,0]}}
          transition={{duration:3.45,times:[0,.4,.71,.83,1],ease:'easeInOut'}}>
          <image href="/images/story-leaf.webp" x="-60" y="-91" width="120" height="182"/>
        </motion.g>
      </g>
      <g transform="translate(500 300)"><motion.g initial={{opacity:0,scale:.73,rotate:-11}} animate={{opacity:[0,1,1,0],scale:[.73,1,1.03,.96],rotate:[-11,0,6,14]}}
        transition={{delay:2.86,duration:1.8,times:[0,.37,.64,1],ease:'easeInOut'}}>
        <image href="/images/story-emblem.webp" x="-62" y="-62" width="124" height="124"/></motion.g>
        {Array.from({length:20},(_,i)=>{
          const angle=i*2.39996, x=Math.cos(angle), y=Math.sin(angle);
          return <motion.circle key={i} r={1.5+i%3} fill={['#fffbcd','#b2cf86','#69925d'][i%3]}
            initial={{x:x*25,y:y*24,opacity:0}} animate={{x:x*(70+i*2),y:y*(53+i)-23,opacity:[0,.85,0]}}
            transition={{delay:3.8+i*.014,duration:1,ease:'easeOut'}}/>;
        })}</g>
    </svg>}
    <button className="cinema-skip" onClick={onFinish}>{i18n.language === 'hi' ? 'आगे बढ़ें' : 'Skip intro'} →</button>
  </div>;
}
