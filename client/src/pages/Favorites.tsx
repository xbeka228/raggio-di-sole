import { Link } from 'react-router-dom';
import { Page, Product } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useFetch } from '../components/hooks';
import ProductCard from '../components/ProductCard';
import { ErrorBox, Loader } from '../components/ui';
import { useI18n } from '../i18n';

// Публичная страница: избранное доступно и гостю (localStorage), и пользователю (БД)
export default function Favorites() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { ids } = useFavorites();
  const list = [...ids].sort((a, b) => a - b).join(',');
  const { data, loading, error } = useFetch<Page<Product>>(`/products?ids=${list}&limit=60`, [list]);
  return (
    <>
      <h1>{t('acc.favorites')}</h1>
      {!user && <p className="muted small">{t('fav.hint')} <Link to="/login" state={{ from: '/favorites' }} className="underline">{t('auth.login')}</Link></p>}
      {loading ? <Loader /> : error ? <ErrorBox error={error} /> : !data!.items.length ? <p className="empty">{t('acc.noFav')}</p> : (
        <div className="grid">{data!.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </>
  );
}
