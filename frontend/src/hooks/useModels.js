/** Loads the model catalogue and periodically refreshes availability. */
import { useCallback, useEffect, useState } from 'react';
import { listModels } from '../api/imageApi.js';
import { MODELS_REFRESH_MS } from '../config.js';

export function useModels({ enabled = true } = {}) {
  const [state, setState] = useState({ models: [], operations: [], runtime: null, loading: enabled, error: null });

  const load = useCallback(async (signal) => {
    try {
      const data = await listModels(signal);
      setState({ models: data.models, operations: data.operations ?? [], runtime: data.runtime, loading: false, error: null });
    } catch (err) {
      if (err.name === 'AbortError') return;
      setState((prev) => ({ ...prev, loading: false, error: err }));
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    load(controller.signal);
    const timer = setInterval(() => load(controller.signal), MODELS_REFRESH_MS);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [load, enabled]);

  return { ...state, reload: () => load() };
}
