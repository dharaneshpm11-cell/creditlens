const inrFmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const inr = (v) => inrFmt.format(Math.round(v || 0));

/** Indian short form: 1.2 L, 3.4 Cr. */
export function inrShort(v) {
  const a = Math.abs(v);
  if (a >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `₹${(v / 1e5).toFixed(2)} L`;
  if (a >= 1e3) return `₹${(v / 1e3).toFixed(1)} K`;
  return inr(v);
}

export const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`;
export const num = (v, d = 0) => Number(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d });
export const titleCase = (s) => s.replace(/(^|[\s-])\w/g, (m) => m.toUpperCase());

// Fixed anchor so the 14-day trend is identical on every run.
export const ANCHOR_DATE = new Date(Date.UTC(2026, 10, 30));
export function dayLabel(daysAgo) {
  const d = new Date(ANCHOR_DATE.getTime() - daysAgo * 86400000);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

export const storage = {
  get(key, fallback) {
    try {
      const v = window.localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable: keep in memory only */
    }
  },
};
