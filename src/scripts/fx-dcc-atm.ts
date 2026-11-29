import { AEON_ATM, FX_CURRENCIES, type FxCurrencyCode } from '../data/atm-fees';
import { formatKrw, formatNumber, formatPercent } from '../lib/format';

export interface FxDccAtmInput {
  currency: FxCurrencyCode;
  amountLocal: number;
  rateKrwPerUnit: number;
  dccOfferKrw: number | null;
  cardFeeRatePercent: number;
  atmAmountLocal: number;
  atmCount: number;
  atmDeviceFeeLocal: number;
  atmCardIssuerFeeKrw: number;
  cashSpreadPercent: number;
}

export interface FxMethodResult {
  key: 'card' | 'dcc' | 'atm' | 'cash';
  label: string;
  subLabel: string;
  totalKrw: number;
  feeKrw: number;
  diffFromBestKrw: number;
  badgeText: string;
  badgeTone: 'success' | 'warn' | 'neutral';
}

export interface FxDccAtmOutput {
  baseKrw: number;
  dccLossKrw: number | null;
  dccMarkupPercent: number | null;
  atmEffectiveFeePercent: number;
  breakEvenAtmAmountLocal: number | null;
  methods: FxMethodResult[];
  bestMethod: FxMethodResult;
}

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export function calculateFxDccAtm(input: FxDccAtmInput): FxDccAtmOutput {
  const meta = FX_CURRENCIES[input.currency];
  const krwPer1 = input.rateKrwPerUnit / meta.perUnit;

  const baseKrw = input.amountLocal * krwPer1;
  const cardFeeKrw = baseKrw * (input.cardFeeRatePercent / 100);
  const cardTotalKrw = baseKrw + cardFeeKrw;

  const hasDcc = input.dccOfferKrw !== null && input.dccOfferKrw > 0;
  const dccTotalKrw = hasDcc ? input.dccOfferKrw! : cardTotalKrw;
  const dccLossKrw = hasDcc ? dccTotalKrw - baseKrw : null;
  const dccMarkupPercent = hasDcc && baseKrw > 0 ? ((dccTotalKrw - baseKrw) / baseKrw) * 100 : null;

  // ATM 인출 비용 계산
  const atmBaseKrw = input.atmAmountLocal * krwPer1;
  const atmDeviceFeeKrw = input.atmCount * input.atmDeviceFeeLocal * krwPer1;
  const atmIssuerFeeKrw = input.atmCount * input.atmCardIssuerFeeKrw;
  const atmTotalFeeKrw = atmDeviceFeeKrw + atmIssuerFeeKrw;
  const atmTotalKrw = atmBaseKrw + atmTotalFeeKrw;
  const atmEffectiveFeePercent = atmBaseKrw > 0 ? (atmTotalFeeKrw / atmBaseKrw) * 100 : 0;

  // 결제 금액 기준 환산 비교를 위해 ATM 수수료율을 결제 금액에 비례 반영한 비교값 또는 직접 비교
  // 단, 지시서 §6-3: ATM 총비용 = 인출액*환율/100 + 인출횟수*(880*환율/100) + 인출횟수*카드사수수료
  const cashFeeKrw = baseKrw * (input.cashSpreadPercent / 100);
  const cashTotalKrw = baseKrw + cashFeeKrw;

  // 손익분기: 880엔 / 스프레드% (1회 인출 기준)
  const totalFeeInLocalPerTx =
    input.atmDeviceFeeLocal + (krwPer1 > 0 ? input.atmCardIssuerFeeKrw / krwPer1 : 0);
  const breakEvenAtmAmountLocal =
    input.cashSpreadPercent > 0 && totalFeeInLocalPerTx > 0
      ? totalFeeInLocalPerTx / (input.cashSpreadPercent / 100)
      : null;

  const rawMethods: Omit<FxMethodResult, 'diffFromBestKrw'>[] = [
    {
      key: 'card',
      label: '현지 통화 카드 결제',
      subLabel: `해외이용 수수료 ${input.cardFeeRatePercent}% 기준`,
      totalKrw: cardTotalKrw,
      feeKrw: cardFeeKrw,
      badgeText: '권장 결제',
      badgeTone: 'success',
    },
    ...(hasDcc
      ? [
          {
            key: 'dcc' as const,
            label: 'DCC 원화 결제',
            subLabel: `마크업 ${formatPercent(dccMarkupPercent ?? 0, 2)}`,
            totalKrw: dccTotalKrw,
            feeKrw: dccLossKrw ?? 0,
            badgeText: (dccLossKrw ?? 0) > cardFeeKrw ? 'DCC 주의' : '제시 금액',
            badgeTone: ((dccLossKrw ?? 0) > cardFeeKrw ? 'warn' : 'neutral') as 'warn' | 'neutral',
          },
        ]
      : []),
    {
      key: 'atm',
      label: `ATM 인출 (${formatNumber(input.atmAmountLocal, 0)}${meta.unitLabel}, ${input.atmCount}회)`,
      subLabel: `실효 수수료 ${formatPercent(atmEffectiveFeePercent, 2)}`,
      totalKrw: atmTotalKrw,
      feeKrw: atmTotalFeeKrw,
      badgeText: `기기 ${formatNumber(input.atmDeviceFeeLocal, 0)}${meta.unitLabel}/회`,
      badgeTone: atmEffectiveFeePercent > 2 ? 'warn' : 'neutral',
    },
    {
      key: 'cash',
      label: '현금 환전',
      subLabel: `환전 스프레드 ${input.cashSpreadPercent}%`,
      totalKrw: cashTotalKrw,
      feeKrw: cashFeeKrw,
      badgeText: '환전 기준',
      badgeTone: 'neutral',
    },
  ];

  // 결제 금액 동일 비교(card vs dcc vs cash) 기준 최저, ATM은 실효 수수료율 기준 안내
  const sameBaseMethods = rawMethods.filter((m) => m.key !== 'atm');
  const minSameBase = Math.min(...sameBaseMethods.map((m) => m.totalKrw));

  const methods: FxMethodResult[] = rawMethods.map((m) => ({
    ...m,
    diffFromBestKrw: m.key === 'atm' ? m.feeKrw : m.totalKrw - minSameBase,
  }));

  const bestMethod = methods.filter((m) => m.key !== 'atm').reduce((best, cur) =>
    cur.totalKrw < best.totalKrw ? cur : best,
  );

  return {
    baseKrw,
    dccLossKrw,
    dccMarkupPercent,
    atmEffectiveFeePercent,
    breakEvenAtmAmountLocal,
    methods,
    bestMethod,
  };
}

