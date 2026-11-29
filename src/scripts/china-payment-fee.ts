import { PAYMENT } from '../data/payment-fees';
import { formatCny, formatKrw } from '../lib/format';

export interface PaymentOptionResult {
  key: 'A' | 'B' | 'C' | 'D' | 'E';
  label: string;
  subLabel: string;
  baseKrw: number;
  platformFeeKrw: number;
  cardFeeKrw: number;
  totalFeeKrw: number;
  totalKrw: number;
  savingsVsA: number;
  badgeText: string;
  badgeTone: 'success' | 'warn' | 'neutral';
}

export interface ChinaPaymentCalcOutput {
  amountCny: number;
  rate: number;
  isOverLimit: boolean;
  splitCount: number;
  splitSavingsKrw: number;
  options: PaymentOptionResult[];
  bestOption: PaymentOptionResult;
  bestCoreOption: PaymentOptionResult;
}

export function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export function calculateChinaPaymentFees(params: {
  amountCny: number;
  rate: number;
  cardRatePercent: number;
  cashSpreadPercent: number;
  customFeeKrw: number;
}): ChinaPaymentCalcOutput {
  const { amountCny, rate, cardRatePercent, cashSpreadPercent, customFeeKrw } = params;
  const baseKrw = amountCny * rate;
  const isOverLimit = amountCny > PAYMENT.freeLimitCny;

  const feeCny = isOverLimit ? amountCny * PAYMENT.feeRate : 0;
  const platformFeeKrw = feeCny * rate;
  const cardFeeKrw = baseKrw * (cardRatePercent / 100);

  const totalA = baseKrw + platformFeeKrw + cardFeeKrw;
  const unionpayPlatformFee = PAYMENT.unionpayKrPromo.waived ? 0 : platformFeeKrw;
  const totalB = baseKrw + unionpayPlatformFee + cardFeeKrw;

  const splitCount = isOverLimit ? Math.ceil(amountCny / PAYMENT.freeLimitCny) : 1;
  const totalC = baseKrw + cardFeeKrw;

  const cashFeeKrw = baseKrw * (cashSpreadPercent / 100);
  const totalD = baseKrw + cashFeeKrw;

  const safeCustomFee = Math.max(0, customFeeKrw);
  const totalE = baseKrw + safeCustomFee;

  const options: PaymentOptionResult[] = [
    {
      key: 'A',
      label: 'A. 해외카드 (비자·마스터)',
      subLabel: isOverLimit ? '200위안 초과 · 3% 적용' : '200위안 이하 · 0% 면제',
      baseKrw,
      platformFeeKrw,
      cardFeeKrw,
      totalFeeKrw: platformFeeKrw + cardFeeKrw,
      totalKrw: totalA,
      savingsVsA: 0,
      badgeText: isOverLimit ? '3% 부과' : '수수료 0원',
      badgeTone: isOverLimit ? 'warn' : 'success',
    },
    {
      key: 'B',
      label: 'B. 한국발행 유니온페이',
      subLabel: PAYMENT.unionpayKrPromo.waived
        ? `프로모션 면제 (~${PAYMENT.unionpayKrPromo.until})`
        : '프로모션 종료 기준',
      baseKrw,
      platformFeeKrw: unionpayPlatformFee,
      cardFeeKrw,
      totalFeeKrw: unionpayPlatformFee + cardFeeKrw,
      totalKrw: totalB,
      savingsVsA: totalA - totalB,
      badgeText: unionpayPlatformFee === 0 ? '수수료 0원' : '3% 부과',
      badgeTone: unionpayPlatformFee === 0 ? 'success' : 'warn',
    },
    {
      key: 'C',
      label: `C. 200위안 이하 ${splitCount}회 분할`,
      subLabel: isOverLimit ? `${splitCount}회 분할 시 3% 회피` : '분할 불필요',
      baseKrw,
      platformFeeKrw: 0,
      cardFeeKrw,
      totalFeeKrw: cardFeeKrw,
      totalKrw: totalC,
      savingsVsA: totalA - totalC,
      badgeText: '수수료 0원',
      badgeTone: 'success',
    },
    {
      key: 'D',
      label: 'D. 현금 환전',
      subLabel: `환전 스프레드 ${cashSpreadPercent}% 반영`,
      baseKrw,
      platformFeeKrw: 0,
      cardFeeKrw: cashFeeKrw,
      totalFeeKrw: cashFeeKrw,
      totalKrw: totalD,
      savingsVsA: totalA - totalD,
      badgeText: '현금 기준',
      badgeTone: 'neutral',
    },
    {
      key: 'E',
      label: 'E. 직접 입력',
      subLabel: '사용자 입력 수수료 합산',
      baseKrw,
      platformFeeKrw: safeCustomFee,
      cardFeeKrw: 0,
      totalFeeKrw: safeCustomFee,
      totalKrw: totalE,
      savingsVsA: totalA - totalE,
      badgeText: safeCustomFee === 0 ? '수수료 0원' : '직접 입력',
      badgeTone: safeCustomFee === 0 ? 'success' : 'neutral',
    },
  ];

  // A~D 중 최저가 수단을 기본 추천(직접 입력 E가 0원일 때 왜곡 방지)
  const coreOptions = options.slice(0, 4);
  const bestCoreOption = coreOptions.reduce((best, cur) =>
    cur.totalKrw < best.totalKrw ? cur : best,
  );
  const bestOption = options.reduce((best, cur) =>
    cur.totalKrw < best.totalKrw ? cur : best,
  );

  return {
    amountCny,
    rate,
    isOverLimit,
    splitCount,
    splitSavingsKrw: totalA - totalC,
    options,
    bestOption,
    bestCoreOption,
  };
}

