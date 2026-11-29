import { SOURCES } from './sources';

export const CUSTOMS = {
  basicUsd: 800, // 여행자 1인 기본 면세 (해외+국내면세점 구매 합산)
  alcohol: { maxL: 2, maxUsd: 400 }, // 2025-03-21 병수 제한(2병) 폐지 → 용량·금액만
  tobaccoCigarettes: 200, // 궐련 200개비 (10갑)
  tobaccoPerPack: 20,
  perfumeMl: 100,
  agriLimitKrw: 100000, // 농림축수산물·한약재 전체 취득가격
  selfReport: { discountRate: 0.3, maxKrw: 200000 }, // 자진신고 감면
  penaltyRate: 0.4, // 미신고 적발 가산세(2년 내 3회부터 60%)
  defaults: {
    goodsUsd: 650,
    alcoholUsd: 120,
    alcoholL: 1.5,
    tobaccoPacks: 5,
    perfumeMl: 50,
    usdRateKrw: 1400,
    dutyRatePercent: 13,
  },
  source: SOURCES.koreaCustomsTraveler.url,
  checkedAt: SOURCES.koreaCustomsTraveler.checkedAt,
} as const;

export const DIRECT = {
  listClearanceUsd: 150,
  listClearanceUsUsd: 200, // 미국 발송 물품
  vatRate: 0.1,
  // 물품가격 기준: 국제운송료·보험료 제외.
  // 150달러 초과 시 과세가격은 운임·보험료 포함 총액.
  presets: [
    { label: '의류 (13%)', rate: 13 },
    { label: '신발 (13%)', rate: 13 },
    { label: '가방 (8%)', rate: 8 },
    { label: '시계 (8%)', rate: 8 },
  ],
  defaults: {
    priceUsd: 180,
    shippingUsd: 20,
    dutyRatePercent: 13,
    usdRateKrw: 1400,
  },
  source: SOURCES.koreaCustomsDirect.url,
  checkedAt: SOURCES.koreaCustomsDirect.checkedAt,
} as const;
