import { CUSTOMS, DIRECT } from '../data/customs';
import { VAT, type VatCountryCode } from '../data/tax-refund';
import { formatKrw, formatNumber, formatPercent, formatUsd } from '../lib/format';

export type DutyFreeTab = 'customs' | 'direct' | 'refund';

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

function parseNum(el: HTMLInputElement | null, fallback = 0): number {
  if (!el) return fallback;
  const val = Number.parseFloat(el.value);
  return Number.isFinite(val) ? Math.max(0, val) : fallback;
}

function pulseElement(el: HTMLElement | null): void {
  if (!el) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.classList.remove('ring-2', 'ring-primary/30');
  void el.offsetWidth;
  el.classList.add('ring-2', 'ring-primary/30');
  window.setTimeout(() => {
    el.classList.remove('ring-2', 'ring-primary/30');
  }, 200);
}

// 1. 입국 휴대품 면세 계산
export function calculateCustoms(params: {
  goodsUsd: number;
  alcoholUsd: number;
  alcoholL: number;
  tobaccoPacks: number;
  perfumeMl: number;
  usdRateKrw: number;
  dutyRatePercent: number;
  selfReport: boolean;
}) {
  const {
    goodsUsd,
    alcoholUsd,
    alcoholL,
    tobaccoPacks,
    perfumeMl,
    usdRateKrw,
    dutyRatePercent,
    selfReport,
  } = params;

  const basicExcessUsd = Math.max(0, goodsUsd - CUSTOMS.basicUsd);
  const basicRemainingUsd = Math.max(0, CUSTOMS.basicUsd - goodsUsd);
  const isBasicOver = basicExcessUsd > 0;

  // 주류: 2L 이하 AND 400달러 이하 동시 충족 시 면세, 하나라도 초과하면 해당 주류 전체 과세
  const hasAlcohol = alcoholUsd > 0 || alcoholL > 0;
  const isAlcoholOver =
    hasAlcohol && (alcoholL > CUSTOMS.alcohol.maxL || alcoholUsd > CUSTOMS.alcohol.maxUsd);
  const taxableAlcoholUsd = isAlcoholOver ? alcoholUsd : 0;

  // 담배: 200개비(10갑) 이하 면세
  const tobaccoCigarettes = tobaccoPacks * CUSTOMS.tobaccoPerPack;
  const isTobaccoOver = tobaccoCigarettes > CUSTOMS.tobaccoCigarettes;

  // 향수: 100ml 이하 면세
  const isPerfumeOver = perfumeMl > CUSTOMS.perfumeMl;

  // 간이 추정 세액: 기본 초과분 + 주류 과세분 기준
  const taxableUsd = basicExcessUsd + taxableAlcoholUsd;
  const taxableKrw = taxableUsd * usdRateKrw;
  const dutyRate = dutyRatePercent / 100;
  const rawTaxKrw = taxableKrw * (dutyRate + (1 + dutyRate) * 0.1);

  const discountKrw = selfReport
    ? Math.min(rawTaxKrw * CUSTOMS.selfReport.discountRate, CUSTOMS.selfReport.maxKrw)
    : 0;
  const estimatedTaxKrw = Math.max(0, rawTaxKrw - discountKrw);
  const penaltyTaxKrw = rawTaxKrw * (1 + CUSTOMS.penaltyRate);

  return {
    basicExcessUsd,
    basicRemainingUsd,
    isBasicOver,
    hasAlcohol,
    isAlcoholOver,
    tobaccoCigarettes,
    isTobaccoOver,
    isPerfumeOver,
    taxableUsd,
    rawTaxKrw,
    discountKrw,
    estimatedTaxKrw,
    penaltyTaxKrw,
  };
}

