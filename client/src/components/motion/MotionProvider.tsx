import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useUser } from "@clerk/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { apiRequest } from "@/lib/queryClient";

export const VISITOR_MOTION_KEY = "citizai-reduce-motion";
const deviceQuery = "(prefers-reduced-motion: reduce)";
const MotionContext = createContext({
  preferred: false, reduced: true, deviceReduced: false, saving: false,
  error: false, loadError: false, browserError: false, ready: false, setPreferred: (_value: boolean) => {},
});

function readLocal(key: string): boolean | undefined {
  try {
    const value = localStorage.getItem(key);
    return value === null ? undefined : value === "true";
  } catch { return undefined; }
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const { user, isLoaded } = useUser();
  const userId = user?.externalId || user?.id;
  const cacheKey = userId ? `${VISITOR_MOTION_KEY}:${userId}` : VISITOR_MOTION_KEY;
  const client = useQueryClient();
  const [deviceReduced, setDeviceReduced] = useState(() => window.matchMedia?.(deviceQuery).matches ?? false);
  const [override, setOverride] = useState<{ key: string; value: boolean }>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [browserError, setBrowserError] = useState(false);
  const currentKey = useRef(cacheKey);
  currentKey.current = cacheKey;
  const profile = useQuery<{ reduceMotion?: boolean }>({
    queryKey: ["/api/user/preferences", userId],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/user/preferences/${userId}`);
      const data = await response.json();
      if (typeof data.reduceMotion !== "boolean") throw new Error("Motion preference is unavailable");
      return data;
    },
    enabled: isLoaded && !!userId,
    retry: false,
  });
  const cached = readLocal(cacheKey);
  const preferred = override?.key === cacheKey ? override.value
    : userId ? profile.data?.reduceMotion ?? cached ?? true
    : cached ?? false;
  // Before sign-in state is known, use this browser's last known choice (kept
  // in sync with the account choice below) so first-load intros aren't held back.
  const reduced = deviceReduced || (isLoaded ? preferred : readLocal(VISITOR_MOTION_KEY) ?? false);

  useEffect(() => {
    setSaving(false);
    setError(false);
    setBrowserError(false);
  }, [cacheKey]);

  useEffect(() => {
    const media = window.matchMedia?.(deviceQuery);
    if (!media) return;
    const change = () => setDeviceReduced(media.matches);
    media.addEventListener("change", change);
    change();
    return () => media.removeEventListener("change", change);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.reduceMotion = String(reduced);
  }, [reduced]);

  useEffect(() => {
    if (userId && override?.key !== cacheKey && typeof profile.data?.reduceMotion === "boolean") {
      try {
        localStorage.setItem(cacheKey, String(profile.data.reduceMotion));
        localStorage.setItem(VISITOR_MOTION_KEY, String(profile.data.reduceMotion));
      } catch { /* Optional local cache. */ }
    }
  }, [userId, cacheKey, profile.data?.reduceMotion, override]);

  useEffect(() => {
    const listener = (event: StorageEvent) => {
      if (event.key === cacheKey) setOverride({ key: cacheKey, value: event.newValue === "true" });
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, [cacheKey]);

  async function setPreferred(value: boolean) {
    const key = cacheKey;
    const previous = preferred;
    setOverride({ key, value });
    setError(false);
    setBrowserError(false);
    try { localStorage.setItem(key, String(value)); localStorage.setItem(VISITOR_MOTION_KEY, String(value)); } catch {
      if (!userId) setBrowserError(true);
    }
    if (!userId) return;
    setSaving(true);
    try {
      await client.cancelQueries({ queryKey: ["/api/user/preferences", userId], exact: true });
      if (currentKey.current !== key) return;
      const response = await apiRequest("PUT", `/api/user/preferences/${userId}`, { reduceMotion: value });
      const updated = await response.json();
      if (updated.reduceMotion !== value) throw new Error("Motion preference was not saved");
      if (currentKey.current !== key) return;
      client.setQueryData(["/api/user/preferences", userId], updated);
    } catch {
      if (currentKey.current !== key) return;
      // Never turn movement back on because a request failed.
      const safeValue = value || previous;
      setOverride({ key, value: safeValue });
      try { localStorage.setItem(key, String(safeValue)); } catch { /* Session-only fallback. */ }
      setError(true);
    } finally {
      if (currentKey.current === key) setSaving(false);
    }
  }

  const ready = isLoaded && (!userId || profile.isFetched || cached !== undefined);
  return <MotionContext.Provider value={{ preferred, reduced, deviceReduced, saving, error,
    loadError: !!userId && profile.isError, browserError, ready, setPreferred }}>
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>{children}</MotionConfig>
  </MotionContext.Provider>;
}

export const useMotionPreference = () => useContext(MotionContext);
