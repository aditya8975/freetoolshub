import { describe, expect, it } from 'vitest';
import { calculateEMI, calculateGratuity, calculateGST, calculateIndianIncomeTax } from '../utils/indianFinance';

describe('Indian Financial Calculation Engine', () => {
  it('applies full Section 87A rebate for salaried income up to 12.75L in New Regime', () => {
    const res = calculateIndianIncomeTax({ grossIncome: 1275000, salaried: true, ageGroup: 'below60' });
    expect(res.newRegime.taxable).toBe(1200000);
    expect(res.newRegime.total).toBe(0);
  });

  it('computes New Regime tax accurately for 25L salaried income', () => {
    const res = calculateIndianIncomeTax({ grossIncome: 2500000, salaried: true, ageGroup: 'below60' });
    expect(res.newRegime.slabTax).toBe(307500);
    expect(res.newRegime.cess).toBe(12300);
    expect(res.newRegime.total).toBe(319800);
  });

  it('computes statutory gratuity with >6 month rounding', () => {
    const res = calculateGratuity(50000, 10, 7);
    expect(res.effectiveYears).toBe(11);
    expect(res.gratuity).toBe(317308);
  });

  it('computes GST inclusive and exclusive accurately', () => {
    const ex = calculateGST(10000, 18, false, true);
    expect(ex.cgst).toBe(900);
    expect(ex.sgst).toBe(900);
    expect(ex.total).toBe(11800);

    const inc = calculateGST(11800, 18, true, false);
    expect(inc.base).toBe(10000);
    expect(inc.igst).toBe(1800);
  });

  it('computes EMI correctly', () => {
    const res = calculateEMI(1000000, 10, 10);
    expect(res.emi).toBe(13215);
  });
});
