import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useErrorText } from '../components/hooks';
import { useI18n } from '../i18n';

export default function CartPage() {
  const { t, money, loc, color, size } = useI18n();
  const { lines, total, count, setQty, remove } = useCart();
  const { user } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const errText = useErrorText();

  const run = (fn: () => Promise<void>) => fn().catch((e) => toast(errText(e), 'error'));

  if (!lines.length)
    return <div className="empty-page"><h1>{t('cart.title')}</h1><p className="empty">{t('cart.empty')}</p><Link to="/catalog" className="btn btn-dark">{t('cart.toCatalog')}</Link></div>;

  return (
    <>
      <h1>{t('cart.title')}</h1>
      <div className="cart">
        <div className="cart-lines">
          {lines.map((l) => (
            <div key={l.variantId} className="cart-line">
              <Link to={`/product/${l.productId}`}><img src={l.image} alt="" /></Link>
              <div className="cart-line-info">
                <Link to={`/product/${l.productId}`} className="card-name">{loc(l, 'name')}</Link>
                <div className="muted">{size(l.size)} · {color(l.color)}</div>
                <div className="price-now">{money(l.price)}</div>
              </div>
              <div className="qty">
                <button disabled={l.quantity <= 1} onClick={() => run(() => setQty(l.variantId, l.quantity - 1))}>−</button>
                <span>{l.quantity}</span>
                <button disabled={l.quantity >= l.stock} onClick={() => run(() => setQty(l.variantId, l.quantity + 1))}>+</button>
              </div>
              <div className="line-total">{money(l.price * l.quantity)}</div>
              <button className="remove" onClick={() => run(() => remove(l.variantId))} aria-label={t('cart.remove')} title={t('cart.remove')}>✕</button>
            </div>
          ))}
        </div>
        <aside className="summary">
          <div className="row"><span>{t('cart.items')}</span><b>{count}</b></div>
          <div className="row total"><span>{t('cart.total')}</span><b>{money(total)}</b></div>
          {!user && <p className="muted small">{t('cart.guestHint')}</p>}
          <button className="btn btn-dark btn-lg block" onClick={() => nav(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}>{t('cart.checkout')}</button>
        </aside>
      </div>
    </>
  );
}
