import { site } from '../config/site';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export function ensureTrailingSlash(path: string): string {
  if (!path || path === '/') return '/';
  return path.endsWith('/') ? path : `${path}/`;
}

export function buildTitle(pageTitle?: string): string {
  if (!pageTitle || pageTitle === site.name) {
    return `${site.name} | 해외여행·직구·면세 계산기 허브`;
  }
  const full = `${pageTitle} | ${site.name}`;
  return full.length <= 60 ? full : pageTitle;
}

export function buildCanonical(path: string): string {
  const normalized = ensureTrailingSlash(path);
  return `${site.url}${normalized}`;
}

export function buildOgImageUrl(ogImage?: string): string {
  const path = ogImage || '/og/default.png';
  return path.startsWith('http') ? path : `${site.url}${path}`;
}

export function buildWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: `${site.url}/`,
    description: site.description,
    inLanguage: site.lang,
  };
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.name,
    url: `${site.url}/`,
    email: site.contactEmail,
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      ...(item.href ? { item: `${site.url}${ensureTrailingSlash(item.href)}` } : {}),
    })),
  };
}

export function buildFaqJsonLd(faq: FaqItem[]) {
  if (!faq.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

export function buildArticleJsonLd(params: {
  title: string;
  description: string;
  url: string;
  publishedAt: Date;
  updatedAt?: Date;
  imageUrl?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: params.title,
    description: params.description,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': params.url,
    },
    datePublished: params.publishedAt.toISOString(),
    dateModified: (params.updatedAt ?? params.publishedAt).toISOString(),
    author: {
      '@type': 'Organization',
      name: site.name,
    },
    publisher: {
      '@type': 'Organization',
      name: site.name,
    },
    ...(params.imageUrl ? { image: [params.imageUrl] } : {}),
    inLanguage: site.lang,
  };
}

export function buildWebAppJsonLd(params: {
  name: string;
  description: string;
  url: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: params.name,
    description: params.description,
    url: params.url,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    inLanguage: site.lang,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'KRW',
    },
  };
}
