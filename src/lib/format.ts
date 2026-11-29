const krwFormatter = new Intl.NumberFormat('ko-KR', {
  maximumFractionDigits: 0,
});

const decimalFormatter = new Intl.NumberFormat('ko-KR', {
  maximumFractionDigits: 2,
});

export function formatKrw(amount: number): string {
  return `${krwFormatter.format(Math.round(amount))}원`;
}

export function formatCny(amount: number): string {
  return `${decimalFormatter.format(amount)}위안`;
}

export function formatUsd(amount: number): string {
  return `${decimalFormatter.format(amount)}달러`;
}

export function formatNumber(amount: number, maxFractionDigits = 2): string {
  return new Intl.NumberFormat('ko-KR', {
    maximumFractionDigits: maxFractionDigits,
  }).format(amount);
}

export function formatPercent(rate: number, maxFractionDigits = 1): string {
  return `${new Intl.NumberFormat('ko-KR', {
    maximumFractionDigits: maxFractionDigits,
  }).format(rate)}%`;
}

export function formatDateKo(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}
