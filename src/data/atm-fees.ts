import { SOURCES } from './sources';

export const AEON_ATM = {
  feeJpy: 880, // 세금 포함, 출금 금액에 추가로 부과 (카드사 수수료와 별개)
  since: '2026-12-16',
  brands: ['visa', 'mastercard', 'unionpay'] as const,
  excludedBrandsNote: 'JCB·Discover는 2026-12-16 개편 공지 기준 미포함',
  perWithdrawalLimitJpy: 50000,
  previousUnionpayJpy: 75,
  alternatives: ['세븐은행(세븐일레븐) ATM', '유초은행(우체국) ATM'],
  source: SOURCES.aeonAtmEn.url,
  feeDetailSource: SOURCES.aeonAtmFee.url,
  checkedAt: SOURCES.aeonAtmEn.checkedAt,
} as const;

export const FX_CURRENCIES = {
  JPY: { label: '일본 엔 (JPY)', unitLabel: '엔', perUnit: 100, defaultRateKrw: 950, defaultAmount: 10000 },
  CNY: { label: '중국 위안 (CNY)', unitLabel: '위안', perUnit: 1, defaultRateKrw: 195, defaultAmount: 500 },
  USD: { label: '미국 달러 (USD)', unitLabel: '달러', perUnit: 1, defaultRateKrw: 1400, defaultAmount: 100 },
  EUR: { label: '유럽 유로 (EUR)', unitLabel: '유로', perUnit: 1, defaultRateKrw: 1500, defaultAmount: 100 },
  THB: { label: '태국 바트 (THB)', unitLabel: '바트', perUnit: 1, defaultRateKrw: 40, defaultAmount: 3000 },
} as const;

export type FxCurrencyCode = keyof typeof FX_CURRENCIES;

export const FX_DEFAULTS = {
  currency: 'JPY' as FxCurrencyCode,
  amountLocal: 10000,
  rateKrwPerUnit: 950, // JPY는 100엔당 원화
  cardFeeRatePercent: 1.0,
  atmAmountJpy: 50000,
  atmCount: 1,
  atmDeviceFeeJpy: AEON_ATM.feeJpy,
  atmCardIssuerFeeKrw: 0,
  cashSpreadPercent: 1.5,
  atmFeePresetsJpy: [880, 0, 110, 220] as const,
} as const;