export function initChinaPaymentCalculator(): void {
  const root = document.getElementById('china-payment-calc');
  if (!root) return;

  const amountInput = document.getElementById('cny-amount') as HTMLInputElement | null;
  const rateInput = document.getElementById('cny-rate') as HTMLInputElement | null;
  const cardRateInput = document.getElementById('card-fee-rate') as HTMLInputElement | null;
  const cashSpreadInput = document.getElementById('cash-spread') as HTMLInputElement | null;
  const customFeeInput = document.getElementById('custom-fee-krw') as HTMLInputElement | null;

  const errorBox = document.getElementById('calc-error');
  const resultSection = document.getElementById('calc-results');
  const bannerEl = document.getElementById('calc-banner');
  const bannerSubEl = document.getElementById('calc-banner-sub');
  const gaugeBarEl = document.getElementById('gauge-bar');
  const gaugeBadgeEl = document.getElementById('gauge-badge');
  const gaugeTextEl = document.getElementById('gauge-text');
  const splitBoxEl = document.getElementById('split-guide');
  const tbodyEl = document.getElementById('comparison-tbody');

  if (!amountInput || !rateInput || !cardRateInput || !cashSpreadInput || !customFeeInput) {
    return;
  }

  const inputs = [amountInput, rateInput, cardRateInput, cashSpreadInput, customFeeInput];

  const parseNum = (el: HTMLInputElement, fallback = 0): number => {
    const num = Number.parseFloat(el.value);
    return Number.isFinite(num) ? num : fallback;
  };

  const render = () => {
    const amountCny = parseNum(amountInput, 0);
    const rate = parseNum(rateInput, 0);
    const cardRatePercent = Math.max(0, parseNum(cardRateInput, 0));
    const cashSpreadPercent = Math.max(0, parseNum(cashSpreadInput, 0));
    const customFeeKrw = Math.max(0, parseNum(customFeeInput, 0));

    if (amountCny <= 0 || rate <= 0) {
      if (errorBox) {
        errorBox.textContent = '결제 금액(위안)과 환율(원/위안)은 0보다 큰 숫자를 입력해 주세요.';
        errorBox.classList.remove('hidden');
      }
      if (resultSection) resultSection.classList.add('opacity-50');
      return;
    }

    if (errorBox) errorBox.classList.add('hidden');
    if (resultSection) resultSection.classList.remove('opacity-50');

    const out = calculateChinaPaymentFees({
      amountCny,
      rate,
      cardRatePercent,
      cashSpreadPercent,
      customFeeKrw,
    });

    // 결론 배너
    if (bannerEl && bannerSubEl) {
      const best = out.bestCoreOption;
      if (best.key === 'A' || best.savingsVsA < 1) {
        bannerEl.textContent = `이번 ${formatCny(amountCny)} 결제는 수단 간 수수료 차이가 거의 없습니다 (${formatKrw(best.totalKrw)}).`;
        bannerSubEl.textContent = out.isOverLimit
          ? '200위안을 초과했지만 설정한 수수료 조건에서 총액이 동일합니다.'
          : '200위안 이하 무료 구간이므로 알리페이·위챗페이 3% 수수료가 붙지 않습니다.';
      } else {
        const shortName = best.label.replace(/^([A-E])\.\s*/, '$1(') + ')';
        bannerEl.textContent = `이번 ${formatCny(amountCny)} 결제는 ${shortName}가 A보다 ${formatKrw(best.savingsVsA)} 저렴합니다.`;
        bannerSubEl.textContent = `가장 낮은 예상 총액 ${formatKrw(best.totalKrw)} (A안 해외카드 ${formatKrw(out.options[0].totalKrw)})`;
      }
    }

    // 200위안 게이지 (최대 400위안을 100%로 스케일, 200위안 지점이 50%)
    if (gaugeBarEl && gaugeBadgeEl && gaugeTextEl) {
      const ratio = Math.min(100, Math.round((amountCny / (PAYMENT.freeLimitCny * 2)) * 100));
      gaugeBarEl.style.width = `${ratio}%`;
      if (out.isOverLimit) {
        gaugeBarEl.className = 'h-full rounded-full bg-warn transition-all duration-200';
        gaugeBadgeEl.textContent = '3%가 붙는 구간';
        gaugeBadgeEl.className =
          'inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800';
        gaugeTextEl.textContent = `${formatCny(amountCny)} 입력 — 기준(200위안)을 ${formatCny(amountCny - PAYMENT.freeLimitCny)} 초과해 전체 금액에 3%가 부과됩니다.`;
      } else {
        gaugeBarEl.className = 'h-full rounded-full bg-success transition-all duration-200';
        gaugeBadgeEl.textContent = '수수료 0원 구간';
        gaugeBadgeEl.className =
          'inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800';
        gaugeTextEl.textContent = `${formatCny(amountCny)} 입력 — 무료 한도까지 ${formatCny(PAYMENT.freeLimitCny - amountCny)} 여유가 있습니다.`;
      }
    }

    // 분할 안내
    if (splitBoxEl) {
      if (out.isOverLimit && out.splitSavingsKrw >= 1) {
        splitBoxEl.textContent = `200위안씩 ${out.splitCount}회로 나누어 결제하면 ${formatKrw(out.splitSavingsKrw)} 아낄 수 있습니다 (가맹점 협조 필요).`;
        splitBoxEl.classList.remove('hidden');
      } else {
        splitBoxEl.classList.add('hidden');
      }
    }

    // 비교 표
    if (tbodyEl) {
      tbodyEl.innerHTML = out.options
        .map((opt) => {
          const isBest = opt.key === out.bestCoreOption.key;
          const badgeCls =
            opt.badgeTone === 'success'
              ? 'bg-emerald-100 text-emerald-800'
              : opt.badgeTone === 'warn'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-surface text-sub';

          const feeDetail =
            opt.key === 'D'
              ? `환전 스프레드 ${formatKrw(opt.cardFeeKrw)}`
              : opt.key === 'E'
                ? `직접 입력 ${formatKrw(opt.platformFeeKrw)}`
                : `플랫폼 ${formatKrw(opt.platformFeeKrw)} + 카드 ${formatKrw(opt.cardFeeKrw)}`;

          const savingsText =
            opt.key === 'A'
              ? '기준'
              : opt.savingsVsA > 0
                ? `-${formatKrw(opt.savingsVsA)}`
                : opt.savingsVsA < 0
                  ? `+${formatKrw(Math.abs(opt.savingsVsA))}`
                  : '0원';

          const savingsCls =
            opt.savingsVsA > 0
              ? 'font-semibold text-success'
              : opt.savingsVsA < 0
                ? 'text-warn'
                : 'text-sub';

          return `<tr class="${isBest ? 'bg-primary-weak/50' : ''}">
            <td class="sticky left-0 ${isBest ? 'bg-blue-50' : 'bg-bg'} px-3 py-3 align-top font-semibold text-text">
              <div class="flex flex-col gap-1">
                <span>${opt.label}</span>
                <span class="inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeCls}">${opt.badgeText}</span>
              </div>
            </td>
            <td class="px-3 py-3 align-top tabular-nums text-text">${formatKrw(opt.baseKrw)}</td>
            <td class="px-3 py-3 align-top tabular-nums text-sub">
              <div class="font-medium text-text">${formatKrw(opt.totalFeeKrw)}</div>
              <div class="text-xs text-sub">${feeDetail}</div>
            </td>
            <td class="px-3 py-3 align-top font-bold tabular-nums text-text">${formatKrw(opt.totalKrw)}</td>
            <td class="px-3 py-3 align-top tabular-nums ${savingsCls}">${savingsText}</td>
          </tr>`;
        })
        .join('');
    }
  };

  inputs.forEach((input) => {
    input.addEventListener('input', () => {
      const sanitized = sanitizeDecimal(input.value);
      if (sanitized !== input.value) {
        input.value = sanitized;
      }
      render();
    });
  });

  // 빠른 금액 버튼
  root.querySelectorAll<HTMLButtonElement>('[data-preset-cny]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-preset-cny');
      if (val) {
        amountInput.value = val;
        render();
      }
    });
  });

  render();
}
