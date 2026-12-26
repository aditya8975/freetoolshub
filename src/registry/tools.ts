export type ToolCategory = 'pdf' | 'resume' | 'finance' | 'business' | 'image' | 'qr' | 'productivity';
export type ToolEngine = 'pdf-basic' | 'pdf-adv' | 'resume' | 'finance' | 'invoice' | 'payslip' | 'qr' | 'whatsapp' | 'image' | 'prod' | 'extra';

export interface ToolDef {
  slug: string;
  name: string;
  category: ToolCategory;
  subGroup?: string;
  engine: ToolEngine;
  mode: string;
  icon: string;
  color: string;
  desc: string;
  keywords: string[];
  popular?: boolean;
  targetKB?: number;
  preset?: Record<string, number | string>;
}

export const CATEGORIES: Array<{ id: ToolCategory; name: string; color: string; desc: string }> = [
  { id: 'pdf', name: 'PDF Tools', color: '#E5322D', desc: 'Merge, split, compress, convert, rotate, sign, crop, OCR & summarize PDFs.' },
  { id: 'resume', name: 'Resume Builder', color: '#4F46E5', desc: '100% free ATS-friendly single-column resume builder with instant A4 PDF.' },
  { id: 'finance', name: 'Financial Calculators', color: '#059669', desc: 'Indian EMI, SIP, Income Tax (FY 25-26), Salary, PF, Gratuity, HRA & GST.' },
  { id: 'business', name: 'GST Invoices & Docs', color: '#D97706', desc: 'GST invoices, quotations, estimates, receipts, POs & salary slips.' },
  { id: 'image', name: 'Image Tools', color: '#0284C7', desc: 'Compress to 50KB/100KB, convert JPG/PNG/WebP, crop, resize & remove BG.' },
  { id: 'qr', name: 'QR & WhatsApp', color: '#7C3AED', desc: 'Permanent static QR codes (UPI, Wi-Fi, vCard) & WhatsApp click-to-chat.' },
  { id: 'productivity', name: 'Productivity Tools', color: '#0D9488', desc: 'Word counter, JSON formatter, diff checker, password, UUID & QR reader.' }
];

