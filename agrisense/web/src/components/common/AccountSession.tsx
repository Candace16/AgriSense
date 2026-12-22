import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { newEntryId, accountRequest, AccountError, type User } from '../../api/account';

type State = { user: User | null; status: 'loading' | 'ready' | 'offline' };
const Session = createContext<(State & {
  change: (user: User | null) => void; refresh: () => Promise<void>;
}) | null>(null);

export function AccountSession({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ user: null, status: 'loading' });
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++generation.current;
    try {
      const user = await accountRequest<User>('me');
      if (current === generation.current) setState({ user, status:'ready' });
    } catch (e) {
      if (current !== generation.current) return;
      if (e instanceof AccountError && e.status === 401) {
        setState({ user: null, status: 'ready' });
      } else {
        setState(previous => ({ user: previous.user, status: 'offline' }));
      }
    }
  }, []);
  useEffect(() => {
    void refresh();
    function storage(e: StorageEvent) { if (e.key === 'cropdet-session-change') void refresh(); }
    window.addEventListener('storage', storage);
    window.addEventListener('focus', refresh);
    window.addEventListener('cropdet-session-change', refresh);
    return () => {
      generation.current++;
      window.removeEventListener('storage', storage);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('cropdet-session-change', refresh);
    };
  }, [refresh]);
  function change(user: User | null) {
    generation.current++;
    setState({ user, status:'ready' });
    localStorage.setItem('cropdet-session-change', newEntryId());
  }
  return <Session.Provider value={{...state, change, refresh}}>{children}</Session.Provider>;
}
export function useAccount() {
  const value = useContext(Session);
  if (!value) throw new Error('Account session provider is missing.');
  return value;
}
