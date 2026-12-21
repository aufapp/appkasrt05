import DOMPurify from 'dompurify';
import { CMS_LIMITS } from '../types/cms';

export function generateId(prefix = 'item'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}-${rand}`;
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, CMS_LIMITS.slugMax);
  return cleaned || 'halaman-baru';
}

export function isValidHttpOrAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > CMS_LIMITS.imageUrlMax) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^\/[a-zA-Z0-9_\-/]*$/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidButtonUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#') return true;
  if (trimmed.length > CMS_LIMITS.buttonUrlMax) return false;
  if (/^#[a-zA-Z0-9_-]+$/.test(trimmed)) return true;
  if (/^\/[a-zA-Z0-9_\-/]*$/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  if (/^\/[a-zA-Z0-9_\-/]*$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeHtmlContent(html: string): string {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  });
}

export function scopeCss(rawCss: string, scopeSelector: string): string {
  if (!rawCss.trim()) return '';
  // Remove dangerous @import / expression / url(javascript:) constructs
  const stripped = rawCss
    .replace(/@import[^;]*;/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/javascript\s*:/gi, '');

  // Simple rule-level scoping so custom CSS stays inside the block container
  return stripped.replace(
    /([^{}@]+)\{([^{}]*)\}/g,
    (_match, selectorList: string, body: string) => {
      const trimmedSelectors = selectorList
        .split(',')
        .map((sel) => sel.trim())
        .filter(Boolean)
        .map((sel) => {
          if (sel.startsWith(scopeSelector)) return sel;
          if (sel === 'body' || sel === 'html' || sel === ':root') return scopeSelector;
          return `${scopeSelector} ${sel}`;
        })
        .join(', ');
      return `${trimmedSelectors} { ${body} }`;
    }
  );
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return msg.includes('quota exceeded') || msg.includes('resource-exhausted');
}

export function parseFriendlyError(err: unknown): string {
  if (!(err instanceof Error)) return 'Terjadi kesalahan yang tidak diketahui.';
  if (isQuotaExceededError(err)) {
    return 'Kuota harian database Firebase telah tercapai. Kuota akan direset esok hari pukul 00:00 waktu Pasifik.';
  }
  if (err.message.includes('popup-closed-by-user')) {
    return 'Jendela login Google ditutup sebelum selesai.';
  }
  if (err.message.includes('permission-denied') || err.message.includes('Missing or insufficient permissions')) {
    return 'Akses ditolak oleh aturan keamanan Firebase. Pastikan akun Google Anda sudah terverifikasi.';
  }
  try {
    const parsed = JSON.parse(err.message) as { error?: string };
    if (parsed.error) return parsed.error;
  } catch {
    // Plain error string
  }
  return err.message;
}

export function clampString(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}