export const TOOLS: ToolDef[] = [
  // --- PDF TOOLS (iLovePDF style vibrant colors) ---
  { slug: 'merge-pdf', name: 'Merge PDF', category: 'pdf', subGroup: 'Organize PDF', engine: 'pdf-basic', mode: 'merge', icon: 'Files', color: '#E5322D', popular: true, desc: 'Combine PDFs in the order you want with the easiest PDF merger available.', keywords: ['merge', 'combine', 'join', 'pdf'] },
  { slug: 'split-pdf', name: 'Split PDF', category: 'pdf', subGroup: 'Organize PDF', engine: 'pdf-basic', mode: 'split', icon: 'Scissors', color: '#E5322D', popular: true, desc: 'Separate one page or a whole set for easy conversion into independent PDF files.', keywords: ['split', 'extract', 'divide', 'pdf'] },
  { slug: 'remove-pdf-pages', name: 'Remove PDF Pages', category: 'pdf', subGroup: 'Organize PDF', engine: 'pdf-basic', mode: 'remove', icon: 'Trash2', color: '#DC2626', desc: 'Delete unwanted pages from any PDF document instantly in your browser.', keywords: ['remove', 'delete', 'pages', 'pdf'] },
  { slug: 'extract-pdf-pages', name: 'Extract PDF Pages', category: 'pdf', subGroup: 'Organize PDF', engine: 'pdf-basic', mode: 'extract', icon: 'FileOutput', color: '#EA580C', desc: 'Pull specific page numbers or ranges out into a clean new PDF.', keywords: ['extract', 'pages', 'pdf'] },
  { slug: 'organize-pdf-pages', name: 'Organize PDF', category: 'pdf', subGroup: 'Organize PDF', engine: 'pdf-basic', mode: 'organize', icon: 'ArrowUpDown', color: '#EA580C', desc: 'Sort and reorder pages of your PDF file in any custom sequence.', keywords: ['organize', 'reorder', 'sort', 'pdf'] },
  { slug: 'compress-pdf', name: 'Compress PDF', category: 'pdf', subGroup: 'Optimize PDF', engine: 'pdf-basic', mode: 'compress', icon: 'Minimize2', color: '#16A34A', popular: true, desc: 'Reduce file size by optimizing PDF object streams and stripping unused metadata.', keywords: ['compress', 'optimize', 'reduce', 'pdf'] },
  { slug: 'compress-pdf-to-100kb', name: 'Compress PDF to 100KB', category: 'pdf', subGroup: 'Optimize PDF', engine: 'pdf-basic', mode: 'compress', targetKB: 100, icon: 'Gauge', color: '#16A34A', desc: 'Optimize PDF structure and benchmark output size against a 100KB target.', keywords: ['100kb', 'compress', 'pdf'] },
  { slug: 'compress-pdf-to-200kb', name: 'Compress PDF to 200KB', category: 'pdf', subGroup: 'Optimize PDF', engine: 'pdf-basic', mode: 'compress', targetKB: 200, icon: 'Gauge', color: '#15803D', desc: 'Optimize PDF structure and benchmark output size against a 200KB target.', keywords: ['200kb', 'compress', 'pdf'] },
  { slug: 'compress-pdf-to-500kb', name: 'Compress PDF to 500KB', category: 'pdf', subGroup: 'Optimize PDF', engine: 'pdf-basic', mode: 'compress', targetKB: 500, icon: 'Gauge', color: '#15803D', desc: 'Optimize PDF structure and benchmark output size against a 500KB target.', keywords: ['500kb', 'compress', 'pdf'] },
  { slug: 'pdf-to-word', name: 'PDF to Word', category: 'pdf', subGroup: 'Convert from PDF', engine: 'pdf-adv', mode: 'pdf2word', icon: 'FileText', color: '#2563EB', popular: true, desc: 'Convert PDF documents into editable Microsoft Word (.doc) files locally.', keywords: ['pdf', 'word', 'doc', 'docx'] },
  { slug: 'pdf-to-excel', name: 'PDF to Excel', category: 'pdf', subGroup: 'Convert from PDF', engine: 'pdf-adv', mode: 'pdf2excel', icon: 'Table', color: '#16A34A', desc: 'Extract PDF lines and tabular data straight into Excel (.xlsx) spreadsheets.', keywords: ['pdf', 'excel', 'xlsx'] },
  { slug: 'pdf-to-jpg', name: 'PDF to JPG / PNG', category: 'pdf', subGroup: 'Convert from PDF', engine: 'pdf-adv', mode: 'pdf2img', icon: 'Image', color: '#CA8A04', popular: true, desc: 'Render each PDF page into high-resolution JPG or PNG images in your browser.', keywords: ['pdf', 'jpg', 'png', 'image'] },
  { slug: 'pdf-to-markdown', name: 'PDF to Markdown', category: 'pdf', subGroup: 'Convert from PDF', engine: 'pdf-adv', mode: 'pdf2md', icon: 'FileCode', color: '#4F46E5', desc: 'Extract PDF text into clean, page-headed Markdown (.md) documents.', keywords: ['pdf', 'markdown', 'md'] },
  { slug: 'word-to-pdf', name: 'Word to PDF', category: 'pdf', subGroup: 'Convert to PDF', engine: 'pdf-adv', mode: 'word2pdf', icon: 'FileType', color: '#2563EB', popular: true, desc: 'Convert Microsoft Word (.docx) files to crisp A4 PDF documents locally.', keywords: ['word', 'docx', 'pdf'] },
  { slug: 'excel-to-pdf', name: 'Excel to PDF', category: 'pdf', subGroup: 'Convert to PDF', engine: 'pdf-adv', mode: 'excel2pdf', icon: 'Sheet', color: '#16A34A', desc: 'Convert Excel (.xlsx, .xls, .csv) workbooks into clean downloadable PDFs.', keywords: ['excel', 'xlsx', 'csv', 'pdf'] },
  { slug: 'jpg-to-pdf', name: 'JPG / PNG to PDF', category: 'pdf', subGroup: 'Convert to PDF', engine: 'pdf-basic', mode: 'img2pdf', icon: 'ImagePlus', color: '#CA8A04', popular: true, desc: 'Convert JPG, PNG, and WebP images to A4 or native-size PDF in seconds.', keywords: ['jpg', 'png', 'image', 'pdf'] },
  { slug: 'txt-to-pdf', name: 'TXT / CSV / HTML to PDF', category: 'pdf', subGroup: 'Convert to PDF', engine: 'pdf-basic', mode: 'text2pdf', icon: 'FileCode', color: '#0284C7', desc: 'Convert plain text, CSV data, or HTML notes into formatted PDF documents.', keywords: ['txt', 'csv', 'html', 'pdf'] },
  { slug: 'rotate-pdf', name: 'Rotate PDF', category: 'pdf', subGroup: 'Edit PDF', engine: 'pdf-basic', mode: 'rotate', icon: 'RotateCw', color: '#9333EA', desc: 'Rotate PDF pages 90°, 180°, or 270° permanently in one click.', keywords: ['rotate', 'orientation', 'pdf'] },
  { slug: 'crop-pdf', name: 'Crop PDF', category: 'pdf', subGroup: 'Edit PDF', engine: 'pdf-adv', mode: 'crop', icon: 'Crop', color: '#9333EA', desc: 'Trim top, bottom, left, and right margins from all PDF pages cleanly.', keywords: ['crop', 'trim', 'margins', 'pdf'] },
  { slug: 'add-page-numbers', name: 'Page Numbers', category: 'pdf', subGroup: 'Edit PDF', engine: 'pdf-basic', mode: 'pagenums', icon: 'Hash', color: '#9333EA', desc: 'Stamp clean customizable page numbers onto every page of your PDF.', keywords: ['page', 'numbers', 'footer', 'pdf'] },
  { slug: 'add-watermark', name: 'Watermark PDF', category: 'pdf', subGroup: 'Edit PDF', engine: 'pdf-basic', mode: 'watermark', icon: 'Stamp', color: '#9333EA', desc: 'Stamp custom diagonal text watermarks with adjustable opacity.', keywords: ['watermark', 'stamp', 'pdf'] },
  { slug: 'pdf-annotator', name: 'Annotate & Redact PDF', category: 'pdf', subGroup: 'Edit PDF', engine: 'pdf-adv', mode: 'annotate', icon: 'Highlighter', color: '#7C3AED', desc: 'Place highlight notes or permanent black redaction boxes onto PDF pages.', keywords: ['annotate', 'redact', 'highlight', 'pdf'] },
  { slug: 'sign-pdf', name: 'Sign PDF', category: 'pdf', subGroup: 'Forms & Security', engine: 'pdf-basic', mode: 'sign', icon: 'PenTool', color: '#0F766E', popular: true, desc: 'Draw your handwritten signature on canvas and place it directly on your PDF.', keywords: ['sign', 'signature', 'esign', 'pdf'] },
  { slug: 'pdf-form-filler', name: 'PDF Form Filler', category: 'pdf', subGroup: 'Forms & Security', engine: 'pdf-adv', mode: 'formfill', icon: 'FormInput', color: '#0F766E', desc: 'Detect interactive AcroForm fields in any PDF, fill values, and save.', keywords: ['form', 'filler', 'acroform', 'pdf'] },
  { slug: 'flatten-pdf', name: 'Flatten PDF', category: 'pdf', subGroup: 'Forms & Security', engine: 'pdf-basic', mode: 'flatten', icon: 'Layers', color: '#475569', desc: 'Flatten interactive form fields into non-editable static PDF content.', keywords: ['flatten', 'lock', 'pdf'] },
  { slug: 'pdf-reader', name: 'PDF Reader & Inspector', category: 'pdf', subGroup: 'Utilities', engine: 'pdf-basic', mode: 'inspect', icon: 'Eye', color: '#475569', desc: 'Open PDFs locally and inspect page dimensions, count, and metadata.', keywords: ['reader', 'viewer', 'inspect', 'pdf'] },
  { slug: 'compare-pdf', name: 'Compare PDF', category: 'pdf', subGroup: 'Utilities', engine: 'pdf-adv', mode: 'compare', icon: 'GitCompare', color: '#475569', desc: 'Compare two PDF files side by side with line-by-line diff highlighting.', keywords: ['compare', 'diff', 'pdf'] },
  { slug: 'ocr-pdf', name: 'OCR PDF', category: 'pdf', subGroup: 'OCR & AI', engine: 'pdf-adv', mode: 'ocr', icon: 'ScanText', color: '#DB2777', popular: true, desc: 'Extract text from scanned PDFs or images using real browser-side Tesseract.js OCR.', keywords: ['ocr', 'scan', 'tesseract', 'pdf'] },
  { slug: 'ai-pdf-summarizer', name: 'AI PDF Summarizer & Chat', category: 'pdf', subGroup: 'OCR & AI', engine: 'pdf-adv', mode: 'pdfai', icon: 'Sparkles', color: '#DB2777', desc: 'Summarize PDFs, search/chat over paragraphs, and generate study questions locally.', keywords: ['ai', 'summarize', 'chat', 'questions', 'pdf'] },

  // --- RESUME BUILDER ---
  { slug: 'free-resume-builder-no-signup', name: 'Free ATS Resume Builder', category: 'resume', engine: 'resume', mode: 'classic', icon: 'UserCheck', color: '#4F46E5', popular: true, desc: '100% Free Resume Builder – Download selectable A4 PDF without signup or watermark.', keywords: ['resume', 'ats', 'cv', 'free'] },
  { slug: 'ats-friendly-resume-builder', name: 'ATS-Friendly Resume Builder', category: 'resume', engine: 'resume', mode: 'modern', icon: 'FileCheck', color: '#4338CA', desc: 'Single-column ATS-compliant templates with clean hierarchy and live preview.', keywords: ['ats', 'resume', 'single-column'] },
  { slug: 'resume-builder-for-freshers', name: 'Resume Builder for Freshers', category: 'resume', engine: 'resume', mode: 'fresher', icon: 'GraduationCap', color: '#6366F1', desc: 'Education-first and projects-first single-column layout tailored for graduates.', keywords: ['fresher', 'student', 'graduate', 'resume'] },
  { slug: 'resume-templates', name: 'ATS Resume Templates', category: 'resume', engine: 'resume', mode: 'minimal', icon: 'LayoutTemplate', color: '#4F46E5', desc: 'Switch across 6 clean single-column ATS templates with instant PDF download.', keywords: ['templates', 'resume', 'minimalist'] },

  // --- INDIAN FINANCIAL & BUSINESS CALCULATORS ---
  { slug: 'emi-calculator', name: 'EMI Calculator', category: 'finance', engine: 'finance', mode: 'emi', icon: 'Landmark', color: '#059669', popular: true, desc: 'Calculate monthly loan EMI, total interest payable, and total repayment.', keywords: ['emi', 'loan', 'india'] },
  { slug: 'home-loan-calculator', name: 'Home Loan Calculator', category: 'finance', engine: 'finance', mode: 'emi', preset: { p: 5000000, r: 8.5, y: 20 }, icon: 'Home', color: '#059669', desc: 'Estimate monthly housing loan EMI and total interest cost in INR.', keywords: ['home', 'mortgage', 'loan'] },
  { slug: 'car-loan-calculator', name: 'Car Loan Calculator', category: 'finance', engine: 'finance', mode: 'emi', preset: { p: 1000000, r: 9.2, y: 5 }, icon: 'Car', color: '#059669', desc: 'Calculate auto loan EMI and interest outgo for 1 to 7 year tenures.', keywords: ['car', 'auto', 'loan'] },
  { slug: 'personal-loan-calculator', name: 'Personal Loan Calculator', category: 'finance', engine: 'finance', mode: 'emi', preset: { p: 300000, r: 12.5, y: 3 }, icon: 'Wallet', color: '#059669', desc: 'Instant EMI and repayment breakdown for personal loans.', keywords: ['personal', 'loan', 'emi'] },
  { slug: 'sip-calculator', name: 'SIP Calculator', category: 'finance', engine: 'finance', mode: 'sip', icon: 'TrendingUp', color: '#059669', popular: true, desc: 'Project mutual fund Systematic Investment Plan wealth growth and gains.', keywords: ['sip', 'mutual', 'fund', 'investment'] },
  { slug: 'lumpsum-calculator', name: 'Lumpsum Calculator', category: 'finance', engine: 'finance', mode: 'lumpsum', icon: 'PiggyBank', color: '#059669', desc: 'Calculate future value of a one-time investment with annual compounding.', keywords: ['lumpsum', 'investment', 'return'] },
  { slug: 'compound-interest-calculator', name: 'Compound Interest', category: 'finance', engine: 'finance', mode: 'ci', icon: 'Percent', color: '#059669', desc: 'Compute compound interest with monthly, quarterly, or annual compounding.', keywords: ['compound', 'interest', 'ci'] },
  { slug: 'simple-interest-calculator', name: 'Simple Interest', category: 'finance', engine: 'finance', mode: 'si', icon: 'Divide', color: '#059669', desc: 'Fast simple interest calculation (P × R × T / 100) with PDF report.', keywords: ['simple', 'interest', 'si'] },
  { slug: 'fd-calculator', name: 'FD Calculator', category: 'finance', engine: 'finance', mode: 'fd', icon: 'ShieldCheck', color: '#059669', desc: 'Calculate Indian Bank Fixed Deposit maturity with quarterly compounding.', keywords: ['fd', 'fixed', 'deposit'] },
  { slug: 'rd-calculator', name: 'RD Calculator', category: 'finance', engine: 'finance', mode: 'rd', icon: 'Repeat', color: '#059669', desc: 'Estimate Recurring Deposit maturity corpus for monthly deposits.', keywords: ['rd', 'recurring', 'deposit'] },
  { slug: 'retirement-calculator', name: 'Retirement Calculator', category: 'finance', engine: 'finance', mode: 'retirement', icon: 'Sunrise', color: '#059669', desc: 'Plan your retirement corpus accounting for inflation and monthly SIP.', keywords: ['retirement', 'pension', 'fire'] },
  { slug: 'inflation-calculator', name: 'Inflation Calculator', category: 'finance', engine: 'finance', mode: 'inflation', icon: 'Flame', color: '#059669', desc: 'Measure future cost of expenses and purchasing power impact over time.', keywords: ['inflation', 'cpi', 'future'] },
  { slug: 'income-tax-calculator', name: 'Income Tax Calculator', category: 'finance', engine: 'finance', mode: 'tax', icon: 'Scale', color: '#047857', popular: true, desc: 'Compare Old vs New Tax Regime (FY 2025-26 / AY 2026-27) with 87A rebate.', keywords: ['income', 'tax', '115bac', 'regime'] },
  { slug: 'salary-calculator', name: 'CTC to In-Hand Salary', category: 'finance', engine: 'finance', mode: 'salary', icon: 'Banknote', color: '#047857', popular: true, desc: 'Break down annual CTC into monthly take-home pay, EPF, PT & income tax.', keywords: ['salary', 'ctc', 'in-hand', 'take-home'] },
  { slug: 'pf-calculator', name: 'EPF / PF Calculator', category: 'finance', engine: 'finance', mode: 'pf', icon: 'Building2', color: '#047857', desc: 'Project Employees Provident Fund corpus with 12% employee & employer shares.', keywords: ['epf', 'pf', 'provident'] },
  { slug: 'gratuity-calculator', name: 'Gratuity Calculator', category: 'finance', engine: 'finance', mode: 'gratuity', icon: 'Award', color: '#047857', desc: 'Calculate statutory Indian gratuity (Wages × 15/26 × Years) with ₹20L cap.', keywords: ['gratuity', 'india', 'salary'] },
  { slug: 'hra-calculator', name: 'HRA Calculator', category: 'finance', engine: 'finance', mode: 'hra', icon: 'KeyRound', color: '#047857', desc: 'Compute House Rent Allowance exemption under Section 10(13A).', keywords: ['hra', 'rent', 'tax'] },
  { slug: 'gst-calculator', name: 'GST Calculator (India)', category: 'finance', engine: 'finance', mode: 'gst', icon: 'ReceiptIndianRupee', color: '#047857', popular: true, desc: 'Calculate GST Exclusive, Inclusive (Reverse GST), CGST, SGST, and IGST.', keywords: ['gst', 'cgst', 'sgst', 'igst'] },
  { slug: 'profit-margin-calculator', name: 'Profit Margin & Markup', category: 'finance', engine: 'finance', mode: 'margin', icon: 'BarChart3', color: '#047857', desc: 'Compute gross margin %, markup %, unit profit, and total revenue.', keywords: ['profit', 'margin', 'markup'] },
  { slug: 'break-even-calculator', name: 'Break-Even & P&L', category: 'finance', engine: 'finance', mode: 'breakeven', icon: 'Activity', color: '#047857', desc: 'Find break-even units, break-even sales, and contribution margin.', keywords: ['break-even', 'business', 'profit'] },
  { slug: 'percentage-calculator', name: 'Percentage & Discount', category: 'finance', engine: 'finance', mode: 'percentage', icon: 'Percent', color: '#047857', desc: 'Quick percentage of value, discount price, and percentage change.', keywords: ['percentage', 'discount'] },

  // --- GST INVOICE & BUSINESS DOCUMENTS ---
  { slug: 'gst-invoice-generator', name: 'GST Invoice Generator', category: 'business', engine: 'invoice', mode: 'Tax Invoice (GST)', icon: 'FileSpreadsheet', color: '#D97706', popular: true, desc: 'Create A4 Indian GST invoices with HSN/SAC, CGST/SGST/IGST & PDF export.', keywords: ['gst', 'invoice', 'bill'] },
  { slug: 'quotation-generator', name: 'Quotation Generator', category: 'business', engine: 'invoice', mode: 'Quotation', icon: 'FileText', color: '#D97706', desc: 'Generate itemized business quotations with GST and instant PDF download.', keywords: ['quotation', 'quote'] },
  { slug: 'estimate-generator', name: 'Estimate Generator', category: 'business', engine: 'invoice', mode: 'Estimate', icon: 'ClipboardList', color: '#D97706', desc: 'Build clean project or service cost estimates ready to share or print.', keywords: ['estimate', 'cost'] },
  { slug: 'proforma-invoice-generator', name: 'Proforma Invoice', category: 'business', engine: 'invoice', mode: 'Proforma Invoice', icon: 'FileCheck2', color: '#D97706', desc: 'Create preliminary proforma invoices before final dispatch or payment.', keywords: ['proforma', 'invoice'] },
  { slug: 'receipt-generator', name: 'Payment Receipt', category: 'business', engine: 'invoice', mode: 'Payment Receipt', icon: 'Receipt', color: '#D97706', desc: 'Issue formal payment receipts with amount in Indian Rupees.', keywords: ['receipt', 'payment'] },
  { slug: 'purchase-order-generator', name: 'Purchase Order (PO)', category: 'business', engine: 'invoice', mode: 'Purchase Order', icon: 'ShoppingCart', color: '#D97706', desc: 'Create vendor Purchase Orders with quantities, rates, and GST.', keywords: ['purchase', 'order', 'po'] },
  { slug: 'delivery-challan-generator', name: 'Delivery Challan', category: 'business', engine: 'invoice', mode: 'Delivery Challan', icon: 'Truck', color: '#D97706', desc: 'Generate GST-compliant delivery challans for goods dispatch.', keywords: ['challan', 'delivery'] },
  { slug: 'salary-slip-generator', name: 'Salary Slip Generator', category: 'business', engine: 'payslip', mode: 'payslip', icon: 'BadgeIndianRupee', color: '#B45309', desc: 'Create employee monthly payslips with earnings, EPF, PT, TDS & net pay PDF.', keywords: ['salary', 'slip', 'payslip'] },

  // --- IMAGE TOOLS ---
  { slug: 'image-compressor', name: 'Compress Image', category: 'image', engine: 'image', mode: 'compress', icon: 'Minimize', color: '#0284C7', popular: true, desc: 'Compress JPG, PNG, and WebP images with quality slider and live comparison.', keywords: ['compress', 'image', 'photo'] },
  { slug: 'resize-image-to-50kb', name: 'Resize Image to 50KB', category: 'image', engine: 'image', mode: 'compress', targetKB: 50, icon: 'Gauge', color: '#0284C7', popular: true, desc: 'Automatically compress and scale any image under 50KB for exam/govt forms.', keywords: ['50kb', 'resize', 'image'] },
  { slug: 'resize-image-to-100kb', name: 'Resize Image to 100KB', category: 'image', engine: 'image', mode: 'compress', targetKB: 100, icon: 'Gauge', color: '#0284C7', desc: 'Hit an exact 100KB file size target using browser-side adaptive compression.', keywords: ['100kb', 'resize', 'image'] },
  { slug: 'resize-image-to-200kb', name: 'Resize Image to 200KB', category: 'image', engine: 'image', mode: 'compress', targetKB: 200, icon: 'Gauge', color: '#0284C7', desc: 'Compress images under 200KB while preserving crisp visual detail.', keywords: ['200kb', 'resize', 'image'] },
  { slug: 'resize-image-to-500kb', name: 'Resize Image to 500KB', category: 'image', engine: 'image', mode: 'compress', targetKB: 500, icon: 'Gauge', color: '#0284C7', desc: 'Optimize large photos under 500KB for fast web uploads.', keywords: ['500kb', 'resize', 'image'] },
  { slug: 'jpg-to-png', name: 'JPG / PNG / WebP Converter', category: 'image', engine: 'image', mode: 'convert', icon: 'RefreshCw', color: '#0369A1', desc: 'Convert between JPG, PNG, and WebP locally using HTML5 Canvas.', keywords: ['jpg', 'png', 'webp', 'convert'] },
  { slug: 'image-resizer', name: 'Resize, Rotate & Flip Image', category: 'image', engine: 'image', mode: 'transform', icon: 'Maximize2', color: '#0369A1', desc: 'Resize by exact pixels (aspect ratio lock), rotate 90°/180°/270°, and flip.', keywords: ['resize', 'rotate', 'flip', 'image'] },
  { slug: 'image-cropper', name: 'Crop Image', category: 'image', engine: 'image', mode: 'crop', icon: 'Crop', color: '#0369A1', desc: 'Crop images with exact bounds or presets (1:1, 16:9, 4:3, Passport 35×45).', keywords: ['crop', 'image', 'passport'] },
  { slug: 'image-bg-changer', name: 'Change Image Background', category: 'image', engine: 'image', mode: 'bgcolor', icon: 'Palette', color: '#0369A1', desc: 'Fill transparent PNG backgrounds with any solid color cleanly.', keywords: ['background', 'color', 'png'] },
  { slug: 'remove-background-hd', name: 'Remove Image Background', category: 'image', engine: 'image', mode: 'bgremove', icon: 'Eraser', color: '#0EA5E9', popular: true, desc: 'Remove solid or corner-sampled backgrounds to transparent PNG locally.', keywords: ['remove', 'background', 'transparent'] },
  { slug: 'image-enhancer', name: 'Image Enhancer', category: 'image', engine: 'image', mode: 'enhance', icon: 'Sparkles', color: '#0EA5E9', desc: 'Enhance brightness, contrast, and saturation with live before/after preview.', keywords: ['enhance', 'contrast', 'photo'] },

  // --- QR & WHATSAPP ---
  { slug: 'qr-code-generator', name: 'Static QR Code Generator', category: 'qr', engine: 'qr', mode: 'qr', icon: 'QrCode', color: '#7C3AED', popular: true, desc: 'Permanent static QR codes for URL, UPI, Wi-Fi, vCard & WhatsApp (PNG + SVG).', keywords: ['qr', 'upi', 'wifi', 'vcard', 'static'] },
  { slug: 'whatsapp-link-generator', name: 'WhatsApp Link Generator', category: 'qr', engine: 'whatsapp', mode: 'whatsapp', icon: 'MessageCircle', color: '#16A34A', popular: true, desc: 'Create official wa.me click-to-chat links with pre-filled messages & QR.', keywords: ['whatsapp', 'wa.me', 'link'] },

  // --- PRODUCTIVITY ---
  { slug: 'word-counter', name: 'Word & Character Counter', category: 'productivity', engine: 'prod', mode: 'wordcount', icon: 'AlignLeft', color: '#0D9488', popular: true, desc: 'Live word, character, sentence, and reading time analyzer.', keywords: ['word', 'character', 'counter'] },
  { slug: 'case-converter', name: 'Case Converter & Dedupe', category: 'productivity', engine: 'prod', mode: 'case', icon: 'Type', color: '#0D9488', desc: 'Convert UPPERCASE, lowercase, Title Case, camelCase, reverse or dedupe lines.', keywords: ['case', 'uppercase', 'reverse', 'dedupe'] },
  { slug: 'text-diff-checker', name: 'Text Diff Checker', category: 'productivity', engine: 'prod', mode: 'diff', icon: 'GitCompare', color: '#0D9488', desc: 'Compare two text blocks line-by-line and highlight additions and removals.', keywords: ['diff', 'compare', 'text'] },
  { slug: 'json-formatter', name: 'JSON Formatter & Validator', category: 'productivity', engine: 'prod', mode: 'json', icon: 'Braces', color: '#0D9488', popular: true, desc: 'Format, minify, and validate JSON payloads with clear syntax error messages.', keywords: ['json', 'format', 'validate'] },
  { slug: 'base64-encoder-decoder', name: 'Base64 & URL Encoder', category: 'productivity', engine: 'prod', mode: 'encode', icon: 'Binary', color: '#0D9488', desc: 'Encode or decode UTF-8 Base64 strings and URL query components safely.', keywords: ['base64', 'url', 'encode', 'decode'] },
  { slug: 'html-formatter', name: 'HTML / CSS / JS Minifier', category: 'productivity', engine: 'prod', mode: 'code', icon: 'Code2', color: '#0D9488', desc: 'Format HTML indentation or minify CSS and JavaScript snippets locally.', keywords: ['html', 'css', 'js', 'minify'] },
  { slug: 'password-generator', name: 'Password & UUID Generator', category: 'productivity', engine: 'prod', mode: 'security', icon: 'Lock', color: '#0D9488', popular: true, desc: 'Generate cryptographically secure random passwords and RFC 4122 UUID v4.', keywords: ['password', 'uuid', 'random'] },
  { slug: 'timestamp-converter', name: 'Timestamp & Color Tool', category: 'productivity', engine: 'prod', mode: 'timecolor', icon: 'Clock', color: '#0D9488', desc: 'Convert Unix epochs to UTC/ISO/local dates, and HEX/RGB/HSL colors.', keywords: ['timestamp', 'epoch', 'color', 'hex'] },
  { slug: 'lorem-ipsum-generator', name: 'Lorem Ipsum Generator', category: 'productivity', engine: 'prod', mode: 'lorem', icon: 'Pilcrow', color: '#0D9488', desc: 'Generate clean placeholder paragraphs for UI layouts and design mockups.', keywords: ['lorem', 'ipsum', 'placeholder'] },
  { slug: 'qr-code-reader', name: 'QR Code Reader', category: 'productivity', engine: 'prod', mode: 'qrread', icon: 'ScanLine', color: '#0D9488', desc: 'Upload any QR code image to decode its URL, UPI string, or text locally.', keywords: ['qr', 'reader', 'decode', 'scan'] },
  { slug: 'pdf-to-text', name: 'PDF to Text', category: 'pdf', subGroup: 'Convert from PDF', desc: 'Extract clean plain text from multi-page PDFs locally.', icon: 'file-text', color: '#2563EB', engine: 'extra', mode: 'extra', keywords: ['Convert from PDF'] },
  { slug: 'pdf-metadata-editor', name: 'PDF Metadata Editor', category: 'pdf', subGroup: 'Edit PDF', desc: 'Inspect and update PDF Title, Author, Subject & Keywords.', icon: 'tags', color: '#7C3AED', engine: 'extra', mode: 'extra', keywords: ['Edit PDF'] },
  { slug: 'grayscale-pdf', name: 'Grayscale PDF', category: 'pdf', subGroup: 'Compress & Optimize', desc: 'Convert color PDFs into crisp B&W print-ready PDFs.', icon: 'contrast', color: '#475569', engine: 'extra', mode: 'extra', keywords: ['Compress & Optimize'] },
  { slug: 'image-watermark', name: 'Watermark Image', category: 'image', subGroup: 'Image Editing', desc: 'Add custom diagonal text watermarks with opacity control.', icon: 'stamp', color: '#0EA5E9', engine: 'extra', mode: 'extra', keywords: ['Image Editing'] },
  { slug: 'image-color-picker', name: 'Image Color Picker', category: 'image', subGroup: 'Image Editing', desc: 'Click any pixel to extract HEX colors & auto-generate palettes.', icon: 'pipette', color: '#EC4899', engine: 'extra', mode: 'extra', keywords: ['Image Editing'] },
  { slug: 'svg-to-png', name: 'SVG to PNG Converter', category: 'image', subGroup: 'Image Conversion', desc: 'Render SVG files or code to high-resolution 1x–4x PNGs.', icon: 'image', color: '#10B981', engine: 'extra', mode: 'extra', keywords: ['Image Conversion'] },
  { slug: 'image-blur-pixelate', name: 'Image Blur Tool', category: 'image', subGroup: 'Image Editing', desc: 'Smoothly blur photos for privacy or clean background art.', icon: 'droplet', color: '#6366F1', engine: 'extra', mode: 'extra', keywords: ['Image Editing'] },
  { slug: 'markdown-preview', name: 'Markdown Live Editor', category: 'productivity', subGroup: 'Developer Tools', desc: 'Write Markdown with real-time split-screen HTML preview.', icon: 'file-code', color: '#0F172A', engine: 'extra', mode: 'extra', keywords: ['Developer Tools'] },
  { slug: 'csv-to-json', name: 'CSV to JSON Converter', category: 'productivity', subGroup: 'Developer Tools', desc: 'Convert CSV spreadsheets to JSON arrays and back instantly.', icon: 'table', color: '#059669', engine: 'extra', mode: 'extra', keywords: ['Developer Tools'] },
  { slug: 'jwt-decoder', name: 'JWT Token Decoder', category: 'productivity', subGroup: 'Developer Tools', desc: 'Decode JWT headers and payloads offline with zero server logs.', icon: 'key-round', color: '#D97706', engine: 'extra', mode: 'extra', keywords: ['Developer Tools'] },
  { slug: 'regex-tester', name: 'Regex Live Tester', category: 'productivity', subGroup: 'Developer Tools', desc: 'Test JavaScript regular expressions with instant match counts.', icon: 'regex', color: '#7C3AED', engine: 'extra', mode: 'extra', keywords: ['Developer Tools'] },
  { slug: 'color-converter', name: 'HEX / RGB / HSL Converter', category: 'productivity', subGroup: 'Design Utilities', desc: 'Convert color codes between HEX, RGB, and HSL in one click.', icon: 'palette', color: '#E11D48', engine: 'extra', mode: 'extra', keywords: ['Design Utilities'] },
  { slug: 'unit-converter', name: 'Unit Converter', category: 'productivity', subGroup: 'Everyday Utilities', desc: 'Convert Length, Weight, Temperature, and Digital Storage units.', icon: 'ruler', color: '#2563EB', engine: 'extra', mode: 'extra', keywords: ['Everyday Utilities'] },
  { slug: 'pomodoro-timer', name: 'Pomodoro Focus Timer', category: 'productivity', subGroup: 'Everyday Utilities', desc: 'Distraction-free 25/5 minute focus timer for deep work.', icon: 'timer', color: '#E5322D', engine: 'extra', mode: 'extra', keywords: ['Everyday Utilities'] },
  { slug: 'barcode-generator', name: 'Barcode Generator', category: 'qr', subGroup: 'QR & Barcodes', desc: 'Generate crisp downloadable SVG barcodes for SKUs & inventory.', icon: 'barcode', color: '#1E293B', engine: 'extra', mode: 'extra', keywords: ['QR & Barcodes'] },
  { slug: 'edit-pdf', name: 'Edit PDF Online', category: 'pdf', subGroup: 'Edit PDF', desc: 'Visual online PDF editor: add text, draw, highlight, whiteout, redact & stamp images.', icon: 'pen-tool', color: '#E5322D', engine: 'pdf-basic', mode: 'edit', keywords: ['edit pdf', 'pdf editor', 'online pdf editor', 'annotate'] },
  { slug: 'esign-pdf', name: 'eSign PDF', category: 'pdf', subGroup: 'Forms & Signatures', desc: 'Draw, type, or upload your signature and eSign PDF documents in seconds.', icon: 'file-signature', color: '#4F46E5', engine: 'pdf-basic', mode: 'sign', keywords: ['esign', 'sign pdf', 'electronic signature', 'signature pad'] },
  { slug: 'fill-and-sign-pdf', name: 'Fill & Sign PDF', category: 'pdf', subGroup: 'Forms & Signatures', desc: 'Fill out text fields, add dates, and apply your eSignature to any PDF.', icon: 'pen-line', color: '#2563EB', engine: 'pdf-basic', mode: 'sign', keywords: ['fill and sign', 'pdf form', 'sign pdf'] },
  { slug: 'redact-pdf', name: 'Redact PDF', category: 'pdf', subGroup: 'PDF Security', desc: 'Visually black out sensitive details and flatten into a clean PDF.', icon: 'shield-alert', color: '#1E293B', engine: 'pdf-basic', mode: 'redact', keywords: ['redact', 'blackout', 'privacy', 'pdf security'] },
  { slug: 'protect-pdf', name: 'Protect PDF', category: 'pdf', subGroup: 'PDF Security', desc: 'Sanitize metadata and export a clean protected PDF copy locally.', icon: 'lock', color: '#0F766E', engine: 'extra', mode: 'extra', keywords: ['protect pdf', 'lock pdf', 'security'] },
  { slug: 'unlock-pdf', name: 'Unlock PDF', category: 'pdf', subGroup: 'PDF Security', desc: 'Remove owner print/copy restrictions from authorized PDFs locally.', icon: 'unlock', color: '#059669', engine: 'extra', mode: 'extra', keywords: ['unlock pdf', 'remove restrictions'] },
  { slug: 'repair-pdf', name: 'Repair PDF', category: 'pdf', subGroup: 'Optimize PDF', desc: 'Rebuild broken cross-reference tables and recover valid PDF pages.', icon: 'wrench', color: '#D97706', engine: 'extra', mode: 'extra', keywords: ['repair pdf', 'fix pdf', 'recover pdf'] },

];

