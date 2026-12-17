import 'server-only';
import { NextResponse } from 'next/server';

export const TZ = process.env.APP_TZ || 'Asia/Tokyo';

// Calendar day in the family's time zone, e.g. "2026-12-17".
export function today(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
export function nowHHMM(d = new Date()) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
}

export const json = (data: any, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400, extra: Record<string, any> = {}) => NextResponse.json({ error: message, ...extra }, { status });

// JSON bodies only: a cross-site form cannot send application/json without the browser's CORS check.
export async function body<T = any>(req: Request): Promise<T> {
  if (!(req.headers.get('content-type') || '').includes('application/json')) return {} as T;
  try { return (await req.json()) as T; } catch { return {} as T; }
}

export const isPin = (v: any) => typeof v === 'string' && /^\d{4}$/.test(v);
export const clampInt = (v: any, lo: number, hi: number, dflt: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt;
};
