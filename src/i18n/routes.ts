import type { Locale } from './config';

export const KO_ONLY_PATHS = [
  '/tools/duty-free-800/',
  '/tools/customs-150/',
  '/tools/duty-free/',
  '/guides/category/duty-free/',
  '/guides/category/direct/',
];

export function stripLocalePrefix(path: string): string {
  if (path === '/en' || path === '/en/') return '/';
  if (path.startsWith('/en/')) return path.slice(3);
  return path;
}

export function isKoOnlyPath(path: string): boolean {
  const base = stripLocalePrefix(path);
  return KO_ONLY_PATHS.includes(base);
}

export function localizePath(path: string, locale: Locale): string {
  const base = stripLocalePrefix(path);
  if (locale === 'ko') return base;
  if (KO_ONLY_PATHS.includes(base)) return '/en/';
  return base === '/' ? '/en/' : `/en${base}`;
}

export function getAlternateLocales(path: string, siteUrl: string) {
  const base = stripLocalePrefix(path);
  const koHref = `${siteUrl}${base}`;
  if (KO_ONLY_PATHS.includes(base)) {
    return [
      { hreflang: 'ko', href: koHref },
      { hreflang: 'x-default', href: koHref },
    ];
  }
  const enPath = base === '/' ? '/en/' : `/en${base}`;
  const enHref = `${siteUrl}${enPath}`;
  return [
    { hreflang: 'ko', href: koHref },
    { hreflang: 'en', href: enHref },
    { hreflang: 'x-default', href: koHref },
  ];
}