export const SLUG_ALIASES: Record<string, string> = {
  'compress-pdf-100kb': 'compress-pdf-to-100kb',
  'pdf-ocr': 'ocr-pdf',
  'resize-image-50kb': 'resize-image-to-50kb',
  'lorem-ipsum': 'lorem-ipsum-generator',
  'html-to-pdf': 'txt-to-pdf',
  'png-to-pdf': 'jpg-to-pdf',
  'pdf-to-png': 'pdf-to-jpg',
  'sign': 'esign-pdf',
  'edit': 'edit-pdf',
  'image-to-pdf': 'jpg-to-pdf',
  'csv-to-pdf': 'txt-to-pdf',
  'pdf-to-image': 'pdf-to-jpg',
  'optimize-pdf': 'compress-pdf',
  'reduce-pdf-file-size': 'compress-pdf',
  'free-invoice-generator': 'gst-invoice-generator',
  'static-qr-code-generator': 'qr-code-generator',
  'png-to-jpg': 'jpg-to-png',
  'webp-to-jpg': 'jpg-to-png',
  'jpg-to-webp': 'jpg-to-png',
  'webp-to-png': 'jpg-to-png',
  'png-to-webp': 'jpg-to-png',
  'image-rotator': 'image-resizer',
  'image-flipper': 'image-resizer',
  'remove-image-background': 'remove-background-hd',
  'old-vs-new-tax-regime': 'income-tax-calculator',
  'take-home-salary-calculator': 'salary-calculator',
  'epf-calculator': 'pf-calculator',
  'gst-inclusive-calculator': 'gst-calculator',
  'gst-exclusive-calculator': 'gst-calculator',
  'reverse-gst-calculator': 'gst-calculator',
  'markup-calculator': 'profit-margin-calculator',
  'discount-calculator': 'percentage-calculator',
  'character-counter': 'word-counter',
  'text-reverser': 'case-converter',
  'remove-duplicate-lines': 'case-converter',
  'json-validator': 'json-formatter',
  'url-encoder': 'base64-encoder-decoder',
  'css-minifier': 'html-formatter',
  'js-minifier': 'html-formatter',
  'uuid-generator': 'password-generator',
  'color-picker': 'timestamp-converter',
};

export function findTool(slug?: string): ToolDef | undefined {
  if (!slug) return undefined;
  const key = SLUG_ALIASES[slug] || slug;
  return TOOLS.find(t => t && t.slug === key);
}
