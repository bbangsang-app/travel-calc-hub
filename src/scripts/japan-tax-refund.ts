import { VAT } from '../data/tax-refund';
import { formatKrw, formatNumber, formatPercent } from '../lib/format';

export interface JapanTaxRefundInput {
  purchaseJpy: number;
  taxRatePercent: number; // 10 or 8
  feePercentOfPrice: number;
  feePercentOfTax: number;
  fixedFeeJpy: number;
  jpy100RateKrw: number;
}

export interface JapanTaxRefundResult {
  isEligible: boolean;
  taxAmountJpy: number;
  totalFeeJpy: number;
  netRefundJpy: number;
  effectiveRatePercent: number;
  netRefundKrw: number;
  feeRatioOver20: boolean;
  feeExceedsTax: boolean;
}

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export function calculateJapanTaxRefund(input: JapanTaxRefundInput): JapanTaxRefundResult {
  const {
    purchaseJpy,
    taxRatePercent,
    feePercentOfPrice,
    feePercentOfTax,
    fixedFeeJpy,
    jpy100RateKrw,
  } = input;

  if (purchaseJpy < VAT.JP.minPurchaseJpy) {
    return {
      isEligible: false,
      taxAmountJpy: 0,
      totalFeeJpy: 0,
      netRefundJpy: 0,
      effectiveRatePercent: 0,
      netRefundKrw: 0,
      feeRatioOver20: false,
      feeExceedsTax: false,
    };
  }

  const taxRate = taxRatePercent / 100;
  const taxAmountJpy = purchaseJpy * (taxRate / (1 + taxRate));
  const totalFeeJpy =
    purchaseJpy * (feePercentOfPrice / 100) +
    taxAmountJpy * (feePercentOfTax / 100) +
    Math.max(0, fixedFeeJpy);

  const feeExceedsTax = totalFeeJpy > taxAmountJpy;
  const netRefundJpy = Math.max(0, taxAmountJpy - totalFeeJpy);
  const effectiveRatePercent = purchaseJpy > 0 ? (netRefundJpy / purchaseJpy) * 100 : 0;
  const netRefundKrw = (netRefundJpy / 100) * jpy100RateKrw;
  const feeRatioOver20 = taxAmountJpy > 0 && totalFeeJpy / taxAmountJpy > 0.2;

  return {
    isEligible: true,
    taxAmountJpy,
    totalFeeJpy,
    netRefundJpy,
    effectiveRatePercent,
    netRefundKrw,
    feeRatioOver20,
    feeExceedsTax,
  };
}

