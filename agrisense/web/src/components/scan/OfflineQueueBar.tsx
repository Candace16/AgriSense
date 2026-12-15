import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LanternOfflineIcon } from '../common/Icons';

export function OfflineQueueBar({ demo }: { demo: boolean }) {
  const { t } = useTranslation();
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const update = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (isOnline) return null;
  return (
    <aside role="status" className="flex items-center gap-2 bg-soil text-paper px-4 py-2.5">
      <LanternOfflineIcon size={18} />
      {t(demo ? 'scan.demoOffline' : 'scan.offlineNotice')}
    </aside>
  );
}
