import React, { useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { jsPDF } from 'jspdf';
import { UploadCloud, ArrowUp, ArrowDown, Trash2, Download, RotateCcw } from 'lucide-react';
import { ToolDef } from '../registry/tools';
import { downloadBlob, fmtBytes } from '../utils/helpers';

function parsePageSpec(spec: string, maxPages: number): number[] {
  const set = new Set<number>();
  spec.split(',').forEach(part => {
    const p = part.trim();
    if (!p) return;
    if (p.includes('-')) {
      const [a, b] = p.split('-').map(x => parseInt(x.trim(), 10));
      if (!isNaN(a) && !isNaN(b)) {
        for (let k = Math.max(1, a); k <= Math.min(maxPages, b); k++) set.add(k - 1);
      }
    } else {
      const n = parseInt(p, 10);
      if (!isNaN(n) && n >= 1 && n <= maxPages) set.add(n - 1);
    }
  });
  return Array.from(set);
}

export const PdfBasicTool: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const mode = tool.mode;
  const isMulti = mode === 'merge' || mode === 'img2pdf';
  const accept = mode === 'img2pdf' ? 'image/jpeg,image/png,image/webp' : mode === 'text2pdf' ? '.txt,.csv,.html,.md' : 'application/pdf';

  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [pageRange, setPageRange] = useState('1-2');
  const [pageOrder, setPageOrder] = useState('');
  const [rotAngle, setRotAngle] = useState(90);
  const [numPos, setNumPos] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [numFmt, setNumFmt] = useState<'n' | 'page'>('n');
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmOpacity, setWmOpacity] = useState(25);
  const [stripMeta, setStripMeta] = useState(true);
  const [imgFit, setImgFit] = useState<'a4' | 'native'>('a4');
  const [docTitle, setDocTitle] = useState('Document Export');
  const [textInput, setTextInput] = useState('');
  const [sigPage, setSigPage] = useState(1);
  const [inspectInfo, setInspectInfo] = useState<{ pages: number; size: number; w: number; h: number; title: string; url: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  const onAddFiles = (list: FileList | null) => {
    const arr = Array.from(list || []);
    if (!arr.length) return;
    if (mode === 'text2pdf' && arr[0]) {
      const reader = new FileReader();
      reader.onload = () => setTextInput(String(reader.result || ''));
      reader.readAsText(arr[0]);
    }
    setFiles(prev => (isMulti ? [...prev, ...arr] : [arr[0]]));
    setStatus('');
  };

  const moveFile = (idx: number, dir: -1 | 1) => {
    setFiles(prev => {
      const next = [...prev];
      const t = next[idx];
      next[idx] = next[idx + dir];
      next[idx + dir] = t;
      return next;
    });
  };

  const getSigPos = (e: React.MouseEvent | React.TouchEvent) => {
    const c = sigCanvasRef.current!;
    const r = c.getBoundingClientRect();
    const pt = 'touches' in e ? e.touches[0] : e;
    return { x: (pt.clientX - r.left) * (c.width / r.width), y: (pt.clientY - r.top) * (c.height / r.height) };
  };

  const startSig = (e: React.MouseEvent | React.TouchEvent) => {
    const c = sigCanvasRef.current; if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.strokeStyle = '#111827';
    drawingRef.current = true;
    const p = getSigPos(e);
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
  };

  const moveSig = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawingRef.current || !sigCanvasRef.current) return;
    const ctx = sigCanvasRef.current.getContext('2d')!;
    const p = getSigPos(e);
    ctx.lineTo(p.x, p.y); ctx.stroke();
  };

  const clearSig = () => {
    const c = sigCanvasRef.current;
    if (c) c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  };

  const handleRun = async () => {
    setBusy(true);
    setStatus('Processing locally in your browser...');
    try {
      if (mode === 'text2pdf') {
        if (!textInput.trim()) { setStatus('Please paste text or upload a TXT/CSV/HTML file first.'); setBusy(false); return; }
        const doc = new jsPDF({ unit: 'pt', format: 'a4' });
        doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(docTitle || 'Document', 40, 44);
        doc.setFont('courier', 'normal'); doc.setFontSize(9.5);
        const lines = doc.splitTextToSize(textInput, 515);
        let y = 72;
        for (const l of lines) { if (y > 790) { doc.addPage(); y = 44; } doc.text(l, 40, y); y += 13; }
        doc.save((docTitle || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.pdf');
        setStatus('Done! PDF generated locally and downloaded.');
        setBusy(false);
        return;
      }

      if (!files.length) { setStatus('Please upload at least one file first.'); setBusy(false); return; }

      if (mode === 'merge') {
        if (files.length < 2) { setStatus('Please add at least 2 PDF files to merge.'); setBusy(false); return; }
        const merged = await PDFDocument.create();
        for (const f of files) {
          const src = await PDFDocument.load(await f.arrayBuffer());
          const copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach(p => merged.addPage(p));
        }
        const out = await merged.save();
        downloadBlob(new Blob([out as BlobPart], { type: 'application/pdf' }), 'merged-freetoolshub.pdf');
        setStatus(`Merged ${files.length} PDFs (${merged.getPageCount()} pages, ${fmtBytes(out.byteLength)}).`);
      } else if (mode === 'split' || mode === 'extract') {
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        const idx = parsePageSpec(pageRange, src.getPageCount());
        if (!idx.length) { setStatus(`No valid pages selected (PDF has ${src.getPageCount()} pages).`); setBusy(false); return; }
        const outDoc = await PDFDocument.create();
        (await outDoc.copyPages(src, idx)).forEach(p => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBlob(new Blob([out as BlobPart], { type: 'application/pdf' }), 'extracted-pages.pdf');
        setStatus(`Extracted ${idx.length} page(s) (${fmtBytes(out.byteLength)}).`);
      } else if (mode === 'remove') {
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        const drop = new Set(parsePageSpec(pageRange, src.getPageCount()));
        const keep = src.getPageIndices().filter(i => !drop.has(i));
        if (!keep.length) { setStatus('Cannot remove all pages from the PDF.'); setBusy(false); return; }
        const outDoc = await PDFDocument.create();
        (await outDoc.copyPages(src, keep)).forEach(p => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBlob(new Blob([out as BlobPart], { type: 'application/pdf' }), 'pages-removed.pdf');
        setStatus(`Removed ${drop.size} page(s). Remaining: ${keep.length} pages.`);
      } else if (mode === 'organize') {
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        const total = src.getPageCount();
        const order = pageOrder.trim()
          ? pageOrder.split(',').map(x => parseInt(x.trim(), 10) - 1).filter(n => !isNaN(n) && n >= 0 && n < total)
          : src.getPageIndices().reverse();
        if (!order.length) { setStatus(`Enter valid page numbers between 1 and ${total}.`); setBusy(false); return; }
        const outDoc = await PDFDocument.create();
        (await outDoc.copyPages(src, order)).forEach(p => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBlob(new Blob([out as BlobPart], { type: 'application/pdf' }), 'organized.pdf');
        setStatus(`Reordered ${order.length} pages cleanly.`);
      } else if (mode === 'compress') {
        const orig = files[0].size;
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        if (stripMeta) { src.setTitle(''); src.setAuthor(''); src.setSubject(''); src.setKeywords([]); src.setCreator('FreeTools Hub'); }
        const out = await src.save({ useObjectStreams: true, addDefaultPage: false });
        downloadBlob(new Blob([out as BlobPart], { type: 'application/pdf' }), 'compressed-' + files[0].name);
        const pct = orig > 0 ? Math.max(0, ((orig - out.byteLength) / orig) * 100).toFixed(1) : '0';
        setStatus(`Original: ${fmtBytes(orig)} → Optimized: ${fmtBytes(out.byteLength)} (${pct}% reduction).`);
      } else if (mode === 'rotate') {
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        src.getPages().forEach(p => p.setRotation(degrees((p.getRotation().angle + rotAngle) % 360)));
        downloadBlob(new Blob([(await src.save()) as BlobPart], { type: 'application/pdf' }), 'rotated-' + files[0].name);
        setStatus(`Rotated ${src.getPageCount()} pages by ${rotAngle}°.`);
      } else if (mode === 'pagenums') {
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        const font = await src.embedFont(StandardFonts.Helvetica);
        const pages = src.getPages();
        pages.forEach((p, idx) => {
          const { width, height } = p.getSize();
          const label = numFmt === 'page' ? `Page ${idx + 1} of ${pages.length}` : String(idx + 1);
          const tw = font.widthOfTextAtSize(label, 10);
          const x = numPos === 'bottom-center' ? (width - tw) / 2 : width - tw - 32;
          const y = numPos === 'top-right' ? height - 28 : 22;
          p.drawText(label, { x, y, size: 10, font, color: rgb(0.25, 0.28, 0.35) });
        });
        downloadBlob(new Blob([(await src.save()) as BlobPart], { type: 'application/pdf' }), 'numbered-' + files[0].name);
        setStatus(`Added page numbers to ${pages.length} pages.`);
      } else if (mode === 'watermark') {
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        const font = await src.embedFont(StandardFonts.HelveticaBold);
        src.getPages().forEach(p => {
          const { width, height } = p.getSize();
          p.drawText(wmText || 'CONFIDENTIAL', { x: width * 0.18, y: height * 0.42, size: 42, font, color: rgb(0.45, 0.45, 0.55), opacity: wmOpacity / 100, rotate: degrees(35) });
        });
        downloadBlob(new Blob([(await src.save()) as BlobPart], { type: 'application/pdf' }), 'watermarked-' + files[0].name);
        setStatus(`Stamped watermark on ${src.getPageCount()} pages.`);
      } else if (mode === 'sign') {
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        const pIdx = Math.min(src.getPageCount(), Math.max(1, sigPage)) - 1;
        const pngUrl = sigCanvasRef.current!.toDataURL('image/png');
        const pngBytes = await fetch(pngUrl).then(r => r.arrayBuffer());
        const sigImg = await src.embedPng(pngBytes);
        const page = src.getPages()[pIdx];
        const { width } = page.getSize();
        page.drawImage(sigImg, { x: width - 190, y: 48, width: 150, height: 52 });
        downloadBlob(new Blob([(await src.save()) as BlobPart], { type: 'application/pdf' }), 'signed-' + files[0].name);
        setStatus(`Embedded signature on page ${pIdx + 1}.`);
      } else if (mode === 'flatten') {
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        try { src.getForm().flatten(); } catch { /* no form */ }
        downloadBlob(new Blob([(await src.save()) as BlobPart], { type: 'application/pdf' }), 'flattened-' + files[0].name);
        setStatus(`Flattened ${src.getPageCount()} pages.`);
      } else if (mode === 'img2pdf') {
        const outDoc = await PDFDocument.create();
        for (const f of files) {
          const bytes = await f.arrayBuffer();
          let img;
          if (f.type === 'image/png') img = await outDoc.embedPng(bytes);
          else if (f.type === 'image/jpeg') img = await outDoc.embedJpg(bytes);
          else {
            const bmp = await createImageBitmap(f);
            const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
            c.getContext('2d')!.drawImage(bmp, 0, 0);
            const pBytes = await (await fetch(c.toDataURL('image/png'))).arrayBuffer();
            img = await outDoc.embedPng(pBytes);
          }
          if (imgFit === 'native') {
            const p = outDoc.addPage([img.width, img.height]);
            p.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
          } else {
            const p = outDoc.addPage([595.28, 841.89]);
            const scale = Math.min(515 / img.width, 760 / img.height);
            const w = img.width * scale, h = img.height * scale;
            p.drawImage(img, { x: (595.28 - w) / 2, y: (841.89 - h) / 2, width: w, height: h });
          }
        }
        downloadBlob(new Blob([(await outDoc.save()) as BlobPart], { type: 'application/pdf' }), 'images-to-pdf.pdf');
        setStatus(`Created PDF with ${files.length} image page(s).`);
      } else if (mode === 'inspect') {
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        const sz = src.getPages()[0]?.getSize() || { width: 0, height: 0 };
        setInspectInfo({ pages: src.getPageCount(), size: files[0].size, w: Math.round(sz.width), h: Math.round(sz.height), title: src.getTitle() || 'Untitled', url: URL.createObjectURL(files[0]) });
        setStatus('PDF opened locally.');
      }
    } catch (err: unknown) {
      setStatus('Error: ' + (err instanceof Error ? err.message : 'Could not process file.'));
    }
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          {mode === 'text2pdf' && (
            <textarea
              rows={8}
              value={textInput}
              onChange={e => setTextInput(e.target.value)}
              placeholder="Paste plain text, CSV rows, or notes here (or upload a file below)..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm font-mono"
            />
          )}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); onAddFiles(e.dataTransfer.files); }}
            className="border-2 border-dashed border-[#E5322D]/40 bg-red-50/40 dark:bg-red-950/10 rounded-2xl p-10 text-center cursor-pointer hover:border-[#E5322D] transition"
          >
            <input ref={fileInputRef} type="file" multiple={isMulti} accept={accept} onChange={e => onAddFiles(e.target.files)} className="hidden" />
            <UploadCloud className="w-12 h-12 text-[#E5322D] mx-auto" />
            <div className="mt-3 inline-block px-6 py-2.5 rounded-xl bg-[#E5322D] text-white font-bold text-sm shadow-sm">
              {isMulti ? 'Select Files' : 'Select PDF File'}
            </div>
            <p className="mt-2 text-xs text-slate-500">or drop files here &bull; 100% browser-side processing</p>
          </div>

          {files.length > 0 && (
            <div className="space-y-2">
              {files.map((f, i) => (
                <div key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs">
                  <div className="truncate font-medium">{i + 1}. {f.name} <span className="text-slate-400">({fmtBytes(f.size)})</span></div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isMulti && i > 0 && <button type="button" onClick={() => moveFile(i, -1)} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><ArrowUp className="w-3.5 h-3.5" /></button>}
                    {isMulti && i < files.length - 1 && <button type="button" onClick={() => moveFile(i, 1)} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"><ArrowDown className="w-3.5 h-3.5" /></button>}
                    <button type="button" onClick={() => setFiles(prev => prev.filter((_, idx) => idx !== i))} className="p-1 text-rose-600 hover:bg-rose-50 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3 text-sm">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">Tool Options</h3>
            {(mode === 'split' || mode === 'extract' || mode === 'remove') && (
              <div>
                <label className="block text-xs font-semibold mb-1">{mode === 'remove' ? 'Pages to REMOVE (e.g. 2, 4-5)' : 'Pages to EXTRACT (e.g. 1-3, 5)'}</label>
                <input value={pageRange} onChange={e => setPageRange(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
            )}
            {mode === 'organize' && (
              <div>
                <label className="block text-xs font-semibold mb-1">New Page Order (e.g. 3, 1, 2 — blank reverses)</label>
                <input value={pageOrder} onChange={e => setPageOrder(e.target.value)} placeholder="3, 1, 2" className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
            )}
            {mode === 'compress' && (
              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2"><input type="checkbox" checked={stripMeta} onChange={e => setStripMeta(e.target.checked)} /> Strip metadata &amp; enable compressed object streams</label>
                {tool.targetKB && <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200">Target benchmark: <strong>{tool.targetKB} KB</strong>.</div>}
              </div>
            )}
            {mode === 'rotate' && (
              <select value={rotAngle} onChange={e => setRotAngle(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option value={90}>90° Clockwise</option>
                <option value={180}>180° Upside Down</option>
                <option value={270}>270° Counter-Clockwise</option>
              </select>
            )}
            {mode === 'pagenums' && (
              <div className="space-y-2">
                <select value={numPos} onChange={e => setNumPos(e.target.value as 'bottom-center' | 'bottom-right' | 'top-right')} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="bottom-center">Bottom Center</option>
                  <option value="bottom-right">Bottom Right</option>
                  <option value="top-right">Top Right</option>
                </select>
                <select value={numFmt} onChange={e => setNumFmt(e.target.value as 'n' | 'page')} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="n">1, 2, 3</option>
                  <option value="page">Page 1 of N</option>
                </select>
              </div>
            )}
            {mode === 'watermark' && (
              <div className="space-y-2 text-xs">
                <input value={wmText} onChange={e => setWmText(e.target.value)} placeholder="Watermark text" className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                <label className="block">Opacity: {wmOpacity}%<input type="range" min={5} max={80} value={wmOpacity} onChange={e => setWmOpacity(Number(e.target.value))} className="w-full" /></label>
              </div>
            )}
            {mode === 'sign' && (
              <div className="space-y-2 text-xs">
                <label className="font-semibold">Draw Signature Below:</label>
                <canvas ref={sigCanvasRef} width={320} height={110} onMouseDown={startSig} onMouseMove={moveSig} onMouseUp={() => { drawingRef.current = false; }} onMouseLeave={() => { drawingRef.current = false; }} onTouchStart={startSig} onTouchMove={moveSig} onTouchEnd={() => { drawingRef.current = false; }} className="w-full bg-white border border-slate-300 rounded-xl cursor-crosshair touch-none" />
                <div className="flex justify-between items-center">
                  <button type="button" onClick={clearSig} className="text-rose-600 font-semibold hover:underline">Clear Signature</button>
                  <label>Page: <input type="number" min={1} value={sigPage} onChange={e => setSigPage(Number(e.target.value))} className="w-16 rounded border px-2 py-0.5 bg-white dark:bg-slate-900" /></label>
                </div>
              </div>
            )}
            {mode === 'img2pdf' && (
              <select value={imgFit} onChange={e => setImgFit(e.target.value as 'a4' | 'native')} className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option value="a4">A4 Portrait (Fit with Margin)</option>
                <option value="native">Match Image Dimensions</option>
              </select>
            )}
            {mode === 'text2pdf' && (
              <input value={docTitle} onChange={e => setDocTitle(e.target.value)} placeholder="PDF Document Title" className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            )}
            {status && <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-medium">{status}</div>}
          </div>

          <div className="flex gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button type="button" disabled={busy} onClick={handleRun} className="flex-1 py-2.5 px-4 rounded-xl bg-[#E5322D] hover:bg-red-700 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition">
              <Download className="w-4 h-4" /> {busy ? 'Working...' : mode === 'inspect' ? 'Open & Inspect' : 'Process & Download'}
            </button>
            <button type="button" onClick={() => { setFiles([]); setStatus(''); setInspectInfo(null); setTextInput(''); }} className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-sm hover:bg-slate-100 dark:hover:bg-slate-800">
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {inspectInfo && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border"><div className="text-slate-500">Pages</div><div className="font-bold text-base">{inspectInfo.pages}</div></div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border"><div className="text-slate-500">Size</div><div className="font-bold text-base">{fmtBytes(inspectInfo.size)}</div></div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border"><div className="text-slate-500">Page 1</div><div className="font-bold text-base">{inspectInfo.w} &times; {inspectInfo.h} pt</div></div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border"><div className="text-slate-500">Title</div><div className="font-bold truncate">{inspectInfo.title}</div></div>
          </div>
          <iframe src={inspectInfo.url} title="PDF Preview" className="w-full h-[520px] rounded-xl border bg-white" />
        </div>
      )}
    </div>
  );
};
