import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "./services/api";

export function extractItems(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.items)) return data.items;
  const arr = Object.values(data).find(Array.isArray);
  return arr || [];
}
export function extractOne(data) {
  if (!data || typeof data !== "object") return data;
  const keys = Object.keys(data);
  return keys.length === 1 && typeof data[keys[0]] === "object" ? data[keys[0]] : data;
}
function qs(params) {
  const parts = Object.entries(params || {})
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return parts.length ? `?${parts.join("&")}` : "";
}
export function useDebounced(value, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export function useList(path, params = {}, { enabled = true, limit = 25 } = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(enabled);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const page = useRef(1);
  const seq = useRef(0);
  const key = path + JSON.stringify(params);

  const load = useCallback(async (reset) => {
    const id = ++seq.current;
    if (reset) page.current = 1;
    try {
      const data = await apiRequest(`${path}${qs({ ...params, page: page.current, limit })}`);
      if (id !== seq.current) return;
      const next = extractItems(data);
      setItems((prev) => (reset ? next : [...prev, ...next]));
      setHasMore(typeof data?.total === "number" ? page.current * limit < data.total : next.length === limit);
      setError("");
    } catch (e) {
      if (id === seq.current) setError(e.message);
    } finally {
      if (id === seq.current) { setLoading(false); setRefreshing(false); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => { if (enabled) { setLoading(true); load(true); } else setLoading(false); }, [load, enabled]);

  return {
    items, loading, refreshing, error, hasMore,
    refresh: () => { setRefreshing(true); load(true); },
    reload: () => { setLoading(true); load(true); },
    loadMore: () => { if (hasMore && !loading) { page.current += 1; load(false); } },
  };
}

export function useOne(path, enabled = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try { setData(extractOne(await apiRequest(path))); setError(""); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [path]);
  useEffect(() => { if (enabled) load(); }, [load, enabled]);
  return { data, loading, error, reload: load };
}