export function initFxDccAtmCalculator(): void {
  const root = document.getElementById('fx-dcc-atm-calc');
  if (!root) return;

  const currencyEl = document.getElementById('fx-currency') as HTMLSelectElement | null;
  const amountEl = document.getElementById('fx-amount') as HTMLInputElement | null;
  const rateEl = document.getElementById('fx-rate') as HTMLInputElement | null;
  const dccEl = document.getElementById('fx-dcc-krw') as HTMLInputElement | null;
  const cardRateEl = document.getElementById('fx-card-rate') as HTMLInputElement | null;
  const atmAmountEl = document.getElementById('fx-atm-amount') as HTMLInputElement | null;
  const atmCountEl = document.getElementById('fx-atm-count') as HTMLInputElement | null;
  const atmDeviceFeeEl = document.getElementById('fx-atm-device-fee') as HTMLInputElement | null;
  const atmIssuerFeeEl = document.getElementById('fx-atm-issuer-fee') as HTMLInputElement | null;
  const cashSpreadEl = document.getElementById('fx-cash-spread') as HTMLInputElement | null;

  const errorEl = document.getElementById('calc-error');
  const bannerEl = document.getElementById('fx-banner');
  const bannerSubEl = document.getElementById('fx-banner-sub');
  const dccWarnEl = document.getElementById('fx-dcc-warn');
  const atmNoteEl = document.getElementById('fx-atm-note');
  const cardsEl = document.getElementById('fx-cards');
  const tbodyEl = document.getElementById('fx-tbody');

  const mobileLabelEl = document.getElementById('mobile-bar-label');
  const mobileValueEl = document.getElementById('mobile-bar-value');

  if (
    !currencyEl ||
    !amountEl ||
    !rateEl ||
    !dccEl ||
    !cardRateEl ||
    !atmAmountEl ||
    !atmCountEl ||
    !atmDeviceFeeEl ||
    !atmIssuerFeeEl ||
    !cashSpreadEl
  ) {
    return;
  }

  const decimalInputs = [
    amountEl,
    rateEl,
    dccEl,
    cardRateEl,
    atmAmountEl,
    atmCountEl,
    atmDeviceFeeEl,
    atmIssuerFeeEl,
    cashSpreadEl,
  ];

  const render = () => {
    const currency = (currencyEl.value || 'JPY') as FxCurrencyCode;
    const meta = FX_CURRENCIES[currency];
    const amountLocal = Number.parseFloat(amountEl.value);
    const rateKrwPerUnit = Number.parseFloat(rateEl.value);

    if (
      !Number.isFinite(amountLocal) ||
      amountLocal <= 0 ||
      !Number.isFinite(rateKrwPerUnit) ||
      rateKrwPerUnit <= 0
    ) {
      if (errorEl) {
        errorEl.textContent = '결제 금액과 기준 환율은 0보다 큰 숫자를 입력해 주세요.';
        errorEl.classList.remove('hidden');
      }
      if (bannerEl) bannerEl.textContent = '입력을 확인해 주세요';
      if (bannerSubEl) bannerSubEl.textContent = '—';
      if (cardsEl) cardsEl.innerHTML = '';
      if (tbodyEl) tbodyEl.innerHTML = '';
      if (mobileLabelEl) mobileLabelEl.textContent = '해외결제 · ATM';
      if (mobileValueEl) mobileValueEl.textContent = '입력을 확인해 주세요';
      return;
    }

    if (errorEl) errorEl.classList.add('hidden');

    const dccVal = Number.parseFloat(dccEl.value);
    const dccOfferKrw = Number.isFinite(dccVal) && dccVal > 0 ? dccVal : null;
    const atmAmountLocal = Math.max(0, Number.parseFloat(atmAmountEl.value) || 0);
    const rawCount = Number.parseFloat(atmCountEl.value);
    const atmCount = Number.isFinite(rawCount) && rawCount > 0 ? Math.round(rawCount) : 1;

    const out = calculateFxDccAtm({
      currency,
      amountLocal,
      rateKrwPerUnit,
      dccOfferKrw,
      cardFeeRatePercent: Math.max(0, Number.parseFloat(cardRateEl.value) || 0),
      atmAmountLocal,
      atmCount,
      atmDeviceFeeLocal: Math.max(0, Number.parseFloat(atmDeviceFeeEl.value) || 0),
      atmCardIssuerFeeKrw: Math.max(0, Number.parseFloat(atmIssuerFeeEl.value) || 0),
      cashSpreadPercent: Math.max(0, Number.parseFloat(cashSpreadEl.value) || 0),
    });

    if (bannerEl && bannerSubEl) {
      bannerEl.textContent = `가장 유리한 결제: ${out.bestMethod.label} (${formatKrw(out.bestMethod.totalKrw)})`;
      bannerSubEl.textContent = `기준 원화 환산액 ${formatKrw(out.baseKrw)} · 수수료 ${formatKrw(out.bestMethod.feeKrw)}`;
    }

    if (dccWarnEl) {
      if (out.dccLossKrw !== null && out.dccLossKrw > 0) {
        dccWarnEl.textContent = `DCC 원화 결제를 선택하면 기준 환산액보다 약 ${formatKrw(out.dccLossKrw)} (+${formatPercent(out.dccMarkupPercent ?? 0, 2)}) 더 냅니다. 결제 단말에서 반드시 현지 통화를 고르세요.`;
        dccWarnEl.classList.remove('hidden');
      } else {
        dccWarnEl.classList.add('hidden');
      }
    }

    if (atmNoteEl) {
      const autoTrips =
        currency === 'JPY' && atmAmountLocal > AEON_ATM.perWithdrawalLimitJpy
          ? ` (이온은행 1회 50,000엔 한도 기준 최소 ${Math.ceil(atmAmountLocal / AEON_ATM.perWithdrawalLimitJpy)}회 인출 필요 = 기기 수수료 ${formatNumber(Math.ceil(atmAmountLocal / AEON_ATM.perWithdrawalLimitJpy) * AEON_ATM.feeJpy, 0)}엔)`
          : '';
      const breakEvenText =
        out.breakEvenAtmAmountLocal !== null
          ? ` · 현금 환전 대비 손익분기: 1회 약 ${formatNumber(Math.ceil(out.breakEvenAtmAmountLocal / 1000) * 1000, 0)}${meta.unitLabel} 이상`
          : '';
      atmNoteEl.textContent = `ATM 실효 수수료율: ${formatPercent(out.atmEffectiveFeePercent, 2)}${autoTrips}${breakEvenText}`;
    }

    if (cardsEl) {
      cardsEl.innerHTML = out.methods
        .map((m) => {
          const isBest = m.key === out.bestMethod.key;
          const badgeCls =
            m.badgeTone === 'success'
              ? 'bg-emerald-100 text-emerald-800'
              : m.badgeTone === 'warn'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-surface text-sub';
          const diffText =
            m.key === 'atm'
              ? `총 수수료 ${formatKrw(m.feeKrw)}`
              : isBest
                ? '최저 총액'
                : `최저 대비 +${formatKrw(m.diffFromBestKrw)}`;

          return `<li class="min-h-[72px] rounded-2xl border p-4 ${isBest ? 'border-emerald-300 bg-emerald-50/40' : 'border-border bg-bg'}">
            <div class="flex items-start justify-between gap-2">
              <span class="text-sm font-semibold text-text">${m.label}</span>
              <span class="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeCls}">${isBest ? '최저' : m.badgeText}</span>
            </div>
            <p class="mt-1.5 text-xl font-bold tabular-nums text-text">${formatKrw(m.totalKrw)}</p>
            <p class="mt-1 text-[13px] text-sub">${m.subLabel} · ${diffText}</p>
          </li>`;
        })
        .join('');
    }

    if (tbodyEl) {
      tbodyEl.innerHTML = out.methods
        .map((m) => {
          const isBest = m.key === out.bestMethod.key;
          const diffText =
            m.key === 'atm'
              ? '별도 인출 기준'
              : isBest
                ? '최저'
                : `+${formatKrw(m.diffFromBestKrw)}`;
          return `<tr class="${isBest ? 'bg-primary-weak/40' : ''}">
            <td class="sticky left-0 ${isBest ? 'bg-blue-50' : 'bg-bg'} px-3 py-3 font-semibold text-text">${m.label}</td>
            <td class="px-3 py-3 tabular-nums text-sub">${m.subLabel}</td>
            <td class="px-3 py-3 tabular-nums text-text">${formatKrw(m.feeKrw)}</td>
            <td class="px-3 py-3 font-bold tabular-nums text-text">${formatKrw(m.totalKrw)}</td>
            <td class="px-3 py-3 tabular-nums ${isBest ? 'font-semibold text-success' : 'text-sub'}">${diffText}</td>
          </tr>`;
        })
        .join('');
    }

    if (mobileLabelEl) mobileLabelEl.textContent = `최저 · ${out.bestMethod.label}`;
    if (mobileValueEl) mobileValueEl.textContent = formatKrw(out.bestMethod.totalKrw);
  };

  currencyEl.addEventListener('change', () => {
    const cur = currencyEl.value as FxCurrencyCode;
    const meta = FX_CURRENCIES[cur];
    rateEl.value = String(meta.defaultRateKrw);
    amountEl.value = String(meta.defaultAmount);
    render();
  });

  decimalInputs.forEach((el) => {
    el.addEventListener('input', () => {
      const clean = sanitizeDecimal(el.value);
      if (clean !== el.value) el.value = clean;
      render();
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-atm-fee-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-atm-fee-preset');
      if (v !== null) {
        atmDeviceFeeEl.value = v;
        render();
      }
    });
  });

  render();
}
