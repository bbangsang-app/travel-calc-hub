import type { Locale } from './config';

export type CategoryKey = 'payment' | 'duty-free' | 'direct' | 'tax-refund' | 'prep';

export interface CategoryMeta {
  key: CategoryKey;
  slug: CategoryKey;
  labels: Record<Locale, string>;
  titles: Record<Locale, string>;
  descriptions: Record<Locale, string>;
  longDescriptions: Record<Locale, string>;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    key: 'payment',
    slug: 'payment',
    labels: { ko: '결제', en: 'Payments' },
    titles: {
      ko: '해외 결제 · 수수료 가이드',
      en: 'Cross-Border Payment & ATM Guides',
    },
    descriptions: {
      ko: '중국 알리페이·위챗페이 3% 수수료 기준과 해외결제·DCC·ATM 수수료 절약 방법을 정리했습니다.',
      en: 'Learn how Alipay/WeChat 3% fees, DCC markups, and Japan AEON ATM 880 JPY fees affect your travel budget.',
    },
    longDescriptions: {
      ko: '해외여행 중 모바일 결제나 해외겸용 카드를 사용할 때는 기준 금액과 카드 브랜드에 따라 수수료 차이가 크게 발생합니다. 특히 중국에서 알리페이·위챗페이에 해외카드를 연결할 경우 건당 200위안 초과 시 결제금액 전체에 3%가 부과되며, 일본 이온은행 ATM은 2026-12-16부터 건당 880엔이 부과됩니다.',
      en: 'Mobile wallets, card networks, and local ATMs apply different fee rules abroad. Understand the 200 CNY threshold in China, avoid dynamic currency conversion (DCC), and compare ATM withdrawal costs before you travel.',
    },
  },
  {
    key: 'duty-free',
    slug: 'duty-free',
    labels: { ko: '면세', en: 'Duty-Free' },
    titles: {
      ko: '입국 면세한도 · 면세점 가이드',
      en: 'Duty-Free Allowance Guides',
    },
    descriptions: {
      ko: '여행자 기본 면세 800달러, 주류·담배·향수 별도 한도와 자진신고 감면 기준을 안내합니다.',
      en: 'Understand the difference between Duty-Free shops and Tax-Free refund schemes.',
    },
    longDescriptions: {
      ko: '해외 면세점과 국내 출국장·시내 면세점에서 구매한 물품은 입국 시 모두 합산해 여행자 휴대품 면세 범위를 적용받습니다. 기본 면세 800달러 외에도 주류·담배·향수는 별도 면세 기준이 따로 정해져 있습니다.',
      en: 'Duty-free stores in airports and tax-free shopping downtown follow different tax rules. Review how allowances and refund schemes work before returning home.',
    },
  },
  {
    key: 'direct',
    slug: 'direct',
    labels: { ko: '직구', en: 'Direct Imports' },
    titles: {
      ko: '해외직구 통관 · 과세 가이드',
      en: 'Cross-Border E-Commerce Guides',
    },
    descriptions: {
      ko: '목록통관 150달러·미국 200달러 기준과 운임 포함 과세, 합산과세 주의점을 정리했습니다.',
      en: 'Korean de minimis import clearance thresholds and duty/VAT rules.',
    },
    longDescriptions: {
      ko: '해외직구는 발송 국가와 품목에 따라 목록통관 면세 한도가 달라지며, 한도를 단 1달러라도 초과하면 운송료와 보험료까지 합산된 금액에 관세와 부가세가 붙습니다.',
      en: 'Korean residents importing goods online face a $150 USD de minimis limit ($200 USD from the US for eligible items). Exceeding the limit triggers duties and 10% VAT on the total value including shipping.',
    },
  },
  {
    key: 'tax-refund',
    slug: 'tax-refund',
    labels: { ko: '택스프리', en: 'Tax Refunds' },
    titles: {
      ko: '해외 택스프리 환급 가이드',
      en: 'Tourist Tax Refund Guides',
    },
    descriptions: {
      ko: '일본 2026-11-01 리펀드 신제도 및 유럽 국가별 VAT율과 실제 환급액 계산법을 안내합니다.',
      en: 'Step-by-step guides to Japan’s Nov 2026 refund-on-departure scheme and European VAT refunds.',
    },
    longDescriptions: {
      ko: '해외 오프라인 매장에서 쇼핑할 때 소비세나 부가가치세(VAT)를 돌려받는 택스프리 제도는 국가별로 방식과 수수료가 다릅니다. 일본은 2026-11-01부터 출국 시 세관 확인 후 환급받는 리펀드 방식으로 전환되었고, 유럽은 최종 출국 공항에서 반출 확인을 받습니다.',
      en: 'Tourist tax refund rules vary by country. Japan switched to a refund-on-departure scheme on November 1, 2026 requiring customs confirmation before checking luggage, while EU countries process VAT refunds at your final EU departure airport.',
    },
  },
  {
    key: 'prep',
    slug: 'prep',
    labels: { ko: '여행준비', en: 'Travel Prep' },
    titles: {
      ko: '해외여행 실전 준비 가이드',
      en: 'Travel Preparation Guides',
    },
    descriptions: {
      ko: '출국 전 체크리스트, 결제·통신·면세 규정 확인 포인트를 정리했습니다.',
      en: 'Pre-trip checklists for cards, mobile payments, and customs rules.',
    },
    longDescriptions: {
      ko: '성공적인 해외여행은 출국 전 결제 수단 점검과 현지 규정 확인에서 시작됩니다. 환전과 카드 설정, 앱 본인인증, 입국 시 면세 규정 체크까지 미리 챙겨두세요.',
      en: 'Preparing your payment methods and checking local tax or customs rules before departure helps avoid unnecessary fees and airport delays.',
    },
  },
];

export function getCategoryByKey(key: CategoryKey): CategoryMeta {
  return CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[0];
}

export function getCategoryBySlug(slug: string): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
