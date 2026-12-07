import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Product } from '../api/types';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useToast } from '../context/ToastContext';
import { useErrorText, useFetch } from '../components/hooks';
import { ErrorBox, Loader } from '../components/ui';
import Reviews from '../components/Reviews';
import { Stars } from '../components/Stars';
import { useI18n } from '../i18n';
import { colorHex } from '../i18n/dict';

export default function ProductPage() {
  const { id } = useParams();
  const { t, loc, money, color: colorLabel, size: sizeLabel } = useI18n();
  const [rev, setRev] = useState(0);
  const { data: p, loading, error } = useFetch<Product>(`/products/${id}`, [rev]);
  const { add } = useCart();
  const { ids, toggle } = useFavorites();
  const toast = useToast();
  const errText = useErrorText();

  const [img, setImg] = useState(0);
  const [color, setColor] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);

  useEffect(() => { setImg(0); setSize(null); setColor(null); }, [id]);
  useEffect(() => {
    // по умолчанию выбираем первый цвет, в котором есть остаток
    if (p && !color) setColor((p.variants.find((v) => v.stock > 0) ?? p.variants[0])?.color ?? null);
  }, [p, color]);

  if (loading) return <Loader />;
  if (error?.status === 404) return <p className="empty">{t('prod.notFound')}</p>;
  if (error || !p) return <ErrorBox error={error} />;

  const colors = [...new Set(p.variants.map((v) => v.color))];
  const sizes = [...new Set(p.variants.map((v) => v.size))];
  const variantOf = (s: string, c: string) => p.variants.find((v) => v.size === s && v.color === c);
  const variant = size && color ? variantOf(size, color) : undefined;
  const fav = ids.has(p.id);

  const addToCart = async () => {
    if (!variant) return toast(t('prod.chooseVariant'), 'error');
    try { await add(variant.id, 1); toast(t('prod.addedToCart')); } catch (e) { toast(errText(e), 'error'); }
  };
  const onFav = async () => {
    try { await toggle(p.id); } catch (e) { toast(errText(e), 'error'); }
  };

  return (
    <>
    <div className="product">
      <div className="gallery">
        <div className="gallery-main"><img src={p.images[img]} alt={loc(p, 'name')} /></div>
        <div className="thumbs">
          {p.images.map((src, i) => <button key={i} className={i === img ? 'active' : ''} onClick={() => setImg(i)}><img src={src} alt="" /></button>)}
        </div>
      </div>
      <div className="product-info">
        <div className="card-brand">{p.brand} · {loc(p.category, 'name')}</div>
        <h1>{loc(p, 'name')}</h1>
        {p.reviewsCount > 0 && <div className="rating-line"><Stars value={p.rating} size={16} /> <span>{p.rating}</span> <a href="#reviews" className="muted">({p.reviewsCount})</a></div>}
        <div className="price big">
          <span className="price-now">{money(p.price)}</span>
          {p.oldPrice && <><span className="price-old">{money(p.oldPrice)}</span><span className="tag tag-sale inline">−{p.discountPercent}%</span></>}
        </div>
        <p className="desc">{loc(p, 'description')}</p>

        <h4>{t('prod.color')}: <span className="muted">{color && colorLabel(color)}</span></h4>
        <div className="chips">
          {colors.map((c) => (
            <button key={c} className={`chip ${color === c ? 'active' : ''}`} onClick={() => { setColor(c); setSize(null); }}>
              <i className="dot" style={{ background: colorHex[c] ?? '#ccc' }} />{colorLabel(c)}
            </button>
          ))}
        </div>

        <h4>{t('prod.size')}</h4>
        <div className="chips">
          {sizes.map((s) => {
            const v = color ? variantOf(s, color) : undefined;
            const out = !v || v.stock < 1;
            return <button key={s} disabled={out} className={`chip ${size === s ? 'active' : ''}`} title={out ? t('prod.unavailable') : ''} onClick={() => setSize(s)}>{sizeLabel(s)}</button>;
          })}
        </div>

        <p className={`stock ${variant ? (variant.stock > 0 ? 'ok' : 'no') : ''}`}>
          {variant ? `${t('prod.inStock')}: ${variant.stock} ${t('prod.pcs')}` : p.inStock ? t('prod.chooseVariant') : t('prod.outOfStock')}
        </p>

        <div className="actions">
          <button className="btn btn-dark btn-lg" onClick={addToCart} disabled={!p.inStock}>{t('prod.addToCart')}</button>
          <button className={`btn btn-outline btn-lg ${fav ? 'on' : ''}`} onClick={onFav}>{fav ? '♥' : '♡'} {fav ? t('prod.inFav') : t('prod.addFav')}</button>
        </div>
      </div>
    </div>
    <div id="reviews"><Reviews productId={p.id} onChange={() => setRev((n) => n + 1)} /></div>
    </>
  );
}
