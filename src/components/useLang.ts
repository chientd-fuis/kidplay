'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Lang } from '@/lib/client/kid';

// Language the child picked (VI/EN), remembered on this device.
export function useLang(initial: Lang = 'vi'): [Lang, (l: Lang) => void] {
  const [lang, setL] = useState<Lang>(initial);
  useEffect(() => {
    try { const s = localStorage.getItem('kp_lang'); if (s === 'vi' || s === 'en') setL(s); } catch {}
  }, []);
  const set = useCallback((l: Lang) => { setL(l); try { localStorage.setItem('kp_lang', l); } catch {} }, []);
  return [lang, set];
}

export function useServiceWorker() {
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
}
