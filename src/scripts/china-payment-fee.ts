import { isUnionpayPromoActive, PAYMENT } from '../data/payment-fees';
import { formatCny, formatKrw, formatNumber } from '../lib/format';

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
  locale?: 'ko' | 'en';
}): ChinaPaymentCalcOutput {
  const { amountCny, rate, cardRatePercent, cashSpreadPercent, customFeeKrw, locale = 'ko' } = params;
  const isEn = locale === 'en';
  const baseKrw = amountCny * rate;
  const isOverLimit = amountCny > PAYMENT.freeLimitCny;

  const feeCny = isOverLimit ? amountCny * PAYMENT.feeRate : 0;
  const platformFeeKrw = feeCny * rate;
  const cardFeeKrw = baseKrw * (cardRatePercent / 100);

  const promoActive = isUnionpayPromoActive();
  const totalA = baseKrw + platformFeeKrw + cardFeeKrw;
  const unionpayPlatformFee = promoActive ? 0 : platformFeeKrw;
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
      label: isEn ? 'A. Foreign Card (Visa / MC)' : 'A. 해외카드 (비자·마스터)',
      subLabel: isEn
        ? isOverLimit ? 'Over 200 CNY · 3% fee' : 'Up to 200 CNY · 0% fee'
        : isOverLimit ? '200위안 초과 · 3% 적용' : '200위안 이하 · 0% 면제',
      baseKrw,
      platformFeeKrw,
      cardFeeKrw,
      totalFeeKrw: platformFeeKrw + cardFeeKrw,
      totalKrw: totalA,
      savingsVsA: 0,
      badgeText: isEn ? (isOverLimit ? '3% fee' : '0 fee') : (isOverLimit ? '3% 부과' : '수수료 0원'),
      badgeTone: isOverLimit ? 'warn' : 'success',
    },
    {
      key: 'B',
      label: isEn ? 'B. UnionPay (Promo)' : 'B. 한국발행 유니온페이',
      subLabel: isEn
        ? promoActive ? `Waiver promo (~${PAYMENT.unionpayKrPromo.until})` : 'Promo ended'
        : promoActive
          ? `프로모션 면제 (~${PAYMENT.unionpayKrPromo.until} 확인분)`
          : `프로모션 종료 (${PAYMENT.unionpayKrPromo.until})`,
      baseKrw,
      platformFeeKrw: unionpayPlatformFee,
      cardFeeKrw,
      totalFeeKrw: unionpayPlatformFee + cardFeeKrw,
      totalKrw: totalB,
      savingsVsA: totalA - totalB,
      badgeText: isEn ? (unionpayPlatformFee === 0 ? '0 fee' : '3% fee') : (unionpayPlatformFee === 0 ? '수수료 0원' : '3% 부과'),
      badgeTone: unionpayPlatformFee === 0 ? 'success' : 'warn',
    },
    {
      key: 'C',
      label: isEn ? `C. Split ≤200 CNY (${splitCount}×)` : `C. 200위안 이하 ${splitCount}회 분할`,
      subLabel: isEn
        ? isOverLimit ? `Avoid 3% via ${splitCount} payments` : 'No split needed'
        : isOverLimit ? `${splitCount}회 분할 시 3% 회피` : '분할 불필요',
      baseKrw,
      platformFeeKrw: 0,
      cardFeeKrw,
      totalFeeKrw: cardFeeKrw,
      totalKrw: totalC,
      savingsVsA: totalA - totalC,
      badgeText: isEn ? '0 fee' : '수수료 0원',
      badgeTone: 'success',
    },
    {
      key: 'D',
      label: isEn ? 'D. Cash Exchange' : 'D. 현금 환전',
      subLabel: isEn ? `FX spread ${cashSpreadPercent}%` : `환전 스프레드 ${cashSpreadPercent}% 반영`,
      baseKrw,
      platformFeeKrw: 0,
      cardFeeKrw: cashFeeKrw,
      totalFeeKrw: cashFeeKrw,
      totalKrw: totalD,
      savingsVsA: totalA - totalD,
      badgeText: isEn ? 'Cash' : '현금 기준',
      badgeTone: 'neutral',
    },
    {
      key: 'E',
      label: isEn ? 'E. Custom Fee' : 'E. 직접 입력',
      subLabel: isEn ? 'Custom fee added' : '사용자 입력 수수료 합산',
      baseKrw,
      platformFeeKrw: safeCustomFee,
      cardFeeKrw: 0,
      totalFeeKrw: safeCustomFee,
      totalKrw: totalE,
      savingsVsA: totalA - totalE,
      badgeText: isEn ? (safeCustomFee === 0 ? '0 fee' : 'Custom') : (safeCustomFee === 0 ? '수수료 0원' : '직접 입력'),
      badgeTone: safeCustomFee === 0 ? 'success' : 'neutral',
    },
  ];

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

  const isEn = document.documentElement.lang === 'en';
  const formatTarget = (val: number): string =>
    isEn ? `${formatNumber(val, 2, 'en')} USD` : formatKrw(val);

  const amountInput = document.getElementById('cny-amount') as HTMLInputElement | null;
  const rateInput = document.getElementById('cny-rate') as HTMLInputElement | null;
  const cardRateInput = document.getElementById('card-fee-rate') as HTMLInputElement | null;
  const cashSpreadInput = document.getElementById('cash-spread') as HTMLInputElement | null;
  const customFeeInput = document.getElementById('custom-fee-krw') as HTMLInputElement | null;

  const errorBox = document.getElementById('calc-error');
  const bannerEl = document.getElementById('calc-banner');
  const bannerSubEl = document.getElementById('calc-banner-sub');
  const gaugeBarEl = document.getElementById('gauge-bar');
  const gaugeBadgeEl = document.getElementById('gauge-badge');
  const gaugeTextEl = document.getElementById('gauge-text');
  const splitBoxEl = document.getElementById('split-guide');
  const cardsEl = document.getElementById('comparison-cards');
  const tbodyEl = document.getElementById('comparison-tbody');

  const mobileLabelEl = document.getElementById('mobile-bar-label');
  const mobileValueEl = document.getElementById('mobile-bar-value');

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
        errorBox.textContent = isEn
          ? 'Please enter an amount (CNY) and exchange rate greater than 0.'
          : '결제 금액(위안)과 환율(원/위안)은 0보다 큰 숫자를 입력해 주세요.';
        errorBox.classList.remove('hidden');
      }
      if (bannerEl) bannerEl.textContent = isEn ? 'Check your input' : '입력을 확인해 주세요';
      if (bannerSubEl) bannerSubEl.textContent = '—';
      if (gaugeTextEl) gaugeTextEl.textContent = '—';
      if (splitBoxEl) splitBoxEl.classList.add('hidden');
      if (cardsEl) cardsEl.innerHTML = '';
      if (tbodyEl) tbodyEl.innerHTML = '';
      if (mobileLabelEl) mobileLabelEl.textContent = isEn ? 'China Payment Fees' : '중국 결제 수수료';
      if (mobileValueEl) mobileValueEl.textContent = isEn ? 'Check your input' : '입력을 확인해 주세요';
      return;
    }

    if (errorBox) errorBox.classList.add('hidden');

    const out = calculateChinaPaymentFees({
      amountCny,
      rate,
      cardRatePercent,
      cashSpreadPercent,
      customFeeKrw,
      locale: isEn ? 'en' : 'ko',
    });

    if (bannerEl && bannerSubEl) {
      const best = out.bestCoreOption;
      const cnyStr = formatCny(amountCny, isEn ? 'en' : 'ko');
      if (best.key === 'A' || best.savingsVsA < (isEn ? 0.01 : 1)) {
        bannerEl.textContent = isEn
          ? `For ${cnyStr}, total costs are nearly identical (${formatTarget(best.totalKrw)}).`
          : `이번 ${cnyStr} 결제는 수단 간 수수료 차이가 거의 없습니다 (${formatTarget(best.totalKrw)}).`;
        bannerSubEl.textContent = isEn
          ? out.isOverLimit
            ? 'Above 200 CNY, but totals match under current fee inputs.'
            : 'At or below 200 CNY: 0% Alipay/WeChat platform fee applies.'
          : out.isOverLimit
            ? '200위안을 초과했지만 설정한 수수료 조건에서 총액이 동일합니다.'
            : '200위안 이하 무료 구간이므로 알리페이·위챗페이 3% 수수료가 붙지 않습니다.';
      } else {
        bannerEl.textContent = isEn
          ? `For ${cnyStr}, ${best.label} saves ${formatTarget(best.savingsVsA)} vs Option A.`
          : `이번 ${cnyStr} 결제는 ${best.label.replace(/^([A-E])\.\s*/, '$1(') + ')'}가 A보다 ${formatTarget(best.savingsVsA)} 저렴합니다.`;
        bannerSubEl.textContent = isEn
          ? `Lowest total: ${formatTarget(best.totalKrw)} (Option A: ${formatTarget(out.options[0].totalKrw)})`
          : `가장 낮은 예상 총액 ${formatTarget(best.totalKrw)} (A안 해외카드 ${formatTarget(out.options[0].totalKrw)})`;
      }
    }

    if (gaugeBarEl && gaugeBadgeEl && gaugeTextEl) {
      const ratio = Math.min(100, Math.round((amountCny / (PAYMENT.freeLimitCny * 2)) * 100));
      gaugeBarEl.style.width = `${ratio}%`;
      if (out.isOverLimit) {
        gaugeBarEl.className = 'h-full rounded-full bg-warn transition-all duration-200';
        gaugeBadgeEl.textContent = isEn ? '3% fee tier' : '3%가 붙는 구간';
        gaugeBadgeEl.className =
          'inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800';
        gaugeTextEl.textContent = isEn
          ? `${formatCny(amountCny, 'en')} exceeds 200 CNY by ${formatCny(amountCny - PAYMENT.freeLimitCny, 'en')} — 3% applies to the entire amount.`
          : `${formatCny(amountCny)} 입력 — 기준(200위안)을 ${formatCny(amountCny - PAYMENT.freeLimitCny)} 초과해 전체 금액에 3%가 부과됩니다.`;
      } else {
        gaugeBarEl.className = 'h-full rounded-full bg-success transition-all duration-200';
        gaugeBadgeEl.textContent = isEn ? '0% fee tier' : '수수료 0원 구간';
        gaugeBadgeEl.className =
          'inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800';
        gaugeTextEl.textContent = isEn
          ? `${formatCny(amountCny, 'en')} — ${formatCny(PAYMENT.freeLimitCny - amountCny, 'en')} remaining under the 200 CNY fee-free cap.`
          : `${formatCny(amountCny)} 입력 — 무료 한도까지 ${formatCny(PAYMENT.freeLimitCny - amountCny)} 여유가 있습니다.`;
      }
    }

    if (splitBoxEl) {
      if (out.isOverLimit && out.splitSavingsKrw >= (isEn ? 0.01 : 1)) {
        splitBoxEl.textContent = isEn
          ? `Splitting into ${out.splitCount} payments of ≤200 CNY saves ${formatTarget(out.splitSavingsKrw)} (if merchant allows).`
          : `200위안씩 ${out.splitCount}회로 나누어 결제하면 ${formatTarget(out.splitSavingsKrw)} 아낄 수 있습니다 (가맹점 협조 필요).`;
        splitBoxEl.classList.remove('hidden');
      } else {
        splitBoxEl.classList.add('hidden');
      }
    }

    if (cardsEl) {
      cardsEl.innerHTML = out.options
        .map((opt) => {
          const isBest = opt.key === out.bestCoreOption.key;
          const badgeCls =
            opt.badgeTone === 'success'
              ? 'bg-emerald-100 text-emerald-800'
              : opt.badgeTone === 'warn'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-surface text-sub';

          const savingsText = isEn
            ? opt.key === 'A'
              ? 'Baseline'
              : opt.savingsVsA > 0
                ? `Saves ${formatTarget(opt.savingsVsA)} vs A`
                : `+${formatTarget(Math.abs(opt.savingsVsA))} vs A`
            : opt.key === 'A'
              ? '기준 수단'
              : opt.savingsVsA > 0
                ? `A 대비 ${formatTarget(opt.savingsVsA)} 절감`
                : opt.savingsVsA < 0
                  ? `A 대비 +${formatTarget(Math.abs(opt.savingsVsA))}`
                  : 'A와 동일';

          const feeDetail = isEn
            ? `Platform ${formatTarget(opt.platformFeeKrw)} + Card/FX ${formatTarget(opt.cardFeeKrw)}`
            : opt.key === 'D'
              ? `환전 스프레드 ${formatTarget(opt.cardFeeKrw)}`
              : opt.key === 'E'
                ? `직접 입력 ${formatTarget(opt.platformFeeKrw)}`
                : `플랫폼 ${formatTarget(opt.platformFeeKrw)} + 카드 ${formatTarget(opt.cardFeeKrw)}`;

          return `<li class="min-h-[72px] rounded-2xl border p-4 ${isBest ? 'border-emerald-300 bg-emerald-50/40' : 'border-border bg-bg'}">
            <div class="flex items-start justify-between gap-2">
              <span class="text-sm font-semibold text-text">${opt.label}</span>
              <span class="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeCls}">${isBest ? (isEn ? 'Lowest' : '최저') : opt.badgeText}</span>
            </div>
            <p class="mt-1.5 text-xl font-bold tabular-nums text-text">${formatTarget(opt.totalKrw)}</p>
            <p class="mt-1 text-[13px] text-sub">${isEn ? 'Fees' : '수수료'} ${formatTarget(opt.totalFeeKrw)} · ${savingsText}</p>
            <details class="mt-2 text-xs text-sub">
              <summary class="flex min-h-[44px] cursor-pointer items-center font-medium hover:text-primary sm:min-h-0">${isEn ? 'Fee breakdown' : '수수료 상세 보기'}</summary>
              <p class="mt-1 pt-1">${isEn ? 'Base' : '원화 환산액'} ${formatTarget(opt.baseKrw)} / ${feeDetail}</p>
            </details>
          </li>`;
        })
        .join('');
    }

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

          const feeDetail = isEn
            ? `Platform ${formatTarget(opt.platformFeeKrw)} + Card ${formatTarget(opt.cardFeeKrw)}`
            : opt.key === 'D'
              ? `환전 스프레드 ${formatTarget(opt.cardFeeKrw)}`
              : opt.key === 'E'
                ? `직접 입력 ${formatTarget(opt.platformFeeKrw)}`
                : `플랫폼 ${formatTarget(opt.platformFeeKrw)} + 카드 ${formatTarget(opt.cardFeeKrw)}`;

          const savingsText =
            opt.key === 'A'
              ? isEn ? 'Baseline' : '기준'
              : opt.savingsVsA > 0
                ? `-${formatTarget(opt.savingsVsA)}`
                : opt.savingsVsA < 0
                  ? `+${formatTarget(Math.abs(opt.savingsVsA))}`
                  : isEn ? '0' : '0원';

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
            <td class="px-3 py-3 align-top tabular-nums text-text">${formatTarget(opt.baseKrw)}</td>
            <td class="px-3 py-3 align-top tabular-nums text-sub">
              <div class="font-medium text-text">${formatTarget(opt.totalFeeKrw)}</div>
              <div class="text-xs text-sub">${feeDetail}</div>
            </td>
            <td class="px-3 py-3 align-top font-bold tabular-nums text-text">${formatTarget(opt.totalKrw)}</td>
            <td class="px-3 py-3 align-top tabular-nums ${savingsCls}">${savingsText}</td>
          </tr>`;
        })
        .join('');
    }

    if (mobileLabelEl && mobileValueEl) {
      mobileLabelEl.textContent = `${isEn ? 'Lowest' : '최저'} · ${out.bestCoreOption.label.replace(/^[A-E]\.\s*/, '')}`;
      mobileValueEl.textContent = formatTarget(out.bestCoreOption.totalKrw);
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
