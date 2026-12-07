import { FormEvent, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { Order, User } from '../api/types';
import { ErrorBox, Field, Loader, StatusBadge } from '../components/ui';
import { useErrorText, useFetch } from '../components/hooks';
import { cardOk, expiryOk, formatCard, formatExpiry, formatPhone, phoneOk } from '../components/validate';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n';

export function AccountLayout() {
  const { t } = useI18n();
  return (
    <>
      <h1>{t('acc.title')}</h1>
      <div className="account">
        <nav className="side-nav">
          <NavLink to="/account" end>{t('acc.profile')}</NavLink>
          <NavLink to="/account/orders">{t('acc.orders')}</NavLink>
          <NavLink to="/favorites">{t('acc.favorites')}</NavLink>
        </nav>
        <div><Outlet /></div>
      </div>
    </>
  );
}

export function ProfileTab() {
  const { t } = useI18n();
  const { user, setUser } = useAuth();
  const toast = useToast();
  const errText = useErrorText();
  const [f, setF] = useState({ name: user!.name, phone: formatPhone(user!.phone), cardNumber: '', cardExpiry: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = t('common.minName');
    if (!phoneOk(f.phone)) er.phone = t('common.badPhone');
    if (f.cardNumber || f.cardExpiry) {
      if (!cardOk(f.cardNumber)) er.cardNumber = t('common.badCard');
      if (!expiryOk(f.cardExpiry)) er.cardExpiry = t('common.badExpiry');
    }
    setErrors(er);
    if (Object.keys(er).length) return;
    try { setUser(await api<User>('/auth/me', { method: 'PATCH', body: f })); setF({ ...f, cardNumber: '', cardExpiry: '' }); toast(t('acc.saved')); }
    catch (err) { if (err instanceof ApiError) setErrors(err.errors); toast(errText(err), 'error'); }
  };

  return (
    <form className="form-plain" onSubmit={submit} noValidate>
      <Field label={t('auth.email')}><input value={user!.email} disabled /></Field>
      <Field label={t('auth.name')} error={errors.name}><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label={t('auth.phone')} error={errors.phone}><input type="tel" inputMode="tel" value={f.phone} placeholder="+7 (7XX) XXX-XX-XX" onChange={(e) => setF({ ...f, phone: formatPhone(e.target.value) })} /></Field>
      <fieldset className="card-box">
        <legend>{t('acc.card')}: {user!.cardLast4 ? `${user!.cardBrand} •••• ${user!.cardLast4}` : t('acc.cardNone')}</legend>
        <Field label={t('acc.cardReplace')} error={errors.cardNumber}><input inputMode="numeric" placeholder="0000 0000 0000 0000" value={f.cardNumber} onChange={(e) => setF({ ...f, cardNumber: formatCard(e.target.value) })} /></Field>
        <Field label={t('auth.cardExpiry')} error={errors.cardExpiry}><input inputMode="numeric" placeholder="MM/YY" value={f.cardExpiry} onChange={(e) => setF({ ...f, cardExpiry: formatExpiry(e.target.value) })} /></Field>
        <p className="muted small card-hint">🔒 {t('auth.cardHint')}</p>
      </fieldset>
      <button className="btn btn-dark">{t('acc.save')}</button>
    </form>
  );
}

export function OrdersTab() {
  const { t, money, date, color, size } = useI18n();
  const { data, loading, error } = useFetch<Order[]>('/orders');
  if (loading) return <Loader />;
  if (error) return <ErrorBox error={error} />;
  if (!data!.length) return <p className="empty">{t('acc.noOrders')}</p>;
  return (
    <div className="orders">
      {data!.map((o) => (
        <div key={o.id} className="order">
          <div className="order-head">
            <b>{t('acc.order')} №{o.id}</b> <span className="muted">{t('acc.from')} {date(o.createdAt)}</span>
            <StatusBadge status={o.status} />
          </div>
          {o.items.map((i) => (
            <div key={i.id} className="order-item">
              <img src={i.image} alt="" />
              <span>{i.productName} <span className="muted">({size(i.size)}, {color(i.color)}) × {i.quantity}</span></span>
              <b>{money(i.price * i.quantity)}</b>
            </div>
          ))}
          <div className="order-foot muted small">{t('acc.payment')}: {t(`co.${o.paymentMethod}`)} · {o.address}<b className="order-total">{money(o.total)}</b></div>
        </div>
      ))}
    </div>
  );
}