// 2. 해외직구 통관/과세 계산
export function calculateDirectPurchase(params: {
  priceUsd: number;
  isUsOrigin: boolean;
  shippingUsd: number;
  dutyRatePercent: number;
  usdRateKrw: number;
}) {
  const { priceUsd, isUsOrigin, shippingUsd, dutyRatePercent, usdRateKrw } = params;
  const limitUsd = isUsOrigin ? DIRECT.listClearanceUsUsd : DIRECT.listClearanceUsd;
  const isTaxable = priceUsd > limitUsd;

  if (!isTaxable) {
    return {
      limitUsd,
      isTaxable: false,
      taxableUsd: 0,
      taxableKrw: 0,
      dutyKrw: 0,
      vatKrw: 0,
      totalTaxKrw: 0,
      totalCostKrw: (priceUsd + shippingUsd) * usdRateKrw,
    };
  }

  const taxableUsd = priceUsd + shippingUsd;
  const taxableKrw = taxableUsd * usdRateKrw;
  const dutyKrw = taxableKrw * (dutyRatePercent / 100);
  const vatKrw = (taxableKrw + dutyKrw) * DIRECT.vatRate;
  const totalTaxKrw = dutyKrw + vatKrw;

  return {
    limitUsd,
    isTaxable: true,
    taxableUsd,
    taxableKrw,
    dutyKrw,
    vatKrw,
    totalTaxKrw,
    totalCostKrw: taxableKrw + totalTaxKrw,
  };
}

// 3. 해외 택스프리 환급 계산
export function calculateTaxRefund(params: {
  amountLocal: number;
  country: VatCountryCode;
  feeRatePercent: number;
}) {
  const { amountLocal, country, feeRatePercent } = params;
  const vatRate = VAT[country].rate;
  const includedVat = amountLocal * (vatRate / (1 + vatRate));
  const feeRatio = feeRatePercent / 100;
  const expectedRefund = includedVat * (1 - feeRatio);
  const effectiveDiscountPercent = amountLocal > 0 ? (expectedRefund / amountLocal) * 100 : 0;

  return {
    countryMeta: VAT[country],
    includedVat,
    expectedRefund,
    effectiveDiscountPercent,
  };
}

