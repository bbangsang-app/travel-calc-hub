export type ToolId = 'china-payment-fee' | 'duty-free';

export interface ToolMeta {
  id: ToolId;
  title: string;
  shortTitle: string;
  href: string;
  description: string;
  highlights: string[];
  badge: string;
  categories: Array<'결제' | '면세' | '직구' | '택스프리' | '여행준비'>;
}

export const TOOLS: Record<ToolId, ToolMeta> = {
  'china-payment-fee': {
    id: 'china-payment-fee',
    title: '중국 결제 수수료 비교 계산기',
    shortTitle: '중국 결제 수수료',
    href: '/tools/china-payment-fee/',
    description:
      '알리페이·위챗페이 200위안 기준 3% 수수료와 한국 발행 유니온페이·분할 결제·현금 환전 총액을 원화로 바로 비교합니다.',
    highlights: [
      '200위안 초과 시 붙는 3% 수수료를 원화로 즉시 계산',
      '해외카드·유니온페이 면제·분할 결제·현금 환전 5가지 비교',
      '200위안 게이지와 분할 결제 절감액 안내',
    ],
    badge: '중국 여행 · 결제',
    categories: ['결제', '여행준비'],
  },
  'duty-free': {
    id: 'duty-free',
    title: '면세한도 · 해외직구 · 택스프리 계산기',
    shortTitle: '면세 · 직구 · 택스프리',
    href: '/tools/duty-free/',
    description:
      '입국 휴대품 면세 800달러, 해외직구 목록통관 150·200달러, 일본·유럽 택스프리 예상 환급액을 한 곳에서 계산합니다.',
    highlights: [
      '입국 면세 800달러 및 주류·담배·향수 별도 한도 판정',
      '해외직구 150달러(미국 200달러) 초과 시 예상 관·부가세 계산',
      '국가별 VAT율과 대행 수수료를 반영한 택스프리 실환급액 계산',
    ],
    badge: '면세 · 직구 · 환급',
    categories: ['면세', '직구', '택스프리'],
  },
};

export const TOOL_LIST: ToolMeta[] = [TOOLS['china-payment-fee'], TOOLS['duty-free']];
