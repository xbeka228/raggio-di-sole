import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { Order } from '../api/types';
import { Field } from '../components/ui';
import { useErrorText } from '../components/hooks';
import { formatPhone, phoneOk } from '../components/validate';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useI18n } from '../i18n';
import { REGIONS } from '../i18n/regions';

export function Checkout() {
  const { t, money, loc, color, size, lang } = useI18n();
  const { user } = useAuth();
  const { lines, total, reload } = useCart();
  const nav = useNavigate();
  const errText = useErrorText();
  const [f, setF] = useState({ name: user?.name ?? '', phone: formatPhone(user?.phone ?? ''), region: '', address: '', paymentMethod: 'cod' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!lines.length) return <div className="empty-page"><p className="empty">{t('cart.empty')}</p><Link to="/catalog" className="btn btn-dark">{t('cart.toCatalog')}</Link></div>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = t('common.minName');
    if (!phoneOk(f.phone)) er.phone = t('common.badPhone');
    if (!f.region) er.region = t('co.regionPick');
    if (f.address.trim().length < 5) er.address = t('common.minAddress');
    setErrors(er); setFormError('');
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const order = await api<Order>('/orders', { method: 'POST', body: f });
      await reload();
      nav(`/order-success/${order.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) setErrors(err.errors);
      setFormError(errText(err));
      reload().catch(() => {});
    } finally { setBusy(false); }
  };

  return (
    <>
      <h1>{t('co.title')}</h1>
      <div className="cart">
        <form className="form-plain" onSubmit={submit} noValidate>
          {formError && <div className="alert error">{formError}</div>}
          <Field label={t('co.name')} error={errors.name}><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label={t('co.phone')} error={errors.phone}><input type="tel" inputMode="tel" value={f.phone} placeholder="+7 (7XX) XXX-XX-XX" onChange={(e) => setF({ ...f, phone: formatPhone(e.target.value) })} /></Field>
          <Field label={t('co.region')} error={errors.region}>
            <select value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })}>
              <option value="">{t('co.regionPick')}</option>
              {REGIONS.map(([ru, kk]) => <option key={ru} value={ru}>{lang === 'kk' ? kk : ru}</option>)}
            </select>
          </Field>
          <Field label={t('co.address')} error={errors.address}><textarea rows={3} value={f.address} placeholder={t('co.addressPh')} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
          <fieldset className="radios">
            <legend>{t('co.payment')}</legend>
            {(['cod', 'online'] as const).map((m) => (
              <label key={m} className="radio"><input type="radio" name="pay" checked={f.paymentMethod === m} onChange={() => setF({ ...f, paymentMethod: m })} /> {t(`co.${m}`)}</label>
            ))}
            {f.paymentMethod === 'online' && <p className="muted small">{user?.cardLast4 && <b>{t('co.savedCard')}: {user.cardBrand} •••• {user.cardLast4}. </b>}{t('co.onlineNote')}</p>}
          </fieldset>
          <button className="btn btn-dark btn-lg" disabled={busy}>{busy ? t('co.sending') : t('co.confirm')}</button>
        </form>
        <aside className="summary">
          <h3>{t('co.yourOrder')}</h3>
          {lines.map((l) => (
            <div key={l.variantId} className="row small">
              <span>{loc(l, 'name')} ({size(l.size)}, {color(l.color)}) × {l.quantity}</span>
              <b>{money(l.price * l.quantity)}</b>
            </div>
          ))}
          <div className="row total"><span>{t('cart.total')}</span><b>{money(total)}</b></div>
        </aside>
      </div>
    </>
  );
}

export function OrderSuccess() {
  const { t } = useI18n();
  return (
    <div className="empty-page">
      <div className="success-mark">✓</div>
      <h1>{t('co.successTitle')}</h1>
      <p>{t('co.successText')} №{location.pathname.split('/').pop()}</p>
      <p className="muted">{t('co.successHint')}</p>
      <div className="actions center-actions">
        <Link to="/account/orders" className="btn btn-dark">{t('co.toOrders')}</Link>
        <Link to="/catalog" className="btn btn-outline">{t('cart.toCatalog')}</Link>
      </div>
    </div>
  );
}
