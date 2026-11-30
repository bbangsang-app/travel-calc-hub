import type { Locale } from '../i18n/config';

const krwFormatter = new Intl.NumberFormat('ko-KR', {
  maximumFractionDigits: 0,
});

const decimalFormatterKo = new Intl.NumberFormat('ko-KR', {
  maximumFractionDigits: 2,
});

const decimalFormatterEn = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
});

const usdFormatterEn = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatKrw(amount: number, locale: Locale = 'ko'): string {
  const rounded = Math.round(amount);
  if (locale === 'en') {
    return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(rounded)} KRW`;
  }
  return `${krwFormatter.format(rounded)}원`;
}

export function formatCny(amount: number, locale: Locale = 'ko'): string {
  if (locale === 'en') {
    return `${decimalFormatterEn.format(amount)} CNY`;
  }
  return `${decimalFormatterKo.format(amount)}위안`;
}

export function formatUsdEn(amount: number): string {
  return usdFormatterEn.format(amount);
}

export function formatUsd(amount: number, locale: Locale = 'ko'): string {
  if (locale === 'en') {
    return usdFormatterEn.format(amount);
  }
  return `${decimalFormatterKo.format(amount)}달러`;
}

export function formatJpy(amount: number, locale: Locale = 'ko'): string {
  const rounded = Math.round(amount);
  if (locale === 'en') {
    return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(rounded)} JPY`;
  }
  return `${krwFormatter.format(rounded)}엔`;
}

export function formatNumber(
  amount: number,
  maxFractionDigits = 2,
  locale: Locale = 'ko',
): string {
  const intlLocale = locale === 'en' ? 'en-US' : 'ko-KR';
  return new Intl.NumberFormat(intlLocale, {
    maximumFractionDigits: maxFractionDigits,
  }).format(amount);
}

export function formatPercent(
  rate: number,
  maxFractionDigits = 1,
  locale: Locale = 'ko',
): string {
  const intlLocale = locale === 'en' ? 'en-US' : 'ko-KR';
  return `${new Intl.NumberFormat(intlLocale, {
    maximumFractionDigits: maxFractionDigits,
  }).format(rate)}%`;
}

export function formatDateByLocale(date: Date | string, locale: Locale = 'ko'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (locale === 'en') {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d);
  }
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}

export function formatDateKo(date: Date | string): string {
  return formatDateByLocale(date, 'ko');
}
