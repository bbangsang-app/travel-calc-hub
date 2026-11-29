import { CUSTOMS } from '../data/customs';
import { formatKrw, formatUsd } from '../lib/format';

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

export function calculateCustoms800(params: {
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

  const hasAlcohol = alcoholUsd > 0 || alcoholL > 0;
  const isAlcoholOver =
    hasAlcohol && (alcoholL > CUSTOMS.alcohol.maxL || alcoholUsd > CUSTOMS.alcohol.maxUsd);
  const taxableAlcoholUsd = isAlcoholOver ? alcoholUsd : 0;

  const tobaccoCigarettes = tobaccoPacks * CUSTOMS.tobaccoPerPack;
  const isTobaccoOver = tobaccoCigarettes > CUSTOMS.tobaccoCigarettes;
  const isPerfumeOver = perfumeMl > CUSTOMS.perfumeMl;

  const taxableUsd = basicExcessUsd + taxableAlcoholUsd;
  const taxableKrw = taxableUsd * usdRateKrw;
  const dutyRate = dutyRatePercent / 100;
  const rawTaxKrw = taxableKrw * (dutyRate + (1 + dutyRate) * 0.1);

  const discountKrw = selfReport
    ? Math.min(rawTaxKrw * CUSTOMS.selfReport.discountRate, CUSTOMS.selfReport.maxKrw)
    : 0;
  const estimatedTaxKrw = Math.max(0, rawTaxKrw - discountKrw);
  const penaltyTaxKrw = rawTaxKrw * (1 + CUSTOMS.penaltyRate);
  const isBelowMinCollection = estimatedTaxKrw > 0 && estimatedTaxKrw < CUSTOMS.minCollectionKrw;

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
    isBelowMinCollection,
  };
}

export function initDutyFree800Calculator(): void {
  const root = document.getElementById('duty-free-800-calc');
  if (!root) return;

  const cGoods = document.getElementById('c-goods-usd') as HTMLInputElement | null;
  const cAlcoholUsd = document.getElementById('c-alcohol-usd') as HTMLInputElement | null;
  const cAlcoholL = document.getElementById('c-alcohol-l') as HTMLInputElement | null;
  const cTobacco = document.getElementById('c-tobacco-packs') as HTMLInputElement | null;
  const cPerfume = document.getElementById('c-perfume-ml') as HTMLInputElement | null;
  const cRate = document.getElementById('c-usd-rate') as HTMLInputElement | null;
  const cDutyRate = document.getElementById('c-duty-rate') as HTMLInputElement | null;
  const cSelfReport = document.getElementById('c-self-report') as HTMLInputElement | null;

  const cBasicBadge = document.getElementById('c-basic-badge');
  const cBasicText = document.getElementById('c-basic-text');
  const cSpecialList = document.getElementById('c-special-list');
  const cTaxSummary = document.getElementById('c-tax-summary');

  const mobileLabelEl = document.getElementById('mobile-bar-label');
  const mobileValueEl = document.getElementById('mobile-bar-value');

  const render = () => {
    const out = calculateCustoms800({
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
              out.isBelowMinCollection
                ? '<p class="text-xs text-emerald-800">산출세액이 10,000원 미만(소액 징수 면제)이면 실제로는 고지되지 않을 수 있습니다.</p>'
                : ''
            }
          </div>`;
      } else {
        cTaxSummary.innerHTML =
          '<p class="text-sm font-medium text-emerald-800">기본 물품과 주류가 모두 면세 범위 이내입니다.</p>';
      }
    }

    if (mobileLabelEl && mobileValueEl) {
      if (out.taxableUsd > 0) {
        mobileLabelEl.textContent = `초과 ${formatUsd(out.taxableUsd)} · 예상 세액`;
        mobileValueEl.textContent = formatKrw(out.estimatedTaxKrw);
      } else if (out.isTobaccoOver || out.isPerfumeOver) {
        mobileLabelEl.textContent = '별도 한도 초과 품목 있음';
        mobileValueEl.textContent = '세관 신고 확인';
      } else {
        mobileLabelEl.textContent = `기본 면세 여유 ${formatUsd(out.basicRemainingUsd)}`;
        mobileValueEl.textContent = '면세 (0원)';
      }
    }
  };

  root.querySelectorAll<HTMLInputElement>('input[inputmode="decimal"]').forEach((el) => {
    el.addEventListener('input', () => {
      const clean = sanitizeDecimal(el.value);
      if (clean !== el.value) el.value = clean;
      render();
    });
  });

  cSelfReport?.addEventListener('change', render);
  render();
}
