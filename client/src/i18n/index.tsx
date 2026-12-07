import { createContext, ReactNode, useCallback, useContext, useState } from 'react';
import { colorsKk, dict, Lang } from './dict';

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  money: (n: number) => string;
  /** Локализованное поле: loc(product, 'name') -> name / nameKk */
  loc: (obj: any, field: string) => string;
  color: (c: string) => string;
  size: (s: string) => string;
  date: (iso: string) => string;
}

const Ctx = createContext<I18n>(null as unknown as I18n);
export const useI18n = () => useContext(Ctx);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('lang') === 'kk' ? 'kk' : 'ru'));
  const setLang = (l: Lang) => { localStorage.setItem('lang', l); document.documentElement.lang = l === 'kk' ? 'kk' : 'ru'; setLangState(l); };

  const t = useCallback((key: string) => dict[lang][key] ?? dict.ru[key] ?? key, [lang]);
  const money = (n: number) => `${new Intl.NumberFormat('ru-RU').format(n)} ₸`;
  const loc = (obj: any, field: string) => (lang === 'kk' && obj?.[field + 'Kk'] ? obj[field + 'Kk'] : obj?.[field] ?? '');
  const color = (c: string) => (lang === 'kk' ? colorsKk[c] ?? c : c);
  const size = (s: string) => (s === 'ONE' ? t('prod.oneSize') : s);
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === 'kk' ? 'kk-KZ' : 'ru-RU', { day: '2-digit', month: 'long', year: 'numeric' });

  return <Ctx.Provider value={{ lang, setLang, t, money, loc, color, size, date }}>{children}</Ctx.Provider>;
}
