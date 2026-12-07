import { FormEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useI18n } from '../i18n';
import { useFetch } from './hooks';
import Logo from './Logo';
import { Category } from '../api/types';

export default function Layout() {
  const { t, lang, setLang, loc } = useI18n();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const { data: cats } = useFetch<Category[]>('/categories');
  const location = useLocation();

  // Активная вкладка: только на /catalog; ключ — slug категории из ?category= (или 'all')
  const activeKey = location.pathname === '/catalog' ? new URLSearchParams(location.search).get('category') || 'all' : null;
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [bar, setBar] = useState({ left: 0, width: 0, visible: false });

  // Одна чёрная полоска плавно переезжает под выбранную вкладку
  const moveBar = () => {
    const el = activeKey ? linkRefs.current[activeKey] : null;
    const navEl = navRef.current;
    if (!el || !navEl) return setBar((b) => ({ ...b, visible: false }));
    const a = el.getBoundingClientRect(), n = navEl.getBoundingClientRect();
    setBar({ left: a.left - n.left, width: a.width, visible: true });
  };
  useLayoutEffect(moveBar, [activeKey, cats, lang]);
  useEffect(() => {
    window.addEventListener('resize', moveBar);
    document.fonts?.ready.then(moveBar);
    return () => window.removeEventListener('resize', moveBar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, cats, lang]);

  const search = (e: FormEvent) => { e.preventDefault(); nav(`/catalog?q=${encodeURIComponent(q.trim())}`); setOpen(false); };
  const close = () => setOpen(false);

  return (
    <>
      <div className="promo">{t('promo.text')}</div>
      <header className="header">
        <div className="container header-in">
          <button className="burger" onClick={() => setOpen(!open)} aria-label={t('nav.menu')}>☰</button>
          <Link to="/" className="logo" onClick={close} aria-label="Raggio di Sole"><Logo /></Link>
          <nav ref={navRef} className={`main-nav ${open ? 'open' : ''}`}>
            <Link to="/catalog" ref={(el) => { linkRefs.current.all = el; }} className={activeKey === 'all' ? 'active' : ''} onClick={close}>{t('nav.catalog')}</Link>
            {cats?.map((c) => <Link key={c.id} to={`/catalog?category=${c.slug}`} ref={(el) => { linkRefs.current[c.slug] = el; }} className={activeKey === c.slug ? 'active' : ''} onClick={close}>{loc(c, 'name')}</Link>)}
            <span className="nav-indicator" style={{ left: bar.left, width: bar.width, opacity: bar.visible ? 1 : 0 }} />
            <form className="search mobile-search" onSubmit={search}>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('nav.search')} />
            </form>
          </nav>
          <form className="search desktop-search" onSubmit={search}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('nav.search')} aria-label={t('nav.search')} />
          </form>
          <div className="header-actions">
            <div className="lang">
              <button className={lang === 'ru' ? 'active' : ''} onClick={() => setLang('ru')}>RU</button>
              <button className={lang === 'kk' ? 'active' : ''} onClick={() => setLang('kk')}>KZ</button>
            </div>
            <Link to="/favorites" title={t('nav.favorites')} className="icon-link">♡</Link>
            <Link to="/cart" title={t('nav.cart')} className="icon-link"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>{count > 0 && <span className="cart-badge">{count}</span>}</Link>
            {user ? (
              <div className="user-menu">
                <Link to="/account" className="icon-link user-name">{user.name.split(' ')[0]}</Link>
                {user.role === 'admin' && <Link to="/admin" className="link-sm">{t('nav.admin')}</Link>}
                <button className="link-sm" onClick={() => { logout(); nav('/'); }}>{t('nav.logout')}</button>
              </div>
            ) : (
              <Link to="/login" className="btn btn-dark btn-sm">{t('nav.login')}</Link>
            )}
          </div>
        </div>
      </header>
      <main className="container main"><Outlet /></main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <div className="logo"><Logo /></div>
            <p>{t('footer.text')}</p>
          </div>
          <div>
            <h4>{t('footer.shop')}</h4>
            <Link to="/catalog">{t('nav.catalog')}</Link>
            {cats?.map((c) => <Link key={c.id} to={`/catalog?category=${c.slug}`}>{loc(c, 'name')}</Link>)}
          </div>
          <div>
            <h4>{t('footer.account')}</h4>
            <Link to={user ? '/account' : '/login'}>{user ? t('nav.account') : t('nav.login')}</Link>
            <Link to="/cart">{t('nav.cart')}</Link>
            <Link to="/favorites">{t('nav.favorites')}</Link>
          </div>
        </div>
        <div className="container footer-bottom">© 2026 · {t('footer.rights')}</div>
      </footer>
    </>
  );
}
