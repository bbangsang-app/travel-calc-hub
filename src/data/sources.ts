export interface SourceEntry {
  id: string;
  label: string;
  titleEn: string;
  url: string;
  checkedAt: string;
}

export const SOURCES = {
  wechatFee: {
    id: 'wechat-fee',
    label: 'WeChat 고객센터 — 해외카드 결제 수수료 안내',
    titleEn: 'WeChat Help Center — Overseas card payment fees',
    url: 'https://cs.help.wechat.com/hc/ko-kr/articles/11975770896271',
    checkedAt: '2026-11-29',
  },
  unionpayPromo: {
    id: 'unionpay-promo',
    label: 'UnionPay International — 한국 발행 카드 알리페이·위챗페이 수수료 면제 안내',
    titleEn: 'UnionPay International — Alipay/WeChat Pay fee waiver for Korea-issued cards',
    url: 'https://m.unionpayintl.com/cardholderServ/serviceCenter/wap/merchant/900530376767?type=1',
    checkedAt: '2026-11-29',
  },
  koreaCustomsTraveler: {
    id: 'korea-customs-traveler',
    label: '관세청 — 여행자 휴대품 면세 범위 및 자진신고 안내',
    titleEn: 'Korea Customs Service — Traveler duty-free allowance and voluntary declaration (in Korean)',
    url: 'https://www.customs.go.kr/kcs/cm/cntnts/cntntsView.do?mi=2829&cntntsId=821',
    checkedAt: '2026-11-29',
  },
  koreaCustomsTaxCalc: {
    id: 'korea-customs-tax-calc',
    label: '관세청 — 해외직구 물품 예상세액 조회',
    titleEn: 'Korea Customs Service — Estimated duty lookup for cross-border purchases (in Korean)',
    url: 'https://www.customs.go.kr/kcs/ad/tax/BuyTaxCalculation.do',
    checkedAt: '2026-11-29',
  },
  koreaCustomsDirect: {
    id: 'korea-customs-direct',
    label: '관세청 — 해외직구 목록통관 및 합산과세 기준',
    titleEn: 'Korea Customs Service — List clearance and combined assessment rules (in Korean)',
    url: 'https://www.customs.go.kr/kcs/cm/cntnts/cntntsView.do?mi=2835&cntntsId=827',
    checkedAt: '2026-11-29',
  },
  globalTaxFree: {
    id: 'global-tax-free',
    label: '글로벌텍스프리 — 사후면세(Tax Refund) 제도 안내',
    titleEn: 'Global Tax Free — Post-purchase tax refund scheme',
    url: 'https://www.global-taxfree.com/',
    checkedAt: '2026-11-29',
  },
  ntsTaxFree: {
    id: 'nts-tax-free',
    label: '국세청 — 외국인관광객 면세판매장 제도 안내',
    titleEn: 'National Tax Service of Korea — Tax-free sales stores for foreign tourists (in Korean)',
    url: 'https://www.nts.go.kr/',
    checkedAt: '2026-11-29',
  },
  japanTaxRefund: {
    id: 'japan-tax-refund',
    label: '일본 관광청 — 소비세 면세 제도(2026-11-01 리펀드 방식) 안내',
    titleEn: 'Japan Tourism Agency — Consumption tax exemption and the refund method from 1 Nov 2026',
    url: 'https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00021.html',
    checkedAt: '2026-11-29',
  },
  japanCustomsRefund: {
    id: 'japan-customs-refund',
    label: '일본 세관 — 외국인 여행자 면세 수속 안내',
    titleEn: 'Japan Customs — Tax refund procedure for foreign travelers',
    url: 'https://www.customs.go.jp/kaigairyoko/taxrefund/jpn.htm',
    checkedAt: '2026-11-29',
  },
  japanAirportKiosk: {
    id: 'japan-airport-kiosk',
    label: '중부국제공항 센트레아 — 세금 환급 절차 안내',
    titleEn: 'Chubu Centrair International Airport — Tax refund procedure',
    url: 'https://www.centrair.jp/ko/taxrefund/index.html',
    checkedAt: '2026-11-29',
  },
  aeonAtmEn: {
    id: 'aeon-atm-en',
    label: 'AEON Bank — 해외 발행 카드 ATM 이용 및 수수료 안내',
    titleEn: 'AEON Bank — Using ATMs with cards issued outside Japan',
    url: 'https://www.aeonbank.co.jp/atm/en/page02/',
    checkedAt: '2026-11-29',
  },
  aeonAtmFee: {
    id: 'aeon-atm-fee',
    label: 'AEON Bank — 해외카드 ATM 이용 시간 및 수수료 상세',
    titleEn: 'AEON Bank — Overseas-card ATM hours and fee details',
    url: 'https://www.aeonbank.co.jp/atm/card/securities-credit/oversea/fee/',
    checkedAt: '2026-11-29',
  },
  incheonSimplifiedRate: {
    id: 'incheon-simplified-rate',
    label: '인천공항본부세관 — 여행자 휴대품 간이세율표',
    titleEn: 'Incheon Airport Customs — Simplified tariff table for accompanied goods (in Korean)',
    url: 'https://www2.customs.go.kr/incheon_airport/cm/cntnts/cntntsView.do?cntntsId=6920',
    checkedAt: '2026-11-29',
  },
} as const satisfies Record<string, SourceEntry>;
