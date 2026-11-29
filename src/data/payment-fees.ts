import { SOURCES } from './sources';

export const PAYMENT = {
  freeLimitCny: 200, // 건당 이 금액 이하 수수료 없음
  feeRate: 0.03, // 초과 시 결제금액 전체에 3%
  unionpayKrPromo: {
    // 한국 발행 유니온페이 카드 — 알리페이/위챗 등록 시 3% 면제
    waived: true,
    until: '2026-12-31',
    source: SOURCES.unionpayPromo.url,
    checkedAt: SOURCES.unionpayPromo.checkedAt,
  },
  cardLimits: {
    // 참고용, 앱 화면 우선
    wechatBasic: { perTx: 3000, perYear: 15000 },
    wechatVerified: { perTx: 35000, perYear: 350000 },
    alipayIntl: { perTxUsd: 5000, perYearUsd: 50000 },
  },
  defaults: {
    amountCny: 300,
    rateKrwPerCny: 195,
    cardFeeRatePercent: 1.0,
    cashSpreadPercent: 1.5,
    customFeeKrw: 0,
  },
  source: SOURCES.wechatFee.url,
  checkedAt: SOURCES.wechatFee.checkedAt,
} as const;

export function isUnionpayPromoActive(now: Date = new Date()): boolean {
  const untilEnd = new Date(`${PAYMENT.unionpayKrPromo.until}T23:59:59+09:00`);
  return PAYMENT.unionpayKrPromo.waived && now.getTime() <= untilEnd.getTime();
}
