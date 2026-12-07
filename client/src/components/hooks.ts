import { useEffect, useState } from 'react';
import { ApiError, api } from '../api/client';
import { useI18n } from '../i18n';

export function useErrorText() {
  const { t } = useI18n();
  return (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? t('common.networkError') : e.message) : e instanceof Error && e.message === 'stock' ? t('cart.stockLimit') : t('common.error'));
}

/** Загрузка данных с состояниями loading / error */
export function useFetch<T>(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  useEffect(() => {
    if (path === null) return;
    let alive = true;
    setLoading(true);
    api<T>(path).then((d) => alive && (setData(d), setError(null)))
      .catch((e) => alive && setError(e))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  return { data, loading, error, setData };
}