export function initDutyFreeCalculator(): void {
  const root = document.getElementById('duty-free-calc');
  if (!root) return;

  // 탭 전환
  const tabButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-tab-target]'));
  const tabPanels = Array.from(root.querySelectorAll<HTMLElement>('[data-tab-panel]'));

  const activateTab = (target: DutyFreeTab, updateHash = true) => {
    tabButtons.forEach((btn) => {
      const isSelected = btn.getAttribute('data-tab-target') === target;
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      btn.className = isSelected
        ? 'min-h-[44px] flex-1 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors'
        : 'min-h-[44px] flex-1 rounded-xl bg-surface px-3 py-2 text-sm font-semibold text-sub hover:text-text whitespace-nowrap transition-colors';
    });

    tabPanels.forEach((panel) => {
      const isMatch = panel.getAttribute('data-tab-panel') === target;
      panel.classList.toggle('hidden', !isMatch);
    });

    if (updateHash && window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab-target') as DutyFreeTab | null;
      if (target) activateTab(target, true);
    });
  });

  const applyHash = () => {
    const hash = window.location.hash.replace('#', '') as DutyFreeTab;
    if (hash === 'customs' || hash === 'direct' || hash === 'refund') {
      activateTab(hash, false);
    } else {
      activateTab('customs', false);
    }
  };
  window.addEventListener('hashchange', applyHash);
  applyHash();

  // 모든 텍스트 숫자 입력 sanitize
  root.querySelectorAll<HTMLInputElement>('input[inputmode="decimal"]').forEach((input) => {
    input.addEventListener('input', () => {
      const clean = sanitizeDecimal(input.value);
      if (clean !== input.value) input.value = clean;
    });
  });

  // --- 탭 1: 입국 휴대품 면세 ---
  const cGoods = document.getElementById('c-goods-usd') as HTMLInputElement | null;
  const cAlcoholUsd = document.getElementById('c-alcohol-usd') as HTMLInputElement | null;
  const cAlcoholL = document.getElementById('c-alcohol-l') as HTMLInputElement | null;
  const cTobacco = document.getElementById('c-tobacco-packs') as HTMLInputElement | null;
  const cPerfume = document.getElementById('c-perfume-ml') as HTMLInputElement | null;
  const cRate = document.getElementById('c-usd-rate') as HTMLInputElement | null;
  const cDutyRate = document.getElementById('c-duty-rate') as HTMLInputElement | null;
  const cSelfReport = document.getElementById('c-self-report') as HTMLInputElement | null;

  const cResultCard = document.getElementById('c-result-card');
  const cBasicBadge = document.getElementById('c-basic-badge');
  const cBasicText = document.getElementById('c-basic-text');
  const cSpecialList = document.getElementById('c-special-list');
  const cTaxSummary = document.getElementById('c-tax-summary');

  const renderCustoms = () => {
    const out = calculateCustoms({
      goodsUsd: parseNum(cGoods, 0),
      alcoholUsd: parseNum(cAlcoholUsd, 0),
      alcoholL: parseNum(cAlcoholL, 0),
      tobaccoPacks: parseNum(cTobacco, 0),
      perfumeMl: parseNum(cPerfume, 0),
      usdRateKrw: parseNum(cRate, CUSTOMS.defaults.usdRateKrw),
      dutyRatePercent: parseNum(cDutyRate, CUSTOMS.defaults.dutyRatePercent),
      selfReport: Boolean(cSelfReport?.checked),
    });

    if (cBasicBadge && cBasicText) {
      if (out.isBasicOver) {
        cBasicBadge.textContent = `초과 ${formatUsd(out.basicExcessUsd)}`;
        cBasicBadge.className =
          'inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800';
        cBasicText.textContent = `기본 면세 한도(800달러)를 ${formatUsd(out.basicExcessUsd)} 초과했습니다. 초과분에 대해 세관 신고가 필요합니다.`;
      } else {
        cBasicBadge.textContent = '면세';
        cBasicBadge.className =
          'inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800';
        cBasicText.textContent =
          out.basicRemainingUsd === 0
            ? '기본 면세 한도(800달러)에 정확히 도달해 면세 범위입니다.'
            : `기본 면세 한도(800달러) 이내입니다. 남은 여유액: ${formatUsd(out.basicRemainingUsd)}.`;
      }
    }

    if (cSpecialList) {
      const alcoholStatus = !out.hasAlcohol
        ? { badge: '해당 없음', cls: 'bg-surface text-sub', msg: '주류 미구매' }
        : out.isAlcoholOver
          ? {
              badge: '과세 대상',
              cls: 'bg-amber-100 text-amber-800',
              msg: '2L 또는 400달러 초과 — 해당 주류 전체가 과세 대상입니다.',
            }
          : {
              badge: '면세',
              cls: 'bg-emerald-100 text-emerald-800',
              msg: '2L 이하 & 400달러 이하 조건을 모두 충족했습니다.',
            };

      const tobaccoStatus =
        out.tobaccoCigarettes === 0
          ? { badge: '해당 없음', cls: 'bg-surface text-sub', msg: '담배 미구매' }
          : out.isTobaccoOver
            ? {
                badge: '초과',
                cls: 'bg-amber-100 text-amber-800',
                msg: `${out.tobaccoCigarettes}개비 — 200개비(10갑) 초과분 과세 대상`,
              }
            : {
                badge: '면세',
                cls: 'bg-emerald-100 text-emerald-800',
                msg: `${out.tobaccoCigarettes}개비 — 200개비 이하 면세`,
              };

      const perfumeStatus =
        parseNum(cPerfume, 0) === 0
          ? { badge: '해당 없음', cls: 'bg-surface text-sub', msg: '향수 미구매' }
          : out.isPerfumeOver
            ? {
                badge: '초과',
                cls: 'bg-amber-100 text-amber-800',
                msg: '100ml 초과 — 초과 용량 과세 대상',
              }
            : {
                badge: '면세',
                cls: 'bg-emerald-100 text-emerald-800',
                msg: '100ml 이하 면세',
              };

      cSpecialList.innerHTML = [
        { name: '주류 (2L · 400달러)', ...alcoholStatus },
        { name: '담배 (200개비)', ...tobaccoStatus },
        { name: '향수 (100ml)', ...perfumeStatus },
      ]
        .map(
          (item) => `<li class="flex flex-col gap-1 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-sm font-semibold text-text">${item.name}</p>
              <p class="text-xs text-sub">${item.msg}</p>
            </div>
            <span class="inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.cls}">${item.badge}</span>
          </li>`,
        )
        .join('');
    }

    if (cTaxSummary) {
      if (out.taxableUsd > 0) {
        cTaxSummary.innerHTML = `
          <div class="space-y-1.5">
            <p class="text-sm font-semibold text-text">예상 세액 (간이 추정): <span class="text-lg font-bold text-primary tabular-nums">${formatKrw(out.estimatedTaxKrw)}</span></p>
            <p class="text-xs text-sub">
              ${
                cSelfReport?.checked
                  ? `자진신고 감면 30%(-${formatKrw(out.discountKrw)}, 최대 20만 원 한도) 적용 기준입니다.`
                  : `자진신고 시 30% 감면 가능 · 미신고 적발 시 가산세 40% 포함 약 ${formatKrw(out.penaltyTaxKrw)} 예상`
              }
            </p>
            ${
              out.isTobaccoOver || out.isPerfumeOver
                ? '<p class="text-xs text-amber-800">담배(개별소비세 등)·향수 초과분은 품목별 별도 세율이 적용되므로 간이 추정치에 포함되지 않았습니다.</p>'
                : ''
            }
          </div>`;
      } else {
        cTaxSummary.innerHTML =
          '<p class="text-sm font-medium text-emerald-800">기본 물품과 주류가 모두 면세 범위 이내입니다.</p>';
      }
    }

    pulseElement(cResultCard);
  };

  [cGoods, cAlcoholUsd, cAlcoholL, cTobacco, cPerfume, cRate, cDutyRate, cSelfReport].forEach((el) => {
    el?.addEventListener('input', renderCustoms);
    el?.addEventListener('change', renderCustoms);
  });
  renderCustoms();

  // --- 탭 2: 해외직구 통관/과세 ---
  const dPrice = document.getElementById('d-price-usd') as HTMLInputElement | null;
  const dUsOrigin = document.getElementById('d-us-origin') as HTMLInputElement | null;
  const dShipping = document.getElementById('d-shipping-usd') as HTMLInputElement | null;
  const dDutyRate = document.getElementById('d-duty-rate') as HTMLInputElement | null;
  const dRate = document.getElementById('d-usd-rate') as HTMLInputElement | null;

  const dResultCard = document.getElementById('d-result-card');
  const dBadge = document.getElementById('d-status-badge');
  const dHeadline = document.getElementById('d-headline');
  const dBreakdown = document.getElementById('d-breakdown');

  const renderDirect = () => {
    const out = calculateDirectPurchase({
      priceUsd: parseNum(dPrice, 0),
      isUsOrigin: Boolean(dUsOrigin?.checked),
      shippingUsd: parseNum(dShipping, 0),
      dutyRatePercent: parseNum(dDutyRate, DIRECT.defaults.dutyRatePercent),
      usdRateKrw: parseNum(dRate, DIRECT.defaults.usdRateKrw),
    });

    if (dBadge && dHeadline && dBreakdown) {
      if (!out.isTaxable) {
        dBadge.textContent = '목록통관 면세';
        dBadge.className =
          'inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800';
        dHeadline.textContent = `관세·부가세 없음 (목록통관 기준 ${formatUsd(out.limitUsd)} 이하)`;
        dBreakdown.innerHTML = `
          <div class="flex justify-between text-sm"><span class="text-sub">예상 관세 + 부가세</span><span class="font-bold text-success">0원</span></div>
          <div class="flex justify-between text-sm"><span class="text-sub">총 구매 비용(물품+운임 환산)</span><span class="font-semibold text-text tabular-nums">${formatKrw(out.totalCostKrw)}</span></div>`;
      } else {
        dBadge.textContent = '과세 대상';
        dBadge.className =
          'inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800';
        dHeadline.textContent = `목록통관 기준(${formatUsd(out.limitUsd)}) 초과 — 예상 세액 ${formatKrw(out.totalTaxKrw)}`;
        dBreakdown.innerHTML = `
          <div class="flex justify-between text-sm"><span class="text-sub">과세가격 (물품+운임 ${formatUsd(out.taxableUsd)})</span><span class="font-medium text-text tabular-nums">${formatKrw(out.taxableKrw)}</span></div>
          <div class="flex justify-between text-sm"><span class="text-sub">예상 관세</span><span class="font-medium text-text tabular-nums">${formatKrw(out.dutyKrw)}</span></div>
          <div class="flex justify-between text-sm"><span class="text-sub">예상 부가가치세 (10%)</span><span class="font-medium text-text tabular-nums">${formatKrw(out.vatKrw)}</span></div>
          <div class="flex justify-between border-t border-border pt-2 text-sm"><span class="font-semibold text-text">총 예상 세금</span><span class="font-bold text-primary tabular-nums">${formatKrw(out.totalTaxKrw)}</span></div>
          <div class="flex justify-between text-sm"><span class="text-sub">세금 포함 총 비용</span><span class="font-bold text-text tabular-nums">${formatKrw(out.totalCostKrw)}</span></div>`;
      }
    }

    pulseElement(dResultCard);
  };

  [dPrice, dUsOrigin, dShipping, dDutyRate, dRate].forEach((el) => {
    el?.addEventListener('input', renderDirect);
    el?.addEventListener('change', renderDirect);
  });

  root.querySelectorAll<HTMLButtonElement>('[data-duty-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rate = btn.getAttribute('data-duty-preset');
      if (rate && dDutyRate) {
        dDutyRate.value = rate;
        renderDirect();
      }
    });
  });
  renderDirect();

  // --- 탭 3: 해외 택스프리 환급 ---
  const rAmount = document.getElementById('r-amount-local') as HTMLInputElement | null;
  const rCountry = document.getElementById('r-country') as HTMLSelectElement | null;
  const rFeeRange = document.getElementById('r-fee-percent') as HTMLInputElement | null;
  const rFeeValue = document.getElementById('r-fee-value');

  const rResultCard = document.getElementById('r-result-card');
  const rHeadline = document.getElementById('r-headline');
  const rBreakdown = document.getElementById('r-breakdown');

  const renderRefund = () => {
    const country = (rCountry?.value || 'JP') as VatCountryCode;
    const feeRatePercent = rFeeRange ? Number.parseFloat(rFeeRange.value) : 30;
    if (rFeeValue) rFeeValue.textContent = `${feeRatePercent}%`;

    const out = calculateTaxRefund({
      amountLocal: parseNum(rAmount, 0),
      country,
      feeRatePercent,
    });

    if (rHeadline && rBreakdown) {
      const cur = out.countryMeta.currency;
      rHeadline.textContent = `예상 환급액: 약 ${formatNumber(out.expectedRefund, 2)} ${cur} (실질 할인율 ${formatPercent(out.effectiveDiscountPercent, 1)})`;
      rBreakdown.innerHTML = `
        <div class="flex justify-between text-sm"><span class="text-sub">선택 국가 VAT율</span><span class="font-medium text-text">${out.countryMeta.label} ${formatPercent(out.countryMeta.rate * 100, 0)}</span></div>
        <div class="flex justify-between text-sm"><span class="text-sub">구매액에 포함된 세액</span><span class="font-medium text-text tabular-nums">${formatNumber(out.includedVat, 2)} ${cur}</span></div>
        <div class="flex justify-between text-sm"><span class="text-sub">환급 대행 수수료 (${feeRatePercent}%)</span><span class="font-medium text-sub tabular-nums">-${formatNumber(out.includedVat - out.expectedRefund, 2)} ${cur}</span></div>
        <div class="flex justify-between border-t border-border pt-2 text-sm"><span class="font-semibold text-text">예상 실수령 환급액</span><span class="font-bold text-primary tabular-nums">${formatNumber(out.expectedRefund, 2)} ${cur}</span></div>`;
    }

    pulseElement(rResultCard);
  };

  [rAmount, rCountry, rFeeRange].forEach((el) => {
    el?.addEventListener('input', renderRefund);
    el?.addEventListener('change', renderRefund);
  });
  renderRefund();
}
