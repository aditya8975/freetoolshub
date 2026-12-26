import React, { useState } from 'react';
import { ToolDef } from '../registry/tools';
import { exportPdfReport, fmtINR2, numberToIndianWords } from '../utils/helpers';

interface LineItem { desc: string; hsn: string; qty: number; rate: number; disc: number; gst: number; }

export const InvoiceGeneratorTool: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const isPayslip = tool.engine === 'payslip';
  const [bizName, setBizName] = useState('Apex Digital Solutions Pvt. Ltd.');
  const [bizAddr, setBizAddr] = useState('402 Business Park, Baner Road, Pune, Maharashtra 411045');
  const [bizGstin, setBizGstin] = useState('27AABCA1234F1Z5');
  const [bizState, setBizState] = useState('Maharashtra');
  const [invNo, setInvNo] = useState('INV-2026-001');
  const [invDate, setInvDate] = useState(new Date().toISOString().slice(0, 10));
  const [custName, setCustName] = useState('Horizon Retail Enterprises');
  const [custAddr, setCustAddr] = useState('18 MG Road, Bengaluru, Karnataka 560001');
  const [placeOfSupply, setPlaceOfSupply] = useState('Maharashtra');
  const [items, setItems] = useState<LineItem[]>([
    { desc: 'Web Application Development', hsn: '998314', qty: 1, rate: 25000, disc: 0, gst: 18 },
    { desc: 'Cloud Hosting & SSL Setup', hsn: '998315', qty: 1, rate: 6000, disc: 500, gst: 18 }
  ]);

  // Payslip fields
  const [empName, setEmpName] = useState('Rohan Deshmukh');
  const [empId, setEmpId] = useState('EMP-1042');
  const [basic, setBasic] = useState(40000);
  const [hra, setHra] = useState(16000);
  const [spec, setSpec] = useState(24000);
  const [epf, setEpf] = useState(1800);
  const [pt, setPt] = useState(200);
  const [tds, setTds] = useState(0);

  if (isPayslip) {
    const gross = basic + hra + spec;
    const ded = epf + pt + tds;
    const net = Math.max(0, gross - ded);
    return (
      <div className="grid lg:grid-cols-12 gap-6 text-xs">
        <div className="lg:col-span-5 space-y-2.5">
          <input value={bizName} onChange={e => setBizName(e.target.value)} className="w-full rounded-lg border px-3 py-2 bg-white dark:bg-slate-800" />
          <div className="grid grid-cols-2 gap-2">
            <input value={empName} onChange={e => setEmpName(e.target.value)} placeholder="Employee Name" className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
            <input value={empId} onChange={e => setEmpId(e.target.value)} placeholder="Employee ID" className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
            <label>Basic (₹)<input type="number" value={basic} onChange={e => setBasic(Number(e.target.value))} className="w-full rounded border px-2 py-1 mt-0.5 bg-white dark:bg-slate-800" /></label>
            <label>HRA (₹)<input type="number" value={hra} onChange={e => setHra(Number(e.target.value))} className="w-full rounded border px-2 py-1 mt-0.5 bg-white dark:bg-slate-800" /></label>
            <label>Special Allow. (₹)<input type="number" value={spec} onChange={e => setSpec(Number(e.target.value))} className="w-full rounded border px-2 py-1 mt-0.5 bg-white dark:bg-slate-800" /></label>
            <label>EPF (₹)<input type="number" value={epf} onChange={e => setEpf(Number(e.target.value))} className="w-full rounded border px-2 py-1 mt-0.5 bg-white dark:bg-slate-800" /></label>
            <label>Prof. Tax (₹)<input type="number" value={pt} onChange={e => setPt(Number(e.target.value))} className="w-full rounded border px-2 py-1 mt-0.5 bg-white dark:bg-slate-800" /></label>
            <label>TDS (₹)<input type="number" value={tds} onChange={e => setTds(Number(e.target.value))} className="w-full rounded border px-2 py-1 mt-0.5 bg-white dark:bg-slate-800" /></label>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => exportPdfReport(`Salary Slip - ${empName}`, `${bizName} (${empId})`, [
              { label: 'Basic Salary', value: fmtINR2(basic) }, { label: 'HRA', value: fmtINR2(hra) }, { label: 'Special Allowance', value: fmtINR2(spec) },
              { label: 'Gross Earnings', value: fmtINR2(gross), bold: true },
              { label: 'Employee EPF', value: '- ' + fmtINR2(epf) }, { label: 'Professional Tax', value: '- ' + fmtINR2(pt) }, { label: 'TDS', value: '- ' + fmtINR2(tds) },
              { label: 'Net Take-Home Pay', value: fmtINR2(net), bold: true }
            ])} className="flex-1 py-2.5 rounded-xl bg-amber-600 text-white font-bold">Download PDF</button>
            <button type="button" onClick={() => window.print()} className="px-4 py-2.5 rounded-xl border font-semibold">Print</button>
          </div>
        </div>
        <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-950 p-4 rounded-2xl">
          <div id="print-area" className="bg-white text-slate-900 p-6 rounded-xl shadow">
            <div className="text-center border-b pb-3 mb-4"><div className="text-lg font-extrabold">{bizName}</div><div className="text-slate-500">Monthly Salary Slip</div></div>
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg mb-4"><div><strong>Employee:</strong> {empName}</div><div><strong>ID:</strong> {empId}</div></div>
            <div className="grid grid-cols-2 gap-4">
              <div><div className="font-bold border-b pb-1 mb-1">Earnings</div><div>Basic: {fmtINR2(basic)}</div><div>HRA: {fmtINR2(hra)}</div><div>Special: {fmtINR2(spec)}</div><div className="font-bold pt-1">Gross: {fmtINR2(gross)}</div></div>
              <div><div className="font-bold border-b pb-1 mb-1">Deductions</div><div>EPF: {fmtINR2(epf)}</div><div>PT: {fmtINR2(pt)}</div><div>TDS: {fmtINR2(tds)}</div><div className="font-bold pt-1">Total: {fmtINR2(ded)}</div></div>
            </div>
            <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 flex justify-between items-center">
              <div><div className="font-bold text-amber-800">Net Pay</div><div>{numberToIndianWords(net)}</div></div>
              <div className="text-xl font-extrabold text-amber-700">{fmtINR2(net)}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isIntra = bizState === placeOfSupply;
  let sub = 0, cgst = 0, sgst = 0, igst = 0;
  const rows = items.map(it => {
    const taxable = Math.max(0, it.qty * it.rate - it.disc);
    const tax = taxable * (it.gst / 100);
    sub += taxable;
    if (isIntra) { cgst += tax / 2; sgst += tax / 2; } else { igst += tax; }
    return { ...it, taxable, total: taxable + tax };
  });
  const grand = sub + cgst + sgst + igst;
  const states = ['Maharashtra', 'Karnataka', 'Delhi', 'Gujarat', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal', 'Other'];

  const downloadPdf = () => {
    const pdfRows: Array<{ label: string; value: string; bold?: boolean }> = rows.map(r => ({ label: `${r.desc} (HSN ${r.hsn}, ${r.qty} × ${r.rate}, GST ${r.gst}%)`, value: fmtINR2(r.total) }));
    pdfRows.push({ label: 'Taxable Subtotal', value: fmtINR2(sub) });
    if (isIntra) pdfRows.push({ label: 'CGST', value: fmtINR2(cgst) }, { label: 'SGST', value: fmtINR2(sgst) });
    else pdfRows.push({ label: 'IGST', value: fmtINR2(igst) });
    pdfRows.push({ label: 'Grand Total', value: fmtINR2(grand), bold: true });
    pdfRows.push({ label: 'Amount in Words', value: numberToIndianWords(grand) });
    exportPdfReport(`${tool.mode} #${invNo}`, `${bizName} (GSTIN: ${bizGstin}) → ${custName}`, pdfRows);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 text-xs items-start">
      <div className="lg:col-span-5 space-y-3">
        <div className="p-3.5 rounded-xl border space-y-2">
          <div className="font-bold text-sm">Seller Details</div>
          <input value={bizName} onChange={e => setBizName(e.target.value)} className="w-full rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
          <input value={bizAddr} onChange={e => setBizAddr(e.target.value)} className="w-full rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
          <div className="grid grid-cols-2 gap-2">
            <input value={bizGstin} onChange={e => setBizGstin(e.target.value)} placeholder="GSTIN" className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
            <select value={bizState} onChange={e => setBizState(e.target.value)} className="rounded-lg border px-2 py-1.5 bg-white dark:bg-slate-800">{states.map(s => <option key={s}>{s}</option>)}</select>
          </div>
        </div>
        <div className="p-3.5 rounded-xl border space-y-2">
          <div className="font-bold text-sm">Customer &amp; Supply</div>
          <div className="grid grid-cols-2 gap-2">
            <input value={invNo} onChange={e => setInvNo(e.target.value)} className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
            <input type="date" value={invDate} onChange={e => setInvDate(e.target.value)} className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
          </div>
          <input value={custName} onChange={e => setCustName(e.target.value)} className="w-full rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
          <input value={custAddr} onChange={e => setCustAddr(e.target.value)} className="w-full rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
          <select value={placeOfSupply} onChange={e => setPlaceOfSupply(e.target.value)} className="w-full rounded-lg border px-2 py-1.5 bg-white dark:bg-slate-800">{states.map(s => <option key={s}>{s}</option>)}</select>
        </div>
        <div className="p-3.5 rounded-xl border space-y-2">
          <div className="flex justify-between items-center"><span className="font-bold text-sm">Line Items</span><button type="button" onClick={() => setItems([...items, { desc: 'New Item', hsn: '998314', qty: 1, rate: 1000, disc: 0, gst: 18 }])} className="text-amber-600 font-bold">+ Add Item</button></div>
          {items.map((it, i) => (
            <div key={i} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 border space-y-1.5">
              <input value={it.desc} onChange={e => setItems(items.map((x, idx) => idx === i ? { ...x, desc: e.target.value } : x))} className="w-full rounded border px-2 py-1 bg-white dark:bg-slate-900" />
              <div className="grid grid-cols-4 gap-1.5">
                <input value={it.hsn} onChange={e => setItems(items.map((x, idx) => idx === i ? { ...x, hsn: e.target.value } : x))} placeholder="HSN" className="rounded border px-1.5 py-1 bg-white dark:bg-slate-900" />
                <input type="number" value={it.qty} onChange={e => setItems(items.map((x, idx) => idx === i ? { ...x, qty: Number(e.target.value) } : x))} className="rounded border px-1.5 py-1 bg-white dark:bg-slate-900" />
                <input type="number" value={it.rate} onChange={e => setItems(items.map((x, idx) => idx === i ? { ...x, rate: Number(e.target.value) } : x))} className="rounded border px-1.5 py-1 bg-white dark:bg-slate-900" />
                <select value={it.gst} onChange={e => setItems(items.map((x, idx) => idx === i ? { ...x, gst: Number(e.target.value) } : x))} className="rounded border px-1 py-1 bg-white dark:bg-slate-900">{[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}</select>
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={downloadPdf} className="flex-1 py-2.5 rounded-xl bg-amber-600 text-white font-bold">Download PDF</button>
          <button type="button" onClick={() => window.print()} className="px-4 py-2.5 rounded-xl border font-semibold">Print A4</button>
        </div>
      </div>

      <div className="lg:col-span-7 bg-slate-200/70 dark:bg-slate-950 p-4 rounded-2xl overflow-x-auto">
        <div id="print-area" className="bg-white text-slate-900 p-7 rounded-xl shadow">
          <div className="flex justify-between border-b-2 border-amber-600 pb-4">
            <div><div className="text-lg font-extrabold">{bizName}</div><div className="text-slate-600 max-w-xs">{bizAddr}</div><div className="font-semibold mt-1">GSTIN: {bizGstin}</div></div>
            <div className="text-right"><div className="text-base font-extrabold text-amber-700 uppercase">{tool.mode}</div><div>No: <strong>{invNo}</strong></div><div>Date: {invDate}</div></div>
          </div>
          <div className="grid grid-cols-2 gap-4 my-4 p-3 bg-slate-50 rounded-lg border">
            <div><div className="text-[10px] font-bold text-slate-400 uppercase">Bill To</div><div className="font-bold">{custName}</div><div className="text-slate-600">{custAddr}</div></div>
            <div className="text-right"><div className="text-[10px] font-bold text-slate-400 uppercase">Place of Supply</div><div className="font-bold">{placeOfSupply}</div><div className="text-amber-700 font-semibold">{isIntra ? 'Intra-State (CGST + SGST)' : 'Inter-State (IGST)'}</div></div>
          </div>
          <table className="w-full border-collapse text-[11px]">
            <thead><tr className="bg-amber-600 text-white"><th className="p-2 text-left">Description</th><th className="p-2 text-left">HSN</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Rate</th><th className="p-2 text-right">GST</th><th className="p-2 text-right">Total</th></tr></thead>
            <tbody className="divide-y">{rows.map((r, i) => <tr key={i}><td className="p-2 font-medium">{r.desc}</td><td className="p-2">{r.hsn}</td><td className="p-2 text-right">{r.qty}</td><td className="p-2 text-right">{fmtINR2(r.rate)}</td><td className="p-2 text-right">{r.gst}%</td><td className="p-2 text-right font-semibold">{fmtINR2(r.total)}</td></tr>)}</tbody>
          </table>
          <div className="mt-4 grid grid-cols-2 gap-6">
            <div><div className="text-[10px] font-bold uppercase text-slate-400">Amount in Words</div><div className="font-semibold mt-0.5">{numberToIndianWords(grand)}</div></div>
            <div className="space-y-1 text-right">
              <div className="flex justify-between"><span>Subtotal</span><span>{fmtINR2(sub)}</span></div>
              {isIntra ? <><div className="flex justify-between"><span>CGST</span><span>{fmtINR2(cgst)}</span></div><div className="flex justify-between"><span>SGST</span><span>{fmtINR2(sgst)}</span></div></> : <div className="flex justify-between"><span>IGST</span><span>{fmtINR2(igst)}</span></div>}
              <div className="flex justify-between text-sm font-extrabold border-t-2 border-slate-900 pt-1 text-amber-700"><span>Grand Total</span><span>{fmtINR2(grand)}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
