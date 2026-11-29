import type { Locale } from '../i18n/config';
import type { CategoryKey } from '../i18n/categories';

export type ToolId =
  | 'japan-tax-refund'
  | 'china-payment-fee'
  | 'fx-dcc-atm'
  | 'duty-free-800'
  | 'customs-150';

export interface ToolMeta {
  id: ToolId;
  title: string;
  shortTitle: string;
  href: string;
  description: string;
  highlights: string[];
  badge: string;
  categories: CategoryKey[];
  koOnly?: boolean;
  en?: {
    title: string;
    shortTitle: string;
    href: string;
    description: string;
    highlights: string[];
    badge: string;
    ctaLabel: string;
  };
}

export const TOOLS: Record<ToolId, ToolMeta> = {
  'japan-tax-refund': {
    id: 'japan-tax-refund',
    title: '일본 택스프리 리펀드 계산기',
    shortTitle: '일본 택스프리',
    href: '/tools/japan-tax-refund/',
    description:
      '2026-11-01 리펀드 신제도 기준 소비세(10%·8%) 상당액에서 매장·대행사 수수료를 뺀 실제 환급액과 실환급률을 계산합니다.',
    highlights: [
      '2026-11-01 출국 환급 신제도(5,000엔·90일) 반영',
      '상품가 % · 환급액 % · 고정 수수료 조합별 실환급액 계산',
      '원화 환산액 및 공항 세관 확인 순서 안내',
    ],
    badge: '일본 11/1 신제도',
    categories: ['tax-refund', 'duty-free'],
    en: {
      title: 'Japan Tax Refund Calculator (Nov 2026 Scheme)',
      shortTitle: 'Japan Tax Refund',
      href: '/en/tools/japan-tax-refund/',
      description:
        'Estimate your net Japan consumption tax refund (10% or 8%) after store or agency fees under the November 1, 2026 departure refund scheme.',
      highlights: [
        'Reflects the Nov 1, 2026 refund-on-departure rules (5,000 JPY min, 90-day exit)',
        'Calculates net JPY refund and effective discount after store/agency fees',
        'Includes bags-before-customs airport checklist',
      ],
      badge: 'Nov 2026 Scheme',
      ctaLabel: 'Open Japan Tax Refund Calculator',
    },
  },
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
    categories: ['payment', 'prep'],
    en: {
      title: 'China Alipay & WeChat Pay Fee Calculator & Setup',
      shortTitle: 'China Payment Fees',
      href: '/en/tools/china-payment-fee/',
      description:
        'Compare the 3% international card fee above 200 CNY on Alipay and WeChat Pay, plus foreign card setup and troubleshooting.',
      highlights: [
        '0% up to 200 CNY per transaction; 3% on the entire amount above 200 CNY',
        'Side-by-side comparison of Visa/Mastercard, UnionPay, split pay, and cash',
        'Step-by-step passport verification and payment failure fixes',
      ],
      badge: 'China Travel · Pay',
      ctaLabel: 'Open China Fee Calculator',
    },
  },
  'fx-dcc-atm': {
    id: 'fx-dcc-atm',
    title: '해외결제 · DCC · ATM 총비용 계산기',
    shortTitle: '해외결제 · ATM',
    href: '/tools/fx-dcc-atm/',
    description:
      '현지 통화 카드 결제, DCC 원화 결제, 2026-12-16 이온은행 ATM 880엔 인출, 현금 환전의 총비용과 손익분기를 비교합니다.',
    highlights: [
      '2026-12-16 이온은행 ATM 880엔(1회 5만 엔 한도) 반영',
      'DCC 원화 결제 마크업 손실액 및 실효 수수료율 계산',
      '현금 환전 대비 ATM 인출 손익분기 금액 자동 안내',
    ],
    badge: '환전 · DCC · ATM',
    categories: ['payment', 'prep'],
    en: {
      title: 'FX, DCC & Japan ATM Fee Calculator',
      shortTitle: 'FX · DCC · ATM',
      href: '/en/tools/fx-dcc-atm/',
      description:
        'Compare paying in local currency vs DCC home-currency traps, cash exchange, and ATM withdrawals including AEON Bank’s 880 JPY fee from Dec 16, 2026.',
      highlights: [
        'Includes AEON Bank’s 880 JPY foreign card ATM fee (from Dec 16, 2026)',
        'Calculates hidden DCC markup vs local currency card payments',
        'Shows break-even withdrawal size and Seven Bank / Japan Post alternatives',
      ],
      badge: 'FX · DCC · ATM',
      ctaLabel: 'Open FX & ATM Calculator',
    },
  },
  'duty-free-800': {
    id: 'duty-free-800',
    title: '입국 휴대품 면세한도 800달러 계산기',
    shortTitle: '입국 면세 800',
    href: '/tools/duty-free-800/',
    description:
      '여행자 기본 면세 800달러와 주류(2L·400달러)·담배·향수 별도 한도, 자진신고 30% 감면 예상 세액을 확인합니다.',
    highlights: [
      '해외 + 국내 면세점 합산 800달러 초과 여부 즉시 판정',
      '병수 제한 폐지 후 주류 2L · 400달러 동시 충족 판정',
      '자진신고 30% 감면 및 미신고 40% 가산세 비교',
    ],
    badge: '한국 입국 면세',
    categories: ['duty-free'],
    koOnly: true,
  },
  'customs-150': {
    id: 'customs-150',
    title: '해외직구 목록통관 · 관부가세 계산기',
    shortTitle: '해외직구 150',
    href: '/tools/customs-150/',
    description:
      '일반 국가 150달러·미국 200달러 목록통관 기준과 초과 시 운임 합산 관·부가세, 간이세율 비교까지 한 번에 계산합니다.',
    highlights: [
      '150달러(미국 발송 200달러) 목록통관 면세 여부 판정',
      '품목별 기본관세율 프리셋 및 1만 원 미만 미징수 안내',
      '여행자·우편물 간이세율(18%·15%) 비교 및 관세청 조회 연결',
    ],
    badge: '한국 해외직구',
    categories: ['direct'],
    koOnly: true,
  },
};

export const TOOL_LIST: ToolMeta[] = [
  TOOLS['japan-tax-refund'],
  TOOLS['china-payment-fee'],
  TOOLS['fx-dcc-atm'],
  TOOLS['duty-free-800'],
  TOOLS['customs-150'],
];

export function getToolsForLocale(locale: Locale): ToolMeta[] {
  if (locale === 'ko') return TOOL_LIST;
  return TOOL_LIST.filter((t) => !t.koOnly && Boolean(t.en));
}
