export interface TaxInput {
  grossIncome: number;
  salaried: boolean;
  ageGroup: 'below60' | 'senior' | 'super';
  ded80C?: number;
  ded80D?: number;
  dedHRA?: number;
  dedHomeLoan?: number;
  dedOther?: number;
}

export interface TaxComparisonResult {
  newRegime: { stdDed: number; taxable: number; slabTax: number; rebate: number; surcharge: number; cess: number; total: number };
  oldRegime: { totalDed: number; taxable: number; slabTax: number; rebate: number; surcharge: number; cess: number; total: number };
  recommended: 'New Tax Regime' | 'Old Tax Regime';
  savings: number;
}

export function calculateIndianIncomeTax(input: TaxInput): TaxComparisonResult {
  const gross = Math.max(0, Number(input.grossIncome) || 0);

  // New Tax Regime u/s 115BAC (FY 2025-26 / AY 2026-27 & FY 2026-27)
  const newStdDed = input.salaried ? 75000 : 0;
  const newTaxable = Math.max(0, gross - newStdDed);
  const newSlabs: Array<[number, number]> = [
    [400000, 0], [800000, 0.05], [1200000, 0.10],
    [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]
  ];
  let newSlabTax = 0;
  let prev = 0;
  for (const [limit, rate] of newSlabs) {
    if (newTaxable > prev) {
      newSlabTax += (Math.min(newTaxable, limit) - prev) * rate;
      prev = limit;
    }
  }
  let newRebate = 0;
  let newAfterRebate = newSlabTax;
  if (newTaxable <= 1200000) {
    newRebate = Math.min(newSlabTax, 60000);
    newAfterRebate = Math.max(0, newSlabTax - newRebate);
  } else {
    const excess = newTaxable - 1200000;
    if (newAfterRebate > excess) {
      newRebate = newAfterRebate - excess;
      newAfterRebate = excess;
    }
  }
  const newSurchargeRate = newTaxable > 20000000 ? 0.25 : newTaxable > 10000000 ? 0.15 : newTaxable > 5000000 ? 0.10 : 0;
  const newSurcharge = newAfterRebate * newSurchargeRate;
  const newCess = (newAfterRebate + newSurcharge) * 0.04;
  const newTotal = Math.round(newAfterRebate + newSurcharge + newCess);

  // Old Tax Regime
  const oldStdDed = input.salaried ? 50000 : 0;
  const totalOldDed =
    oldStdDed +
    Math.min(150000, Math.max(0, input.ded80C || 0)) +
    Math.max(0, input.ded80D || 0) +
    Math.max(0, input.dedHRA || 0) +
    Math.min(200000, Math.max(0, input.dedHomeLoan || 0)) +
    Math.max(0, input.dedOther || 0);
  const oldTaxable = Math.max(0, gross - totalOldDed);
  const exempt = input.ageGroup === 'super' ? 500000 : input.ageGroup === 'senior' ? 300000 : 250000;
  let oldSlabTax = 0;
  if (oldTaxable > exempt) {
    if (exempt < 500000) oldSlabTax += Math.max(0, Math.min(oldTaxable, 500000) - exempt) * 0.05;
    if (oldTaxable > 500000) oldSlabTax += Math.max(0, Math.min(oldTaxable, 1000000) - 500000) * 0.20;
    if (oldTaxable > 1000000) oldSlabTax += (oldTaxable - 1000000) * 0.30;
  }
  const oldRebate = oldTaxable <= 500000 ? Math.min(oldSlabTax, 12500) : 0;
  const oldAfterRebate = Math.max(0, oldSlabTax - oldRebate);
  const oldSurchargeRate = oldTaxable > 50000000 ? 0.37 : oldTaxable > 20000000 ? 0.25 : oldTaxable > 10000000 ? 0.15 : oldTaxable > 5000000 ? 0.10 : 0;
  const oldSurcharge = oldAfterRebate * oldSurchargeRate;
  const oldCess = (oldAfterRebate + oldSurcharge) * 0.04;
  const oldTotal = Math.round(oldAfterRebate + oldSurcharge + oldCess);

  return {
    newRegime: { stdDed: newStdDed, taxable: newTaxable, slabTax: Math.round(newSlabTax), rebate: Math.round(newRebate), surcharge: Math.round(newSurcharge), cess: Math.round(newCess), total: newTotal },
    oldRegime: { totalDed: totalOldDed, taxable: oldTaxable, slabTax: Math.round(oldSlabTax), rebate: Math.round(oldRebate), surcharge: Math.round(oldSurcharge), cess: Math.round(oldCess), total: oldTotal },
    recommended: newTotal <= oldTotal ? 'New Tax Regime' : 'Old Tax Regime',
    savings: Math.abs(oldTotal - newTotal)
  };
}

export function calculateEMI(principal: number, annualRate: number, years: number) {
  const P = Math.max(0, principal);
  const r = Math.max(0, annualRate) / 1200;
  const n = Math.max(1, Math.round(years * 12));
  const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPayment = emi * n;
  return { emi: Math.round(emi), totalInterest: Math.round(totalPayment - P), totalPayment: Math.round(totalPayment) };
}

export function calculateGratuity(monthlyWages: number, completedYears: number, extraMonths: number) {
  const effYears = Math.max(0, Math.floor(completedYears)) + (extraMonths > 6 ? 1 : 0);
  const gratuity = Math.round((Math.max(0, monthlyWages) * 15 * effYears) / 26);
  return { effectiveYears: effYears, gratuity, taxExemptLimit: Math.min(gratuity, 2000000) };
}

export function calculateGST(amount: number, ratePercent: number, inclusive: boolean, intraState: boolean) {
  const base = inclusive ? amount / (1 + ratePercent / 100) : amount;
  const gst = inclusive ? amount - base : (amount * ratePercent) / 100;
  return {
    base: Number(base.toFixed(2)),
    gst: Number(gst.toFixed(2)),
    cgst: intraState ? Number((gst / 2).toFixed(2)) : 0,
    sgst: intraState ? Number((gst / 2).toFixed(2)) : 0,
    igst: intraState ? 0 : Number(gst.toFixed(2)),
    total: Number((base + gst).toFixed(2))
  };
}
