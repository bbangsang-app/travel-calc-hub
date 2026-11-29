import { SOURCES } from './sources';

export const VAT = {
  JP: { label: '일본', currency: '엔(JPY)', rate: 0.1 },
  FR: { label: '프랑스', currency: '유로(EUR)', rate: 0.2 },
  DE: { label: '독일', currency: '유로(EUR)', rate: 0.19 },
  IT: { label: '이탈리아', currency: '유로(EUR)', rate: 0.22 },
  ES: { label: '스페인', currency: '유로(EUR)', rate: 0.21 },
  GB: { label: '영국', currency: '파운드(GBP)', rate: 0.2 },
  SG: { label: '싱가포르', currency: '달러(SGD)', rate: 0.09 },
  TH: { label: '태국', currency: '바트(THB)', rate: 0.07 },
  AU: { label: '호주', currency: '달러(AUD)', rate: 0.1 },
} as const;

export type VatCountryCode = keyof typeof VAT;

export const DEFAULT_FEE = 0.3; // 환급 대행 수수료 — VAT의 약 30%(업체별 상이)

export const TAX_REFUND_META = {
  minPurchaseKrwNote: '국내 기준 1만 5천원 이상(2024~), 해외는 국가·매장별 상이',
  source: SOURCES.globalTaxFree.url,
  checkedAt: SOURCES.globalTaxFree.checkedAt,
} as const;
