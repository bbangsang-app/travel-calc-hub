export const site = {
  name: 'Travel Calc Hub',
  // TODO(배포): 가비아 서브도메인 확정 후 교체. 예: 'https://calc.example.co.kr'
  url: 'https://example.com',
  lang: 'ko',
  defaultLocale: 'ko' as const,
  locales: ['ko', 'en'] as const,
  description: '해외여행·해외직구·면세/택스프리 금액을 바로 계산하는 가이드 허브',
  descriptions: {
    ko: '해외여행·해외직구·면세/택스프리 금액을 바로 계산하는 가이드 허브',
    en: 'Practical calculators and guides for Japan tax refunds, China payment fees, and overseas FX/ATM costs.',
  },
  // TODO(배포): 운영 연락처. 개인 메일 대신 도메인 메일로.
  contactEmail: 'hello@example.com',
  adsense: {
    enabled: false, // 승인 전 false → 광고 렌더 안 함
    client: 'ca-pub-0000000000000000', // TODO: 승인 후 교체
    slots: {
      guideTop: '0000000000',
      guideMid: '0000000000',
      toolTop: '0000000000',
      toolMid: '0000000000',
      bottom: '0000000000',
    },
  },
  dataCheckedAt: '2026-11-29',
} as const;
