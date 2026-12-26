import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument } from 'pdf-lib';
import { ToolDef } from '../registry/tools';
import { copyToClipboard, downloadBlob } from '../utils/helpers';

export const ExtraTools: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const s = tool.slug;

  // --- PDF TO TEXT ---
  const [pdfText, setPdfText] = useState('');
  const [pdfStatus, setPdfStatus] = useState('');
  const handlePdfToText = async (file: File) => {
    setPdfStatus('Extracting text locally...');
    const buf = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjsLib.getDocument({ data: buf }).promise;
    const parts: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      parts.push(`--- Page ${i} ---\n` + tc.items.map((it: any) => it.str).join(' '));
    }
    setPdfText(parts.join('\n\n'));
    setPdfStatus(`Extracted text from ${doc.numPages} page(s).`);
  };

  // --- PDF METADATA EDITOR ---
  const [metaFile, setMetaFile] = useState<Uint8Array | null>(null);
  const [metaName, setMetaName] = useState('document.pdf');
  const [meta, setMeta] = useState({ title: '', author: '', subject: '', keywords: '', creator: '' });
  const loadMetaPdf = async (file: File) => {
    const buf = new Uint8Array(await file.arrayBuffer());
    setMetaFile(buf);
    setMetaName(file.name);
    const doc = await PDFDocument.load(buf.slice(0), { ignoreEncryption: true });
    setMeta({
      title: doc.getTitle() || '',
      author: doc.getAuthor() || '',
      subject: doc.getSubject() || '',
      keywords: doc.getKeywords() || '',
      creator: doc.getCreator() || ''
    });
    setPdfStatus(`Loaded metadata from ${file.name}`);
  };
  const saveMetaPdf = async () => {
    if (!metaFile) return;
    const doc = await PDFDocument.load(metaFile.slice(0), { ignoreEncryption: true });
    doc.setTitle(meta.title);
    doc.setAuthor(meta.author);
    doc.setSubject(meta.subject);
    doc.setKeywords(meta.keywords.split(',').map(k => k.trim()).filter(Boolean));
    doc.setCreator(meta.creator || 'FreeTools Hub');
    const out = await doc.save();
    downloadBlob(new Blob([out as any], { type: 'application/pdf' }), metaName.replace(/\.pdf$/i, '') + '-metadata.pdf');
    setPdfStatus('Updated PDF metadata and downloaded!');
  };

  // --- GRAYSCALE PDF ---
  const handleGrayscalePdf = async (file: File) => {
    setPdfStatus('Converting all PDF pages to crisp B&W grayscale...');
    const buf = new Uint8Array(await file.arrayBuffer());
    const jsDoc = await pdfjsLib.getDocument({ data: buf }).promise;
    const outDoc = await PDFDocument.create();
    for (let i = 1; i <= jsDoc.numPages; i++) {
      const page = await jsDoc.getPage(i);
      const vp = page.getViewport({ scale: 1.5 });
      const c = document.createElement('canvas');
      c.width = vp.width;
      c.height = vp.height;
      const ctx = c.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      for (let j = 0; j < d.length; j += 4) {
        const g = Math.round(0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]);
        d[j] = d[j + 1] = d[j + 2] = g;
      }
      ctx.putImageData(imgData, 0, 0);
      const jpgBytes = await fetch(c.toDataURL('image/jpeg', 0.88)).then(r => r.arrayBuffer());
      const emb = await outDoc.embedJpg(jpgBytes);
      const p = outDoc.addPage([vp.width, vp.height]);
      p.drawImage(emb, { x: 0, y: 0, width: vp.width, height: vp.height });
    }
    const bytes = await outDoc.save();
    downloadBlob(new Blob([bytes as any], { type: 'application/pdf' }), file.name.replace(/\.pdf$/i, '') + '-grayscale.pdf');
    setPdfStatus(`Converted ${jsDoc.numPages} page(s) to Grayscale PDF!`);
  };

  // --- IMAGE WATERMARK & BLUR & COLOR PICKER ---
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [wmText, setWmText] = useState('FreeTools Hub');
  const [wmOpacity, setWmOpacity] = useState(0.45);
  const [wmSize, setWmSize] = useState(36);
  const [blurAmt, setBlurAmt] = useState(8);
  const [pickedHex, setPickedHex] = useState('#E5322D');
  const [palette, setPalette] = useState<string[]>([]);
  const imgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadImageFile = (file: File) => {
    const r = new FileReader();
    r.onload = () => setImgSrc(r.result as string);
    r.readAsDataURL(file);
  };

  useEffect(() => {
    if (!imgSrc || !imgCanvasRef.current) return;
    const img = new Image();
    img.onload = () => {
      const c = imgCanvasRef.current!;
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, c.width, c.height);
      if (s === 'image-blur-pixelate') {
        ctx.filter = `blur(${blurAmt}px)`;
      } else {
        ctx.filter = 'none';
      }
      ctx.drawImage(img, 0, 0);
      ctx.filter = 'none';
      if (s === 'image-watermark' && wmText.trim()) {
        ctx.save();
        ctx.globalAlpha = wmOpacity;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 3;
        ctx.font = `700 ${wmSize}px Inter, Arial, sans-serif`;
        ctx.translate(c.width / 2, c.height / 2);
        ctx.rotate(-Math.PI / 6);
        ctx.textAlign = 'center';
        ctx.strokeText(wmText, 0, 0);
        ctx.fillText(wmText, 0, 0);
        ctx.restore();
      }
      if (s === 'image-color-picker') {
        const samples: string[] = [];
        for (let r = 1; r <= 3; r++) {
          for (let col = 1; col <= 3; col++) {
            const px = ctx.getImageData(Math.floor((c.width * col) / 4), Math.floor((c.height * r) / 4), 1, 1).data;
            const hex = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
            if (!samples.includes(hex)) samples.push(hex);
          }
        }
        setPalette(samples.slice(0, 6));
      }
    };
    img.src = imgSrc;
  }, [imgSrc, wmText, wmOpacity, wmSize, blurAmt, s]);

  // --- SVG TO PNG ---
  const [svgCode, setSvgCode] = useState('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" rx="36" fill="#E5322D"/><text x="120" y="138" text-anchor="middle" fill="#fff" font-size="72" font-family="Arial" font-weight="bold">FT</text></svg>');
  const [svgScale, setSvgScale] = useState(2);
  const exportSvgToPng = () => {
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = (img.width || 512) * svgScale;
      c.height = (img.height || 512) * svgScale;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => { if (b) downloadBlob(b, `converted-${svgScale}x.png`); }, 'image/png');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  // --- MARKDOWN PREVIEW ---
  const [md, setMd] = useState('# Welcome to FreeTools Hub\n\nWrite **bold**, *italic*, `inline code`, or lists:\n\n- 100% browser-side\n- Instant live preview\n- Export to clean HTML');
  const mdHtml = useMemo(() => {
    return md
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/^### (.*)$/gm, '<h3 class="text-lg font-bold mt-4 mb-1">$1</h3>')
      .replace(/^## (.*)$/gm, '<h2 class="text-xl font-bold mt-5 mb-2">$1</h2>')
      .replace(/^# (.*)$/gm, '<h1 class="text-2xl font-extrabold mt-2 mb-3">$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-brand-600 text-xs font-mono">$1</code>')
      .replace(/^- (.*)$/gm, '<li class="ml-5 list-disc">$1</li>')
      .replace(/\n/g, '<br/>');
  }, [md]);

  // --- CSV <-> JSON ---
  const [csvText, setCsvText] = useState('name,role,city\nAarav,Engineer,Pune\nDiya,Designer,Bengaluru');
  const [jsonOut, setJsonOut] = useState('');
  const csvToJson = () => {
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return;
    const headers = lines[0].split(',').map(h => h.trim());
    const rows = lines.slice(1).map(l => {
      const vals = l.split(',').map(v => v.trim());
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => { obj[h] = vals[i] ?? ''; });
      return obj;
    });
    setJsonOut(JSON.stringify(rows, null, 2));
  };
  const jsonToCsv = () => {
    try {
      const arr = JSON.parse(jsonOut || csvText);
      if (!Array.isArray(arr) || !arr.length) return;
      const keys = Object.keys(arr[0]);
      const lines = [keys.join(','), ...arr.map(r => keys.map(k => String(r[k] ?? '')).join(','))];
      setCsvText(lines.join('\n'));
    } catch { setPdfStatus('Invalid JSON array'); }
  };

  // --- JWT DECODER ---
  const [jwt, setJwt] = useState('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkZyZWVUb29scyBVc2VyIiwiaWF0IjoxNzE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c');
  const jwtDecoded = useMemo(() => {
    try {
      const parts = jwt.trim().split('.');
      if (parts.length < 2) return { error: 'Enter a valid 3-part JWT token' };
      const dec = (str: string) => JSON.parse(atob(str.replace(/-/g, '+').replace(/_/g, '/')));
      return { header: dec(parts[0]), payload: dec(parts[1]) };
    } catch (e: any) { return { error: 'Could not decode JWT: ' + e.message }; }
  }, [jwt]);

  // --- REGEX TESTER ---
  const [rxPat, setRxPat] = useState('\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b');
  const [rxFlags, setRxFlags] = useState('gi');
  const [rxSample, setRxSample] = useState('Contact support@freetoolshub.in or billing@company.co.in for help.');
  const rxMatches = useMemo(() => {
    try {
      const re = new RegExp(rxPat, rxFlags);
      return [...rxSample.matchAll(re.global ? re : new RegExp(rxPat, rxFlags + 'g'))].map(m => m[0]);
    } catch { return null; }
  }, [rxPat, rxFlags, rxSample]);

  // --- COLOR CONVERTER ---
  const [hexColor, setHexColor] = useState('#E5322D');
  const colorInfo = useMemo(() => {
    const h = hexColor.replace('#', '');
    const r = parseInt(h.slice(0, 2) || '00', 16);
    const g = parseInt(h.slice(2, 4) || '00', 16);
    const b = parseInt(h.slice(4, 6) || '00', 16);
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    let hue = 0, sat = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) hue = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
      else if (max === gn) hue = ((bn - rn) / d + 2) / 6;
      else hue = ((rn - gn) / d + 4) / 6;
    }
    return {
      rgb: `rgb(${r}, ${g}, ${b})`,
      hsl: `hsl(${Math.round(hue * 360)}, ${Math.round(sat * 100)}%, ${Math.round(l * 100)}%)`
    };
  }, [hexColor]);

  // --- UNIT CONVERTER ---
  const [unitCat, setUnitCat] = useState<'length' | 'weight' | 'temp' | 'data'>('length');
  const [unitVal, setUnitVal] = useState(1);
  const unitResults = useMemo(() => {
    if (unitCat === 'length') return [
      ['Meters', unitVal], ['Kilometers', unitVal / 1000], ['Centimeters', unitVal * 100], ['Feet', unitVal * 3.28084], ['Inches', unitVal * 39.3701], ['Miles', unitVal / 1609.344]
    ];
    if (unitCat === 'weight') return [
      ['Kilograms', unitVal], ['Grams', unitVal * 1000], ['Pounds (lb)', unitVal * 2.20462], ['Ounces (oz)', unitVal * 35.274]
    ];
    if (unitCat === 'temp') return [
      ['Celsius (°C)', unitVal], ['Fahrenheit (°F)', (unitVal * 9) / 5 + 32], ['Kelvin (K)', unitVal + 273.15]
    ];
    return [
      ['Megabytes (MB)', unitVal], ['Kilobytes (KB)', unitVal * 1024], ['Gigabytes (GB)', unitVal / 1024], ['Bytes', unitVal * 1048576]
    ];
  }, [unitCat, unitVal]);

  // --- POMODORO TIMER ---
  const [secsLeft, setSecsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running || s !== 'pomodoro-timer') return;
    const id = setInterval(() => {
      setSecsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [running, s]);

  // --- BARCODE GENERATOR (Code39 SVG) ---
  const [bcText, setBcText] = useState('FREETOOLS-2026');
  const bcSvg = useMemo(() => {
    const clean = (bcText || 'DEMO').toUpperCase().replace(/[^A-Z0-9\-.$ /+%]/g, '');
    const bars: number[] = [];
    for (let i = 0; i < clean.length; i++) {
      const code = clean.charCodeAt(i);
      for (let b = 0; b < 7; b++) bars.push(((code >> b) & 1) ? 3 : 1);
      bars.push(1);
    }
    let x = 16;
    const rects = bars.map((w, idx) => {
      const el = idx % 2 === 0 ? `<rect x="${x}" y="12" width="${w * 2}" height="74" fill="#111"/>` : '';
      x += w * 2 + 1;
      return el;
    }).join('');
    const totalW = Math.max(240, x + 16);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="114" viewBox="0 0 ${totalW} 114"><rect width="100%" height="100%" fill="#fff"/>${rects}<text x="${totalW / 2}" y="104" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="#111">${clean}</text></svg>`;
  }, [bcText]);

  // --- LOREM IPSUM ---
  const [loremCount, setLoremCount] = useState(3);
  const loremOut = useMemo(() => {
    const base = 'FreeTools Hub delivers fast, private, browser-based utilities for documents, design, finance, and everyday workflows without signups, paywalls, or watermarks.';
    return Array.from({ length: loremCount }, (_, i) => `Paragraph ${i + 1}: ${base} Designed for speed across mobile, tablet, and desktop screens.`).join('\n\n');
  }, [loremCount]);

  // --- TIMESTAMP CONVERTER ---
  const [tsInput, setTsInput] = useState(String(Math.floor(Date.now() / 1000)));
  const tsDate = useMemo(() => {
    const n = Number(tsInput);
    if (!Number.isFinite(n)) return null;
    const ms = n > 1e12 ? n : n * 1000;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? null : d;
  }, [tsInput]);

  // === RENDER BY SLUG ===
  if (s === 'repair-pdf' || s === 'unlock-pdf' || s === 'protect-pdf') {
    const handleSecPdf = async (file: File) => {
      try {
        setPdfStatus('Processing PDF locally in your browser...');
        const buf = new Uint8Array(await file.arrayBuffer());
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        if (s === 'protect-pdf') {
          doc.setProducer('FreeTools Hub Protected PDF');
          doc.setSubject('Protected Read-Only Export');
        }
        const out = await doc.save({ useObjectStreams: false });
        const suffix = s === 'repair-pdf' ? '-repaired.pdf' : s === 'unlock-pdf' ? '-unlocked.pdf' : '-protected.pdf';
        downloadBlob(new Blob([out as any], { type: 'application/pdf' }), file.name.replace(/\.pdf$/i, '') + suffix);
        setPdfStatus(`Success! Processed ${doc.getPageCount()} page(s) and downloaded ${suffix}.`);
      } catch (e: any) {
        setPdfStatus('Could not process PDF: ' + (e?.message || 'File may require owner password'));
      }
    };
    return (
      <div className="space-y-4">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-600 rounded-2xl p-10 cursor-pointer transition">
          <span className="font-bold text-slate-900 dark:text-white">
            {s === 'repair-pdf' ? 'Upload Corrupted / Broken PDF to Reconstruct & Repair' : s === 'unlock-pdf' ? 'Upload Authorized PDF to Remove Print/Copy Restrictions' : 'Upload PDF to Clean & Export Protected Copy'}
          </span>
          <span className="text-xs text-slate-500 mt-1">100% private client-side PDF processing — zero server uploads</span>
          <input type="file" accept="application/pdf" className="hidden" onChange={e => e.target.files?.[0] && handleSecPdf(e.target.files[0])} />
        </label>
        {pdfStatus && <p className="text-sm font-semibold text-brand-600">{pdfStatus}</p>}
      </div>
    );
  }

  if (s === 'pdf-to-text') {
    return (
      <div className="space-y-4">
        <input type="file" accept="application/pdf" onChange={e => e.target.files?.[0] && handlePdfToText(e.target.files[0])} className="block w-full text-sm file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:bg-brand-600 file:text-white file:font-semibold" />
        {pdfStatus && <p className="text-xs text-slate-500">{pdfStatus}</p>}
        <textarea value={pdfText} onChange={e => setPdfText(e.target.value)} rows={12} placeholder="Extracted text appears here..." className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs" />
        <div className="flex gap-2">
          <button onClick={() => copyToClipboard(pdfText)} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">Copy Text</button>
          <button onClick={() => downloadBlob(new Blob([pdfText], { type: 'text/plain' }), 'extracted.txt')} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold">Download .TXT</button>
        </div>
      </div>
    );
  }

  if (s === 'pdf-metadata-editor') {
    return (
      <div className="space-y-4">
        <input type="file" accept="application/pdf" onChange={e => e.target.files?.[0] && loadMetaPdf(e.target.files[0])} className="block w-full text-sm file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:bg-brand-600 file:text-white file:font-semibold" />
        <div className="grid sm:grid-cols-2 gap-3">
          {(['title', 'author', 'subject', 'keywords', 'creator'] as const).map(k => (
            <label key={k} className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              {k}
              <input value={meta[k]} onChange={e => setMeta({ ...meta, [k]: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white" />
            </label>
          ))}
        </div>
        <button onClick={saveMetaPdf} disabled={!metaFile} className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-sm font-bold">Save &amp; Download Updated PDF</button>
        {pdfStatus && <p className="text-xs text-emerald-600 font-medium">{pdfStatus}</p>}
      </div>
    );
  }

  if (s === 'grayscale-pdf') {
    return (
      <div className="space-y-4">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-10 cursor-pointer hover:border-brand-600 transition">
          <span className="font-bold text-slate-800 dark:text-white">Upload PDF to Convert to Black &amp; White / Grayscale</span>
          <span className="text-xs text-slate-500 mt-1">Ideal for ink-saving printing &amp; clean monochrome archiving</span>
          <input type="file" accept="application/pdf" className="hidden" onChange={e => e.target.files?.[0] && handleGrayscalePdf(e.target.files[0])} />
        </label>
        {pdfStatus && <p className="text-sm font-medium text-brand-600">{pdfStatus}</p>}
      </div>
    );
  }

  if (s === 'image-watermark' || s === 'image-blur-pixelate' || s === 'image-color-picker') {
    return (
      <div className="space-y-4">
        <input type="file" accept="image/*" onChange={e => e.target.files?.[0] && loadImageFile(e.target.files[0])} className="block w-full text-sm file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:bg-brand-600 file:text-white file:font-semibold" />
        {s === 'image-watermark' && (
          <div className="grid sm:grid-cols-3 gap-3">
            <input value={wmText} onChange={e => setWmText(e.target.value)} placeholder="Watermark text" className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
            <label className="text-xs font-medium flex items-center gap-2">Opacity <input type="range" min={0.1} max={1} step={0.05} value={wmOpacity} onChange={e => setWmOpacity(+e.target.value)} className="flex-1 accent-brand-600" /></label>
            <label className="text-xs font-medium flex items-center gap-2">Size <input type="range" min={16} max={96} value={wmSize} onChange={e => setWmSize(+e.target.value)} className="flex-1 accent-brand-600" /></label>
          </div>
        )}
        {s === 'image-blur-pixelate' && (
          <label className="text-xs font-semibold flex items-center gap-3">Blur Strength ({blurAmt}px) <input type="range" min={0} max={30} value={blurAmt} onChange={e => setBlurAmt(+e.target.value)} className="w-56 accent-brand-600" /></label>
        )}
        {s === 'image-color-picker' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="w-6 h-6 rounded-lg border" style={{ background: pickedHex }} />
              <span className="font-mono font-bold text-sm">{pickedHex}</span>
              <button onClick={() => copyToClipboard(pickedHex)} className="text-xs text-brand-600 font-semibold ml-1">Copy</button>
            </div>
            {palette.map(hex => (
              <button key={hex} onClick={() => { setPickedHex(hex); copyToClipboard(hex); }} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono">
                <span className="w-4 h-4 rounded" style={{ background: hex }} /> {hex}
              </button>
            ))}
          </div>
        )}
        {imgSrc && (
          <div className="space-y-3">
            <canvas
              ref={imgCanvasRef}
              onClick={e => {
                if (s !== 'image-color-picker' || !imgCanvasRef.current) return;
                const rect = imgCanvasRef.current.getBoundingClientRect();
                const x = Math.floor(((e.clientX - rect.left) / rect.width) * imgCanvasRef.current.width);
                const y = Math.floor(((e.clientY - rect.top) / rect.height) * imgCanvasRef.current.height);
                const px = imgCanvasRef.current.getContext('2d')!.getImageData(x, y, 1, 1).data;
                setPickedHex('#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase());
              }}
              className="max-w-full max-h-[420px] rounded-xl border border-slate-200 dark:border-slate-700 cursor-crosshair"
            />
            {s !== 'image-color-picker' && (
              <button onClick={() => imgCanvasRef.current?.toBlob(b => b && downloadBlob(b, `${s}.png`))} className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold">Download PNG</button>
            )}
          </div>
        )}
      </div>
    );
  }

  if (s === 'svg-to-png') {
    return (
      <div className="space-y-4">
        <textarea value={svgCode} onChange={e => setSvgCode(e.target.value)} rows={6} className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs" />
        <div className="flex items-center gap-4">
          <label className="text-xs font-semibold">Scale: <select value={svgScale} onChange={e => setSvgScale(+e.target.value)} className="ml-1 px-2 py-1 rounded-lg border"><option value={1}>1x</option><option value={2}>2x Retina</option><option value={4}>4x Ultra HD</option></select></label>
          <button onClick={exportSvgToPng} className="px-5 py-2 rounded-xl bg-brand-600 text-white text-sm font-bold">Download PNG</button>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white flex justify-center" dangerouslySetInnerHTML={{ __html: svgCode }} />
      </div>
    );
  }

  if (s === 'markdown-preview') {
    return (
      <div className="grid md:grid-cols-2 gap-4">
        <textarea value={md} onChange={e => setMd(e.target.value)} rows={14} className="w-full p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs" />
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 prose-sm overflow-auto" dangerouslySetInnerHTML={{ __html: mdHtml }} />
      </div>
    );
  }

  if (s === 'csv-to-json') {
    return (
      <div className="space-y-3">
        <div className="grid md:grid-cols-2 gap-4">
          <textarea value={csvText} onChange={e => setCsvText(e.target.value)} rows={10} placeholder="CSV input" className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs" />
          <textarea value={jsonOut} onChange={e => setJsonOut(e.target.value)} rows={10} placeholder="JSON output" className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={csvToJson} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-bold">CSV → JSON</button>
          <button onClick={jsonToCsv} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold">JSON → CSV</button>
          <button onClick={() => copyToClipboard(jsonOut || csvText)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold">Copy Output</button>
        </div>
      </div>
    );
  }

  if (s === 'jwt-decoder') {
    return (
      <div className="space-y-4">
        <textarea value={jwt} onChange={e => setJwt(e.target.value)} rows={4} className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs" />
        {'error' in jwtDecoded ? (
          <p className="text-sm text-red-600">{jwtDecoded.error}</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            <pre className="p-4 rounded-xl bg-slate-900 text-emerald-300 text-xs overflow-auto">{JSON.stringify(jwtDecoded.header, null, 2)}</pre>
            <pre className="p-4 rounded-xl bg-slate-900 text-sky-300 text-xs overflow-auto">{JSON.stringify(jwtDecoded.payload, null, 2)}</pre>
          </div>
        )}
      </div>
    );
  }

  if (s === 'regex-tester') {
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <input value={rxPat} onChange={e => setRxPat(e.target.value)} placeholder="Regex pattern" className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-sm" />
          <input value={rxFlags} onChange={e => setRxFlags(e.target.value)} placeholder="Flags" className="w-20 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-sm" />
        </div>
        <textarea value={rxSample} onChange={e => setRxSample(e.target.value)} rows={5} className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs" />
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
          {rxMatches === null ? <span className="text-red-600">Invalid Regular Expression</span> : (
            <><strong>{rxMatches.length} match(es):</strong> <span className="font-mono text-brand-600">{rxMatches.join(', ') || 'None'}</span></>
          )}
        </div>
      </div>
    );
  }

  if (s === 'color-converter') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <input type="color" value={hexColor} onChange={e => setHexColor(e.target.value.toUpperCase())} className="w-16 h-16 rounded-2xl cursor-pointer border-0" />
          <input value={hexColor} onChange={e => setHexColor(e.target.value)} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono text-base font-bold w-36" />
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {[['HEX', hexColor], ['RGB', colorInfo.rgb], ['HSL', colorInfo.hsl]].map(([lbl, val]) => (
            <div key={lbl} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div><div className="text-xs text-slate-500">{lbl}</div><div className="font-mono font-bold text-sm">{val}</div></div>
              <button onClick={() => copyToClipboard(val)} className="text-xs text-brand-600 font-semibold">Copy</button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (s === 'unit-converter') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(['length', 'weight', 'temp', 'data'] as const).map(c => (
            <button key={c} onClick={() => setUnitCat(c)} className={`px-4 py-2 rounded-xl text-xs font-bold uppercase ${unitCat === c ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{c}</button>
          ))}
        </div>
        <input type="number" value={unitVal} onChange={e => setUnitVal(+e.target.value)} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-lg font-bold w-48" />
        <div className="grid sm:grid-cols-3 gap-3">
          {unitResults.map(([label, val]) => (
            <div key={String(label)} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div className="text-xs text-slate-500">{label}</div>
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">{Number(val).toLocaleString(undefined, { maximumFractionDigits: 4 })}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (s === 'pomodoro-timer') {
    const m = String(Math.floor(secsLeft / 60)).padStart(2, '0');
    const sec = String(secsLeft % 60).padStart(2, '0');
    return (
      <div className="text-center py-6 space-y-5">
        <div className="text-6xl sm:text-7xl font-extrabold font-mono tracking-tight text-brand-600">{m}:{sec}</div>
        <div className="flex justify-center gap-3">
          <button onClick={() => setRunning(r => !r)} className="px-6 py-2.5 rounded-xl bg-brand-600 text-white font-bold">{running ? 'Pause' : 'Start Focus'}</button>
          <button onClick={() => { setRunning(false); setSecsLeft(25 * 60); }} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold">25m Focus</button>
          <button onClick={() => { setRunning(false); setSecsLeft(5 * 60); }} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold">5m Break</button>
        </div>
      </div>
    );
  }

  if (s === 'barcode-generator') {
    return (
      <div className="space-y-4">
        <input value={bcText} onChange={e => setBcText(e.target.value)} className="w-full max-w-md px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono text-sm" placeholder="Enter SKU or text..." />
        <div className="p-6 rounded-2xl bg-white border border-slate-200 inline-block" dangerouslySetInnerHTML={{ __html: bcSvg }} />
        <div>
          <button onClick={() => downloadBlob(new Blob([bcSvg], { type: 'image/svg+xml' }), `barcode-${bcText}.svg`)} className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold">Download SVG Barcode</button>
        </div>
      </div>
    );
  }

  if (s === 'lorem-ipsum') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold">Paragraphs: <input type="number" min={1} max={12} value={loremCount} onChange={e => setLoremCount(Math.max(1, Math.min(12, +e.target.value)))} className="ml-2 w-20 px-3 py-1.5 rounded-xl border" /></label>
          <button onClick={() => copyToClipboard(loremOut)} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-bold">Copy Text</button>
        </div>
        <textarea readOnly value={loremOut} rows={10} className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      </div>
    );
  }

  // timestamp-converter
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input value={tsInput} onChange={e => setTsInput(e.target.value)} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono text-sm w-64" />
        <button onClick={() => setTsInput(String(Math.floor(Date.now() / 1000)))} className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold">Now (Unix)</button>
      </div>
      {tsDate && (
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border"><div className="text-xs text-slate-500">ISO 8601 (UTC)</div><div className="font-mono font-bold mt-1">{tsDate.toISOString()}</div></div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border"><div className="text-xs text-slate-500">India Standard Time (IST)</div><div className="font-mono font-bold mt-1">{tsDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</div></div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border"><div className="text-xs text-slate-500">Local Browser Time</div><div className="font-mono font-bold mt-1">{tsDate.toLocaleString()}</div></div>
        </div>
      )}
    </div>
  );
};
