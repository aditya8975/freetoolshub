import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { ToolDef } from '../registry/tools';
import { copyToClipboard, downloadBlob } from '../utils/helpers';

export const QrWhatsAppTool: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const isWa = tool.engine === 'whatsapp';
  const [tab, setTab] = useState<'url' | 'upi' | 'wifi' | 'vcard' | 'text'>('url');
  const [v1, setV1] = useState(isWa ? '9820012345' : 'https://freetoolshub.app');
  const [v2, setV2] = useState(isWa ? 'Hi! I would like to inquire about your services.' : 'FreeTools Merchant');
  const [v3, setV3] = useState('91');
  const [fg, setFg] = useState('#111827');
  const [bg, setBg] = useState('#ffffff');
  const [ec, setEc] = useState<'L' | 'M' | 'Q' | 'H'>('H');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const payload = isWa
    ? `https://wa.me/${v3.replace(/\D/g, '')}${v1.replace(/\D/g, '')}${v2.trim() ? '?text=' + encodeURIComponent(v2.trim()) : ''}`
    : tab === 'upi'
      ? `upi://pay?pa=${encodeURIComponent(v1)}&pn=${encodeURIComponent(v2)}&cu=INR`
      : tab === 'wifi'
        ? `WIFI:T:WPA;S:${v1};P:${v2};;`
        : tab === 'vcard'
          ? `BEGIN:VCARD\nVERSION:3.0\nFN:${v1}\nTEL:${v2}\nEND:VCARD`
          : v1 || 'https://freetoolshub.app';

  useEffect(() => {
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, payload, { width: 260, margin: 2, errorCorrectionLevel: ec, color: { dark: fg, light: bg } }).catch(() => {});
    }
  }, [payload, fg, bg, ec]);

  const dlPng = async () => {
    const url = await QRCode.toDataURL(payload, { width: 1024, margin: 2, errorCorrectionLevel: ec, color: { dark: fg, light: bg } });
    const blob = await (await fetch(url)).blob();
    downloadBlob(blob, isWa ? 'whatsapp-qr.png' : `static-qr-${tab}.png`);
  };

  const dlSvg = async () => {
    const svg = await QRCode.toString(payload, { type: 'svg', margin: 2, errorCorrectionLevel: ec, color: { dark: fg, light: bg } });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `static-qr-${tab}.svg`);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 space-y-4 text-sm">
        {!isWa ? (
          <>
            <div className="flex flex-wrap gap-1.5">
              {(['url', 'upi', 'wifi', 'vcard', 'text'] as const).map(t => (
                <button key={t} type="button" onClick={() => { setTab(t); setV1(t === 'upi' ? 'merchant@upi' : t === 'wifi' ? 'OfficeWiFi' : t === 'vcard' ? 'Aarav Kulkarni' : 'https://freetoolshub.app'); }} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border uppercase ${tab === t ? 'bg-violet-600 text-white border-violet-600' : 'border-slate-300 dark:border-slate-700'}`}>{t}</button>
              ))}
            </div>
            <input value={v1} onChange={e => setV1(e.target.value)} placeholder="Primary value" className="w-full rounded-xl border px-3 py-2 bg-white dark:bg-slate-800" />
            {(tab === 'upi' || tab === 'wifi' || tab === 'vcard') && (
              <input value={v2} onChange={e => setV2(e.target.value)} placeholder={tab === 'upi' ? 'Payee Name' : tab === 'wifi' ? 'Wi-Fi Password' : 'Phone Number'} className="w-full rounded-xl border px-3 py-2 bg-white dark:bg-slate-800" />
            )}
            <div className="grid grid-cols-3 gap-3 text-xs">
              <label>Foreground<input type="color" value={fg} onChange={e => setFg(e.target.value)} className="w-full h-9 rounded mt-1" /></label>
              <label>Background<input type="color" value={bg} onChange={e => setBg(e.target.value)} className="w-full h-9 rounded mt-1" /></label>
              <label>Error Correction<select value={ec} onChange={e => setEc(e.target.value as 'L' | 'M' | 'Q' | 'H')} className="w-full h-9 rounded-lg border px-2 mt-1 bg-white dark:bg-slate-800"><option value="L">L (7%)</option><option value="M">M (15%)</option><option value="Q">Q (25%)</option><option value="H">H (30%)</option></select></label>
            </div>
          </>
        ) : (
          <>
            <div className="grid sm:grid-cols-3 gap-3">
              <select value={v3} onChange={e => setV3(e.target.value)} className="rounded-xl border px-3 py-2 bg-white dark:bg-slate-800"><option value="91">India (+91)</option><option value="1">US/CA (+1)</option><option value="44">UK (+44)</option><option value="971">UAE (+971)</option></select>
              <input value={v1} onChange={e => setV1(e.target.value)} placeholder="Phone number" className="sm:col-span-2 rounded-xl border px-3 py-2 bg-white dark:bg-slate-800" />
            </div>
            <textarea rows={3} value={v2} onChange={e => setV2(e.target.value)} placeholder="Pre-filled message" className="w-full rounded-xl border p-3 bg-white dark:bg-slate-800" />
            <div className="flex gap-2">
              <button type="button" onClick={() => copyToClipboard(payload)} className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold">Copy wa.me Link</button>
              <a href={payload} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Open WhatsApp</a>
            </div>
          </>
        )}
      </div>

      <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-800/60 border rounded-2xl p-6 flex flex-col items-center gap-4">
        <div id="print-area" className="bg-white p-3 rounded-2xl shadow-sm"><canvas ref={canvasRef} /></div>
        <div className="w-full text-[11px] font-mono bg-white dark:bg-slate-900 border rounded-lg p-2 break-all">{payload}</div>
        <div className="flex gap-2 w-full">
          <button type="button" onClick={dlPng} className="flex-1 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold">Download HD PNG</button>
          <button type="button" onClick={dlSvg} className="flex-1 py-2 rounded-xl border text-xs font-bold">Download SVG</button>
        </div>
      </div>
    </div>
  );
};
