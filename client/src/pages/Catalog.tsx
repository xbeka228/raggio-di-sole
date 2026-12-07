import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Category, FilterMeta, Page, Product } from '../api/types';
import { useFetch } from '../components/hooks';
import ProductCard from '../components/ProductCard';
import { ErrorBox, Loader, Pagination } from '../components/ui';
import { useI18n } from '../i18n';
import { colorHex } from '../i18n/dict';

const csv = (v: string | null) => (v ? v.split(',') : []);

export default function Catalog() {
  const { t, loc, color, size: sizeLabel } = useI18n();
  const [sp, setSp] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const { data: cats } = useFetch<Category[]>('/categories');
  const { data: meta } = useFetch<FilterMeta>('/products/meta');
  const { data, loading, error } = useFetch<Page<Product>>(`/products?${sp.toString()}&limit=9`);

  const [min, setMin] = useState(sp.get('minPrice') ?? '');
  const [max, setMax] = useState(sp.get('maxPrice') ?? '');
  useEffect(() => { setMin(sp.get('minPrice') ?? ''); setMax(sp.get('maxPrice') ?? ''); }, [sp]);

  const update = (changes: Record<string, string | null>, keepPage = false) => {
    const n = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(changes)) v ? n.set(k, v) : n.delete(k);
    if (!keepPage) n.delete('page');
    setSp(n);
  };
  const toggleMulti = (key: string, value: string) => {
    const cur = csv(sp.get(key));
    update({ [key]: (cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value]).join(',') || null });
  };
  const applyPrice = () => update({ minPrice: min || null, maxPrice: max || null });
  const q = sp.get('q');

  const chips = (key: string, values: string[] | undefined, label: (v: string) => string) => (
    <div className="chips">
      {values?.map((v) => (
        <button key={v} className={`chip ${csv(sp.get(key)).includes(v) ? 'active' : ''}`} onClick={() => toggleMulti(key, v)}>
          {key === 'color' && <i className="dot" style={{ background: colorHex[v] ?? '#ccc' }} />}{label(v)}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <h1>{q ? `${t('cat.searchResult')}: «${q}»` : t('cat.title')}</h1>
      <div className="catalog">
        <button className="btn btn-outline filters-toggle" onClick={() => setShowFilters(!showFilters)}>{t('cat.filters')} {showFilters ? '▲' : '▼'}</button>
        <aside className={`filters ${showFilters ? 'open' : ''}`}>
          <div className="filter-block">
            <h4>{t('cat.category')}</h4>
            <div className="chips">
              <button className={`chip ${!sp.get('category') ? 'active' : ''}`} onClick={() => update({ category: null })}>{t('cat.allCategories')}</button>
              {cats?.map((c) => <button key={c.id} className={`chip ${sp.get('category') === c.slug ? 'active' : ''}`} onClick={() => update({ category: c.slug })}>{loc(c, 'name')}</button>)}
            </div>
          </div>
          <div className="filter-block"><h4>{t('cat.size')}</h4>{chips('size', meta?.sizes, sizeLabel)}</div>
          <div className="filter-block"><h4>{t('cat.color')}</h4>{chips('color', meta?.colors, color)}</div>
          <div className="filter-block"><h4>{t('cat.brand')}</h4>{chips('brand', meta?.brands, (b) => b)}</div>
          <div className="filter-block">
            <h4>{t('cat.price')}</h4>
            <div className="price-inputs">
              <input type="number" min={0} placeholder={`${t('cat.from')} ${meta?.minPrice ?? ''}`} value={min} onChange={(e) => setMin(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyPrice()} />
              <input type="number" min={0} placeholder={`${t('cat.to')} ${meta?.maxPrice ?? ''}`} value={max} onChange={(e) => setMax(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyPrice()} />
            </div>
            <button className="btn btn-dark btn-sm" onClick={applyPrice}>{t('cat.apply')}</button>
          </div>
          <label className="check"><input type="checkbox" checked={sp.get('discount') === '1'} onChange={(e) => update({ discount: e.target.checked ? '1' : null })} /> {t('cat.onlySale')}</label>
          <button className="btn btn-outline btn-sm" onClick={() => setSp(new URLSearchParams())}>{t('cat.reset')}</button>
        </aside>

        <section className="catalog-main">
          <div className="toolbar">
            <span>{t('cat.found')}: <b>{data?.total ?? '…'}</b></span>
            <label>{t('cat.sort')}:{' '}
              <select value={sp.get('sort') ?? 'new'} onChange={(e) => update({ sort: e.target.value })}>
                <option value="new">{t('cat.sortNew')}</option>
                <option value="popular">{t('cat.sortPopular')}</option>
                <option value="price_asc">{t('cat.sortPriceAsc')}</option>
                <option value="price_desc">{t('cat.sortPriceDesc')}</option>
              </select>
            </label>
          </div>
          {loading ? <Loader /> : error ? <ErrorBox error={error} /> : data!.items.length === 0 ? <p className="empty">{t('cat.empty')}</p> : (
            <div className="grid grid-3">{data!.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          )}
          {data && <Pagination page={data.page} pages={data.pages} onChange={(p) => { update({ page: String(p) }, true); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
        </section>
      </div>
    </>
  );
}
