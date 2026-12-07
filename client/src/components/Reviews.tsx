import { FormEvent, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { Review } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n';
import { useErrorText, useFetch } from './hooks';
import { Stars, StarPicker } from './Stars';
import { Field, Loader } from './ui';

export default function Reviews({ productId, onChange }: { productId: number; onChange: () => void }) {
  const { t, date } = useI18n();
  const { user } = useAuth();
  const loc = useLocation();
  const toast = useToast();
  const errText = useErrorText();
  const { data, loading, setData } = useFetch<Review[]>(`/products/${productId}/reviews`);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!rating) er.rating = t('rev.pickRating');
    if (text.trim().length < 5) er.text = t('rev.minText');
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const r = await api<Review>(`/products/${productId}/reviews`, { method: 'POST', body: { rating, text } });
      setData([r, ...(data ?? []).filter((x) => x.userId !== r.userId)]);
      setText(''); setRating(0); toast(t('rev.thanks')); onChange();
    } catch (err) { if (err instanceof ApiError) setErrors(err.errors); toast(errText(err), 'error'); }
    finally { setBusy(false); }
  };
  const del = async (id: number) => {
    try { await api(`/reviews/${id}`, { method: 'DELETE' }); setData((data ?? []).filter((x) => x.id !== id)); onChange(); }
    catch (err) { toast(errText(err), 'error'); }
  };

  return (
    <section className="reviews">
      <h2>{t('rev.title')} {data && data.length > 0 && <span className="muted">({data.length})</span>}</h2>
      <div className="reviews-grid">
        <div>
          {loading ? <Loader /> : !data?.length ? <p className="empty">{t('rev.empty')}</p> : data.map((r) => (
            <article key={r.id} className="review">
              <div className="review-head"><b>{r.author}</b><Stars value={r.rating} /><span className="muted small">{date(r.createdAt)}</span>
                {(user?.id === r.userId || user?.role === 'admin') && <button className="link-sm" onClick={() => del(r.id)}>{t('rev.delete')}</button>}
              </div>
              <p>{r.text}</p>
            </article>
          ))}
        </div>
        <div>
          {user ? (
            <form className="form-plain" onSubmit={submit} noValidate>
              <h3>{t('rev.write')}</h3>
              <Field label={t('rev.rating')} error={errors.rating}><StarPicker value={rating} onChange={setRating} /></Field>
              <Field label={t('rev.text')} error={errors.text}><textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field>
              <button className="btn btn-dark" disabled={busy}>{t('rev.submit')}</button>
            </form>
          ) : (
            <div className="login-gate">
              <p>{t('rev.loginToReview')}</p>
              <div className="actions">
                <Link to="/login" state={{ from: loc.pathname }} className="btn btn-dark">{t('auth.login')}</Link>
                <Link to="/register" state={{ from: loc.pathname }} className="btn btn-outline">{t('auth.register')}</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
