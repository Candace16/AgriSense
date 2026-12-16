import { useTranslation } from 'react-i18next';

export function Sprout({ turning = false }: { turning?: boolean }) {
  return <svg className={'cd-sprout' + (turning ? ' turning' : '')} viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path className="stem" d="M30 57C32 43 33 31 42 16" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
    <g className="blade left"><path d="M32 44C15 44 8 34 7 20c16 0 28 7 25 24Z" fill="#83A76B"/><path d="M16 27l15 16" stroke="#41663E" strokeWidth="1.6"/></g>
    <g className="blade right"><path d="M34 33C30 16 41 6 57 6c0 15-8 27-23 27Z" fill="#44815A"/><path d="m35 31 15-17" stroke="#ACCB8B" strokeWidth="1.6"/></g>
  </svg>;
}

export function LeafLoading({ label }: { label?: string }) {
  const { t } = useTranslation();
  return <div className="cd-leaf-loading" role="status"><Sprout turning/><span>{label || t('account.loading')}</span></div>;
}

export function RouteBloom() {
  return <div className="cd-route-bloom" aria-hidden="true"><span/><Sprout/></div>;
}
