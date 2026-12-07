import { Link } from 'react-router-dom';
import { Category, Page, Product } from '../api/types';
import { useFetch } from '../components/hooks';
import ProductCard from '../components/ProductCard';
import { ErrorBox, Loader } from '../components/ui';
import { useI18n } from '../i18n';

function Section({ title, query }: { title: string; query: string }) {
  const { t } = useI18n();
  const { data, loading, error } = useFetch<Page<Product>>(`/products?${query}`);
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        <Link to={`/catalog?${query.replace(/&?limit=\d+/, '')}`} className="link-more">{t('home.all')} →</Link>
      </div>
      {loading ? <Loader /> : error ? <ErrorBox error={error} /> : <div className="grid">{data!.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
    </section>
  );
}

export default function Home() {
  const { t, loc } = useI18n();
  const { data: cats } = useFetch<Category[]>('/categories');
  return (
    <>
      <section className="hero" style={{ backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,.72), rgba(0,0,0,.15) 70%), url(/images/hero.jpg)' }}>
        <div className="container hero-in">
          <h1>{t('home.bannerTitle')}</h1>
          <p>{t('home.bannerText')}</p>
          <div className="hero-actions">
            <Link to="/catalog?category=men" className="btn btn-light">{cats ? loc(cats.find((c) => c.slug === 'men'), 'name') : ''} →</Link>
            <Link to="/catalog?category=women" className="btn btn-light">{cats ? loc(cats.find((c) => c.slug === 'women'), 'name') : ''} →</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>{t('home.categories')}</h2>
        <div className="cat-grid">
          {cats?.map((c) => (
            <Link key={c.id} to={`/catalog?category=${c.slug}`} className="cat-tile" style={{ backgroundImage: `url(/images/cat-${c.slug}.jpg)` }}>
              <span>{loc(c, 'name')} →</span>
            </Link>
          ))}
        </div>
      </section>

      <Section title={t('home.new')} query="sort=new&limit=4" />
      <Section title={t('home.sale')} query="discount=1&sort=popular&limit=4" />
    </>
  );
}
