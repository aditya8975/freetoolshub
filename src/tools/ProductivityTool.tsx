import React, { useState } from 'react';
import jsQR from 'jsqr';
import { ToolDef } from '../registry/tools';
import { copyToClipboard } from '../utils/helpers';

export const ProductivityTool: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const mode = tool.mode;
  const [text, setText] = useState(mode === 'json' ? '{"platform":"FreeTools Hub","free":true,"privacy":"100% local"}' : 'FreeTools Hub makes everyday work fast and private.');
  const [textB, setTextB] = useState('FreeTools Hub makes everyday work fast, private, and watermark-free.');
  const [out, setOut] = useState('');
  const [msg, setMsg] = useState('');
  const [pwLen, setPwLen] = useState(16);
  const [ts, setTs] = useState(Math.floor(Date.now() / 1000));
  const [hex, setHex] = useState('#E5322D');

  if (mode === 'wordcount') {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 rounded-xl border bg-slate-50 dark:bg-slate-800"><div className="text-xl font-extrabold text-teal-600">{words}</div><div className="text-xs text-slate-500">Words</div></div>
          <div className="p-3 rounded-xl border bg-slate-50 dark:bg-slate-800"><div className="text-xl font-extrabold text-teal-600">{text.length}</div><div className="text-xs text-slate-500">Characters</div></div>
          <div className="p-3 rounded-xl border bg-slate-50 dark:bg-slate-800"><div className="text-xl font-extrabold text-teal-600">{text.replace(/\s/g, '').length}</div><div className="text-xs text-slate-500">No Spaces</div></div>
          <div className="p-3 rounded-xl border bg-slate-50 dark:bg-slate-800"><div className="text-xl font-extrabold text-teal-600">{Math.max(1, Math.ceil(words / 200))} min</div><div className="text-xs text-slate-500">Read Time</div></div>
        </div>
        <textarea rows={8} value={text} onChange={e => setText(e.target.value)} className="w-full rounded-xl border p-3 text-sm bg-white dark:bg-slate-800" />
      </div>
    );
  }

  if (mode === 'case') {
    return (
      <div className="space-y-3">
        <textarea rows={7} value={text} onChange={e => setText(e.target.value)} className="w-full rounded-xl border p-3 text-sm bg-white dark:bg-slate-800" />
        <div className="flex flex-wrap gap-2 text-xs">
          <button type="button" onClick={() => setText(text.toUpperCase())} className="px-3.5 py-2 rounded-xl border font-semibold">UPPERCASE</button>
          <button type="button" onClick={() => setText(text.toLowerCase())} className="px-3.5 py-2 rounded-xl border font-semibold">lowercase</button>
          <button type="button" onClick={() => setText(text.replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase()))} className="px-3.5 py-2 rounded-xl border font-semibold">Title Case</button>
          <button type="button" onClick={() => setText(text.split('').reverse().join(''))} className="px-3.5 py-2 rounded-xl border font-semibold">Reverse</button>
          <button type="button" onClick={() => setText(Array.from(new Set(text.split('\n'))).join('\n'))} className="px-3.5 py-2 rounded-xl border font-semibold">Remove Duplicate Lines</button>
          <button type="button" onClick={() => copyToClipboard(text)} className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold">Copy</button>
        </div>
      </div>
    );
  }

  if (mode === 'diff') {
    const a = text.split('\n'), b = textB.split('\n'), max = Math.max(a.length, b.length);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid md:grid-cols-2 gap-4">
          <textarea rows={6} value={text} onChange={e => setText(e.target.value)} className="w-full rounded-xl border p-3 font-mono bg-white dark:bg-slate-800" />
          <textarea rows={6} value={textB} onChange={e => setTextB(e.target.value)} className="w-full rounded-xl border p-3 font-mono bg-white dark:bg-slate-800" />
        </div>
        <div className="p-3 rounded-xl border bg-slate-50 dark:bg-slate-950 font-mono space-y-1">
          {Array.from({ length: max }).map((_, i) => a[i] === b[i]
            ? <div key={i} className="text-slate-500">  {a[i]}</div>
            : <React.Fragment key={i}>{a[i] !== undefined && <div className="bg-rose-100 text-rose-800 px-1.5 rounded">- {a[i]}</div>}{b[i] !== undefined && <div className="bg-emerald-100 text-emerald-800 px-1.5 rounded">+ {b[i]}</div>}</React.Fragment>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'json') {
    const format = (sp: number) => {
      try { setText(JSON.stringify(JSON.parse(text), null, sp)); setMsg('Valid JSON!'); }
      catch (e: unknown) { setMsg('Error: ' + (e instanceof Error ? e.message : 'Invalid JSON')); }
    };
    return (
      <div className="space-y-3">
        <textarea rows={9} value={text} onChange={e => setText(e.target.value)} className="w-full rounded-xl border p-3 text-xs font-mono bg-white dark:bg-slate-800" />
        {msg && <div className={`text-xs font-bold ${msg.startsWith('Valid') ? 'text-emerald-600' : 'text-rose-600'}`}>{msg}</div>}
        <div className="flex gap-2 text-xs">
          <button type="button" onClick={() => format(2)} className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold">Format &amp; Validate</button>
          <button type="button" onClick={() => format(0)} className="px-4 py-2 rounded-xl border font-semibold">Minify</button>
          <button type="button" onClick={() => copyToClipboard(text)} className="px-4 py-2 rounded-xl border">Copy</button>
        </div>
      </div>
    );
  }

  if (mode === 'encode' || mode === 'code') {
    return (
      <div className="space-y-3 text-xs">
        <textarea rows={5} value={text} onChange={e => setText(e.target.value)} className="w-full rounded-xl border p-3 font-mono bg-white dark:bg-slate-800" />
        <div className="flex flex-wrap gap-2">
          {mode === 'encode' ? (
            <>
              <button type="button" onClick={() => setOut(btoa(unescape(encodeURIComponent(text))))} className="px-3.5 py-2 rounded-xl bg-teal-600 text-white font-bold">Base64 Encode</button>
              <button type="button" onClick={() => { try { setOut(decodeURIComponent(escape(atob(text.trim())))); } catch { setOut('Invalid Base64'); } }} className="px-3.5 py-2 rounded-xl border font-semibold">Base64 Decode</button>
              <button type="button" onClick={() => setOut(encodeURIComponent(text))} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold">URL Encode</button>
              <button type="button" onClick={() => { try { setOut(decodeURIComponent(text)); } catch { setOut('Invalid URL'); } }} className="px-3.5 py-2 rounded-xl border font-semibold">URL Decode</button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setOut(text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim())} className="px-3.5 py-2 rounded-xl bg-teal-600 text-white font-bold">Minify CSS / JS</button>
              <button type="button" onClick={() => setOut(text.replace(/>\s*</g, '>\n<').trim())} className="px-3.5 py-2 rounded-xl border font-semibold">Format HTML</button>
            </>
          )}
          <button type="button" onClick={() => copyToClipboard(out)} className="px-3.5 py-2 rounded-xl border">Copy Output</button>
        </div>
        <textarea rows={5} readOnly value={out} className="w-full rounded-xl border p-3 font-mono bg-slate-50 dark:bg-slate-950" />
      </div>
    );
  }

  if (mode === 'security') {
    const genPw = () => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+';
      const arr = new Uint32Array(pwLen); crypto.getRandomValues(arr);
      setOut(Array.from(arr, x => chars[x % chars.length]).join(''));
    };
    const genUuid = () => setMsg(Array.from({ length: 5 }, () => crypto.randomUUID()).join('\n'));
    return (
      <div className="grid md:grid-cols-2 gap-6 text-xs">
        <div className="p-4 rounded-2xl border space-y-3">
          <div className="font-bold text-sm">Cryptographic Password Generator</div>
          <label className="block">Length: {pwLen}<input type="range" min={8} max={64} value={pwLen} onChange={e => setPwLen(Number(e.target.value))} className="w-full" /></label>
          <div className="flex gap-2">
            <button type="button" onClick={genPw} className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold">Generate Password</button>
            <button type="button" onClick={() => copyToClipboard(out)} className="px-4 py-2 rounded-xl border font-semibold">Copy</button>
          </div>
          <input readOnly value={out} placeholder="Click Generate Password" className="w-full rounded-xl border px-3 py-2 font-mono bg-slate-50 dark:bg-slate-900" />
        </div>
        <div className="p-4 rounded-2xl border space-y-3">
          <div className="font-bold text-sm">UUID v4 Generator</div>
          <div className="flex gap-2">
            <button type="button" onClick={genUuid} className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold">Generate 5 UUIDs</button>
            <button type="button" onClick={() => copyToClipboard(msg)} className="px-4 py-2 rounded-xl border font-semibold">Copy</button>
          </div>
          <textarea rows={5} readOnly value={msg} className="w-full rounded-xl border p-2.5 font-mono bg-slate-50 dark:bg-slate-900" />
        </div>
      </div>
    );
  }

  if (mode === 'timecolor') {
    const d = new Date(ts > 1e12 ? ts : ts * 1000);
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (
      <div className="grid md:grid-cols-2 gap-6 text-xs">
        <div className="p-4 rounded-2xl border space-y-2">
          <div className="font-bold text-sm">Unix Timestamp Converter</div>
          <input type="number" value={ts} onChange={e => setTs(Number(e.target.value))} className="w-full rounded-xl border px-3 py-2 font-mono bg-white dark:bg-slate-800" />
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 font-mono space-y-1"><div>UTC: {d.toUTCString()}</div><div>ISO: {d.toISOString()}</div><div>Local: {d.toLocaleString()}</div></div>
        </div>
        <div className="p-4 rounded-2xl border space-y-2">
          <div className="font-bold text-sm">Color Picker &amp; Converter</div>
          <div className="flex items-center gap-3"><input type="color" value={hex} onChange={e => setHex(e.target.value)} className="w-14 h-12 rounded-xl" /><div className="font-mono space-y-1"><div>HEX: {hex.toUpperCase()}</div><div>RGB: rgb({r}, {g}, {b})</div></div></div>
        </div>
      </div>
    );
  }

  if (mode === 'qrread') {
    const onImg = (f?: File) => {
      if (!f) return;
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const ctx = c.getContext('2d')!; ctx.drawImage(im, 0, 0);
        const data = ctx.getImageData(0, 0, c.width, c.height);
        const code = jsQR(data.data, data.width, data.height);
        setOut(code ? code.data : 'No QR code detected in this image.');
      };
      im.src = URL.createObjectURL(f);
    };
    return (
      <div className="space-y-4 text-xs">
        <label className="block border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer hover:border-teal-600">
          <input type="file" accept="image/*" className="hidden" onChange={e => onImg(e.target.files?.[0])} />
          <div className="font-bold text-sm">Upload QR Code Image to Decode Locally</div>
        </label>
        {out && <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border font-mono break-all">{out}</div>}
      </div>
    );
  }

  const lorem = Array.from({ length: 3 }, () => 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.').join('\n\n');
  return (
    <div className="space-y-3 text-xs">
      <button type="button" onClick={() => copyToClipboard(lorem)} className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold">Copy Lorem Ipsum</button>
      <textarea rows={7} readOnly value={lorem} className="w-full rounded-xl border p-3 bg-slate-50 dark:bg-slate-900" />
    </div>
  );
};
