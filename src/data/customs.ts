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
  minCollectionKrw: 10000, // 관세법 제40조 소액 징수 면제(1만 원 미만 미징수)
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
  minCollectionKrw: 10000, // 관세법 제40조 소액 징수 면제(1만 원 미만 미징수)
  customsLookupUrl: SOURCES.koreaCustomsTaxCalc.url,
  // 물품가격 기준: 국제운송료·보험료 제외.
  // 150달러 초과 시 과세가격은 운임·보험료 포함 총액.
  presets: [
    { label: '의류 (기본관세 13%)', rate: 13 },
    { label: '신발 (기본관세 13%)', rate: 13 },
    { label: '가방 (기본관세 8%)', rate: 8 },
    { label: '손목시계 (기본관세 8%)', rate: 8 },
    { label: '완구 (기본관세 8%)', rate: 8 },
    { label: '화장품 (기본관세 6.5%)', rate: 6.5 },
    { label: '향수 (기본관세 6.5%)', rate: 6.5 },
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

// 관세법 시행령 [별표 2] 간이세율 (여행자 휴대품·국제우편 적용, 부가세 별도 가산 없음)
export const SIMPLIFIED_RATES = {
  items: [
    { label: '가죽·섬유 의류, 방직용 섬유 제품, 신발류', ratePercent: 18, note: '단일 세율' },
    { label: '그 밖의 물품 (전자제품·화장품·보통 가방 등)', ratePercent: 15, note: '단일 세율' },
    { label: '모피의류 및 모피제품', ratePercent: 19, note: '단일 세율' },
    { label: '녹용', ratePercent: 21, note: '단일 세율' },
    { label: '투전기·오락용 사행기구 등 오락용품', ratePercent: 47, note: '단일 세율' },
    {
      label: '고급 시계·고급 가방',
      ratePercent: null,
      note: '288,450원 + (1,923,000원 초과분의 45%)',
    },
    {
      label: '보석·진주·귀금속 제품',
      ratePercent: null,
      note: '721,200원 + (4,808,000원 초과분의 45%)',
    },
  ],
  apparelRate: 0.18,
  otherRate: 0.15,
  source: SOURCES.incheonSimplifiedRate.url,
  checkedAt: SOURCES.incheonSimplifiedRate.checkedAt,
} as const;
