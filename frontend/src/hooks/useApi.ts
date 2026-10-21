import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest, type ApiFailure, type RequestOptions } from '../api/client';
import { useAuth } from '../context/AuthContext';

export type LoadState = 'idle' | 'loading' | 'success' | 'error';

export interface ApiQuery {
  state: LoadState;
  data: unknown;
  error: ApiFailure | null;
  reload: () => void;
  loadedAt: Date | null;
}

/** GET a path; re-fetches when the path or demo token changes. Pass null to skip. */
export function useApiQuery(path: string | null, auth = true): ApiQuery {
  const { token } = useAuth();
  const [state, setState] = useState<LoadState>(path ? 'loading' : 'idle');
  const [data, setData] = useState<unknown>(null);
  const [error, setError] = useState<ApiFailure | null>(null);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!path) {
      setState('idle');
      return;
    }
    const ctrl = new AbortController();
    setState('loading');
    setError(null);
    void apiRequest(path, { signal: ctrl.signal, auth }).then((r) => {
      if (ctrl.signal.aborted) return;
      if (r.ok) {
        setData(r.data);
        setState('success');
        setLoadedAt(new Date());
      } else if (r.kind !== 'aborted') {
        setError(r);
        setState('error');
      }
    });
    return () => ctrl.abort();
  }, [path, token, nonce, auth]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { state, data, error, reload, loadedAt };
}

export interface MutationState {
  pending: boolean;
  data: unknown;
  error: ApiFailure | null;
  status: number | null;
}

export function useApiMutation(): [MutationState, (path: string, opts: RequestOptions) => Promise<boolean>, () => void] {
  const [st, setSt] = useState<MutationState>({ pending: false, data: null, error: null, status: null });
  const mounted = useRef(true);
  useEffect(() => () => {
    mounted.current = false;
  }, []);
  const run = useCallback(async (path: string, opts: RequestOptions) => {
    setSt({ pending: true, data: null, error: null, status: null });
    const r = await apiRequest(path, opts);
    if (!mounted.current) return r.ok;
    if (r.ok) setSt({ pending: false, data: r.data, error: null, status: r.status });
    else setSt({ pending: false, data: r.body ?? null, error: r, status: r.status ?? null });
    return r.ok;
  }, []);
  const reset = useCallback(() => setSt({ pending: false, data: null, error: null, status: null }), []);
  return [st, run, reset];
}
