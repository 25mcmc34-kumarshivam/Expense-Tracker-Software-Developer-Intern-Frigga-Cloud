import { useEffect, useState } from 'react';

// Runs an API call whenever `deps` change and tracks { data, loading, error }.
// `data` is the full JSON response body (e.g. { data, pagination }).
// An AbortController cancels the previous request, so a slow old response can
// never overwrite the result of a newer one (e.g. when switching months quickly).
export function useApi(fetcher, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ ...prev, loading: true, error: null }));

    fetcher(controller.signal)
      .then((body) => setState({ data: body, loading: false, error: null }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState((prev) => ({ ...prev, loading: false, error: err.message }));
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
