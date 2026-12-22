import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

type Point = {lat:number; lon:number};
type FieldState = {point?:Point; busy:boolean; error:boolean; locate:()=>Promise<boolean>; clear:()=>void};
const Field = createContext<FieldState | null>(null);
export function useField() {
  const state = useContext(Field);
  if (!state) throw new Error('Missing field location provider');
  return state;
}

export function FieldSession({children}:{children:ReactNode}) {
  const {t} = useTranslation();
  const [point,setPoint] = useState<Point>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const [entered,setEntered] = useState(false);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  function clear() {
    generation.current++;
    setPoint(undefined); setBusy(false); setError(false);
  }
  async function locate() {
    const version = ++generation.current;
    setBusy(true); setError(false);
    try {
      const fix = await new Promise<GeolocationPosition>((resolve,reject) =>
        navigator.geolocation.getCurrentPosition(resolve,reject,{timeout:12000, maximumAge:0, enableHighAccuracy:true}));
      if (version !== generation.current) return false;
      setPoint({lat:fix.coords.latitude,lon:fix.coords.longitude});
      return true;
    } catch {
      if (version === generation.current) setError(true);
      return false;
    } finally { if (version === generation.current) setBusy(false); }
  }
  return <Field.Provider value={{point,busy,error,locate,clear}}>{entered ? children :
    <main className="cinema-access"><section className="cinema-card field-invite">
      <div className="field-orb" aria-hidden="true"><img src="/images/story-emblem.webp" alt=""/></div>
      <h1>{t('field.location')}</h1><p>{t('field.consent')}</p>
      <button type="button" className="cd-button primary" disabled={busy} onClick={async()=>{if(await locate()) setEntered(true);}}>{t(busy?'records.locating':'records.addLocation')}</button>
      <button type="button" className="cd-button" onClick={()=>{clear();setEntered(true);}}>{t('field.later')}</button>
      {error && <p role="alert">{t('records.locationError')}</p>}
    </section></main>}
  </Field.Provider>;
}

export function FieldControl() {
  const {point,busy,error,locate,clear} = useField();
  const {t} = useTranslation();
  return <details className="field-control"><summary aria-label={t('field.location')} title={t('field.location')}>
    <span aria-hidden="true">⌖</span><span>{t('field.location')}</span></summary>
    <div className="field-pop"><strong>{t('field.location')}</strong><p>{t('field.consent')}</p>
      {point && <output>{point.lat.toFixed(3)}°, {point.lon.toFixed(3)}°</output>}
      <button className="cd-button primary" disabled={busy} onClick={locate}>{t(busy?'records.locating':point?'account.refresh':'records.addLocation')}</button>
      {point && <button className="cd-button" onClick={clear}>{t('records.removeLocation')}</button>}
      {error && <p role="alert">{t('records.locationError')}</p>}
    </div></details>;
}
