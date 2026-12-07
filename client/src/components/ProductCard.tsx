import { Link } from 'react-router-dom';
import { Product } from '../api/types';
import { useFavorites } from '../context/FavoritesContext';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n';
import { useErrorText } from './hooks';
import { Stars } from './Stars';

export default function ProductCard({ p }: { p: Product }) {
  const { loc, money, t } = useI18n();
  const { ids, toggle } = useFavorites();
  const toast = useToast();
  const errText = useErrorText();
  const fav = ids.has(p.id);

  const onFav = async (e: React.MouseEvent) => {
    e.preventDefault();
    try { await toggle(p.id); } catch (err) { toast(errText(err), 'error'); }
  };

  return (
    <Link to={`/product/${p.id}`} className="card">
      <div className="card-img">
        <img src={p.images[0]} alt={loc(p, 'name')} loading="lazy" />
        {p.discountPercent > 0 && <span className="tag tag-sale">−{p.discountPercent}%</span>}
        {!p.inStock && <span className="tag tag-out">{t('prod.outOfStock')}</span>}
        <button className={`fav-btn ${fav ? 'on' : ''}`} onClick={onFav} aria-label={t('prod.addFav')}>{fav ? '♥' : '♡'}</button>
      </div>
      <div className="card-body">
        <div className="card-brand">{p.brand}</div>
        <div className="card-name">{loc(p, 'name')}</div>
        {p.reviewsCount > 0 && <div className="card-rating"><Stars value={p.rating} size={12} /> <span className="muted small">({p.reviewsCount})</span></div>}
        <div className="price">
          <span className="price-now">{money(p.price)}</span>
          {p.oldPrice && <span className="price-old">{money(p.oldPrice)}</span>}
        </div>
      </div>
    </Link>
  );
}
