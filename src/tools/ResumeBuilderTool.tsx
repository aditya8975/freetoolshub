import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { Download, Printer, RotateCcw } from 'lucide-react';
import { ToolDef } from '../registry/tools';

interface ExpItem { role: string; company: string; period: string; bullets: string; }
interface EduItem { degree: string; school: string; period: string; score: string; }

const DEFAULT_STATE = {
  template: 'classic',
  accent: '#1e3a8a',
  fullName: 'Aarav Kulkarni',
  role: 'Full-Stack Software Engineer',
  email: 'aarav.kulkarni@example.com',
  phone: '+91 98200 12345',
  location: 'Pune, Maharashtra, India',
  linkedin: 'linkedin.com/in/aaravkulkarni',
  summary: 'Results-driven Full-Stack Developer with 4+ years of experience building fast, accessible React, TypeScript, and Node.js applications.',
  experience: [
    { role: 'Senior Frontend Engineer', company: 'TechNova Solutions', period: 'Jan 2024 – Present', bullets: 'Architected a Vite + React + TypeScript utility platform serving 120K+ monthly users.\nReduced bundle size by 38% using route-level code splitting.' }
  ] as ExpItem[],
  education: [
    { degree: 'B.E. in Computer Engineering', school: 'Savitribai Phule Pune University', period: '2017 – 2021', score: 'CGPA: 8.6 / 10' }
  ] as EduItem[],
  skills: 'TypeScript, React, Vite, Tailwind CSS, Node.js, PostgreSQL, REST APIs, Git, Vitest',
  certifications: 'AWS Certified Cloud Practitioner (2024)',
  languages: 'English (Fluent), Marathi (Native), Hindi (Fluent)'
};

