import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronDown, Command, Grid, Layers, Menu, Moon, Search,
  ShieldCheck, Sparkles, Star, Sun, X, ArrowLeft, Clock, Share2, ExternalLink
} from 'lucide-react';
import { CATEGORIES, findTool, ToolCategory, ToolDef, TOOLS } from './registry/tools';
import { DynamicIcon } from './components/DynamicIcon';
import { PdfBasicTool } from './tools/PdfBasicTool';
import { PdfAdvancedTool } from './tools/PdfAdvancedTool';
import { PdfVisualEditorTool } from './tools/PdfVisualEditorTool';
import { ResumeBuilderTool } from './tools/ResumeBuilderTool';
import { FinanceCalculatorTool } from './tools/FinanceCalculatorTool';
import { InvoiceGeneratorTool } from './tools/InvoiceGeneratorTool';
import { QrWhatsAppTool } from './tools/QrWhatsAppTool';
import { ImageTool } from './tools/ImageTool';
import { ProductivityTool } from './tools/ProductivityTool';
import { ExtraTools } from './tools/ExtraTools';

const VISUAL_PDF_SLUGS = new Set(['edit-pdf', 'esign-pdf', 'pdf-annotator', 'esign-pdf', 'fill-and-sign-pdf', 'redact-pdf']);

const MEGA_COLUMNS = [
  {
    title: 'ORGANIZE & EDIT PDF',
    slugs: ['merge-pdf', 'split-pdf', 'remove-pdf-pages', 'extract-pdf-pages', 'organize-pdf-pages', 'edit-pdf', 'rotate-pdf', 'crop-pdf', 'add-page-numbers', 'add-watermark']
  },
  {
    title: 'OPTIMIZE & SECURITY',
    slugs: ['compress-pdf', 'compress-pdf-to-100kb', 'grayscale-pdf', 'ocr-pdf', 'repair-pdf', 'pdf-metadata-editor', 'unlock-pdf', 'protect-pdf', 'esign-pdf', 'redact-pdf']
  },
  {
    title: 'CONVERT TO / FROM PDF',
    slugs: ['jpg-to-pdf', 'word-to-pdf', 'excel-to-pdf', 'html-to-pdf', 'pdf-to-jpg', 'pdf-to-word', 'pdf-to-excel', 'pdf-to-markdown', 'pdf-to-text', 'ai-pdf-summarizer']
  },
  {
    title: 'RESUME & FINANCE',
    slugs: ['free-resume-builder-no-signup', 'emi-calculator', 'sip-calculator', 'income-tax-calculator', 'salary-calculator', 'gst-calculator', 'gratuity-calculator', 'fd-calculator', 'retirement-calculator', 'profit-margin-calculator']
  },
  {
    title: 'INVOICE, IMAGE & QR',
    slugs: ['gst-invoice-generator', 'quotation-generator', 'salary-slip-generator', 'image-compressor', 'resize-image-to-50kb', 'image-cropper', 'image-watermark', 'image-color-picker', 'qr-code-generator', 'whatsapp-link-generator']
  },
  {
    title: 'DEV & PRODUCTIVITY',
    slugs: ['json-formatter', 'csv-to-json', 'jwt-decoder', 'regex-tester', 'markdown-preview', 'word-counter', 'password-generator', 'color-converter', 'unit-converter', 'pomodoro-timer']
  }
];

