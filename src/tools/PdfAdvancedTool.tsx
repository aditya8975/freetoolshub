import React, { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.js?url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { jsPDF } from 'jspdf';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import Tesseract from 'tesseract.js';
import { ToolDef } from '../registry/tools';
import { copyToClipboard, downloadBlob } from '../utils/helpers';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface ExtractedPage { pageNum: number; lines: string[]; text: string; }

async function extractPdfPages(file: File): Promise<ExtractedPage[]> {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: ExtractedPage[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    let lastY: number | null = null;
    const lines: string[] = [];
    let cur = '';
    for (const item of tc.items as Array<{ str: string; transform: number[] }>) {
      const y = Math.round(item.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 5) {
        if (cur.trim()) lines.push(cur.trim());
        cur = item.str;
      } else {
        cur += (cur && !cur.endsWith(' ') && !item.str.startsWith(' ') ? ' ' : '') + item.str;
      }
      lastY = y;
    }
    if (cur.trim()) lines.push(cur.trim());
    pages.push({ pageNum: i, lines, text: lines.join('\n') });
  }
  return pages;
}

export const PdfAdvancedTool: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const mode = tool.mode;
  const [status, setStatus] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [renderedImages, setRenderedImages] = useState<Array<{ page: number; url: string }>>([]);
  const [imgFmt, setImgFmt] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [extractedPages, setExtractedPages] = useState<ExtractedPage[]>([]);
  const [baseName, setBaseName] = useState('document');

  // Crop / Annotate state
  const [selFile, setSelFile] = useState<File | null>(null);
  const [cropT, setCropT] = useState(36);
  const [cropB, setCropB] = useState(36);
  const [cropL, setCropL] = useState(36);
  const [cropR, setCropR] = useState(36);
  const [anType, setAnType] = useState<'note' | 'redact'>('note');
  const [anText, setAnText] = useState('Reviewed & Approved');
  const [anPage, setAnPage] = useState(1);
  const [anX, setAnX] = useState(50);
  const [anY, setAnY] = useState(720);

  // AcroForm state
  const [formBytes, setFormBytes] = useState<ArrayBuffer | null>(null);
  const [formFields, setFormFields] = useState<Array<{ name: string; value: string }>>([]);

  // Compare state
  const [cmpA, setCmpA] = useState<File | null>(null);
  const [cmpB, setCmpB] = useState<File | null>(null);
  const [diffRows, setDiffRows] = useState<Array<{ type: 'same' | 'del' | 'add'; text: string }>>([]);

  // AI Local NLP state
  const [sentences, setSentences] = useState<string[]>([]);
  const [summaryPoints, setSummaryPoints] = useState<string[]>([]);
  const [studyQuestions, setStudyQuestions] = useState<string[]>([]);
  const [aiQuery, setAiQuery] = useState('');
  const [aiHits, setAiHits] = useState<string[]>([]);

  if (mode === 'pdf2img') {
    const onFile = async (f?: File) => {
      if (!f) return;
      setStatus('Rendering PDF pages in browser...');
      setRenderedImages([]);
      try {
        const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
        const imgs: Array<{ page: number; url: string }> = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const vp = page.getViewport({ scale: 2 });
          const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
          await page.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise;
          imgs.push({ page: i, url: c.toDataURL(imgFmt, 0.92) });
        }
        setRenderedImages(imgs);
        setStatus(`Rendered ${imgs.length} page(s) locally.`);
      } catch (e: unknown) { setStatus('Error: ' + (e instanceof Error ? e.message : 'Failed')); }
    };
    const ext = imgFmt === 'image/png' ? 'png' : 'jpg';
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="px-5 py-2.5 rounded-xl bg-[#E5322D] text-white text-xs font-bold cursor-pointer">
            Select PDF File <input type="file" accept="application/pdf" className="hidden" onChange={e => onFile(e.target.files?.[0])} />
          </label>
          <select value={imgFmt} onChange={e => setImgFmt(e.target.value as 'image/jpeg' | 'image/png')} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs">
            <option value="image/jpeg">JPG (.jpg)</option>
            <option value="image/png">PNG (.png)</option>
          </select>
          <span className="text-xs text-slate-500">{status || 'Upload a PDF to render every page locally.'}</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {renderedImages.map(im => (
            <div key={im.page} className="p-3 rounded-2xl border bg-slate-50 dark:bg-slate-900 space-y-2">
              <img src={im.url} alt={`Page ${im.page}`} className="w-full rounded-lg border" />
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold">Page {im.page}</span>
                <a href={im.url} download={`page-${im.page}.${ext}`} className="px-3 py-1 rounded-lg bg-[#E5322D] text-white font-semibold">Download .{ext}</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'pdf2word' || mode === 'pdf2excel' || mode === 'pdf2md') {
    const label = mode === 'pdf2word' ? 'Word (.doc)' : mode === 'pdf2excel' ? 'Excel (.xlsx)' : 'Markdown (.md)';
    const onFile = async (f?: File) => {
      if (!f) return;
      setBaseName(f.name.replace(/\.pdf$/i, ''));
      setStatus('Extracting PDF text layers locally...');
      try {
        const pages = await extractPdfPages(f);
        setExtractedPages(pages);
        setPreviewText(pages.map(p => `## Page ${p.pageNum}\n\n${p.text}`).join('\n\n---\n\n') || '(No embedded text found — use OCR PDF for scanned documents.)');
        setStatus(`Extracted ${pages.length} page(s). Ready to download ${label}.`);
      } catch (e: unknown) { setStatus('Error: ' + (e instanceof Error ? e.message : 'Failed')); }
    };
    const onDownload = () => {
      if (!extractedPages.length) return;
      if (mode === 'pdf2md') {
        downloadBlob(new Blob([extractedPages.map(p => `# Page ${p.pageNum}\n\n${p.text}`).join('\n\n')], { type: 'text/markdown' }), `${baseName}.md`);
      } else if (mode === 'pdf2word') {
        const body = extractedPages.map(p => `<h2>Page ${p.pageNum}</h2>` + p.lines.map(l => `<p>${l.replace(/</g, '&lt;')}</p>`).join('')).join('<hr/>');
        const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"></head><body style="font-family:Calibri,Arial,sans-serif;font-size:11pt;">${body}</body></html>`;
        downloadBlob(new Blob(['\ufeff', docHtml], { type: 'application/msword' }), `${baseName}.doc`);
      } else {
        const rows: Array<Array<string | number>> = [['Page', 'Line #', 'Content']];
        extractedPages.forEach(p => p.lines.forEach((l, i) => rows.push([p.pageNum, i + 1, l])));
        const ws = XLSX.utils.aoa_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'PDF_Extract');
        XLSX.writeFile(wb, `${baseName}.xlsx`);
      }
    };
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="px-5 py-2.5 rounded-xl bg-[#E5322D] text-white text-xs font-bold cursor-pointer">
            Upload PDF <input type="file" accept="application/pdf" className="hidden" onChange={e => onFile(e.target.files?.[0])} />
          </label>
          <button type="button" disabled={!extractedPages.length} onClick={onDownload} className="px-5 py-2.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold">
            Download {label}
          </button>
          <span className="text-xs text-slate-500">{status || `Converts PDF text layers to ${label} locally.`}</span>
        </div>
        <textarea rows={12} readOnly value={previewText} placeholder="Extracted content preview..." className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs font-mono" />
      </div>
    );
  }

  if (mode === 'word2pdf' || mode === 'excel2pdf') {
    const accept = mode === 'word2pdf' ? '.docx' : '.xlsx,.xls,.csv';
    const onFile = async (f?: File) => {
      if (!f) return;
      setBaseName(f.name.replace(/\.[^.]+$/, ''));
      try {
        if (mode === 'word2pdf') {
          const res = await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() });
          setPreviewText(res.value || '');
        } else {
          const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
          setPreviewText(wb.SheetNames.map(n => `=== Sheet: ${n} ===\n` + XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n\n'));
        }
        setStatus('Parsed locally! Click Download PDF.');
      } catch (e: unknown) { setStatus('Error: ' + (e instanceof Error ? e.message : 'Failed')); }
    };
    const onDownload = () => {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(baseName, 40, 42);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
      const lines = doc.splitTextToSize(previewText, 515);
      let y = 68;
      for (const l of lines) { if (y > 795) { doc.addPage(); y = 42; } doc.text(l, 40, y); y += 13; }
      doc.save(`${baseName}.pdf`);
    };
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="px-5 py-2.5 rounded-xl bg-[#E5322D] text-white text-xs font-bold cursor-pointer">
            Upload {accept} <input type="file" accept={accept} className="hidden" onChange={e => onFile(e.target.files?.[0])} />
          </label>
          <button type="button" disabled={!previewText} onClick={onDownload} className="px-5 py-2.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold">Download PDF</button>
          <span className="text-xs text-slate-500">{status || `Convert ${accept} locally to PDF.`}</span>
        </div>
        <textarea rows={11} readOnly value={previewText} placeholder="Parsed document preview..." className="w-full rounded-xl border bg-slate-50 dark:bg-slate-950 p-3 text-xs font-mono" />
      </div>
    );
  }

  if (mode === 'crop' || mode === 'annotate') {
    const onRun = async () => {
      if (!selFile) { setStatus('Select a PDF first.'); return; }
      const doc = await PDFDocument.load(await selFile.arrayBuffer());
      if (mode === 'crop') {
        doc.getPages().forEach(p => {
          const { width, height } = p.getSize();
          p.setCropBox(cropL, cropB, Math.max(50, width - cropL - cropR), Math.max(50, height - cropT - cropB));
        });
      } else {
        const idx = Math.min(doc.getPageCount() - 1, Math.max(0, anPage - 1));
        const page = doc.getPages()[idx];
        if (anType === 'redact') {
          page.drawRectangle({ x: anX, y: anY, width: 180, height: 22, color: rgb(0, 0, 0) });
        } else {
          const font = await doc.embedFont(StandardFonts.HelveticaBold);
          page.drawRectangle({ x: anX - 4, y: anY - 4, width: 220, height: 22, color: rgb(1, 0.96, 0.7), opacity: 0.85 });
          page.drawText(anText, { x: anX, y: anY + 2, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
        }
      }
      downloadBlob(new Blob([(await doc.save()) as BlobPart], { type: 'application/pdf' }), `${mode}-${selFile.name}`);
      setStatus('Done! Updated PDF downloaded.');
    };
    return (
      <div className="grid md:grid-cols-2 gap-6 text-xs">
        <div className="space-y-3">
          <label className="inline-block px-5 py-2.5 rounded-xl bg-[#E5322D] text-white font-bold cursor-pointer">
            Select PDF <input type="file" accept="application/pdf" className="hidden" onChange={e => setSelFile(e.target.files?.[0] || null)} />
          </label>
          <div className="text-slate-500">{selFile ? `Selected: ${selFile.name}` : 'No file selected.'}</div>
          {mode === 'crop' ? (
            <div className="grid grid-cols-2 gap-2">
              <label>Top (pt)<input type="number" value={cropT} onChange={e => setCropT(Number(e.target.value))} className="w-full mt-1 rounded-lg border px-2 py-1.5 bg-white dark:bg-slate-800" /></label>
              <label>Bottom (pt)<input type="number" value={cropB} onChange={e => setCropB(Number(e.target.value))} className="w-full mt-1 rounded-lg border px-2 py-1.5 bg-white dark:bg-slate-800" /></label>
              <label>Left (pt)<input type="number" value={cropL} onChange={e => setCropL(Number(e.target.value))} className="w-full mt-1 rounded-lg border px-2 py-1.5 bg-white dark:bg-slate-800" /></label>
              <label>Right (pt)<input type="number" value={cropR} onChange={e => setCropR(Number(e.target.value))} className="w-full mt-1 rounded-lg border px-2 py-1.5 bg-white dark:bg-slate-800" /></label>
            </div>
          ) : (
            <div className="space-y-2">
              <select value={anType} onChange={e => setAnType(e.target.value as 'note' | 'redact')} className="w-full rounded-lg border px-2.5 py-2 bg-white dark:bg-slate-800">
                <option value="note">Add Highlight Text Note</option>
                <option value="redact">Add Permanent Black Redaction Box</option>
              </select>
              <input value={anText} onChange={e => setAnText(e.target.value)} className="w-full rounded-lg border px-2.5 py-2 bg-white dark:bg-slate-800" />
              <div className="grid grid-cols-3 gap-2">
                <label>Page<input type="number" min={1} value={anPage} onChange={e => setAnPage(Number(e.target.value))} className="w-full rounded border px-2 py-1 bg-white dark:bg-slate-800" /></label>
                <label>X (pt)<input type="number" value={anX} onChange={e => setAnX(Number(e.target.value))} className="w-full rounded border px-2 py-1 bg-white dark:bg-slate-800" /></label>
                <label>Y (pt)<input type="number" value={anY} onChange={e => setAnY(Number(e.target.value))} className="w-full rounded border px-2 py-1 bg-white dark:bg-slate-800" /></label>
              </div>
            </div>
          )}
          <button type="button" onClick={onRun} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold">Apply &amp; Download PDF</button>
          {status && <div className="text-indigo-600 font-semibold">{status}</div>}
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border text-slate-600 dark:text-slate-300">
          Standard A4 PDF dimensions are <code>595 &times; 842 pt</code> (72 pt = 1 inch, origin at bottom-left).
        </div>
      </div>
    );
  }

  if (mode === 'formfill') {
    const onLoad = async (f?: File) => {
      if (!f) return;
      setBaseName(f.name);
      const buf = await f.arrayBuffer();
      setFormBytes(buf);
      const doc = await PDFDocument.load(buf);
      const flds = doc.getForm().getFields().map(x => ({ name: x.getName(), value: '' }));
      setFormFields(flds);
      setStatus(flds.length ? `Detected ${flds.length} fillable AcroForm field(s).` : 'No interactive AcroForm fields found in this PDF.');
    };
    const onSave = async () => {
      if (!formBytes) return;
      const doc = await PDFDocument.load(formBytes);
      const form = doc.getForm();
      formFields.forEach(f => { try { form.getTextField(f.name).setText(f.value); } catch { /* skip non-text */ } });
      downloadBlob(new Blob([(await doc.save()) as BlobPart], { type: 'application/pdf' }), 'filled-' + baseName);
    };
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="px-5 py-2.5 rounded-xl bg-[#E5322D] text-white font-bold cursor-pointer">
            Upload Fillable PDF <input type="file" accept="application/pdf" className="hidden" onChange={e => onLoad(e.target.files?.[0])} />
          </label>
          <button type="button" disabled={!formFields.length} onClick={onSave} className="px-5 py-2.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white font-bold">Download Filled PDF</button>
          <span className="text-slate-500">{status || 'Detects interactive AcroForm fields automatically.'}</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {formFields.map((f, idx) => (
            <div key={f.name} className="p-3 rounded-xl border">
              <label className="block font-semibold mb-1">{f.name}</label>
              <input value={f.value} onChange={e => setFormFields(prev => prev.map((x, i) => i === idx ? { ...x, value: e.target.value } : x))} className="w-full rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'compare') {
    const runCompare = async () => {
      if (!cmpA || !cmpB) { setStatus('Upload both PDF A and PDF B.'); return; }
      const a = (await extractPdfPages(cmpA)).flatMap(p => p.lines);
      const b = (await extractPdfPages(cmpB)).flatMap(p => p.lines);
      const out: Array<{ type: 'same' | 'del' | 'add'; text: string }> = [];
      const max = Math.max(a.length, b.length);
      for (let i = 0; i < max; i++) {
        if (a[i] === b[i]) out.push({ type: 'same', text: a[i] || '' });
        else {
          if (a[i] !== undefined) out.push({ type: 'del', text: a[i] });
          if (b[i] !== undefined) out.push({ type: 'add', text: b[i] });
        }
      }
      setDiffRows(out);
      setStatus(`Compared ${a.length} vs ${b.length} lines.`);
    };
    return (
      <div className="space-y-4 text-xs">
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="p-4 rounded-xl border-2 border-dashed text-center cursor-pointer"><div className="font-bold">PDF A (Original)</div><div className="text-slate-500 mt-1">{cmpA ? cmpA.name : 'Click to upload'}</div><input type="file" accept="application/pdf" className="hidden" onChange={e => setCmpA(e.target.files?.[0] || null)} /></label>
          <label className="p-4 rounded-xl border-2 border-dashed text-center cursor-pointer"><div className="font-bold">PDF B (Revised)</div><div className="text-slate-500 mt-1">{cmpB ? cmpB.name : 'Click to upload'}</div><input type="file" accept="application/pdf" className="hidden" onChange={e => setCmpB(e.target.files?.[0] || null)} /></label>
        </div>
        <button type="button" onClick={runCompare} className="px-5 py-2.5 rounded-xl bg-[#E5322D] text-white font-bold">Compare PDFs</button>
        {status && <span className="ml-3 text-slate-500">{status}</span>}
        <div className="rounded-xl border bg-slate-50 dark:bg-slate-950 p-3 font-mono max-h-96 overflow-auto space-y-1">
          {diffRows.map((r, i) => (
            <div key={i} className={r.type === 'del' ? 'bg-rose-100 text-rose-800 px-1.5 rounded' : r.type === 'add' ? 'bg-emerald-100 text-emerald-800 px-1.5 rounded' : 'text-slate-500'}>
              {r.type === 'del' ? '- ' : r.type === 'add' ? '+ ' : '  '}{r.text}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'ocr') {
    const onOcr = async (f?: File) => {
      if (!f) return;
      try {
        let src: File | HTMLCanvasElement = f;
        if (f.type === 'application/pdf') {
          setStatus('Rendering PDF page 1 for OCR...');
          const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
          const page = await pdf.getPage(1);
          const vp = page.getViewport({ scale: 2 });
          const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
          await page.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise;
          src = c;
        }
        setStatus('Running Tesseract.js OCR locally...');
        const res = await Tesseract.recognize(src, 'eng', {
          logger: m => { if (m.status === 'recognizing text') setStatus(`Recognizing text: ${Math.round(m.progress * 100)}%`); }
        });
        setPreviewText(res.data.text || '');
        setStatus('OCR completed 100% in your browser!');
      } catch (e: unknown) { setStatus('Error: ' + (e instanceof Error ? e.message : 'OCR failed')); }
    };
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="px-5 py-2.5 rounded-xl bg-[#E5322D] text-white font-bold cursor-pointer">
            Upload Scanned Image or PDF <input type="file" accept="image/*,application/pdf" className="hidden" onChange={e => onOcr(e.target.files?.[0])} />
          </label>
          <button type="button" onClick={() => copyToClipboard(previewText)} className="px-4 py-2.5 rounded-xl border font-semibold">Copy Text</button>
          <span className="text-slate-500">{status || 'Powered by real client-side Tesseract.js OCR.'}</span>
        </div>
        <textarea rows={11} readOnly value={previewText} placeholder="OCR recognized text will appear here..." className="w-full rounded-xl border bg-slate-50 dark:bg-slate-950 p-3 font-mono" />
      </div>
    );
  }

  // mode === 'pdfai'
  const onAiFile = async (f?: File) => {
    if (!f) return;
    setStatus('Indexing PDF locally...');
    const pages = await extractPdfPages(f);
    const full = pages.map(p => p.text).join(' ');
    const sents = full.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 25);
    setSentences(sents);
    const stop = new Set(['the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'are', 'was', 'were', 'will', 'your', 'into']);
    const freq: Record<string, number> = {};
    (full.toLowerCase().match(/[a-z]{4,}/g) || []).forEach(w => { if (!stop.has(w)) freq[w] = (freq[w] || 0) + 1; });
    const scored = sents.map((s, idx) => {
      const ws = s.toLowerCase().match(/[a-z]{4,}/g) || [];
      return { s, idx, score: ws.reduce((a, w) => a + (freq[w] || 0), 0) / Math.max(1, ws.length) };
    }).sort((a, b) => b.score - a.score);
    setSummaryPoints(scored.slice(0, 5).sort((a, b) => a.idx - b.idx).map(x => x.s));
    setStudyQuestions(Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => `What does the document explain regarding "${k}"?`));
    setStatus(`Indexed ${sents.length} sentences across ${pages.length} pages.`);
  };

  const onAsk = () => {
    const terms = aiQuery.toLowerCase().split(/\W+/).filter(w => w.length > 2);
    const hits = sentences
      .map(s => ({ s, score: terms.reduce((a, t) => a + (s.toLowerCase().includes(t) ? 1 : 0), 0) }))
      .filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 4).map(x => x.s);
    setAiHits(hits.length ? hits : ['No matching passages found. Try specific terms from the PDF.']);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <label className="px-5 py-2.5 rounded-xl bg-[#E5322D] text-white font-bold cursor-pointer">
          Upload PDF Document <input type="file" accept="application/pdf" className="hidden" onChange={e => onAiFile(e.target.files?.[0])} />
        </label>
        <span className="text-slate-500">{status || '100% local extractive summarizer, PDF Q&A, and study question generator.'}</span>
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl border space-y-2">
          <h3 className="font-bold text-sm">Executive Summary &amp; Study Questions</h3>
          {summaryPoints.length ? (
            <>
              <ul className="list-disc ml-4 space-y-1">{summaryPoints.map((s, i) => <li key={i}>{s}</li>)}</ul>
              <div className="font-bold text-emerald-600 pt-2">Study Questions:</div>
              <ol className="list-decimal ml-4 space-y-1">{studyQuestions.map((q, i) => <li key={i}>{q}</li>)}</ol>
            </>
          ) : <p className="text-slate-500">Upload a PDF to summarize locally.</p>}
        </div>
        <div className="p-4 rounded-2xl border space-y-3">
          <h3 className="font-bold text-sm">Chat / Search Inside PDF</h3>
          <div className="flex gap-2">
            <input value={aiQuery} onChange={e => setAiQuery(e.target.value)} placeholder="Ask a question or keyword..." className="flex-1 rounded-xl border px-3 py-2 bg-white dark:bg-slate-800" />
            <button type="button" onClick={onAsk} className="px-4 py-2 rounded-xl bg-[#E5322D] text-white font-bold">Ask</button>
          </div>
          <div className="space-y-2">
            {aiHits.map((h, i) => <div key={i} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border">{h}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
};
