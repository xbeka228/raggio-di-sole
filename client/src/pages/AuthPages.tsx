import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { Field, PasswordInput } from '../components/ui';
import { useErrorText } from '../components/hooks';
import { cardOk, emailOk, expiryOk, formatCard, formatExpiry, formatPhone, phoneOk } from '../components/validate';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useI18n();
  const { login, register } = useAuth();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from || '/';
  const errText = useErrorText();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', cardNumber: '', cardExpiry: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const isReg = mode === 'register';
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (isReg && f.name.trim().length < 2) er.name = t('common.minName');
    if (!emailOk(f.email)) er.email = t('common.badEmail');
    if (isReg && !phoneOk(f.phone)) er.phone = t('common.badPhone');
    if (isReg && !cardOk(f.cardNumber)) er.cardNumber = t('common.badCard');
    if (isReg && !expiryOk(f.cardExpiry)) er.cardExpiry = t('common.badExpiry');
    if (!f.password) er.password = t('common.required');
    else if (isReg && f.password.length < 6) er.password = t('common.minPass');
    setErrors(er); setFormError('');
    if (Object.keys(er).length) return;

    setBusy(true);
    try {
      if (isReg) await register({ name: f.name, email: f.email, password: f.password, phone: f.phone, cardNumber: f.cardNumber, cardExpiry: f.cardExpiry });
      else await login(f.email, f.password);
      nav(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) setErrors(err.errors);
      setFormError(errText(err));
    } finally { setBusy(false); }
  };

  return (
    <form className="form-card" onSubmit={submit} noValidate>
      <h1>{isReg ? t('auth.register') : t('auth.login')}</h1>
      {formError && <div className="alert error">{formError}</div>}
      {isReg && <Field label={t('auth.name')} error={errors.name}><input value={f.name} onChange={set('name')} autoComplete="name" /></Field>}
      <Field label={t('auth.email')} error={errors.email}><input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
      {isReg && <Field label={t('auth.phone')} error={errors.phone}><input type="tel" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: formatPhone(e.target.value) })} placeholder="+7 (7XX) XXX-XX-XX" autoComplete="tel" /></Field>}
      {isReg && (
        <fieldset className="card-box">
          <Field label={t('auth.card')} error={errors.cardNumber}><input inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" value={f.cardNumber} onChange={(e) => setF({ ...f, cardNumber: formatCard(e.target.value) })} /></Field>
          <Field label={t('auth.cardExpiry')} error={errors.cardExpiry}><input inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" value={f.cardExpiry} onChange={(e) => setF({ ...f, cardExpiry: formatExpiry(e.target.value) })} /></Field>
          <p className="muted small card-hint">🔒 {t('auth.cardHint')}</p>
        </fieldset>
      )}
      <Field label={t('auth.password')} error={errors.password}><PasswordInput value={f.password} onChange={set('password')} autoComplete={isReg ? 'new-password' : 'current-password'} /></Field>
      <button className="btn btn-dark btn-lg block" disabled={busy}>{isReg ? t('auth.submitRegister') : t('auth.submitLogin')}</button>
      <p className="muted center">
        {isReg ? t('auth.haveAccount') : t('auth.noAccount')}{' '}
        <Link to={isReg ? '/login' : '/register'} state={{ from }}>{isReg ? t('auth.login') : t('auth.register')}</Link>
      </p>
      {!isReg && <p className="muted small center">{t('auth.demo')}</p>}
    </form>
  );
}
export const LoginPage = () => <AuthForm mode="login" />;
export const RegisterPage = () => <AuthForm mode="register" />;
