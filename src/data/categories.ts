export type GuideCategory = '결제' | '면세' | '직구' | '택스프리' | '여행준비';

export interface CategoryMeta {
  name: GuideCategory;
  slug: string;
  title: string;
  description: string;
  longDescription: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    name: '결제',
    slug: 'payment',
    title: '해외 결제 · 수수료 가이드',
    description: '중국 알리페이·위챗페이 3% 수수료 기준과 카드별 절약 방법을 정리했습니다.',
    longDescription:
      '해외여행 중 모바일 결제나 해외겸용 카드를 사용할 때는 기준 금액과 카드 브랜드에 따라 수수료 차이가 크게 발생합니다. 특히 중국에서 알리페이·위챗페이에 해외카드를 연결할 경우 건당 200위안 초과 시 결제금액 전체에 3%가 부과되므로 결제 전 조건을 확인하는 것이 중요합니다. 이 카테고리에서는 실전 등록 방법, 결제 한도, 분할 결제와 면제 프로모션까지 한 번에 비교할 수 있습니다.',
  },
  {
    name: '면세',
    slug: 'duty-free',
    title: '입국 면세한도 · 면세점 가이드',
    description: '여행자 기본 면세 800달러, 주류·담배·향수 별도 한도와 자진신고 감면 기준을 안내합니다.',
    longDescription:
      '해외 면세점과 국내 출국장·시내 면세점에서 구매한 물품은 입국 시 모두 합산해 여행자 휴대품 면세 범위를 적용받습니다. 기본 면세 800달러 외에도 주류·담배·향수는 별도 면세 기준이 따로 정해져 있어 조건을 하나라도 넘기면 과세 대상이 될 수 있습니다. 초과 금액이 생겼을 때 자진신고 감면 제도를 활용하면 세액을 줄일 수 있으므로 입국 전 미리 계산해 보시기 바랍니다.',
  },
  {
    name: '직구',
    slug: 'direct',
    title: '해외직구 통관 · 과세 가이드',
    description: '목록통관 150달러·미국 200달러 기준과 운임 포함 과세, 합산과세 주의점을 정리했습니다.',
    longDescription:
      '해외직구는 발송 국가와 품목에 따라 목록통관 면세 한도가 달라지며, 한도를 단 1달러라도 초과하면 운송료와 보험료까지 합산된 금액에 관세와 부가세가 붙습니다. 또한 같은 날 같은 판매자에게 여러 번 주문해 국내에 함께 도착하면 합산과세가 적용될 수 있어 주문 간격 관리가 필요합니다. 이 카테고리에서는 통관 유형 구분부터 예상 세액 계산법까지 실제 사례 위주로 설명합니다.',
  },
  {
    name: '택스프리',
    slug: 'tax-refund',
    title: '해외 택스프리 환급 가이드',
    description: '일본·유럽 등 국가별 VAT율과 대행 수수료를 반영한 실제 환급액 계산법을 안내합니다.',
    longDescription:
      '해외 오프라인 매장에서 쇼핑할 때 부가가치세(VAT)를 돌려받는 택스프리 제도는 표시된 세율 그대로가 아니라 환급 대행사의 수수료를 뺀 금액이 입금됩니다. 국가별로 최소 구매 금액, 여권 제시 방식, 공항 반출 확인 절차가 달라 사전 준비가 부족하면 환급을 놓치기 쉽습니다. 일본과 유럽 주요 국가의 세율 구조와 공항 환급 동선을 이곳에서 확인해 보세요.',
  },
  {
    name: '여행준비',
    slug: 'prep',
    title: '해외여행 실전 준비 가이드',
    description: '출국 전 체크리스트, 결제·통신·면세 규정 확인 포인트를 정리했습니다.',
    longDescription:
      '성공적인 해외여행은 출국 전 결제 수단 점검과 현지 규정 확인에서 시작됩니다. 환전과 카드 설정, 앱 본인인증, 입국 시 면세 및 반입 제한 품목 체크까지 미리 챙겨두면 현지에서 불필요한 수수료와 통관 지연을 막을 수 있습니다. 여행 전날 빠르게 훑어볼 수 있는 실용적인 준비 가이드를 모았습니다.',
  },
];

export function getCategoryByName(name: GuideCategory): CategoryMeta {
  return CATEGORIES.find((c) => c.name === name) ?? CATEGORIES[0];
}

export function getCategoryBySlug(slug: string): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.slug === slug || c.name === slug);
}