export const ResumeBuilderTool: React.FC<{ tool: ToolDef }> = ({ tool }) => {
  const [st, setSt] = useState({ ...DEFAULT_STATE, template: tool.mode || 'classic' });

  const exportPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    let y = 44; const m = 42; const maxW = 595 - m * 2;
    const chk = (n = 18) => { if (y + n > 800) { doc.addPage(); y = 44; } };
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text(st.fullName, m, y); y += 18;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(71, 85, 105); doc.text(st.role, m, y); y += 14;
    doc.setFontSize(9); doc.text([st.email, st.phone, st.location, st.linkedin].filter(Boolean).join('  |  '), m, y); y += 14;
    doc.line(m, y, 595 - m, y); y += 18;
    const heading = (t: string) => {
      chk(26); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(30, 58, 138);
      doc.text(t.toUpperCase(), m, y); y += 4; doc.line(m, y, 595 - m, y); y += 14; doc.setTextColor(30, 41, 59);
    };
    const para = (txt: string, ind = 0) => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
      for (const l of doc.splitTextToSize(txt, maxW - ind)) { chk(13); doc.text(l, m + ind, y); y += 13; }
    };
    if (st.summary) { heading('Professional Summary'); para(st.summary); y += 6; }
    if (st.experience.length) {
      heading('Work Experience');
      st.experience.forEach(e => {
        chk(28); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(`${e.role} — ${e.company}`, m, y);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(e.period, 595 - m, y, { align: 'right' }); y += 14;
        e.bullets.split('\n').filter(Boolean).forEach(b => para('• ' + b, 8)); y += 6;
      });
    }
    if (st.education.length) {
      heading('Education');
      st.education.forEach(e => {
        chk(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(`${e.degree}, ${e.school} (${e.score})`, m, y);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(e.period, 595 - m, y, { align: 'right' }); y += 16;
      });
    }
    if (st.skills) { heading('Skills'); para(st.skills); y += 6; }
    if (st.certifications) { heading('Certifications'); para(st.certifications); y += 6; }
    if (st.languages) { heading('Languages'); para(st.languages); }
    doc.save(st.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-ats-resume.pdf');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={st.template} onChange={e => setSt({ ...st, template: e.target.value })} className="rounded-lg border px-3 py-1.5 bg-white dark:bg-slate-800">
            <option value="classic">Classic Executive</option>
            <option value="modern">Modern Clean</option>
            <option value="minimal">Minimalist Tech</option>
            <option value="fresher">Fresher Graduate</option>
          </select>
          <input type="color" value={st.accent} onChange={e => setSt({ ...st, accent: e.target.value })} className="w-8 h-8 rounded cursor-pointer" />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportPdf} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5"><Download className="w-4 h-4" /> Download ATS PDF</button>
          <button type="button" onClick={() => window.print()} className="px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5"><Printer className="w-4 h-4" /> Print A4</button>
          <button type="button" onClick={() => setSt(DEFAULT_STATE)} className="px-3 py-2 rounded-xl text-rose-600 text-xs"><RotateCcw className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3 text-xs">
          <div className="p-4 rounded-xl border space-y-2">
            <div className="font-bold text-sm">Personal Info</div>
            <input value={st.fullName} onChange={e => setSt({ ...st, fullName: e.target.value })} placeholder="Full Name" className="w-full rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
            <input value={st.role} onChange={e => setSt({ ...st, role: e.target.value })} placeholder="Job Title" className="w-full rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
            <div className="grid grid-cols-2 gap-2">
              <input value={st.email} onChange={e => setSt({ ...st, email: e.target.value })} placeholder="Email" className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
              <input value={st.phone} onChange={e => setSt({ ...st, phone: e.target.value })} placeholder="Phone" className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
              <input value={st.location} onChange={e => setSt({ ...st, location: e.target.value })} placeholder="Location" className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
              <input value={st.linkedin} onChange={e => setSt({ ...st, linkedin: e.target.value })} placeholder="LinkedIn" className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div className="p-4 rounded-xl border space-y-2">
            <div className="font-bold text-sm">Summary</div>
            <textarea rows={3} value={st.summary} onChange={e => setSt({ ...st, summary: e.target.value })} className="w-full rounded-lg border p-2 bg-white dark:bg-slate-800" />
          </div>
          <div className="p-4 rounded-xl border space-y-2">
            <div className="flex justify-between items-center"><span className="font-bold text-sm">Work Experience</span><button type="button" onClick={() => setSt({ ...st, experience: [...st.experience, { role: 'New Role', company: 'Company', period: '2024 – Present', bullets: 'Key measurable achievement.' }] })} className="text-indigo-600 font-semibold">+ Add</button></div>
            {st.experience.map((ex, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-1.5 border">
                <input value={ex.role} onChange={e => setSt({ ...st, experience: st.experience.map((x, idx) => idx === i ? { ...x, role: e.target.value } : x) })} className="w-full rounded border px-2 py-1 bg-white dark:bg-slate-900" />
                <div className="grid grid-cols-2 gap-1.5">
                  <input value={ex.company} onChange={e => setSt({ ...st, experience: st.experience.map((x, idx) => idx === i ? { ...x, company: e.target.value } : x) })} className="rounded border px-2 py-1 bg-white dark:bg-slate-900" />
                  <input value={ex.period} onChange={e => setSt({ ...st, experience: st.experience.map((x, idx) => idx === i ? { ...x, period: e.target.value } : x) })} className="rounded border px-2 py-1 bg-white dark:bg-slate-900" />
                </div>
                <textarea rows={2} value={ex.bullets} onChange={e => setSt({ ...st, experience: st.experience.map((x, idx) => idx === i ? { ...x, bullets: e.target.value } : x) })} className="w-full rounded border p-1.5 bg-white dark:bg-slate-900" />
              </div>
            ))}
          </div>
          <div className="p-4 rounded-xl border space-y-2">
            <div className="font-bold text-sm">Skills &amp; Languages</div>
            <textarea rows={2} value={st.skills} onChange={e => setSt({ ...st, skills: e.target.value })} className="w-full rounded-lg border p-2 bg-white dark:bg-slate-800" />
            <input value={st.languages} onChange={e => setSt({ ...st, languages: e.target.value })} className="w-full rounded-lg border px-2.5 py-1.5 bg-white dark:bg-slate-800" />
          </div>
        </div>

        <div className="lg:col-span-7 bg-slate-200/70 dark:bg-slate-950 p-4 rounded-2xl overflow-x-auto">
          <div id="print-area" className="bg-white text-slate-900 p-8 rounded-lg shadow-lg min-h-[760px] text-xs">
            <header className={`${st.template === 'classic' ? 'text-center' : 'text-left'} pb-3 border-b`}>
              <h1 style={{ color: st.accent }} className="text-2xl font-extrabold">{st.fullName}</h1>
              <div className="text-sm font-semibold text-slate-700">{st.role}</div>
              <div className="text-[11px] text-slate-500 mt-1">{[st.email, st.phone, st.location, st.linkedin].filter(Boolean).join(' • ')}</div>
            </header>
            <h2 style={{ color: st.accent, borderBottom: `1.5px solid ${st.accent}` }} className="font-bold uppercase tracking-wider mt-4 mb-2 pb-1">Professional Summary</h2>
            <p className="text-slate-700 leading-relaxed">{st.summary}</p>
            <h2 style={{ color: st.accent, borderBottom: `1.5px solid ${st.accent}` }} className="font-bold uppercase tracking-wider mt-4 mb-2 pb-1">Work Experience</h2>
            {st.experience.map((ex, i) => (
              <div key={i} className="mb-3">
                <div className="flex justify-between font-bold"><span>{ex.role} — {ex.company}</span><span className="text-slate-500 font-normal">{ex.period}</span></div>
                <ul className="list-disc ml-4 mt-1 space-y-0.5 text-slate-700">{ex.bullets.split('\n').filter(Boolean).map((b, bi) => <li key={bi}>{b}</li>)}</ul>
              </div>
            ))}
            <h2 style={{ color: st.accent, borderBottom: `1.5px solid ${st.accent}` }} className="font-bold uppercase tracking-wider mt-4 mb-2 pb-1">Education</h2>
            {st.education.map((ed, i) => (
              <div key={i} className="flex justify-between"><span><strong>{ed.degree}</strong> — {ed.school} ({ed.score})</span><span className="text-slate-500">{ed.period}</span></div>
            ))}
            <h2 style={{ color: st.accent, borderBottom: `1.5px solid ${st.accent}` }} className="font-bold uppercase tracking-wider mt-4 mb-2 pb-1">Skills</h2>
            <p className="text-slate-700">{st.skills}</p>
            <h2 style={{ color: st.accent, borderBottom: `1.5px solid ${st.accent}` }} className="font-bold uppercase tracking-wider mt-4 mb-2 pb-1">Languages</h2>
            <p className="text-slate-700">{st.languages}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