function ToolCard({
  t,
  isFav,
  onToggleFav
}: {
  t: ToolDef;
  isFav: boolean;
  onToggleFav: (slug: string, e: React.MouseEvent) => void;
}) {
  return (
    <Link
      to={`/${t.slug}`}
      className="tool-card group relative flex flex-col bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700"
    >
      <button
        onClick={(e) => onToggleFav(t.slug, e)}
        title={isFav ? 'Remove from favorites' : 'Pin to favorites'}
        className={`absolute top-3.5 right-3.5 p-1.5 rounded-lg transition ${
          isFav
            ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/50 opacity-100'
            : 'text-slate-300 hover:text-amber-500 opacity-0 group-hover:opacity-100'
        }`}
      >
        <Star className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
      </button>
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-sm mb-3.5 group-hover:scale-105 transition-transform"
        style={{ backgroundColor: t.color }}
      >
        <DynamicIcon name={t.icon} className="w-5 h-5" />
      </div>
      <h3 className="font-bold text-[15px] text-slate-900 dark:text-white group-hover:text-brand-600 transition leading-snug">
        {t.name}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-2">
        {t.desc}
      </p>
      <div className="mt-auto pt-3 flex items-center justify-between text-[11px] font-semibold text-slate-400">
        <span>{t.subGroup || t.category.toUpperCase()}</span>
        <span className="text-brand-600 opacity-0 group-hover:opacity-100 transition">Open →</span>
      </div>
    </Link>
  );
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const matches = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return TOOLS.slice(0, 12);
    return TOOLS.filter(
      t => t.name.toLowerCase().includes(k) || t.desc.toLowerCase().includes(k) || (t.subGroup || '').toLowerCase().includes(k) || t.slug.includes(k)
    ).slice(0, 14);
  }, [q]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4" onClick={onClose}>
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden mega-menu-enter" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-brand-600" />
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={`Search all ${TOOLS.length} free tools (e.g., Edit PDF, Merge, GST, Resume, JWT)...`}
            className="flex-1 bg-transparent outline-none text-sm text-slate-900 dark:text-white"
          />
          <kbd className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">ESC</kbd>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2 grid sm:grid-cols-2 gap-1.5">
          {matches.map(t => (
            <button
              key={t.slug}
              onClick={() => { navigate(`/${t.slug}`); onClose(); }}
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition"
            >
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0" style={{ backgroundColor: t.color }}>
                <DynamicIcon name={t.icon} className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{t.name}</div>
                <div className="text-[11px] text-slate-500 truncate">{t.subGroup || t.category.toUpperCase()}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ToolWorkspace({ onVisit }: { onVisit: (slug: string) => void }) {
  const { slug } = useParams();
  const tool = findTool(slug || '');

  useEffect(() => {
    if (tool) {
      document.title = `${tool.name} — FreeTools Hub`;
      onVisit(tool.slug);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [tool?.slug]);

  if (!tool) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-extrabold">Tool Not Found</h1>
        <p className="text-slate-500 mt-2">Choose any of our {TOOLS.length} free browser tools.</p>
        <Link to="/" className="inline-block mt-6 px-6 py-3 rounded-xl bg-brand-600 text-white font-bold">Back to All Tools</Link>
      </div>
    );
  }

  const related = TOOLS.filter(t => t.category === tool.category && t.slug !== tool.slug).slice(0, 6);

  const renderEngine = () => {
    if (VISUAL_PDF_SLUGS.has(tool.slug)) return <PdfVisualEditorTool tool={tool} />;
    switch (tool.engine) {
      case 'extra': return <ExtraTools tool={tool} />;
      case 'pdf-basic': return <PdfBasicTool tool={tool} />;
      case 'pdf-adv': return <PdfAdvancedTool tool={tool} />;
      case 'resume': return <ResumeBuilderTool tool={tool} />;
      case 'finance': return <FinanceCalculatorTool tool={tool} />;
      case 'invoice':
      case 'payslip': return <InvoiceGeneratorTool tool={tool} />;
      case 'qr':
      case 'whatsapp': return <QrWhatsAppTool tool={tool} />;
      case 'image': return <ImageTool tool={tool} />;
      case 'prod':
      default: return <ProductivityTool tool={tool} />;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-600 transition">
          <ArrowLeft className="w-4 h-4" /> All {TOOLS.length} Tools
        </Link>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" /> 100% Client-Side &bull; Zero Watermarks
        </span>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-8">
        <div className="flex items-start gap-4 pb-6 mb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm" style={{ backgroundColor: tool.color }}>
            <DynamicIcon name={tool.icon} className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{tool.name}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{tool.desc}</p>
          </div>
        </div>
        {renderEngine()}
      </div>

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mb-4">Related {CATEGORIES.find(c => c.id === tool.category)?.name || 'Tools'}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {related.map(r => (
              <Link key={r.slug} to={`/${r.slug}`} className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-brand-400 transition">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0" style={{ backgroundColor: r.color }}>
                  <DynamicIcon name={r.icon} className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{r.name}</div>
                  <div className="text-xs text-slate-500 truncate">{r.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function HomePage({
  favs,
  recents,
  onToggleFav
}: {
  favs: string[];
  recents: string[];
  onToggleFav: (slug: string, e: React.MouseEvent) => void;
}) {
  const [activeCat, setActiveCat] = useState<'all' | ToolCategory>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    document.title = `FreeTools Hub — ${TOOLS.length} Free Online PDF, Resume, Finance, Invoice & Image Tools`;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter(t => {
      if (activeCat !== 'all' && t.category !== activeCat) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q) || (t.subGroup || '').toLowerCase().includes(q) || t.slug.includes(q);
    });
  }, [activeCat, query]);

  const favTools = favs.map(s => findTool(s)).filter(Boolean) as ToolDef[];
  const recentTools = recents.map(s => findTool(s)).filter(Boolean) as ToolDef[];

  return (
    <div>
      {/* Clean iLovePDF-Inspired Hero */}
      <section className="bg-gradient-to-b from-white via-[#FFF7F7] to-[#F5F5FA] dark:from-slate-900 dark:via-slate-950 dark:to-slate-950 border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-9 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm text-xs font-semibold text-slate-700 dark:text-slate-300 mb-4">
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            {TOOLS.length} Real Browser Tools &bull; Zero Signup &bull; Zero Watermarks
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
            Every tool you need to work with <span className="text-brand-600">PDFs, Images, Resumes &amp; Finance</span>
          </h1>
          <p className="mt-3.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Edit PDFs visually online, merge, split, compress, build ATS resumes, generate Indian GST invoices, and convert files — 100% free and private in your browser.
          </p>
          <div className="mt-6 max-w-xl mx-auto relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={`Search ${TOOLS.length} tools... (Edit PDF, Merge, GST Invoice, Resume, 50KB)`}
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-sm text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Horizontal Category Filter Pills */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-2 mb-7 no-scrollbar">
          <button
            onClick={() => setActiveCat('all')}
            className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition ${
              activeCat === 'all'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-brand-500'
            }`}
          >
            All Tools ({TOOLS.length})
          </button>
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCat(cat.id)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition ${
                activeCat === cat.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-brand-500'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Pinned Favorites / Recent Quick Bar */}
        {(favTools.length > 0 || recentTools.length > 0) && !query && activeCat === 'all' && (
          <div className="mb-7 flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl px-4 py-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 mr-1">
              {favTools.length > 0 ? <><Star className="w-3.5 h-3.5 text-amber-500" fill="currentColor" /> Pinned:</> : <><Clock className="w-3.5 h-3.5 text-brand-600" /> Recent:</>}
            </span>
            {(favTools.length > 0 ? favTools : recentTools).slice(0, 6).map(t => (
              <Link key={t.slug} to={`/${t.slug}`} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 hover:text-brand-600 text-xs font-semibold transition">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color }} /> {t.name}
              </Link>
            ))}
          </div>
        )}

        {/* Dense Responsive 5-Column iLovePDF Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map(t => (
            <ToolCard key={t.slug} t={t} isFav={favs.includes(t.slug)} onToggleFav={onToggleFav} />
          ))}
        </div>
      </div>
    </div>
  );
}

class ToolErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="max-w-xl mx-auto my-16 p-8 bg-white dark:bg-slate-900 rounded-3xl border border-red-200 text-center space-y-3">
          <h2 className="text-xl font-extrabold text-red-600">Something went wrong loading this tool</h2>
          <p className="text-sm text-slate-500">{this.state.error.message}</p>
          <a href="/" className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold">Back to All Tools</a>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [dark, setDark] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [favs, setFavs] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('fth_favs') || '[]'); } catch { return []; }
  });
  const [recents, setRecents] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('fth_recents') || '[]'); } catch { return []; }
  });

  const hoverTimer = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(o => !o);
      } else if (e.key === 'Escape') {
        setMegaOpen(false);
        setConvertOpen(false);
        setAppsOpen(false);
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleFav = (slug: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFavs(prev => {
      const next = prev.includes(slug) ? prev.filter(s => s !== slug) : [slug, ...prev].slice(0, 12);
      localStorage.setItem('fth_favs', JSON.stringify(next));
      return next;
    });
  };

  const recordVisit = (slug: string) => {
    setRecents(prev => {
      const next = [slug, ...prev.filter(s => s !== slug)].slice(0, 8);
      localStorage.setItem('fth_recents', JSON.stringify(next));
      return next;
    });
  };

  const openMegaHover = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    setConvertOpen(false);
    setAppsOpen(false);
    setMegaOpen(true);
  };
  const closeMegaHover = () => {
    hoverTimer.current = window.setTimeout(() => setMegaOpen(false), 160);
  };

  const convertTo = ['jpg-to-pdf', 'png-to-pdf', 'word-to-pdf', 'excel-to-pdf', 'html-to-pdf'];
  const convertFrom = ['pdf-to-jpg', 'pdf-to-png', 'pdf-to-word', 'pdf-to-excel', 'pdf-to-markdown', 'pdf-to-text'];

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="min-h-screen flex flex-col bg-[#F5F5FA] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {/* Top-1% iLovePDF Sticky Navbar with Mega-Menu Dropdown */}
        <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200/90 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            {/* Brand + Primary Nav Links */}
            <div className="flex items-center gap-6">
              <Link to="/" onClick={() => setMegaOpen(false)} className="flex items-center gap-2 shrink-0 group">
                <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="font-black text-xl tracking-tight text-slate-900 dark:text-white">
                  FreeTools<span className="text-brand-600">Hub</span>
                </span>
              </Link>

              <nav className="hidden lg:flex items-center gap-1 text-[13px] font-bold tracking-wide uppercase">
                <Link to="/merge-pdf" className="px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:text-brand-600 transition">Merge PDF</Link>
                <Link to="/split-pdf" className="px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:text-brand-600 transition">Split PDF</Link>
                <Link to="/compress-pdf" className="px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:text-brand-600 transition">Compress PDF</Link>
                <Link to="/edit-pdf" className="px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:text-brand-600 transition">Edit PDF</Link>
                <Link to="/esign-pdf" className="px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:text-brand-600 transition">eSign PDF</Link>
                <a
                  href="https://shareport.onrender.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200/80 dark:border-brand-800 hover:bg-brand-600 hover:text-white transition"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share Files <ExternalLink className="w-3 h-3 opacity-75" />
                </a>

                {/* CONVERT PDF Dropdown */}
                <div
                  className="relative"
                  onMouseEnter={() => { setMegaOpen(false); setAppsOpen(false); setConvertOpen(true); }}
                  onMouseLeave={() => setConvertOpen(false)}
                >
                  <button
                    onClick={() => { setMegaOpen(false); setConvertOpen(o => !o); }}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg transition ${convertOpen ? 'text-brand-600' : 'text-slate-700 dark:text-slate-200 hover:text-brand-600'}`}
                  >
                    Convert PDF <ChevronDown className={`w-4 h-4 transition-transform ${convertOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {convertOpen && (
                    <div className="absolute left-0 top-full pt-2 z-50">
                      <div className="w-[460px] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700 p-5 grid grid-cols-2 gap-6 mega-menu-enter normal-case">
                        <div>
                          <div className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase mb-3">Convert to PDF</div>
                          <div className="space-y-1">
                            {convertTo.map(slug => {
                              const t = findTool(slug);
                              if (!t) return null;
                              return (
                                <Link key={slug} to={`/${slug}`} onClick={() => setConvertOpen(false)} className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-brand-600">
                                  <span className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0" style={{ backgroundColor: t.color }}><DynamicIcon name={t.icon} className="w-3.5 h-3.5" /></span>
                                  {t.name}
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase mb-3">Convert from PDF</div>
                          <div className="space-y-1">
                            {convertFrom.map(slug => {
                              const t = findTool(slug);
                              if (!t) return null;
                              return (
                                <Link key={slug} to={`/${slug}`} onClick={() => setConvertOpen(false)} className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-brand-600">
                                  <span className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0" style={{ backgroundColor: t.color }}><DynamicIcon name={t.icon} className="w-3.5 h-3.5" /></span>
                                  {t.name}
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* ALL TOOLS Mega-Menu Trigger (Hover + Click) */}
                <div onMouseEnter={openMegaHover} onMouseLeave={closeMegaHover}>
                  <button
                    onClick={() => { setConvertOpen(false); setAppsOpen(false); setMegaOpen(o => !o); }}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg transition ${megaOpen ? 'text-brand-600 bg-brand-50/70 dark:bg-brand-950/40' : 'text-slate-700 dark:text-slate-200 hover:text-brand-600'}`}
                  >
                    All Tools <ChevronDown className={`w-4 h-4 transition-transform ${megaOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </nav>
            </div>

            {/* Right Utility Controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCmdOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 transition"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Quick Search</span>
                <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono"><Command className="w-2.5 h-2.5" />K</kbd>
              </button>

              <button
                onClick={() => setDark(d => !d)}
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                aria-label="Toggle theme"
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* 9-Dot App Switcher Popover (like iLovePDF top-right grid) */}
              <div className="relative">
                <button
                  onClick={() => { setMegaOpen(false); setConvertOpen(false); setAppsOpen(o => !o); }}
                  className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  aria-label="All Suites"
                  title="Jump to Suite"
                >
                  <Grid className="w-5 h-5" />
                </button>
                {appsOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-4 grid grid-cols-2 gap-2 mega-menu-enter z-50">
                    {[
                      { name: 'PDF Editor', slug: 'edit-pdf', color: '#E5322D' },
                      { name: 'ATS Resume', slug: 'free-resume-builder-no-signup', color: '#2563EB' },
                      { name: 'GST Invoice', slug: 'gst-invoice-generator', color: '#059669' },
                      { name: 'Income Tax', slug: 'income-tax-calculator', color: '#7C3AED' },
                      { name: 'Image Studio', slug: 'image-compressor', color: '#EA580C' },
                      { name: 'QR & WhatsApp', slug: 'qr-code-generator', color: '#0D9488' }
                    ].map(app => (
                      <Link key={app.slug} to={`/${app.slug}`} onClick={() => setAppsOpen(false)} className="flex items-center gap-2 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: app.color }} />
                        <span className="text-xs font-bold">{app.name}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => setMobileOpen(o => !o)}
                className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Full-Width Floating iLovePDF-Style Mega-Menu Dropdown */}
          {megaOpen && (
            <div
              onMouseEnter={openMegaHover}
              onMouseLeave={closeMegaHover}
              className="hidden lg:block absolute left-0 right-0 top-full px-6 pt-2 z-50"
            >
              <div className="max-w-[1380px] mx-auto bg-white dark:bg-slate-900 rounded-2xl shadow-[0_24px_60px_-12px_rgba(15,23,42,0.22)] border border-slate-200/90 dark:border-slate-700 p-6 mega-menu-enter">
                <div className="grid grid-cols-6 gap-5">
                  {MEGA_COLUMNS.map(col => (
                    <div key={col.title}>
                      <div className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase mb-3 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                        {col.title}
                      </div>
                      <div className="space-y-1">
                        {col.slugs.map(slug => {
                          const t = findTool(slug);
                          if (!t) return null;
                          return (
                            <Link
                              key={slug}
                              to={`/${slug}`}
                              onClick={() => setMegaOpen(false)}
                              className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition group"
                            >
                              <span
                                className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0 shadow-xs"
                                style={{ backgroundColor: t.color }}
                              >
                                <DynamicIcon name={t.icon} className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 group-hover:text-brand-600 truncate">
                                {t.name}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                  <span>Showing top 60 tools — browse all <strong>{TOOLS.length}</strong> browser-based tools on the homepage or press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">Ctrl+K</kbd></span>
                  <Link to="/" onClick={() => setMegaOpen(false)} className="font-bold text-brand-600 hover:underline">Explore All {TOOLS.length} Tools →</Link>
                </div>
              </div>
            </div>
          )}

          {/* Smooth Mobile Navigation Drawer */}
          {mobileOpen && (
            <div className="lg:hidden bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 max-h-[80vh] overflow-y-auto px-4 py-4 space-y-4 mega-menu-enter">
              <button
                onClick={() => { setMobileOpen(false); setCmdOpen(true); }}
                className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                <Search className="w-4 h-4 text-brand-600" /> Search all {TOOLS.length} tools...
              </button>
              <a
                href="https://shareport.onrender.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold shadow-sm"
              >
                <Share2 className="w-4 h-4" /> Share Files Online (SharePort) <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <div className="grid grid-cols-2 gap-2">
                {['merge-pdf', 'split-pdf', 'compress-pdf', 'edit-pdf', 'free-resume-builder-no-signup', 'gst-invoice-generator', 'income-tax-calculator', 'qr-code-generator'].map(slug => {
                  const t = findTool(slug);
                  if (!t) return null;
                  return (
                    <Link key={slug} to={`/${slug}`} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold">
                      <span className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0" style={{ backgroundColor: t.color }}>
                        <DynamicIcon name={t.icon} className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{t.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </header>

        <main className="flex-1">
          <ToolErrorBoundary>
            <Routes>
              <Route path="/" element={<HomePage favs={favs} recents={recents} onToggleFav={toggleFav} />} />
              <Route path="/:slug" element={<ToolWorkspace onVisit={recordVisit} />} />
            </Routes>
          </ToolErrorBoundary>
        </main>

        <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
              <Layers className="w-4 h-4 text-brand-600" /> FreeTools Hub &mdash; {TOOLS.length} 100% Free Browser Utilities
            </div>
            <div>Privacy-First &bull; Zero File Uploads &bull; Zero Watermarks &bull; No Signup Required</div>
          </div>
        </footer>

        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      </div>
    </BrowserRouter>
  );
}
