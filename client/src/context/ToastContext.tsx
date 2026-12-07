import { createContext, ReactNode, useCallback, useContext, useState } from 'react';

interface Toast { id: number; text: string; type: 'ok' | 'error' }
const Ctx = createContext<(text: string, type?: 'ok' | 'error') => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const show = useCallback((text: string, type: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, text, type }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="toasts" role="status">{list.map((t) => <div key={t.id} className={`toast ${t.type}`}>{t.text}</div>)}</div>
    </Ctx.Provider>
  );
}
