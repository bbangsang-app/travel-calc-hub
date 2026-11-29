import { DIRECT, SIMPLIFIED_RATES } from '../data/customs';
import { formatKrw, formatUsd } from '../lib/format';

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export function calculateCustoms150(params: {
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
      isBelowMinCollection: false,
      simplifiedApparelKrw: 0,
      simplifiedOtherKrw: 0,
    };
  }

  const taxableUsd = priceUsd + shippingUsd;
  const taxableKrw = taxableUsd * usdRateKrw;
  const dutyKrw = taxableKrw * (dutyRatePercent / 100);
  const vatKrw = (taxableKrw + dutyKrw) * DIRECT.vatRate;
  const totalTaxKrw = dutyKrw + vatKrw;
  const isBelowMinCollection = totalTaxKrw > 0 && totalTaxKrw < DIRECT.minCollectionKrw;

  return {
    limitUsd,
    isTaxable: true,
    taxableUsd,
    taxableKrw,
    dutyKrw,
    vatKrw,
    totalTaxKrw,
    totalCostKrw: taxableKrw + totalTaxKrw,
    isBelowMinCollection,
    simplifiedApparelKrw: taxableKrw * SIMPLIFIED_RATES.apparelRate,
    simplifiedOtherKrw: taxableKrw * SIMPLIFIED_RATES.otherRate,
  };
}

export function initCustoms150Calculator(): void {
  const root = document.getElementById('customs-150-calc');
  if (!root) return;

  const dPrice = document.getElementById('d-price-usd') as HTMLInputElement | null;
  const dUsOrigin = document.getElementById('d-us-origin') as HTMLInputElement | null;
  const dShipping = document.getElementById('d-shipping-usd') as HTMLInputElement | null;
  const dDutyRate = document.getElementById('d-duty-rate') as HTMLInputElement | null;
  const dRate = document.getElementById('d-usd-rate') as HTMLInputElement | null;

  const dBadge = document.getElementById('d-status-badge');
  const dHeadline = document.getElementById('d-headline');
  const dBreakdown = document.getElementById('d-breakdown');
  const dMinCollectionNote = document.getElementById('d-min-collection-note');
  const dSimplifiedCompare = document.getElementById('d-simplified-compare');

  const mobileLabelEl = document.getElementById('mobile-bar-label');
  const mobileValueEl = document.getElementById('mobile-bar-value');

  if (!dPrice || !dShipping || !dDutyRate || !dRate) return;

  const render = () => {
    const rawPrice = dPrice.value.trim();
    const priceUsd = Number.parseFloat(rawPrice);
    const usdRateKrw = Number.parseFloat(dRate.value);

    if (!rawPrice || !Number.isFinite(priceUsd) || priceUsd <= 0 || !Number.isFinite(usdRateKrw) || usdRateKrw <= 0) {
      if (dBadge) {
        dBadge.textContent = '입력 확인';
        dBadge.className = 'inline-flex items-center rounded-full bg-surface px-3 py-1 text-xs font-semibold text-sub';
      }
      if (dHeadline) dHeadline.textContent = '물품가격과 환율을 0보다 큰 숫자로 입력해 주세요.';
      if (dBreakdown) dBreakdown.innerHTML = '';
      if (dMinCollectionNote) dMinCollectionNote.classList.add('hidden');
      if (dSimplifiedCompare) dSimplifiedCompare.textContent = '과세 대상 금액을 입력하면 간이세율 비교 금액이 표시됩니다.';
      if (mobileLabelEl) mobileLabelEl.textContent = '해외직구 150';
      if (mobileValueEl) mobileValueEl.textContent = '입력을 확인해 주세요';
      return;
    }

    const out = calculateCustoms150({
      priceUsd,
      isUsOrigin: Boolean(dUsOrigin?.checked),
      shippingUsd: Math.max(0, Number.parseFloat(dShipping.value) || 0),
      dutyRatePercent: Math.max(0, Number.parseFloat(dDutyRate.value) || 0),
      usdRateKrw,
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
          <div class="flex justify-between text-sm"><span class="text-sub">예상 기본관세</span><span class="font-medium text-text tabular-nums">${formatKrw(out.dutyKrw)}</span></div>
          <div class="flex justify-between text-sm"><span class="text-sub">예상 부가가치세 (10%)</span><span class="font-medium text-text tabular-nums">${formatKrw(out.vatKrw)}</span></div>
          <div class="flex justify-between border-t border-border pt-2 text-sm"><span class="font-semibold text-text">총 예상 세금</span><span class="font-bold text-primary tabular-nums">${formatKrw(out.totalTaxKrw)}</span></div>
          <div class="flex justify-between text-sm"><span class="text-sub">세금 포함 총 비용</span><span class="font-bold text-text tabular-nums">${formatKrw(out.totalCostKrw)}</span></div>`;
      }
    }

    if (dMinCollectionNote) {
      dMinCollectionNote.classList.toggle('hidden', !out.isBelowMinCollection);
    }

    if (dSimplifiedCompare) {
      if (out.isTaxable) {
        dSimplifiedCompare.textContent = `입력하신 과세가격(${formatKrw(out.taxableKrw)})에 간이세율을 적용하면 의류·신발(18%) ${formatKrw(out.simplifiedApparelKrw)}, 일반 물품(15%) ${formatKrw(out.simplifiedOtherKrw)} 수준입니다(부가세 별도 가산 없음).`;
      } else {
        dSimplifiedCompare.textContent = '목록통관 면세 구간이므로 세금이 부과되지 않습니다.';
      }
    }

    if (mobileLabelEl && mobileValueEl) {
      if (!out.isTaxable) {
        mobileLabelEl.textContent = `목록통관 (${formatUsd(out.limitUsd)} 이하)`;
        mobileValueEl.textContent = '세금 0원';
      } else {
        mobileLabelEl.textContent = '예상 관·부가세';
        mobileValueEl.textContent = formatKrw(out.totalTaxKrw);
      }
    }
  };

  [dPrice, dShipping, dDutyRate, dRate].forEach((el) => {
    el.addEventListener('input', () => {
      const clean = sanitizeDecimal(el.value);
      if (clean !== el.value) el.value = clean;
      render();
    });
  });

  dUsOrigin?.addEventListener('change', render);

  root.querySelectorAll<HTMLButtonElement>('[data-duty-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rate = btn.getAttribute('data-duty-preset');
      if (rate) {
        dDutyRate.value = rate;
        render();
      }
    });
  });

  render();
}
