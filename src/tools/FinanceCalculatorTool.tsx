import React, { useMemo, useState } from 'react';
import { ToolDef } from '../registry/tools';
import { calculateEMI, calculateGratuity, calculateGST, calculateIndianIncomeTax } from '../utils/indianFinance';
import { copyToClipboard, exportPdfReport, fmtINR, fmtINR2 } from '../utils/helpers';

export const FinanceCalculatorTool: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const mode = tool.mode;
  const p = tool.preset || {};
  const [a, setA] = useState(Number(p.p) || (mode === 'sip' || mode === 'rd' ? 10000 : mode === 'tax' ? 1500000 : mode === 'salary' ? 1200000 : mode === 'gratuity' || mode === 'hra' || mode === 'pf' ? 50000 : mode === 'gst' ? 10000 : 2500000));
  const [b, setB] = useState(Number(p.r) || (mode === 'sip' ? 12 : mode === 'rd' || mode === 'fd' ? 7.25 : mode === 'gst' ? 18 : mode === 'tax' ? 150000 : mode === 'gratuity' ? 7 : 8.75));
  const [c, setC] = useState(Number(p.y) || (mode === 'gratuity' ? 8 : mode === 'hra' ? 18000 : mode === 'salary' ? 200 : 15));
  const [d, setD] = useState(mode === 'tax' ? 100000 : 1);
  const [flag, setFlag] = useState(true);
  const [copied, setCopied] = useState(false);

  const disclaimer = 'Illustrative financial estimate based on FY 2025-26 / AY 2026-27 Indian rules. Verify statutory filings with a Chartered Accountant.';

  const computed = useMemo(() => {
    if (mode === 'emi') {
      const r = calculateEMI(a, b, c);
      return {
        cards: [{ l: 'Monthly EMI', v: fmtINR(r.emi) }, { l: 'Total Interest', v: fmtINR(r.totalInterest) }, { l: 'Total Payment', v: fmtINR(r.totalPayment) }],
        rows: [{ label: 'Loan Principal', value: fmtINR(a) }, { label: 'Interest Rate', value: `${b}% p.a.` }, { label: 'Tenure', value: `${c} Years` }, { label: 'Monthly EMI', value: fmtINR(r.emi), bold: true }, { label: 'Total Interest', value: fmtINR(r.totalInterest) }, { label: 'Total Payable', value: fmtINR(r.totalPayment), bold: true }]
      };
    }
    if (mode === 'sip' || mode === 'rd') {
      const r = b / 1200, n = Math.max(1, c * 12), inv = a * n;
      const fv = r === 0 ? inv : a * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
      return {
        cards: [{ l: 'Maturity Value', v: fmtINR(fv) }, { l: 'Total Invested', v: fmtINR(inv) }, { l: 'Est. Returns', v: fmtINR(fv - inv) }],
        rows: [{ label: 'Monthly Deposit', value: fmtINR(a) }, { label: 'Expected Return', value: `${b}% p.a.` }, { label: 'Duration', value: `${c} Years` }, { label: 'Total Invested', value: fmtINR(inv) }, { label: 'Wealth Gained', value: fmtINR(fv - inv) }, { label: 'Final Corpus', value: fmtINR(fv), bold: true }]
      };
    }
    if (mode === 'tax') {
      const t = calculateIndianIncomeTax({ grossIncome: a, salaried: flag, ageGroup: 'below60', ded80C: b, dedHRA: d });
      return {
        cards: [{ l: 'New Regime Tax (FY 25-26)', v: fmtINR(t.newRegime.total) }, { l: 'Old Regime Tax', v: fmtINR(t.oldRegime.total) }, { l: `Winner: ${t.recommended}`, v: `Saves ${fmtINR(t.savings)}` }],
        rows: [
          { label: 'New Regime Taxable Income', value: fmtINR(t.newRegime.taxable) },
          { label: 'New Regime 87A Rebate / Relief', value: '- ' + fmtINR(t.newRegime.rebate) },
          { label: 'New Regime Total Tax (incl. 4% Cess)', value: fmtINR(t.newRegime.total), bold: true },
          { label: 'Old Regime Taxable Income', value: fmtINR(t.oldRegime.taxable) },
          { label: 'Old Regime Total Tax (incl. 4% Cess)', value: fmtINR(t.oldRegime.total), bold: true }
        ]
      };
    }
    if (mode === 'gst') {
      const g = calculateGST(a, b, !flag, d === 1);
      return {
        cards: [{ l: 'Grand Total', v: fmtINR2(g.total) }, { l: `Total GST (${b}%)`, v: fmtINR2(g.gst) }, { l: 'Taxable Base', v: fmtINR2(g.base) }],
        rows: [
          { label: 'Taxable Value', value: fmtINR2(g.base) },
          ...(d === 1 ? [{ label: `CGST (${b / 2}%)`, value: fmtINR2(g.cgst) }, { label: `SGST (${b / 2}%)`, value: fmtINR2(g.sgst) }] : [{ label: `IGST (${b}%)`, value: fmtINR2(g.igst) }]),
          { label: 'Grand Total', value: fmtINR2(g.total), bold: true }
        ]
      };
    }
    if (mode === 'gratuity') {
      const g = calculateGratuity(a, b, c);
      return {
        cards: [{ l: 'Statutory Gratuity', v: fmtINR(g.gratuity) }, { l: 'Years Counted', v: `${g.effectiveYears} Yrs` }, { l: 'Tax-Exempt Limit', v: fmtINR(g.taxExemptLimit) }],
        rows: [{ label: 'Monthly Wages (Basic + DA)', value: fmtINR(a) }, { label: 'Effective Years', value: String(g.effectiveYears) }, { label: 'Gratuity Payable', value: fmtINR(g.gratuity), bold: true }]
      };
    }
    if (mode === 'margin') {
      const profit = b - a;
      const marginPct = b > 0 ? (profit / b) * 100 : 0;
      const markupPct = a > 0 ? (profit / a) * 100 : 0;
      return {
        cards: [
          { l: 'Profit Margin', v: `${marginPct.toFixed(2)}%` },
          { l: 'Markup %', v: `${markupPct.toFixed(2)}%` },
          { l: 'Net Profit', v: fmtINR2(profit) }
        ],
        rows: [
          { label: 'Cost Price', value: fmtINR2(a) },
          { label: 'Selling Price', value: fmtINR2(b) },
          { label: 'Net Profit', value: fmtINR2(profit), bold: true },
          { label: 'Profit Margin', value: `${marginPct.toFixed(2)}%`, bold: true }
        ]
      };
    }
    if (mode === 'breakeven') {
      const contrib = Math.max(1, b - c);
      const units = Math.ceil(a / contrib);
      return {
        cards: [
          { l: 'Break-Even Units', v: `${units.toLocaleString('en-IN')}` },
          { l: 'Break-Even Revenue', v: fmtINR(units * b) },
          { l: 'Contribution / Unit', v: fmtINR2(contrib) }
        ],
        rows: [
          { label: 'Fixed Costs', value: fmtINR(a) },
          { label: 'Selling Price / Unit', value: fmtINR2(b) },
          { label: 'Variable Cost / Unit', value: fmtINR2(c) },
          { label: 'Break-Even Units', value: `${units.toLocaleString('en-IN')} units`, bold: true }
        ]
      };
    }
    if (mode === 'percentage') {
      const val = (a * b) / 100;
      return {
        cards: [
          { l: `${b}% of ${a}`, v: val.toLocaleString('en-IN', { maximumFractionDigits: 4 }) },
          { l: 'Added (+%)', v: (a + val).toFixed(2) },
          { l: 'Discounted (-%)', v: (a - val).toFixed(2) }
        ],
        rows: [
          { label: 'Base Value', value: String(a) },
          { label: 'Percentage', value: `${b}%` },
          { label: 'Result', value: val.toFixed(4), bold: true }
        ]
      };
    }
      if (mode === 'salary') {
      const annualPf = 21600, annualPt = c * 12, gross = Math.max(0, a - annualPf);
      const tax = calculateIndianIncomeTax({ grossIncome: gross, salaried: true, ageGroup: 'below60' }).newRegime.total;
      const net = Math.max(0, gross - annualPf - annualPt - tax);
      return {
        cards: [{ l: 'Monthly In-Hand', v: fmtINR(net / 12) }, { l: 'Annual Take-Home', v: fmtINR(net) }, { l: 'Annual Income Tax', v: fmtINR(tax) }],
        rows: [{ label: 'Annual CTC', value: fmtINR(a) }, { label: 'Employee + Employer EPF', value: '- ' + fmtINR(annualPf * 2) }, { label: 'Professional Tax', value: '- ' + fmtINR(annualPt) }, { label: 'Income Tax (New Regime)', value: '- ' + fmtINR(tax) }, { label: 'Est. Monthly In-Hand', value: fmtINR(net / 12), bold: true }]
      };
    }
    // General compounding / lumpsum / fd / si / inflation / margin / breakeven / percentage
    const fv = mode === 'si' ? a + (a * b * c) / 100 : a * Math.pow(1 + b / 100, c);
    return {
      cards: [{ l: 'Calculated Value', v: fmtINR(fv) }, { l: 'Base Amount', v: fmtINR(a) }, { l: 'Net Gain / Diff', v: fmtINR(fv - a) }],
      rows: [{ label: 'Input Value', value: fmtINR(a) }, { label: 'Rate (%)', value: `${b}%` }, { label: 'Period / Factor', value: String(c) }, { label: 'Final Output', value: fmtINR(fv), bold: true }]
    };
  }, [mode, a, b, c, d, flag]);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4 text-xs">
        <label className="block font-semibold">
          {mode === 'tax' ? 'Annual Gross Income (₹)' : mode === 'salary' ? 'Annual CTC (₹)' : mode === 'gst' ? 'Amount (₹)' : mode === 'gratuity' ? 'Monthly Basic + DA (₹)' : mode === 'sip' || mode === 'rd' ? 'Monthly Deposit (₹)' : 'Principal / Amount (₹)'}
          <input type="number" value={a} onChange={e => setA(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm bg-white dark:bg-slate-800" />
        </label>
        <label className="block font-semibold">
          {mode === 'tax' ? 'Old Regime 80C Deductions (₹)' : mode === 'gst' ? 'GST Rate (%)' : mode === 'gratuity' ? 'Completed Years' : 'Rate (% p.a.)'}
          <input type="number" step="0.1" value={b} onChange={e => setB(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm bg-white dark:bg-slate-800" />
        </label>
        <label className="block font-semibold">
          {mode === 'tax' ? 'Old Regime HRA + 80D (₹)' : mode === 'salary' ? 'Monthly Prof. Tax (₹)' : mode === 'gratuity' ? 'Extra Months (0-11)' : mode === 'gst' ? 'Supply (1=Intra, 0=Inter)' : 'Years / Period'}
          <input type="number" value={mode === 'tax' || mode === 'gst' ? d : c} onChange={e => (mode === 'tax' || mode === 'gst' ? setD(Number(e.target.value)) : setC(Number(e.target.value)))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm bg-white dark:bg-slate-800" />
        </label>
      </div>

      {(mode === 'tax' || mode === 'gst') && (
        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input type="checkbox" checked={flag} onChange={e => setFlag(e.target.checked)} />
          {mode === 'tax' ? 'Salaried / Pensioner (Apply ₹75,000 New / ₹50,000 Old Standard Deduction)' : 'Add GST (Exclusive) — uncheck for Reverse / Inclusive GST'}
        </label>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        {computed.cards.map((card, idx) => (
          <div key={card.l} className={`p-4 rounded-2xl border ${idx === 0 ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800' : 'bg-slate-50 dark:bg-slate-800/60'}`}>
            <div className="text-xs text-slate-500">{card.l}</div>
            <div className="text-2xl font-extrabold mt-1">{card.v}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border overflow-hidden">
        <table className="w-full text-sm">
          <tbody className="divide-y">
            {computed.rows.map(r => (
              <tr key={r.label} className={r.bold ? 'bg-slate-50 dark:bg-slate-800 font-bold' : ''}>
                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{r.label}</td>
                <td className="px-4 py-2.5 text-right font-mono">{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button type="button" onClick={async () => { await copyToClipboard(computed.rows.map(r => `${r.label}: ${r.value}`).join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1800); }} className="px-4 py-2 rounded-xl border text-xs font-semibold">{copied ? 'Copied!' : 'Copy Result'}</button>
          <button type="button" onClick={() => exportPdfReport(tool.name, 'FreeTools Hub Report', computed.rows, disclaimer)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Download PDF Report</button>
        </div>
        <p className="text-[11px] text-slate-500">{disclaimer}</p>
      </div>
    </div>
  );
};
