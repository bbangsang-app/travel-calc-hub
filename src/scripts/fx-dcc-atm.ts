import { AEON_ATM, FX_CURRENCIES, type FxCurrencyCode } from '../data/atm-fees';
import { formatKrw, formatNumber, formatPercent, formatUsdEn } from '../lib/format';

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
  locale?: 'ko' | 'en';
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
  const isEn = input.locale === 'en';
  const meta = FX_CURRENCIES[input.currency];
  // In ko: rate is KRW per meta.perUnit. In en: rate is target home currency (e.g. USD) per 100 JPY or 1 local unit
  const homePer1 = input.rateKrwPerUnit / meta.perUnit;

  const baseKrw = input.amountLocal * homePer1;
  const cardFeeKrw = baseKrw * (input.cardFeeRatePercent / 100);
  const cardTotalKrw = baseKrw + cardFeeKrw;

  const hasDcc = input.dccOfferKrw !== null && input.dccOfferKrw > 0;
  const dccTotalKrw = hasDcc ? input.dccOfferKrw! : cardTotalKrw;
  const dccLossKrw = hasDcc ? dccTotalKrw - baseKrw : null;
  const dccMarkupPercent = hasDcc && baseKrw > 0 ? ((dccTotalKrw - baseKrw) / baseKrw) * 100 : null;

  const atmBaseKrw = input.atmAmountLocal * homePer1;
  const atmDeviceFeeKrw = input.atmCount * input.atmDeviceFeeLocal * homePer1;
  const atmIssuerFeeKrw = input.atmCount * input.atmCardIssuerFeeKrw;
  const atmTotalFeeKrw = atmDeviceFeeKrw + atmIssuerFeeKrw;
  const atmTotalKrw = atmBaseKrw + atmTotalFeeKrw;
  const atmEffectiveFeePercent = atmBaseKrw > 0 ? (atmTotalFeeKrw / atmBaseKrw) * 100 : 0;

  const cashFeeKrw = baseKrw * (input.cashSpreadPercent / 100);
  const cashTotalKrw = baseKrw + cashFeeKrw;

  const totalFeeInLocalPerTx =
    input.atmDeviceFeeLocal + (homePer1 > 0 ? input.atmCardIssuerFeeKrw / homePer1 : 0);
  const breakEvenAtmAmountLocal =
    input.cashSpreadPercent > 0 && totalFeeInLocalPerTx > 0
      ? totalFeeInLocalPerTx / (input.cashSpreadPercent / 100)
      : null;

  const unit = isEn ? ` ${input.currency}` : meta.unitLabel;

  const rawMethods: Omit<FxMethodResult, 'diffFromBestKrw'>[] = [
    {
      key: 'card',
      label: isEn ? 'Local Currency Card' : '현지 통화 카드 결제',
      subLabel: isEn ? `FX fee ${input.cardFeeRatePercent}%` : `해외이용 수수료 ${input.cardFeeRatePercent}% 기준`,
      totalKrw: cardTotalKrw,
      feeKrw: cardFeeKrw,
      badgeText: isEn ? 'Recommended' : '권장 결제',
      badgeTone: 'success',
    },
    ...(hasDcc
      ? [
          {
            key: 'dcc' as const,
            label: isEn ? 'DCC (Home Currency)' : 'DCC 원화 결제',
            subLabel: isEn
              ? `Markup ${formatPercent(dccMarkupPercent ?? 0, 2, 'en')}`
              : `마크업 ${formatPercent(dccMarkupPercent ?? 0, 2)}`,
            totalKrw: dccTotalKrw,
            feeKrw: dccLossKrw ?? 0,
            badgeText: isEn
              ? (dccLossKrw ?? 0) > cardFeeKrw ? 'Avoid DCC' : 'Offered'
              : (dccLossKrw ?? 0) > cardFeeKrw ? 'DCC 주의' : '제시 금액',
            badgeTone: ((dccLossKrw ?? 0) > cardFeeKrw ? 'warn' : 'neutral') as 'warn' | 'neutral',
          },
        ]
      : []),
    {
      key: 'atm',
      label: isEn
        ? `ATM (${formatNumber(input.atmAmountLocal, 0, 'en')}${unit}, ${input.atmCount}×)`
        : `ATM 인출 (${formatNumber(input.atmAmountLocal, 0)}${unit}, ${input.atmCount}회)`,
      subLabel: isEn
        ? `Effective fee ${formatPercent(atmEffectiveFeePercent, 2, 'en')}`
        : `실효 수수료 ${formatPercent(atmEffectiveFeePercent, 2)}`,
      totalKrw: atmTotalKrw,
      feeKrw: atmTotalFeeKrw,
      badgeText: isEn
        ? input.atmDeviceFeeLocal > 0
          ? `${formatNumber(input.atmDeviceFeeLocal, 0, 'en')}${unit}/tx`
          : 'Operator fee: 0'
        : input.atmDeviceFeeLocal > 0
          ? `기기 ${formatNumber(input.atmDeviceFeeLocal, 0)}${unit}/회`
          : '기기 수수료 0',
      badgeTone: atmEffectiveFeePercent > 2 ? 'warn' : 'neutral',
    },
    {
      key: 'cash',
      label: isEn ? 'Cash Exchange' : '현금 환전',
      subLabel: isEn ? `FX spread ${input.cashSpreadPercent}%` : `환전 스프레드 ${input.cashSpreadPercent}%`,
      totalKrw: cashTotalKrw,
      feeKrw: cashFeeKrw,
      badgeText: isEn ? 'Cash' : '환전 기준',
      badgeTone: 'neutral',
    },
  ];

  const sameBaseMethods = rawMethods.filter((m) => m.key !== 'atm');
  const minSameBase = Math.min(...sameBaseMethods.map((m) => m.totalKrw));

  const methods: FxMethodResult[] = rawMethods.map((m) => ({
    ...m,
    diffFromBestKrw: m.key === 'atm' ? m.feeKrw : m.totalKrw - minSameBase,
  }));

  const bestMethod = methods
    .filter((m) => m.key !== 'atm')
    .reduce((best, cur) => (cur.totalKrw < best.totalKrw ? cur : best));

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

  const isEn = document.documentElement.lang === 'en';
  const formatTarget = (val: number): string => (isEn ? formatUsdEn(val) : formatKrw(val));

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
  const cardsBasisEl = document.getElementById('fx-cards-basis');
  const cardsEl = document.getElementById('fx-cards');
  const tbodyEl = document.getElementById('fx-tbody');

  const aeonBadgeEl = document.getElementById('fx-aeon-badge');
  const atmPresetsEl = document.getElementById('fx-atm-presets');
  const aeonNoteEl = document.getElementById('fx-aeon-note');
  const genericNoteEl = document.getElementById('fx-atm-generic-note');
  const atmDeviceFeeHelpEl = document.getElementById('fx-atm-device-fee-help');
  const atmAmountHelpEl = document.getElementById('fx-atm-amount-help');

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

  const ATM_GENERIC_HELP = {
    ko: {
      device: '이용할 ATM의 기기 수수료(현지 통화). 무료 ATM이면 0',
      amount: '현지 ATM 1회 한도는 기기마다 다릅니다',
    },
    en: {
      device: 'Operator fee charged by your ATM (local currency); 0 for fee-free ATMs',
      amount: 'Per-withdrawal limits vary by ATM operator',
    },
  } as const;

  const syncAtmSettingsForCurrency = (currency: FxCurrencyCode) => {
    const meta = FX_CURRENCIES[currency];
    const isJpy = currency === 'JPY';
    const lang = isEn ? 'en' : 'ko';

    if (aeonBadgeEl) aeonBadgeEl.style.display = isJpy ? '' : 'none';
    atmPresetsEl?.classList.toggle('hidden', !isJpy);
    aeonNoteEl?.classList.toggle('hidden', !isJpy);
    genericNoteEl?.classList.toggle('hidden', isJpy);

    if (atmDeviceFeeHelpEl) {
      atmDeviceFeeHelpEl.textContent = isJpy
        ? isEn
          ? `AEON Bank ${AEON_ATM.feeJpy} JPY from ${AEON_ATM.since}`
          : `${AEON_ATM.since}부터 이온은행 ${AEON_ATM.feeJpy}엔`
        : ATM_GENERIC_HELP[lang].device;
    }
    if (atmAmountHelpEl) {
      atmAmountHelpEl.textContent = isJpy
        ? isEn
          ? `AEON per-withdrawal limit: ${formatNumber(AEON_ATM.perWithdrawalLimitJpy, 0, 'en')} JPY`
          : `이온은행 1회 한도 ${formatNumber(AEON_ATM.perWithdrawalLimitJpy, 0)}엔`
        : ATM_GENERIC_HELP[lang].amount;
    }

    atmDeviceFeeEl.value = isJpy ? String(AEON_ATM.feeJpy) : '0';
    atmAmountEl.value = String(isJpy ? AEON_ATM.perWithdrawalLimitJpy : meta.defaultAmount);
  };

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
        errorEl.textContent = isEn
          ? 'Please enter an amount and exchange rate greater than 0.'
          : '결제 금액과 기준 환율은 0보다 큰 숫자를 입력해 주세요.';
        errorEl.classList.remove('hidden');
      }
      if (bannerEl) bannerEl.textContent = isEn ? 'Check your input' : '입력을 확인해 주세요';
      if (bannerSubEl) bannerSubEl.textContent = '—';
      if (cardsBasisEl) cardsBasisEl.textContent = '';
      if (cardsEl) cardsEl.innerHTML = '';
      if (tbodyEl) tbodyEl.innerHTML = '';
      if (mobileLabelEl) mobileLabelEl.textContent = isEn ? 'FX · DCC · ATM' : '해외결제 · ATM';
      if (mobileValueEl) mobileValueEl.textContent = isEn ? 'Check your input' : '입력을 확인해 주세요';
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
      locale: isEn ? 'en' : 'ko',
    });

    if (bannerEl && bannerSubEl) {
      bannerEl.textContent = isEn
        ? `Lowest cost: ${out.bestMethod.label} (${formatTarget(out.bestMethod.totalKrw)})`
        : `가장 유리한 결제: ${out.bestMethod.label} (${formatTarget(out.bestMethod.totalKrw)})`;
      bannerSubEl.textContent = isEn
        ? `Base value ${formatTarget(out.baseKrw)} · Fees ${formatTarget(out.bestMethod.feeKrw)}`
        : `기준 원화 환산액 ${formatTarget(out.baseKrw)} · 수수료 ${formatTarget(out.bestMethod.feeKrw)}`;
    }

    if (dccWarnEl) {
      if (out.dccLossKrw !== null && out.dccLossKrw > 0) {
        dccWarnEl.textContent = isEn
          ? `Choosing DCC costs ~${formatTarget(out.dccLossKrw)} (+${formatPercent(out.dccMarkupPercent ?? 0, 2, 'en')}) extra. Always choose local currency on the terminal.`
          : `DCC 원화 결제를 선택하면 기준 환산액보다 약 ${formatTarget(out.dccLossKrw)} (+${formatPercent(out.dccMarkupPercent ?? 0, 2)}) 더 냅니다. 결제 단말에서 반드시 현지 통화를 고르세요.`;
        dccWarnEl.classList.remove('hidden');
      } else {
        dccWarnEl.classList.add('hidden');
      }
    }

    if (atmNoteEl) {
      const unitLabel = isEn ? ` ${currency}` : meta.unitLabel;
      const autoTrips =
        currency === 'JPY' && atmAmountLocal > AEON_ATM.perWithdrawalLimitJpy
          ? isEn
            ? ` (At AEON’s 50,000 JPY per-tx cap, this takes ${Math.ceil(atmAmountLocal / AEON_ATM.perWithdrawalLimitJpy)} withdrawals = ${formatNumber(Math.ceil(atmAmountLocal / AEON_ATM.perWithdrawalLimitJpy) * AEON_ATM.feeJpy, 0, 'en')} JPY)`
            : ` (이온은행 1회 50,000엔 한도 기준 최소 ${Math.ceil(atmAmountLocal / AEON_ATM.perWithdrawalLimitJpy)}회 인출 필요 = 기기 수수료 ${formatNumber(Math.ceil(atmAmountLocal / AEON_ATM.perWithdrawalLimitJpy) * AEON_ATM.feeJpy, 0)}엔)`
          : '';
      const breakEvenText =
        out.breakEvenAtmAmountLocal !== null
          ? isEn
            ? ` · Break-even vs cash exchange: ~${formatNumber(Math.ceil(out.breakEvenAtmAmountLocal / 1000) * 1000, 0, 'en')}${unitLabel}+ per withdrawal`
            : ` · 현금 환전 대비 손익분기: 1회 약 ${formatNumber(Math.ceil(out.breakEvenAtmAmountLocal / 1000) * 1000, 0)}${unitLabel} 이상`
          : '';
      atmNoteEl.textContent = isEn
        ? `ATM effective fee: ${formatPercent(out.atmEffectiveFeePercent, 2, 'en')}${autoTrips}${breakEvenText}`
        : `ATM 실효 수수료율: ${formatPercent(out.atmEffectiveFeePercent, 2)}${autoTrips}${breakEvenText}`;
    }

    const unitLabel = isEn ? ` ${currency}` : meta.unitLabel;
    const amountText = `${formatNumber(amountLocal, 0, isEn ? 'en' : 'ko')}${unitLabel}`;
    const atmAmountText = `${formatNumber(atmAmountLocal, 0, isEn ? 'en' : 'ko')}${unitLabel}`;
    const sameBase = atmAmountLocal === amountLocal;

    if (cardsBasisEl) {
      cardsBasisEl.textContent = isEn
        ? `Comparison basis: card payment of ${amountText} · ATM totals below use a separate withdrawal amount`
        : `비교 기준: 결제 금액 ${amountText} · ATM은 별도 인출 금액 기준`;
    }

    const atmBasisNote = isEn
      ? `ATM withdrawal of ${atmAmountText} × ${atmCount} — ${sameBase ? 'the same amount as the card payment above, but withdrawal fees are included' : `a different amount from the ${amountText} payment above`}; excluded from the “lowest” comparison.`
      : `ATM ${atmAmountText} 인출 × ${atmCount}회 — ${sameBase ? '결제 금액과 같은 금액이지만 인출 수수료가 포함돼' : `결제 금액 ${amountText} 대비 다른 인출 금액이라`} ‘최저’ 비교에서 제외됩니다.`;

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
          const diffText = isEn
            ? m.key === 'atm'
              ? `Total fees ${formatTarget(m.feeKrw)}`
              : isBest
                ? 'Lowest total'
                : `+${formatTarget(m.diffFromBestKrw)} vs lowest`
            : m.key === 'atm'
              ? `총 수수료 ${formatTarget(m.feeKrw)}`
              : isBest
                ? '최저 총액'
                : `최저 대비 +${formatTarget(m.diffFromBestKrw)}`;
          const atmTotalLabel =
            m.key === 'atm'
              ? `<p class="mt-1 text-[11px] font-medium text-sub">${atmAmountText} ${isEn ? 'withdrawal' : '인출'} × ${atmCount}</p>`
              : '';
          const atmNote =
            m.key === 'atm'
              ? `<p class="mt-1.5 rounded-lg bg-surface px-2 py-1.5 text-[11px] font-medium leading-snug text-sub">${atmBasisNote}</p>`
              : '';

          return `<li class="min-h-[72px] rounded-2xl border p-4 ${isBest ? 'border-emerald-300 bg-emerald-50/40' : 'border-border bg-bg'}">
            <div class="flex items-start justify-between gap-2">
              <span class="text-sm font-semibold text-text">${m.label}</span>
              <span class="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeCls}">${isBest ? (isEn ? 'Lowest' : '최저') : m.badgeText}</span>
            </div>
            ${atmTotalLabel}
            <p class="mt-1.5 text-xl font-bold tabular-nums text-text">${formatTarget(m.totalKrw)}</p>
            <p class="mt-1 text-[13px] text-sub">${m.subLabel} · ${diffText}</p>
            ${atmNote}
          </li>`;
        })
        .join('');
    }

    if (tbodyEl) {
      tbodyEl.innerHTML = out.methods
        .map((m) => {
          const isBest = m.key === out.bestMethod.key;
          const diffText = isEn
            ? m.key === 'atm' ? 'Separate withdrawal' : isBest ? 'Lowest' : `+${formatTarget(m.diffFromBestKrw)}`
            : m.key === 'atm' ? '별도 인출 기준 · 최저 비교 제외' : isBest ? '최저' : `+${formatTarget(m.diffFromBestKrw)}`;
          return `<tr class="${isBest ? 'bg-primary-weak/40' : ''}">
            <td class="sticky left-0 ${isBest ? 'bg-blue-50' : 'bg-bg'} px-3 py-3 font-semibold text-text">${m.label}</td>
            <td class="px-3 py-3 tabular-nums text-sub">${m.subLabel}</td>
            <td class="px-3 py-3 tabular-nums text-text">${formatTarget(m.feeKrw)}</td>
            <td class="px-3 py-3 font-bold tabular-nums text-text">${formatTarget(m.totalKrw)}</td>
            <td class="px-3 py-3 tabular-nums ${isBest ? 'font-semibold text-success' : 'text-sub'}">${diffText}</td>
          </tr>`;
        })
        .join('');
    }

    if (mobileLabelEl && mobileValueEl) {
      mobileLabelEl.textContent = `${isEn ? 'Lowest' : '최저'} · ${out.bestMethod.label}`;
      mobileValueEl.textContent = formatTarget(out.bestMethod.totalKrw);
    }
  };

  currencyEl.addEventListener('change', () => {
    const cur = currencyEl.value as FxCurrencyCode;
    const meta = FX_CURRENCIES[cur];
    if (isEn) {
      const enRates: Record<FxCurrencyCode, string> = { JPY: '0.67', CNY: '0.14', USD: '1', EUR: '1.08', THB: '0.029' };
      rateEl.value = enRates[cur];
    } else {
      rateEl.value = String(meta.defaultRateKrw);
    }
    amountEl.value = String(meta.defaultAmount);
    syncAtmSettingsForCurrency(cur);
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
      if ((currencyEl.value as FxCurrencyCode) !== 'JPY') return;
      const v = btn.getAttribute('data-atm-fee-preset');
      if (v !== null) {
        atmDeviceFeeEl.value = v;
        render();
      }
    });
  });

  render();
}
