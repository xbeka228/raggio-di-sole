import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { Product } from '../api/types';
import { useAuth } from './AuthContext';

interface FavCtx { ids: Set<number>; toggle: (productId: number) => Promise<void> }
const Ctx = createContext<FavCtx>(null as unknown as FavCtx);
export const useFavorites = () => useContext(Ctx);

const KEY = 'guestFavorites';
const readGuest = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

// Гость хранит избранное в localStorage; после входа оно переносится в аккаунт.
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [ids, setIds] = useState<Set<number>>(new Set(readGuest()));

  useEffect(() => {
    if (loading) return;
    if (!user) return setIds(new Set(readGuest()));
    (async () => {
      const guest = readGuest();
      await Promise.all(guest.map((id) => api(`/favorites/${id}`, { method: 'PUT' }).catch(() => {})));
      localStorage.removeItem(KEY);
      const list = await api<Product[]>('/favorites');
      setIds(new Set(list.map((p) => p.id)));
    })().catch(() => {});
  }, [user, loading]);

  const toggle = async (id: number) => {
    const has = ids.has(id);
    if (user) await api(`/favorites/${id}`, { method: has ? 'DELETE' : 'PUT' });
    const next = new Set(ids);
    has ? next.delete(id) : next.add(id);
    if (!user) localStorage.setItem(KEY, JSON.stringify([...next]));
    setIds(next);
  };
  return <Ctx.Provider value={{ ids, toggle }}>{children}</Ctx.Provider>;
}
