import { useCallback, useEffect, useRef, useState } from 'react';
import { errMsg } from '../services/api';

/** Runs `fn` on mount and whenever `deps` change. Returns {data, loading, error, reload}. */
export default function useFetch(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const seq = useRef(0);
  const run = useCallback(() => {
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    return fn().then(
      (data) => { if (id === seq.current) setState({ data, loading: false, error: null }); },
      (e) => { if (id === seq.current) setState({ data: null, loading: false, error: errMsg(e) }); }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { run(); }, [run]);
  return { ...state, reload: run };
}
