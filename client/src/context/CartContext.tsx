import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { CartLine } from '../api/types';
import { useAuth } from './AuthContext';

interface CartCtx {
  lines: CartLine[];
  count: number;
  total: number;
  add: (variantId: number, quantity?: number) => Promise<void>;
  setQty: (variantId: number, quantity: number) => Promise<void>;
  remove: (variantId: number) => Promise<void>;
  reload: () => Promise<void>;
}
const Ctx = createContext<CartCtx>(null as unknown as CartCtx);
export const useCart = () => useContext(Ctx);

interface Stored { variantId: number; quantity: number }
const KEY = 'guestCart';
const readGuest = (): Stored[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const writeGuest = (items: Stored[]) => localStorage.setItem(KEY, JSON.stringify(items));
const resolve = (items: Stored[]) => (items.length ? api<CartLine[]>('/cart/resolve', { method: 'POST', body: { items } }) : Promise.resolve([]));

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]);

  const reload = useCallback(async () => {
    if (user) {
      // при входе объединяем гостевую корзину с серверной
      const guest = readGuest();
      if (guest.length) {
        setLines(await api<CartLine[]>('/cart/merge', { method: 'POST', body: { items: guest } }));
        localStorage.removeItem(KEY);
      } else setLines(await api<CartLine[]>('/cart'));
    } else {
      const lines = await resolve(readGuest());
      writeGuest(lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })));
      setLines(lines);
    }
  }, [user]);

  useEffect(() => { if (!loading) reload().catch(() => setLines([])); }, [reload, loading]);

  const guestUpdate = async (items: Stored[]) => {
    const resolved = await resolve(items);
    if (resolved.some((l) => l.quantity > l.stock)) throw new Error('stock');
    writeGuest(items);
    setLines(resolved);
  };

  const add = async (variantId: number, quantity = 1) => {
    if (user) return setLines(await api<CartLine[]>('/cart/items', { method: 'POST', body: { variantId, quantity } }));
    const items = readGuest();
    const ex = items.find((i) => i.variantId === variantId);
    if (ex) ex.quantity += quantity; else items.push({ variantId, quantity });
    await guestUpdate(items);
  };
  const setQty = async (variantId: number, quantity: number) => {
    if (user) return setLines(await api<CartLine[]>(`/cart/items/${variantId}`, { method: 'PATCH', body: { quantity } }));
    await guestUpdate(readGuest().map((i) => (i.variantId === variantId ? { ...i, quantity } : i)));
  };
  const remove = async (variantId: number) => {
    if (user) return setLines(await api<CartLine[]>(`/cart/items/${variantId}`, { method: 'DELETE' }));
    await guestUpdate(readGuest().filter((i) => i.variantId !== variantId));
  };

  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const total = lines.reduce((s, l) => s + l.quantity * l.price, 0);
  return <Ctx.Provider value={{ lines, count, total, add, setQty, remove, reload }}>{children}</Ctx.Provider>;
}