export function initJapanTaxRefundCalculator(): void {
  const root = document.getElementById('japan-tax-refund-calc');
  if (!root) return;

  const amountEl = document.getElementById('jp-amount-jpy') as HTMLInputElement | null;
  const taxRateEls = root.querySelectorAll<HTMLInputElement>('input[name="jp-tax-rate"]');
  const feePriceEl = document.getElementById('jp-fee-price') as HTMLInputElement | null;
  const feeTaxEl = document.getElementById('jp-fee-tax') as HTMLInputElement | null;
  const feeFixedEl = document.getElementById('jp-fee-fixed') as HTMLInputElement | null;
  const fxRateEl = document.getElementById('jp-fx-rate') as HTMLInputElement | null;

  const errorEl = document.getElementById('calc-error');
  const bannerEl = document.getElementById('jp-banner');
  const bannerSubEl = document.getElementById('jp-banner-sub');
  const breakdownEl = document.getElementById('jp-breakdown');
  const krwBoxEl = document.getElementById('jp-krw-box');
  const warnBoxEl = document.getElementById('jp-warn-box');

  const mobileLabelEl = document.getElementById('mobile-bar-label');
  const mobileValueEl = document.getElementById('mobile-bar-value');

  if (!amountEl || !feePriceEl || !feeTaxEl || !feeFixedEl || !fxRateEl) return;

  const numInputs = [amountEl, feePriceEl, feeTaxEl, feeFixedEl, fxRateEl];

  const getSelectedTaxRate = (): number => {
    for (const r of taxRateEls) {
      if (r.checked) return Number.parseFloat(r.value);
    }
    return 10;
  };

  const render = () => {
    const rawAmount = amountEl.value.trim();
    const purchaseJpy = Number.parseFloat(rawAmount);

    if (!rawAmount || !Number.isFinite(purchaseJpy) || purchaseJpy <= 0) {
      if (errorEl) {
        errorEl.textContent = '구매 금액(엔)을 0보다 큰 숫자로 입력해 주세요.';
        errorEl.classList.remove('hidden');
      }
      if (bannerEl) bannerEl.textContent = '입력을 확인해 주세요';
      if (bannerSubEl) bannerSubEl.textContent = '—';
      if (breakdownEl) breakdownEl.innerHTML = '';
      if (krwBoxEl) krwBoxEl.textContent = '—';
      if (warnBoxEl) warnBoxEl.classList.add('hidden');
      if (mobileLabelEl) mobileLabelEl.textContent = '일본 택스프리';
      if (mobileValueEl) mobileValueEl.textContent = '입력을 확인해 주세요';
      return;
    }

    if (errorEl) errorEl.classList.add('hidden');

    const taxRatePercent = getSelectedTaxRate();
    const feePercentOfPrice = Math.max(0, Number.parseFloat(feePriceEl.value) || 0);
    const feePercentOfTax = Math.max(0, Number.parseFloat(feeTaxEl.value) || 0);
    const fixedFeeJpy = Math.max(0, Number.parseFloat(feeFixedEl.value) || 0);
    const jpy100RateKrw = Math.max(0, Number.parseFloat(fxRateEl.value) || 0);

    const out = calculateJapanTaxRefund({
      purchaseJpy,
      taxRatePercent,
      feePercentOfPrice,
      feePercentOfTax,
      fixedFeeJpy,
      jpy100RateKrw,
    });

    if (!out.isEligible) {
      if (bannerEl) bannerEl.textContent = '면세 대상 아님 (5,000엔 미만)';
      if (bannerSubEl) {
        bannerSubEl.textContent =
          '같은 매장·같은 날 세전 5,000엔 이상 구매해야 면세 환급 대상이 됩니다.';
      }
      if (breakdownEl) breakdownEl.innerHTML = '';
      if (krwBoxEl) krwBoxEl.textContent = '환급 예상액: 0원';
      if (warnBoxEl) warnBoxEl.classList.add('hidden');
      if (mobileLabelEl) mobileLabelEl.textContent = '5,000엔 미만';
      if (mobileValueEl) mobileValueEl.textContent = '면세 대상 아님';
      return;
    }

    const netRounded = Math.round(out.netRefundJpy);
    const taxRounded = Math.round(out.taxAmountJpy);
    const feeRounded = Math.round(out.totalFeeJpy);

    if (bannerEl) {
      bannerEl.textContent = `실환급 ${formatNumber(netRounded, 0)}엔 (${formatPercent(out.effectiveRatePercent, 1)})`;
    }
    if (bannerSubEl) {
      bannerSubEl.textContent = `결제액 ${formatNumber(purchaseJpy, 0)}엔 기준 (소비세 ${taxRatePercent}%)`;
    }

    if (breakdownEl) {
      breakdownEl.innerHTML = `
        <div class="flex justify-between text-sm"><span class="text-sub">소비세 상당액</span><span class="font-medium text-text tabular-nums">${formatNumber(taxRounded, 0)}엔</span></div>
        <div class="flex justify-between text-sm"><span class="text-sub">수수료 차감</span><span class="font-medium text-sub tabular-nums">-${formatNumber(feeRounded, 0)}엔</span></div>
        <div class="flex justify-between border-t border-border pt-2 text-sm"><span class="font-semibold text-text">실환급액 (JPY)</span><span class="font-bold text-primary tabular-nums">${formatNumber(netRounded, 0)}엔</span></div>`;
    }

    if (krwBoxEl) {
      krwBoxEl.textContent = `원화 환산: 약 ${formatKrw(out.netRefundKrw)} (환율 ${formatNumber(jpy100RateKrw, 0)}원/100엔 기준) · 엔화 현금을 원화로 다시 바꾸면 스프레드가 한 번 더 붙습니다.`;
    }

    if (warnBoxEl) {
      if (out.feeExceedsTax) {
        warnBoxEl.textContent = '주의: 차감 수수료가 소비세 상당액보다 커서 실환급액이 0엔입니다.';
        warnBoxEl.classList.remove('hidden');
      } else if (out.feeRatioOver20) {
        warnBoxEl.textContent = '주의: 설정한 수수료가 소비세 상당액의 20%를 넘습니다.';
        warnBoxEl.classList.remove('hidden');
      } else {
        warnBoxEl.classList.add('hidden');
      }
    }

    if (mobileLabelEl) mobileLabelEl.textContent = `실환급 (${formatPercent(out.effectiveRatePercent, 1)})`;
    if (mobileValueEl) {
      mobileValueEl.textContent = `${formatNumber(netRounded, 0)}엔 (약 ${formatKrw(out.netRefundKrw)})`;
    }
  };

  numInputs.forEach((el) => {
    el.addEventListener('input', () => {
      const clean = sanitizeDecimal(el.value);
      if (clean !== el.value) el.value = clean;
      render();
    });
  });

  taxRateEls.forEach((r) => r.addEventListener('change', render));

  root.querySelectorAll<HTMLButtonElement>('[data-jp-fee-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pricePct = btn.getAttribute('data-fee-price') ?? '0';
      const taxPct = btn.getAttribute('data-fee-tax') ?? '0';
      feePriceEl.value = pricePct;
      feeTaxEl.value = taxPct;
      render();
    });
  });

  render();
}
