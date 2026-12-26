import React, { useState } from 'react';
import { ToolDef } from '../registry/tools';
import { downloadBlob, fmtBytes } from '../utils/helpers';

export const ImageTool: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const mode = tool.mode;
  const [srcFile, setSrcFile] = useState<File | null>(null);
  const [srcImg, setSrcImg] = useState<HTMLImageElement | null>(null);
  const [origUrl, setOrigUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outDim, setOutDim] = useState('');
  const [fmt, setFmt] = useState<'image/jpeg' | 'image/png' | 'image/webp'>(mode === 'bgremove' || tool.slug === 'jpg-to-png' ? 'image/png' : 'image/jpeg');
  const [quality, setQuality] = useState(80);
  const [targetKB, setTargetKB] = useState(tool.targetKB || 0);
  const [w, setW] = useState(800);
  const [h, setH] = useState(600);
  const [rot, setRot] = useState(0);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [tol, setTol] = useState(38);
  const [bright, setBright] = useState(108);
  const [contrast, setContrast] = useState(112);

  const canvasToBlob = (c: HTMLCanvasElement, t: string, q: number) => new Promise<Blob | null>(r => c.toBlob(r, t, q));

  const run = async (imgObj = srcImg) => {
    if (!imgObj) return;
    const render = async (rw: number, rh: number, q: number) => {
      const swap = rot === 90 || rot === 270;
      const c = document.createElement('canvas');
      c.width = swap ? rh : rw; c.height = swap ? rw : rh;
      const ctx = c.getContext('2d')!;
      if (mode === 'bgcolor' || fmt === 'image/jpeg') { ctx.fillStyle = bgColor; ctx.fillRect(0, 0, c.width, c.height); }
      if (mode === 'enhance') ctx.filter = `brightness(${bright}%) contrast(${contrast}%)`;
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(imgObj, -rw / 2, -rh / 2, rw, rh);
      if (mode === 'bgremove') {
        const d = ctx.getImageData(0, 0, c.width, c.height);
        const p = d.data; const r0 = p[0], g0 = p[1], b0 = p[2];
        for (let i = 0; i < p.length; i += 4) {
          const dist = Math.hypot(p[i] - r0, p[i + 1] - g0, p[i + 2] - b0);
          if (dist < tol) p[i + 3] = 0;
        }
        ctx.putImageData(d, 0, 0);
      }
      const blob = await canvasToBlob(c, fmt, q);
      return { blob, w: c.width, h: c.height };
    };

    const tw = mode === 'transform' || mode === 'crop' ? Math.max(16, w) : imgObj.naturalWidth;
    const th = mode === 'transform' || mode === 'crop' ? Math.max(16, h) : imgObj.naturalHeight;
    let res;
    if (mode === 'compress' && targetKB > 0 && fmt !== 'image/png') {
      const maxB = targetKB * 1024;
      let scale = 1;
      for (let a = 0; a < 6; a++) {
        let lo = 0.08, hi = 0.95, best = null;
        for (let s = 0; s < 7; s++) {
          const mid = (lo + hi) / 2;
          const r = await render(Math.max(32, Math.round(tw * scale)), Math.max(32, Math.round(th * scale)), mid);
          if (r.blob && r.blob.size <= maxB) { best = r; lo = mid; } else hi = mid;
        }
        if (best) { res = best; break; }
        scale *= 0.75;
      }
    }
    if (!res) res = await render(tw, th, quality / 100);
    if (res.blob) {
      setOutBlob(res.blob);
      setOutUrl(URL.createObjectURL(res.blob));
      setOutDim(`${res.w} × ${res.h} px`);
    }
  };

  const onFile = (f?: File) => {
    if (!f) return;
    setSrcFile(f);
    const url = URL.createObjectURL(f);
    setOrigUrl(url);
    const im = new Image();
    im.onload = () => { setSrcImg(im); setW(im.naturalWidth); setH(im.naturalHeight); run(im); };
    im.src = url;
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 text-xs">
      <div className="lg:col-span-5 space-y-4">
        <label className="block border-2 border-dashed border-sky-400/60 bg-sky-50/40 dark:bg-sky-950/10 rounded-2xl p-7 text-center cursor-pointer hover:border-sky-600">
          <input type="file" accept="image/*" className="hidden" onChange={e => onFile(e.target.files?.[0])} />
          <div className="inline-block px-5 py-2 rounded-xl bg-sky-600 text-white font-bold">Select Image</div>
          <p className="text-slate-500 mt-2">JPG, PNG, or WebP &bull; 100% Canvas API</p>
        </label>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border space-y-3">
          <select value={fmt} onChange={e => setFmt(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')} className="w-full rounded-lg border px-2.5 py-2 bg-white dark:bg-slate-900">
            <option value="image/jpeg">JPEG (.jpg)</option>
            <option value="image/png">PNG (.png)</option>
            <option value="image/webp">WebP (.webp)</option>
          </select>
          {mode === 'compress' && (
            <>
              <label className="block">Quality: {quality}%<input type="range" min={10} max={100} value={quality} onChange={e => setQuality(Number(e.target.value))} className="w-full" /></label>
              <label className="block">Target Max Size (KB)<input type="number" value={targetKB} onChange={e => setTargetKB(Number(e.target.value))} className="w-full mt-1 rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-900" /></label>
            </>
          )}
          {(mode === 'transform' || mode === 'crop') && (
            <div className="grid grid-cols-3 gap-2">
              <label>Width<input type="number" value={w} onChange={e => setW(Number(e.target.value))} className="w-full rounded border px-2 py-1 bg-white dark:bg-slate-900" /></label>
              <label>Height<input type="number" value={h} onChange={e => setH(Number(e.target.value))} className="w-full rounded border px-2 py-1 bg-white dark:bg-slate-900" /></label>
              <label>Rotate<select value={rot} onChange={e => setRot(Number(e.target.value))} className="w-full rounded border px-1 py-1 bg-white dark:bg-slate-900"><option value={0}>0°</option><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option></select></label>
            </div>
          )}
          {mode === 'bgcolor' && <label className="block">Background Color<input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} className="w-full h-9 rounded mt-1" /></label>}
          {mode === 'bgremove' && <label className="block">Color Tolerance: {tol}<input type="range" min={5} max={140} value={tol} onChange={e => setTol(Number(e.target.value))} className="w-full" /></label>}
          {mode === 'enhance' && (
            <>
              <label className="block">Brightness: {bright}%<input type="range" min={50} max={180} value={bright} onChange={e => setBright(Number(e.target.value))} className="w-full" /></label>
              <label className="block">Contrast: {contrast}%<input type="range" min={50} max={200} value={contrast} onChange={e => setContrast(Number(e.target.value))} className="w-full" /></label>
            </>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => run()} className="flex-1 py-2 rounded-xl bg-sky-600 text-white font-bold">Process</button>
            <button type="button" disabled={!outBlob} onClick={() => outBlob && downloadBlob(outBlob, `freetoolshub.${fmt.split('/')[1].replace('jpeg', 'jpg')}`)} className="flex-1 py-2 rounded-xl bg-emerald-600 disabled:opacity-40 text-white font-bold">Download</button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {srcFile && outBlob && (
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl border bg-slate-50 dark:bg-slate-800">Original: <strong>{fmtBytes(srcFile.size)}</strong></div>
            <div className="p-3 rounded-xl border bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700">Processed: <strong>{fmtBytes(outBlob.size)}</strong></div>
            <div className="p-3 rounded-xl border bg-slate-50 dark:bg-slate-800">Size: <strong>{outDim}</strong></div>
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-3 rounded-2xl border min-h-[240px] flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
            <div className="text-[10px] font-bold text-slate-400 mb-2">BEFORE</div>
            {origUrl ? <img src={origUrl} alt="Original" className="max-h-60 rounded" /> : <span className="text-slate-400">Upload image</span>}
          </div>
          <div className="p-3 rounded-2xl border min-h-[240px] flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
            <div className="text-[10px] font-bold text-emerald-600 mb-2">AFTER</div>
            {outUrl ? <img src={outUrl} alt="Processed" className="max-h-60 rounded" /> : <span className="text-slate-400">Result preview</span>}
          </div>
        </div>
      </div>
    </div>
  );
};
