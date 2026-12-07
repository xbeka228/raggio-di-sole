import { FormEvent, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/client';
import { Category, Order, Page, Product, Stats } from '../../api/types';
import { ErrorBox, Field, Loader, StatusBadge } from '../../components/ui';
import { useErrorText, useFetch } from '../../components/hooks';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../i18n';

export function AdminLayout() {
  const { t } = useI18n();
  return (
    <>
      <h1>{t('adm.title')}</h1>
      <div className="account">
        <nav className="side-nav">
          <NavLink to="/admin" end>{t('adm.stats')}</NavLink>
          <NavLink to="/admin/products">{t('adm.products')}</NavLink>
          <NavLink to="/admin/categories">{t('adm.categories')}</NavLink>
          <NavLink to="/admin/orders">{t('adm.orders')}</NavLink>
        </nav>
        <div className="admin-main"><Outlet /></div>
      </div>
    </>
  );
}

export function Dashboard() {
  const { t, money } = useI18n();
  const { data, loading, error } = useFetch<Stats>('/admin/stats');
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox error={error} />;
  return (
    <>
      <div className="stat-grid">
        <div className="stat"><span>{t('adm.ordersCount')}</span><b>{data.orders}</b></div>
        <div className="stat"><span>{t('adm.revenue')}</span><b>{money(data.revenue)}</b></div>
        <div className="stat"><span>{t('adm.productsCount')}</span><b>{data.products}</b></div>
        <div className="stat"><span>{t('adm.usersCount')}</span><b>{data.users}</b></div>
      </div>
      <h3>{t('adm.popular')}</h3>
      {data.popular.length === 0 ? <p className="empty">{t('adm.noData')}</p> : (
        <table className="table"><tbody>
          {data.popular.map((p, i) => <tr key={p.productId}><td>{i + 1}</td><td><Link to={`/product/${p.productId}`}>{p.name}</Link></td><td>{p.sold} {t('prod.pcs')} {t('adm.sold')}</td></tr>)}
        </tbody></table>
      )}
    </>
  );
}

export function ProductsAdmin() {
  const { t, money, loc } = useI18n();
  const { data, loading, error, setData } = useFetch<Page<Product>>('/admin/products');
  const toast = useToast();
  const errText = useErrorText();
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox error={error} />;

  const del = async (p: Product) => {
    if (!confirm(`${t('adm.confirmDelete')}\n${p.name}`)) return;
    try { await api(`/admin/products/${p.id}`, { method: 'DELETE' }); setData({ ...data, items: data.items.filter((x) => x.id !== p.id) }); }
    catch (e) { toast(errText(e), 'error'); }
  };
  return (
    <>
      <div className="section-head"><h3>{t('adm.products')} ({data.total})</h3><Link to="/admin/products/new" className="btn btn-dark btn-sm">+ {t('adm.add')}</Link></div>
      <div className="table-wrap"><table className="table">
        <thead><tr><th></th><th>{t('adm.name')}</th><th>{t('adm.category')}</th><th>{t('adm.price')}</th><th>{t('adm.totalStock')}</th><th></th></tr></thead>
        <tbody>{data.items.map((p) => (
          <tr key={p.id}>
            <td><img className="thumb" src={p.images[0]} alt="" /></td>
            <td>{loc(p, 'name')}<div className="muted small">{p.brand}</div></td>
            <td>{loc(p.category, 'name')}</td>
            <td>{money(p.price)}{p.discountPercent > 0 && <span className="muted small"> (−{p.discountPercent}%)</span>}</td>
            <td>{p.variants.reduce((s, v) => s + v.stock, 0)}</td>
            <td className="row-actions"><Link to={`/admin/products/${p.id}`} className="btn btn-outline btn-sm">{t('adm.edit')}</Link><button className="btn btn-danger btn-sm" onClick={() => del(p)}>{t('adm.delete')}</button></td>
          </tr>
        ))}</tbody>
      </table></div>
    </>
  );
}

interface FormState {
  name: string; nameKk: string; description: string; descriptionKk: string; price: string; discountPercent: string;
  brand: string; categoryId: string; images: string; variants: { size: string; color: string; stock: string }[];
}
const empty: FormState = { name: '', nameKk: '', description: '', descriptionKk: '', price: '', discountPercent: '0', brand: '', categoryId: '', images: '', variants: [{ size: 'M', color: 'Чёрный', stock: '10' }] };

export function ProductForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const { t, loc } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const errText = useErrorText();
  const { data: cats } = useFetch<Category[]>('/categories');
  const { data: existing, loading, error } = useFetch<Product>(isNew ? null : `/products/${id}`);
  const [f, setF] = useState<FormState | null>(isNew ? empty : null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  // загрузка существующего товара в форму
  if (!f && existing) {
    setF({
      name: existing.name, nameKk: existing.nameKk, description: existing.description, descriptionKk: existing.descriptionKk,
      price: String(existing.basePrice), discountPercent: String(existing.discountPercent), brand: existing.brand,
      categoryId: String(existing.category.id), images: existing.images.join('\n'),
      variants: existing.variants.map((v) => ({ size: v.size, color: v.color, stock: String(v.stock) })),
    });
  }
  if (!isNew && loading) return <Loader />;
  if (!f) return <ErrorBox error={error} />;

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const setVar = (i: number, k: 'size' | 'color' | 'stock', v: string) => setF({ ...f, variants: f.variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)) });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = t('common.required');
    if (f.nameKk.trim().length < 2) er.nameKk = t('common.required');
    if (f.description.trim().length < 5) er.description = t('common.required');
    if (f.descriptionKk.trim().length < 5) er.descriptionKk = t('common.required');
    if (!(Number(f.price) >= 1)) er.price = '> 0';
    const d = Number(f.discountPercent);
    if (!(d >= 0 && d <= 90)) er.discountPercent = '0–90';
    if (!f.brand.trim()) er.brand = t('common.required');
    if (!f.categoryId) er.categoryId = t('adm.chooseCategory');
    const images = f.images.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!images.length) er.images = t('common.required');
    if (!f.variants.length || f.variants.some((v) => !v.size.trim() || !v.color.trim() || !(Number(v.stock) >= 0) || v.stock === '')) er.variants = t('common.required');
    setErrors(er); setFormError('');
    if (Object.keys(er).length) return;

    const body = { ...f, price: Number(f.price), discountPercent: d, categoryId: Number(f.categoryId), images, variants: f.variants.map((v) => ({ ...v, stock: Number(v.stock) })) };
    try {
      await api(isNew ? '/admin/products' : `/admin/products/${id}`, { method: isNew ? 'POST' : 'PUT', body });
      toast(t('acc.saved')); nav('/admin/products');
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.errors);
      setFormError(errText(err));
    }
  };

  return (
    <form className="form-plain wide" onSubmit={submit} noValidate>
      <h3>{isNew ? t('adm.newProduct') : t('adm.editProduct')}</h3>
      {formError && <div className="alert error">{formError}</div>}
      <div className="two-col">
        <Field label={t('adm.nameRu')} error={errors.name}><input value={f.name} onChange={set('name')} /></Field>
        <Field label={t('adm.nameKk')} error={errors.nameKk}><input value={f.nameKk} onChange={set('nameKk')} /></Field>
        <Field label={t('adm.descRu')} error={errors.description}><textarea rows={3} value={f.description} onChange={set('description')} /></Field>
        <Field label={t('adm.descKk')} error={errors.descriptionKk}><textarea rows={3} value={f.descriptionKk} onChange={set('descriptionKk')} /></Field>
        <Field label={t('adm.price')} error={errors.price}><input type="number" min={1} value={f.price} onChange={set('price')} /></Field>
        <Field label={t('adm.discount')} error={errors.discountPercent}><input type="number" min={0} max={90} value={f.discountPercent} onChange={set('discountPercent')} /></Field>
        <Field label={t('adm.brand')} error={errors.brand}><input value={f.brand} onChange={set('brand')} /></Field>
        <Field label={t('adm.category')} error={errors.categoryId}>
          <select value={f.categoryId} onChange={set('categoryId')}>
            <option value="">{t('adm.chooseCategory')}</option>
            {cats?.map((c) => <option key={c.id} value={c.id}>{loc(c, 'name')}</option>)}
          </select>
        </Field>
      </div>
      <Field label={t('adm.images')} error={errors.images}><textarea rows={3} value={f.images} onChange={set('images')} placeholder="https://…" /></Field>
      <div className={`field ${errors.variants ? 'has-error' : ''}`}>
        <span className="field-label">{t('adm.variants')}</span>
        {f.variants.map((v, i) => (
          <div key={i} className="variant-row">
            <input placeholder={t('prod.size')} value={v.size} onChange={(e) => setVar(i, 'size', e.target.value)} />
            <input placeholder={t('prod.color')} value={v.color} onChange={(e) => setVar(i, 'color', e.target.value)} />
            <input type="number" min={0} placeholder={t('adm.stock')} value={v.stock} onChange={(e) => setVar(i, 'stock', e.target.value)} />
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setF({ ...f, variants: f.variants.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        {errors.variants && <span className="field-error">{errors.variants}</span>}
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setF({ ...f, variants: [...f.variants, { size: '', color: '', stock: '0' }] })}>+ {t('adm.addVariant')}</button>
      </div>
      <div className="actions"><button className="btn btn-dark">{t('adm.save')}</button><Link to="/admin/products" className="btn btn-outline">{t('adm.cancel')}</Link></div>
    </form>
  );
}

export function CategoriesAdmin() {
  const { t, loc } = useI18n();
  const { data, loading, error, setData } = useFetch<Category[]>('/categories');
  const toast = useToast();
  const errText = useErrorText();
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox error={error} />;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const c = editing!;
    const er: Record<string, string> = {};
    if (!c.name?.trim()) er.name = t('common.required');
    if (!c.nameKk?.trim()) er.nameKk = t('common.required');
    if (!/^[a-z0-9-]+$/i.test(c.slug ?? '')) er.slug = t('adm.slug');
    setErrors(er);
    if (Object.keys(er).length) return;
    try {
      const body = { name: c.name, nameKk: c.nameKk, slug: c.slug };
      const saved = c.id ? await api<Category>(`/admin/categories/${c.id}`, { method: 'PUT', body }) : await api<Category>('/admin/categories', { method: 'POST', body });
      setData(c.id ? data.map((x) => (x.id === saved.id ? saved : x)) : [...data, saved]);
      setEditing(null);
    } catch (err) { if (err instanceof ApiError) setErrors(err.errors); toast(errText(err), 'error'); }
  };
  const del = async (c: Category) => {
    if (!confirm(`${t('adm.confirmDelete')}\n${c.name}`)) return;
    try { await api(`/admin/categories/${c.id}`, { method: 'DELETE' }); setData(data.filter((x) => x.id !== c.id)); }
    catch (e) { toast(errText(e), 'error'); }
  };

  return (
    <>
      <div className="section-head"><h3>{t('adm.categories')}</h3><button className="btn btn-dark btn-sm" onClick={() => { setErrors({}); setEditing({ name: '', nameKk: '', slug: '' }); }}>+ {t('adm.add')}</button></div>
      {editing && (
        <form className="form-plain inline-form" onSubmit={save} noValidate>
          <Field label={t('adm.nameRu')} error={errors.name}><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
          <Field label={t('adm.nameKk')} error={errors.nameKk}><input value={editing.nameKk} onChange={(e) => setEditing({ ...editing, nameKk: e.target.value })} /></Field>
          <Field label={t('adm.slug')} error={errors.slug}><input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} /></Field>
          <div className="actions"><button className="btn btn-dark btn-sm">{t('adm.save')}</button><button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>{t('adm.cancel')}</button></div>
        </form>
      )}
      <table className="table"><tbody>
        {data.map((c) => (
          <tr key={c.id}><td>{loc(c, 'name')}<div className="muted small">{c.name} / {c.nameKk} · {c.slug}</div></td>
            <td className="row-actions"><button className="btn btn-outline btn-sm" onClick={() => { setErrors({}); setEditing(c); }}>{t('adm.edit')}</button><button className="btn btn-danger btn-sm" onClick={() => del(c)}>{t('adm.delete')}</button></td></tr>
        ))}
      </tbody></table>
    </>
  );
}

export function OrdersAdmin() {
  const { t, money, date, color, size } = useI18n();
  const { data, loading, error, setData } = useFetch<Order[]>('/admin/orders');
  const toast = useToast();
  const errText = useErrorText();
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox error={error} />;
  if (!data.length) return <p className="empty">{t('adm.noData')}</p>;

  const change = async (o: Order, status: string) => {
    try { await api(`/admin/orders/${o.id}/status`, { method: 'PATCH', body: { status } }); setData(data.map((x) => (x.id === o.id ? { ...x, status } : x))); }
    catch (e) { toast(errText(e), 'error'); }
  };
  return (
    <div className="orders">
      {data.map((o) => (
        <div key={o.id} className="order">
          <div className="order-head">
            <b>№{o.id}</b> <span className="muted">{date(o.createdAt)}</span>
            <StatusBadge status={o.status} />
            <select value={o.status} onChange={(e) => change(o, e.target.value)}>
              {['new', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
            </select>
          </div>
          <div className="muted small">{o.name} · {o.phone} · {o.user?.email}<br />{o.address} · {t(`co.${o.paymentMethod}`)}</div>
          {o.items.map((i) => <div key={i.id} className="order-item small"><span>{i.productName} <span className="muted">({size(i.size)}, {color(i.color)}) × {i.quantity}</span></span><b>{money(i.price * i.quantity)}</b></div>)}
          <div className="order-foot"><b className="order-total">{t('adm.sum')}: {money(o.total)}</b></div>
        </div>
      ))}
    </div>
  );
}
