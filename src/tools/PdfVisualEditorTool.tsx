import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.js?url';
import { PDFDocument } from 'pdf-lib';
import {
  Type, PenTool, Highlighter, Square, Eraser, Image as ImageIcon,
  Undo2, Redo2, Trash2, Download, ZoomIn, ZoomOut, ChevronLeft,
  ChevronRight, UploadCloud, ShieldAlert, FileSignature, Calendar, Check, X
} from 'lucide-react';
import { ToolDef } from '../registry/tools';
import { downloadBlob } from '../utils/helpers';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

type EditorMode = 'text' | 'draw' | 'highlight' | 'rect' | 'whiteout' | 'redact' | 'image';

interface Annotation {
  id: string;
  page: number;
  type: EditorMode;
  color: string;
  strokeWidth: number;
  fontSize?: number;
  text?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  points?: { x: number; y: number }[];
  imgSrc?: string;
}

export const PdfVisualEditorTool: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const isSignTool = ['esign-pdf', 'sign-pdf', 'fill-and-sign-pdf'].includes(tool.slug);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState('document.pdf');
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.25);

  const defaultMode: EditorMode =
    tool.slug === 'redact-pdf' ? 'redact' :
    isSignTool ? 'image' : 'text';

  const [mode, setMode] = useState<EditorMode>(defaultMode);
  const [color, setColor] = useState(tool.slug === 'redact-pdf' ? '#000000' : isSignTool ? '#1e3a8a' : '#E5322D');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [fontSize, setFontSize] = useState(18);
  const [textInput, setTextInput] = useState(isSignTool ? new Date().toLocaleDateString('en-IN') : 'Approved');
  const [pendingImg, setPendingImg] = useState<string | null>(null);
  const [stampW, setStampW] = useState(170);

  // eSign Signature Studio Modal State
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const [sigTab, setSigTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSig, setTypedSig] = useState('Your Signature');
  const [sigFont, setSigFont] = useState<'cursive' | 'serif' | 'fantasy'>('cursive');
  const [sigColor, setSigColor] = useState('#1e3a8a');
  const sigPadRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef(false);

  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [redoStack, setRedoStack] = useState<Annotation[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [draftAnn, setDraftAnn] = useState<Annotation | null>(null);
  const [status, setStatus] = useState(
    isSignTool
      ? 'Upload any PDF, create your eSignature (Draw, Type, or Upload), and click anywhere on the page to sign.'
      : 'Upload any PDF to edit visually — add text, draw, highlight, whiteout, redact, or stamp images & signatures.'
  );
  const [busy, setBusy] = useState(false);

  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgCacheRef = useRef<Record<string, HTMLImageElement>>({});

  const loadPdf = async (file: File) => {
    try {
      setBusy(true);
      setStatus('Rendering PDF pages locally in your browser...');
      const buf = new Uint8Array(await file.arrayBuffer());
      setPdfBytes(buf);
      setFileName(file.name);
      const doc = await pdfjsLib.getDocument({ data: buf.slice(0) }).promise;
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setPageNum(1);
      setAnnotations([]);
      setRedoStack([]);
      setStatus(`Loaded "${file.name}" (${doc.numPages} page${doc.numPages > 1 ? 's' : ''}).`);
      if (isSignTool && !pendingImg) {
        setSigModalOpen(true);
      }
    } catch (e: any) {
      setStatus('Error loading PDF: ' + (e?.message || 'Invalid PDF'));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const renderPage = async () => {
      if (!pdfDoc || !bgCanvasRef.current || !overlayCanvasRef.current) return;
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale });
      if (cancelled) return;
      const bg = bgCanvasRef.current;
      const ov = overlayCanvasRef.current;
      bg.width = viewport.width;
      bg.height = viewport.height;
      ov.width = viewport.width;
      ov.height = viewport.height;
      const ctx = bg.getContext('2d')!;
      ctx.clearRect(0, 0, bg.width, bg.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      drawOverlay();
    };
    renderPage();
    return () => { cancelled = true; };
  }, [pdfDoc, pageNum, scale]);

  const drawSingleAnnotation = (ctx: CanvasRenderingContext2D, ann: Annotation, sc: number) => {
    ctx.save();
    if (ann.type === 'text') {
      ctx.fillStyle = ann.color;
      ctx.font = `600 ${(ann.fontSize || 18) * sc}px Inter, Arial, sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(ann.text || '', ann.x * sc, ann.y * sc);
    } else if (ann.type === 'draw' && ann.points && ann.points.length > 1) {
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = ann.strokeWidth * sc;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ann.points[0].x * sc, ann.points[0].y * sc);
      for (let i = 1; i < ann.points.length; i++) {
        ctx.lineTo(ann.points[i].x * sc, ann.points[i].y * sc);
      }
      ctx.stroke();
    } else if (ann.type === 'highlight') {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.38)';
      ctx.fillRect(ann.x * sc, ann.y * sc, (ann.w || 0) * sc, (ann.h || 0) * sc);
    } else if (ann.type === 'whiteout') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ann.x * sc, ann.y * sc, (ann.w || 0) * sc, (ann.h || 0) * sc);
    } else if (ann.type === 'redact') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(ann.x * sc, ann.y * sc, (ann.w || 0) * sc, (ann.h || 0) * sc);
    } else if (ann.type === 'rect') {
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = ann.strokeWidth * sc;
      ctx.strokeRect(ann.x * sc, ann.y * sc, (ann.w || 0) * sc, (ann.h || 0) * sc);
    } else if (ann.type === 'image' && ann.imgSrc) {
      let img = imgCacheRef.current[ann.imgSrc];
      if (!img) {
        img = new Image();
        img.src = ann.imgSrc;
        imgCacheRef.current[ann.imgSrc] = img;
        img.onload = () => drawOverlay();
      }
      if (img.complete) {
        ctx.drawImage(img, ann.x * sc, ann.y * sc, (ann.w || 160) * sc, (ann.h || 72) * sc);
      }
    }
    ctx.restore();
  };

  const drawOverlay = () => {
    const ov = overlayCanvasRef.current;
    if (!ov) return;
    const ctx = ov.getContext('2d')!;
    ctx.clearRect(0, 0, ov.width, ov.height);
    annotations.filter(a => a.page === pageNum).forEach(a => drawSingleAnnotation(ctx, a, scale));
    if (draftAnn && draftAnn.page === pageNum) drawSingleAnnotation(ctx, draftAnn, scale);
  };

  useEffect(() => { drawOverlay(); }, [annotations, draftAnn, pageNum, scale]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = overlayCanvasRef.current!.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / scale, y: (e.clientY - rect.top) / scale };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pdfDoc) return;
    const pt = getCoords(e);
    if (mode === 'text') {
      const newAnn: Annotation = {
        id: crypto.randomUUID(), page: pageNum, type: 'text', color, strokeWidth, fontSize,
        text: textInput.trim() || 'Text', x: pt.x, y: pt.y
      };
      setAnnotations(prev => [...prev, newAnn]);
      setRedoStack([]);
      return;
    }
    if (mode === 'image') {
      if (!pendingImg) {
        setSigModalOpen(true);
        return;
      }
      const h = Math.round(stampW * 0.42);
      const newAnn: Annotation = {
        id: crypto.randomUUID(), page: pageNum, type: 'image', color, strokeWidth,
        x: pt.x - stampW / 2, y: pt.y - h / 2, w: stampW, h, imgSrc: pendingImg
      };
      setAnnotations(prev => [...prev, newAnn]);
      setRedoStack([]);
      setStatus('Signature/Stamp placed! Click again to place another or click Export PDF.');
      return;
    }
    if (mode === 'draw') {
      setIsDrawing(true);
      setDraftAnn({ id: crypto.randomUUID(), page: pageNum, type: 'draw', color, strokeWidth, x: pt.x, y: pt.y, points: [pt] });
    } else if (['highlight', 'rect', 'whiteout', 'redact'].includes(mode)) {
      setIsDrawing(true);
      setDraftAnn({ id: crypto.randomUUID(), page: pageNum, type: mode, color, strokeWidth, x: pt.x, y: pt.y, w: 0, h: 0 });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !draftAnn) return;
    const pt = getCoords(e);
    if (draftAnn.type === 'draw') setDraftAnn({ ...draftAnn, points: [...(draftAnn.points || []), pt] });
    else setDraftAnn({ ...draftAnn, w: pt.x - draftAnn.x, h: pt.y - draftAnn.y });
  };

  const handlePointerUp = () => {
    if (!isDrawing || !draftAnn) return;
    setIsDrawing(false);
    setAnnotations(prev => [...prev, draftAnn]);
    setRedoStack([]);
    setDraftAnn(null);
  };

  // Signature Pad Drawing
  const sigPadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = sigPadRef.current; if (!c) return;
    sigDrawingRef.current = true;
    const r = c.getBoundingClientRect();
    const ctx = c.getContext('2d')!;
    ctx.strokeStyle = sigColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
  };
  const sigPadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sigDrawingRef.current || !sigPadRef.current) return;
    const c = sigPadRef.current;
    const r = c.getBoundingClientRect();
    const ctx = c.getContext('2d')!;
    ctx.lineTo(e.clientX - r.left, e.clientY - r.top);
    ctx.stroke();
  };
  const sigPadUp = () => { sigDrawingRef.current = false; };
  const clearSigPad = () => {
    const c = sigPadRef.current; if (!c) return;
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
  };

  const applySignature = () => {
    if (sigTab === 'draw' && sigPadRef.current) {
      setPendingImg(sigPadRef.current.toDataURL('image/png'));
      setMode('image');
      setSigModalOpen(false);
      setStatus('Drawn eSignature ready! Click anywhere on the PDF page to stamp it.');
    } else if (sigTab === 'type') {
      const c = document.createElement('canvas');
      c.width = 480; c.height = 180;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = sigColor;
      ctx.font = `italic 600 58px ${sigFont === 'cursive' ? '"Brush Script MT", "Segoe Script", cursive' : sigFont === 'serif' ? 'Georgia, serif' : 'Papyrus, fantasy'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(typedSig || 'Signature', 240, 92);
      setPendingImg(c.toDataURL('image/png'));
      setMode('image');
      setSigModalOpen(false);
      setStatus('Typed eSignature ready! Click anywhere on the PDF page to stamp it.');
    }
  };

  const handleSigUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas');
        c.width = im.width; c.height = im.height;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(im, 0, 0);
        // Smart white-background removal for clean transparent signature stamp
        const imgData = ctx.getImageData(0, 0, c.width, c.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) d[i + 3] = 0;
        }
        ctx.putImageData(imgData, 0, 0);
        setPendingImg(c.toDataURL('image/png'));
        setMode('image');
        setSigModalOpen(false);
        setStatus('Signature image uploaded with transparent background! Click on the PDF page to place it.');
      };
      im.src = reader.result as string;
    };
    reader.readAsDataURL(f);
  };

  const exportEditedPdf = async () => {
    if (!pdfBytes || !pdfDoc) return;
    try {
      setBusy(true);
      setStatus('Flattening edits & signatures cleanly onto your PDF...');
      const outDoc = await PDFDocument.load(pdfBytes.slice(0), { ignoreEncryption: true });
      const pages = outDoc.getPages();
      const editedPages = new Set(annotations.map(a => a.page));
      for (const pNum of editedPages) {
        const pageAnns = annotations.filter(a => a.page === pNum);
        if (!pageAnns.length) continue;
        const pdfPage = pages[pNum - 1];
        const { width, height } = pdfPage.getSize();
        const jsPage = await pdfDoc.getPage(pNum);
        const bv = jsPage.getViewport({ scale: 1 });
        const off = document.createElement('canvas');
        off.width = Math.round(bv.width * 2);
        off.height = Math.round(bv.height * 2);
        const ctx = off.getContext('2d')!;
        pageAnns.forEach(ann => drawSingleAnnotation(ctx, ann, 2));
        const pngBytes = await fetch(off.toDataURL('image/png')).then(r => r.arrayBuffer());
        const embedded = await outDoc.embedPng(pngBytes);
        pdfPage.drawImage(embedded, { x: 0, y: 0, width, height });
      }
      const finalBytes = await outDoc.save();
      const suffix = isSignTool ? '-signed.pdf' : '-edited.pdf';
      const outName = fileName.replace(/\.pdf$/i, '') + suffix;
      downloadBlob(new Blob([finalBytes as any], { type: 'application/pdf' }), outName);
      setStatus(`Exported ${outName} with ${annotations.length} edit(s) — zero watermarks!`);
    } catch (e: any) {
      setStatus('Export failed: ' + (e?.message || 'Unknown error'));
    } finally {
      setBusy(false);
    }
  };

  const toolsBar: { id: EditorMode; label: string; icon: any }[] = [
    { id: 'text', label: 'Add Text', icon: Type },
    { id: 'draw', label: 'Draw', icon: PenTool },
    { id: 'highlight', label: 'Highlight', icon: Highlighter },
    { id: 'rect', label: 'Rectangle', icon: Square },
    { id: 'whiteout', label: 'Whiteout', icon: Eraser },
    { id: 'redact', label: 'Redact', icon: ShieldAlert },
    { id: 'image', label: 'Place Signature', icon: ImageIcon },
  ];

  return (
    <div className="space-y-4">
      {!pdfDoc ? (
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-600 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl p-12 cursor-pointer transition group">
          <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-900/30 text-brand-600 flex items-center justify-center mb-4 group-hover:scale-105 transition">
            {isSignTool ? <FileSignature className="w-8 h-8" /> : <UploadCloud className="w-8 h-8" />}
          </div>
          <span className="text-lg font-bold text-slate-900 dark:text-white">
            {isSignTool ? 'Select a PDF to eSign Online' : 'Select a PDF file to Edit Online'}
          </span>
          <span className="text-sm text-slate-500 mt-1 text-center">
            {isSignTool
              ? 'Draw, type, or upload your signature + add date & text — 100% private in your browser'
              : 'Add text, eSignatures, highlights, shapes, whiteout & redaction — zero watermarks'}
          </span>
          <span className="mt-5 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-md">Choose PDF File</span>
          <input type="file" accept="application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && loadPdf(e.target.files[0])} />
        </label>
      ) : (
        <>
          <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setSigModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
              >
                <FileSignature className="w-3.5 h-3.5" /> Create eSignature
              </button>
              <button
                onClick={() => { setTextInput(new Date().toLocaleDateString('en-IN')); setMode('text'); setStatus('Date stamp ready — click anywhere on the PDF to place today\'s date.'); }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-brand-500"
              >
                <Calendar className="w-3.5 h-3.5 text-brand-600" /> Date Stamp
              </button>
              {toolsBar.map(t => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setMode(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                      mode === t.id
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-brand-500'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button onClick={() => { if (!annotations.length) return; setRedoStack(r => [...r, annotations[annotations.length - 1]]); setAnnotations(a => a.slice(0, -1)); }} disabled={!annotations.length} className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40" title="Undo"><Undo2 className="w-4 h-4" /></button>
              <button onClick={() => { if (!redoStack.length) return; setAnnotations(a => [...a, redoStack[redoStack.length - 1]]); setRedoStack(r => r.slice(0, -1)); }} disabled={!redoStack.length} className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40" title="Redo"><Redo2 className="w-4 h-4" /></button>
              <button onClick={() => setAnnotations(prev => prev.filter(a => a.page !== pageNum))} className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:text-red-600" title="Clear Page"><Trash2 className="w-4 h-4" /></button>
              <button onClick={exportEditedPdf} disabled={busy} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm">
                <Download className="w-4 h-4" /> {isSignTool ? 'Download Signed PDF' : 'Export PDF'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
            <div className="flex flex-wrap items-center gap-3">
              {mode === 'text' && (
                <>
                  <label className="flex items-center gap-1.5 font-medium">Text: <input value={textInput} onChange={e => setTextInput(e.target.value)} className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-44" /></label>
                  <label className="flex items-center gap-1.5 font-medium">Size: <input type="number" min={8} max={72} value={fontSize} onChange={e => setFontSize(+e.target.value)} className="px-2 py-1 rounded-lg border w-14" /></label>
                </>
              )}
              {mode === 'image' && (
                <label className="flex items-center gap-2 font-medium">Signature Width: <input type="range" min={80} max={320} value={stampW} onChange={e => setStampW(+e.target.value)} className="w-24 accent-brand-600" /> {stampW}px</label>
              )}
              {(mode === 'text' || mode === 'draw' || mode === 'rect') && (
                <label className="flex items-center gap-1.5 font-medium">Color: <input type="color" value={color} onChange={e => setColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0" /></label>
              )}
              {(mode === 'draw' || mode === 'rect') && (
                <label className="flex items-center gap-1.5 font-medium">Stroke: <input type="range" min={1} max={12} value={strokeWidth} onChange={e => setStrokeWidth(+e.target.value)} className="w-20 accent-brand-600" /> {strokeWidth}px</label>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setScale(s => Math.max(0.6, +(s - 0.2).toFixed(2)))} className="p-1.5 rounded-lg border"><ZoomOut className="w-3.5 h-3.5" /></button>
              <span className="font-semibold w-10 text-center">{Math.round(scale * 100)}%</span>
              <button onClick={() => setScale(s => Math.min(2.2, +(s + 0.2).toFixed(2)))} className="p-1.5 rounded-lg border"><ZoomIn className="w-3.5 h-3.5" /></button>
              <button onClick={() => setPageNum(p => Math.max(1, p - 1))} disabled={pageNum <= 1} className="p-1.5 rounded-lg border disabled:opacity-40"><ChevronLeft className="w-3.5 h-3.5" /></button>
              <span className="font-semibold">Page {pageNum} / {numPages}</span>
              <button onClick={() => setPageNum(p => Math.min(numPages, p + 1))} disabled={pageNum >= numPages} className="p-1.5 rounded-lg border disabled:opacity-40"><ChevronRight className="w-3.5 h-3.5" /></button>
            </div>
          </div>

          <div className="overflow-auto bg-slate-200/70 dark:bg-slate-950 rounded-2xl p-4 sm:p-6 flex justify-center min-h-[520px] max-h-[75vh] border border-slate-200 dark:border-slate-800">
            <div className="relative shadow-2xl bg-white inline-block self-start">
              <canvas ref={bgCanvasRef} className="block" />
              <canvas ref={overlayCanvasRef} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp} className="absolute inset-0 touch-none cursor-crosshair" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>{status}</span>
            <label className="text-brand-600 font-semibold cursor-pointer hover:underline">
              Load another PDF
              <input type="file" accept="application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && loadPdf(e.target.files[0])} />
            </label>
          </div>
        </>
      )}

      {/* eSignature Creator Modal */}
      {sigModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSigModalOpen(false)}>
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4 mega-menu-enter" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold flex items-center gap-2"><FileSignature className="w-5 h-5 text-brand-600" /> Create Your eSignature</h3>
              <button onClick={() => setSigModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              {(['draw', 'type', 'upload'] as const).map(tab => (
                <button key={tab} onClick={() => setSigTab(tab)} className={`px-4 py-1.5 rounded-xl text-xs font-bold capitalize ${sigTab === tab ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{tab} Signature</button>
              ))}
              <input type="color" value={sigColor} onChange={e => setSigColor(e.target.value)} className="ml-auto w-8 h-8 rounded cursor-pointer" title="Ink Color" />
            </div>

            {sigTab === 'draw' && (
              <div className="space-y-2">
                <canvas ref={sigPadRef} width={440} height={160} onPointerDown={sigPadDown} onPointerMove={sigPadMove} onPointerUp={sigPadUp} onPointerLeave={sigPadUp} className="w-full border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950 touch-none cursor-crosshair" />
                <div className="flex justify-between">
                  <button onClick={clearSigPad} className="text-xs font-semibold text-slate-500 hover:text-red-600">Clear Pad</button>
                  <button onClick={applySignature} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"><Check className="w-4 h-4" /> Use Drawn Signature</button>
                </div>
              </div>
            )}

            {sigTab === 'type' && (
              <div className="space-y-3">
                <input value={typedSig} onChange={e => setTypedSig(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm" placeholder="Type your full name..." />
                <div className="grid grid-cols-3 gap-2">
                  {(['cursive', 'serif', 'fantasy'] as const).map(f => (
                    <button key={f} onClick={() => setSigFont(f)} className={`p-3 rounded-xl border text-lg italic truncate ${sigFont === f ? 'border-brand-600 bg-brand-50/60' : 'border-slate-200 dark:border-slate-700'}`} style={{ fontFamily: f, color: sigColor }}>{typedSig || 'Signature'}</button>
                  ))}
                </div>
                <button onClick={applySignature} className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold">Use Typed Signature</button>
              </div>
            )}

            {sigTab === 'upload' && (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 cursor-pointer hover:border-brand-600">
                <UploadCloud className="w-8 h-8 text-brand-600 mb-2" />
                <span className="text-sm font-bold">Upload Signature Photo (PNG/JPG)</span>
                <span className="text-xs text-slate-500 mt-1">White paper background is automatically made transparent</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleSigUpload} />
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
