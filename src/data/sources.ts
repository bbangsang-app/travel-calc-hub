export interface SourceEntry {
  id: string;
  label: string;
  url: string;
  checkedAt: string;
}

export const SOURCES = {
  wechatFee: {
    id: 'wechat-fee',
    label: 'WeChat 고객센터 — 해외카드 결제 수수료 안내',
    url: 'https://cs.help.wechat.com/hc/ko-kr/articles/11975770896271',
    checkedAt: '2025-11-29',
  },
  unionpayPromo: {
    id: 'unionpay-promo',
    label: 'UnionPay International — 한국 발행 카드 알리페이·위챗페이 수수료 면제 안내',
    url: 'https://m.unionpayintl.com/cardholderServ/serviceCenter/wap/merchant/900530376767?type=1',
    checkedAt: '2025-11-29',
  },
  koreaCustomsTraveler: {
    id: 'korea-customs-traveler',
    label: '관세청 — 여행자 휴대품 면세 범위 및 자진신고 안내',
    url: 'https://www.customs.go.kr/kcs/cm/cntnts/cntntsView.do?mi=2829&cntntsId=821',
    checkedAt: '2025-11-29',
  },
  koreaCustomsTaxCalc: {
    id: 'korea-customs-tax-calc',
    label: '관세청 — 해외직구 물품 예상세액 조회',
    url: 'https://www.customs.go.kr/kcs/ad/tax/BuyTaxCalculation.do',
    checkedAt: '2025-11-29',
  },
  koreaCustomsDirect: {
    id: 'korea-customs-direct',
    label: '관세청 — 해외직구 목록통관 및 합산과세 기준',
    url: 'https://www.customs.go.kr/kcs/cm/cntnts/cntntsView.do?mi=2835&cntntsId=827',
    checkedAt: '2025-11-29',
  },
  globalTaxFree: {
    id: 'global-tax-free',
    label: '글로벌텍스프리 — 사후면세(Tax Refund) 제도 안내',
    url: 'https://www.global-taxfree.com/',
    checkedAt: '2025-11-29',
  },
  ntsTaxFree: {
    id: 'nts-tax-free',
    label: '국세청 — 외국인관광객 면세판매장 제도 안내',
    url: 'https://www.nts.go.kr/',
    checkedAt: '2025-11-29',
  },
} as const satisfies Record<string, SourceEntry>;
