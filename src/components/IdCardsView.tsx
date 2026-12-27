import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  IdCard,
  LogIn,
  Printer,
  Search,
  Square,
  UserCircle2,
  X,
} from 'lucide-react';
import { AdmissionRecord } from '../types/admission';
import { ALL_CLASSES, SCHOOL_INFO, SECTIONS } from '../lib/constants';
import { formatDateDisplay } from '../lib/utils';

interface IdCardsViewProps {
  records: AdmissionRecord[];
  loading: boolean;
  isSignedIn: boolean;
  activeSession: string;
  initialStudentId?: string | null;
  onClearInitialStudent?: () => void;
  onSignIn: () => void;
}

const CARD_W = 636;
const CARD_H = 1004;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) {
    if (lines.length === maxLines - 1 && words.length > 0) {
      let truncated = line;
      while (ctx.measureText(truncated).width > maxWidth && truncated.length > 3) {
        truncated = truncated.slice(0, -1);
      }
      lines.push(truncated);
    } else {
      lines.push(line);
    }
  }
  return lines.slice(0, maxLines);
}

async function renderIdCardCanvas(
  student: AdmissionRecord,
  session: string
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // White card background + Evergreen border
  ctx.fillStyle = '#ffffff';
  drawRoundRect(0, 0, CARD_W, CARD_H, 28);
  ctx.fill();
  ctx.save();
  drawRoundRect(0, 0, CARD_W, CARD_H, 28);
  ctx.clip();

  // Top Header Band
  const headerGrad = ctx.createLinearGradient(0, 0, CARD_W, 220);
  headerGrad.addColorStop(0, '#0f3d28');
  headerGrad.addColorStop(1, '#1a5c3c');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, CARD_W, 210);

  // Gold accent strip
  ctx.fillStyle = '#d4a017';
  ctx.fillRect(0, 210, CARD_W, 12);

  // Subtle decorative bottom strip
  ctx.fillStyle = '#0f3d28';
  ctx.fillRect(0, CARD_H - 56, CARD_W, 56);

  // Load Crest
  const crest = await loadImage('/assets/school-crest.png');
  if (crest) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(CARD_W / 2, 58, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d4a017';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CARD_W / 2, 58, 38, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(crest, CARD_W / 2 - 38, 20, 76, 76);
    ctx.restore();
  }

  // School Name & Address
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('M.G. EVERGREEN HR. SEC. SCHOOL', CARD_W / 2, 132);

  ctx.fillStyle = '#f9e79f';
  ctx.font = '600 14px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${SCHOOL_INFO.addressLine1} ${SCHOOL_INFO.addressLine2}`, CARD_W / 2, 156);

  ctx.fillStyle = '#e6f4ea';
  ctx.font = '700 13px system-ui, -apple-system, sans-serif';
  ctx.fillText(`ESTD. ${SCHOOL_INFO.estd}  •  ${SCHOOL_INFO.motto}  •  STUDENT ID CARD`, CARD_W / 2, 184);

  // Session pill
  drawRoundRect(CARD_W / 2 - 96, 236, 192, 32, 16);
  ctx.fillStyle = '#eef6f1';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#1a5c3c';
  ctx.stroke();
  ctx.fillStyle = '#0f3d28';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`SESSION ${student.session || session}`, CARD_W / 2, 257);

  // Student Photo Frame
  const photoW = 196;
  const photoH = 232;
  const photoX = (CARD_W - photoW) / 2;
  const photoY = 286;

  drawRoundRect(photoX - 4, photoY - 4, photoW + 8, photoH + 8, 16);
  ctx.fillStyle = '#d4a017';
  ctx.fill();

  ctx.save();
  drawRoundRect(photoX, photoY, photoW, photoH, 12);
  ctx.fillStyle = '#f4f4f1';
  ctx.fill();
  ctx.clip();

  if (student.photoDataUrl) {
    const photo = await loadImage(student.photoDataUrl);
    if (photo) {
      const scale = Math.max(photoW / photo.width, photoH / photo.height);
      const dw = photo.width * scale;
      const dh = photo.height * scale;
      ctx.drawImage(photo, photoX + (photoW - dw) / 2, photoY + (photoH - dh) / 2, dw, dh);
    }
  } else {
    const initials = student.studentName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0])
      .join('')
      .toUpperCase() || 'ST';
    ctx.fillStyle = '#1a5c3c';
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.fillStyle = '#f9e79f';
    ctx.font = '800 68px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, CARD_W / 2, photoY + photoH / 2);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();

  // Student Name & Class
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f3d28';
  ctx.font = '900 28px system-ui, -apple-system, sans-serif';
  const nameLines = wrapText(ctx, student.studentName.toUpperCase(), CARD_W - 60, 2);
  let y = 556;
  for (const nl of nameLines) {
    ctx.fillText(nl, CARD_W / 2, y);
    y += 32;
  }

  // Class Badge
  const classText = `${student.classToBeAdmitted}  •  SEC ${student.section || 'A'}${
    student.rollNo ? `  •  ROLL ${student.rollNo}` : ''
  }`;
  drawRoundRect(CARD_W / 2 - 190, y - 6, 380, 38, 19);
  ctx.fillStyle = '#0f3d28';
  ctx.fill();
  ctx.fillStyle = '#f9e79f';
  ctx.font = '800 17px system-ui, -apple-system, sans-serif';
  ctx.fillText(classText, CARD_W / 2, y + 19);

  // Details Box
  const boxY = y + 50;
  const boxH = 216;
  drawRoundRect(36, boxY, CARD_W - 72, boxH, 14);
  ctx.fillStyle = '#fafaf7';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#d6d3cb';
  ctx.stroke();

  const rows: [string, string][] = [
    ['Adm. No.', student.officeUse?.admNo || student.admNo || student.formNo || '—'],
    ["Father's Name", student.fatherName || '—'],
    ['Date of Birth', formatDateDisplay(student.dateOfBirth) || '—'],
    ['Mobile', student.contactMobile1 || student.contactMobile2 || '—'],
    ['PEN / APAAR', [student.penNo, student.apaarId].filter(Boolean).join(' / ') || '—'],
    [
      'Address',
      [student.permanentAddress, student.postOffice, student.district].filter(Boolean).join(', ') || '—',
    ],
  ];

  ctx.textAlign = 'left';
  let rowY = boxY + 30;
  for (const [label, value] of rows) {
    ctx.fillStyle = '#57534e';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${label}:`, 56, rowY);

    ctx.fillStyle = '#1c1917';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    const maxValW = CARD_W - 246;
    let display = value;
    while (ctx.measureText(display).width > maxValW && display.length > 4) {
      display = display.slice(0, -1);
    }
    if (display !== value) display += '…';
    ctx.fillText(display, 196, rowY);
    rowY += 32;
  }

  // Signature area
  ctx.textAlign = 'right';
  ctx.strokeStyle = '#78716c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(CARD_W - 210, CARD_H - 92);
  ctx.lineTo(CARD_W - 44, CARD_H - 92);
  ctx.stroke();
  ctx.fillStyle = '#0f3d28';
  ctx.font = '800 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('Principal Signature', CARD_W - 48, CARD_H - 72);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#57534e';
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Valid: ${student.session || session}`, 48, CARD_H - 72);

  // Footer strip text
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f9e79f';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('If found, please return to the School Office, Tuishimi, Pallel.', CARD_W / 2, CARD_H - 22);

  ctx.restore();

  // Outer Border Stroke
  drawRoundRect(2, 2, CARD_W - 4, CARD_H - 4, 28);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0f3d28';
  ctx.stroke();

  return canvas;
}

function triggerDownload(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function safeFilePart(str: string): string {
  return (str || 'student').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
}

const StudentIdCardPreview: React.FC<{
  student: AdmissionRecord;
  session: string;
  compact?: boolean;
}> = ({ student, session, compact = false }) => {
  const initials =
    student.studentName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0])
      .join('')
      .toUpperCase() || 'ST';

  const admNo = student.officeUse?.admNo || student.admNo || student.formNo || '—';

  return (
    <div
      className={`overflow-hidden rounded-2xl border-2 border-evergreen-900 bg-white shadow-sm ${
        compact ? 'w-full' : 'mx-auto w-full max-w-[330px]'
      }`}
    >
      {/* Card Header */}
      <div className="bg-gradient-to-br from-evergreen-950 via-evergreen-900 to-evergreen-800 px-3 pb-2.5 pt-3 text-center text-white">
        <img
          src="/assets/school-crest.png"
          alt="School Crest"
          className="mx-auto mb-1.5 h-10 w-10 rounded-full border-2 border-gold-500 bg-white object-contain p-0.5"
        />
        <div className="text-[11px] font-extrabold leading-tight tracking-wide">
          {SCHOOL_INFO.name}
        </div>
        <div className="text-[9px] text-gold-200">
          {SCHOOL_INFO.addressLine1} {SCHOOL_INFO.addressLine2}
        </div>
        <div className="mt-0.5 text-[8px] font-bold uppercase tracking-widest text-emerald-100">
          Estd. {SCHOOL_INFO.estd} • {SCHOOL_INFO.motto} • Student ID Card
        </div>
      </div>
      <div className="h-1.5 bg-gold-500" />

      {/* Body */}
      <div className="px-3.5 pb-3 pt-2.5 text-center">
        <span className="inline-block rounded-full border border-evergreen-800/30 bg-evergreen-50 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-evergreen-900">
          Session {student.session || session}
        </span>

        <div className="mx-auto mt-2 h-24 w-20 overflow-hidden rounded-lg border-2 border-gold-500 bg-evergreen-800 shadow-xs">
          {student.photoDataUrl ? (
            <img
              src={student.photoDataUrl}
              alt={student.studentName}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center text-gold-200">
              <UserCircle2 className="h-7 w-7 opacity-60" />
              <span className="text-xs font-extrabold">{initials}</span>
            </div>
          )}
        </div>

        <h3 className="mt-2 truncate text-xs font-black uppercase text-evergreen-950">
          {student.studentName}
        </h3>
        <div className="mt-1 inline-block rounded-full bg-evergreen-900 px-2.5 py-0.5 text-[10px] font-extrabold text-gold-200">
          {student.classToBeAdmitted} • Sec {student.section || 'A'}
          {student.rollNo ? ` • Roll ${student.rollNo}` : ''}
        </div>

        <dl className="mt-2.5 space-y-1 rounded-lg border border-stone-200 bg-stone-50 p-2 text-left text-[10px]">
          <div className="flex justify-between gap-2">
            <dt className="shrink-0 font-bold text-stone-500">Adm. No.:</dt>
            <dd className="truncate font-mono font-bold text-evergreen-950">{admNo}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="shrink-0 font-bold text-stone-500">Father:</dt>
            <dd className="truncate font-semibold text-stone-900">{student.fatherName || '—'}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="shrink-0 font-bold text-stone-500">DOB:</dt>
            <dd className="font-semibold text-stone-900">{formatDateDisplay(student.dateOfBirth)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="shrink-0 font-bold text-stone-500">Mobile:</dt>
            <dd className="font-semibold text-stone-900">
              {student.contactMobile1 || student.contactMobile2 || '—'}
            </dd>
          </div>
          {(student.penNo || student.apaarId) && (
            <div className="flex justify-between gap-2">
              <dt className="shrink-0 font-bold text-stone-500">PEN/APAAR:</dt>
              <dd className="truncate font-mono font-semibold text-stone-800">
                {[student.penNo, student.apaarId].filter(Boolean).join(' / ')}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <dt className="shrink-0 font-bold text-stone-500">Address:</dt>
            <dd className="truncate text-stone-800">
              {[student.permanentAddress, student.district].filter(Boolean).join(', ') || '—'}
            </dd>
          </div>
        </dl>

        <div className="mt-3 flex items-end justify-between px-1 text-[9px] font-bold text-stone-600">
          <span>Valid: {student.session || session}</span>
          <span className="border-t border-stone-500 px-2 pt-0.5 text-evergreen-900">
            Principal Sign.
          </span>
        </div>
      </div>

      {/* Footer Strip */}
      <div className="bg-evergreen-900 px-2 py-1 text-center text-[8px] font-semibold text-gold-200">
        If found, please return to School Office, Tuishimi, Pallel.
      </div>
    </div>
  );
};

export const IdCardsView: React.FC<IdCardsViewProps> = ({
  records,
  loading,
  isSignedIn,
  activeSession,
  initialStudentId,
  onClearInitialStudent,
  onSignIn,
}) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewStudent, setPreviewStudent] = useState<AdmissionRecord | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!initialStudentId) return;
    const found = records.find((r) => r.id === initialStudentId);
    if (found) {
      setPreviewStudent(found);
      setSelectedIds([initialStudentId]);
    }
    onClearInitialStudent?.();
  }, [initialStudentId, records, onClearInitialStudent]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (classFilter !== 'ALL' && r.classToBeAdmitted !== classFilter) return false;
      if (sectionFilter !== 'ALL' && (r.section || 'A') !== sectionFilter) return false;
      if (statusFilter !== 'ALL' && (r.officeUse?.status || 'Pending') !== statusFilter) return false;
      if (!q) return true;
      return [
        r.studentName,
        r.fatherName,
        r.formNo,
        r.admNo,
        r.officeUse?.admNo,
        r.penNo,
        r.apaarId,
        r.contactMobile1,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [records, search, classFilter, sectionFilter, statusFilter]);

  const selectedRecords = useMemo(
    () => filtered.filter((r) => r.id && selectedIds.includes(r.id)),
    [filtered, selectedIds]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectAllVisible = () => {
    setSelectedIds(filtered.map((r) => r.id).filter(Boolean) as string[]);
  };

  const clearSelection = () => setSelectedIds([]);

  const handleDownloadSingle = async (student: AdmissionRecord) => {
    setDownloading(true);
    try {
      const canvas = await renderIdCardCanvas(student, activeSession);
      const fname = `ID_${safeFilePart(student.officeUse?.admNo || student.formNo)}_${safeFilePart(
        student.studentName
      )}.png`;
      triggerDownload(canvas, fname);
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadMultiple = async (list: AdmissionRecord[]) => {
    if (list.length === 0) return;
    setDownloading(true);
    try {
      for (const student of list) {
        const canvas = await renderIdCardCanvas(student, activeSession);
        const fname = `ID_${safeFilePart(student.officeUse?.admNo || student.formNo)}_${safeFilePart(
          student.studentName
        )}.png`;
        triggerDownload(canvas, fname);
        await new Promise((res) => setTimeout(res, 180));
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadSheetPng = async (list: AdmissionRecord[]) => {
    if (list.length === 0) return;
    setDownloading(true);
    try {
      const cols = Math.min(3, list.length);
      const rows = Math.ceil(list.length / cols);
      const pad = 28;
      const sheet = document.createElement('canvas');
      sheet.width = cols * CARD_W + (cols + 1) * pad;
      sheet.height = rows * CARD_H + (rows + 1) * pad;
      const ctx = sheet.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#f5f4f0';
      ctx.fillRect(0, 0, sheet.width, sheet.height);

      for (let i = 0; i < list.length; i++) {
        const cardCanvas = await renderIdCardCanvas(list[i], activeSession);
        const col = i % cols;
        const row = Math.floor(i / cols);
        ctx.drawImage(cardCanvas, pad + col * (CARD_W + pad), pad + row * (CARD_H + pad));
      }
      triggerDownload(sheet, `MG_Evergreen_ID_Cards_Sheet_${list.length}.png`);
    } finally {
      setDownloading(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <IdCard className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Student ID Cards</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with your school Google account to view, download, and print student ID cards
            for all classes (Nursery – Class XII).
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-evergreen-800 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-evergreen-900"
          >
            <LogIn className="h-4 w-4" /> Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  const printTargets = selectedRecords.length > 0 ? selectedRecords : filtered;

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      {/* Header & Multi-Download Actions */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">Student ID Cards</h1>
          <p className="text-xs text-stone-600">
            All classes (Nursery – Class XII). Select individual or multiple students to download
            PNG cards, combined sheet, or print on A4.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={downloading || printTargets.length === 0}
            onClick={() => handleDownloadMultiple(printTargets)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-evergreen-900 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading
              ? 'Preparing...'
              : selectedRecords.length > 0
                ? `Download Selected (${selectedRecords.length})`
                : `Download All (${filtered.length})`}
          </button>
          <button
            type="button"
            disabled={downloading || printTargets.length === 0}
            onClick={() => handleDownloadSheetPng(printTargets)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500 bg-gold-50 px-3 py-2 text-xs font-bold text-evergreen-950 hover:bg-gold-100 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download Sheet PNG
          </button>
          <button
            type="button"
            disabled={printTargets.length === 0}
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-evergreen-50 px-3 py-2 text-xs font-bold text-evergreen-900 hover:bg-evergreen-100 disabled:opacity-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print A4 ({printTargets.length})
          </button>
        </div>
      </div>

      {/* Filters + Selection Toolbar */}
      <div className="no-print grid grid-cols-1 gap-2.5 rounded-xl border border-stone-200 bg-white p-3 shadow-xs sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, Adm. No., PEN, APAAR..."
            className="w-full rounded-lg border border-stone-300 bg-stone-50 py-1.5 pl-9 pr-3 text-xs focus:border-evergreen-700 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Classes (Nursery – XII)</option>
          {ALL_CLASSES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Sections</option>
          {SECTIONS.map((s) => (
            <option key={s} value={s}>Section {s}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Statuses</option>
          <option value="Granted">Granted Only</option>
          <option value="Pending">Pending Only</option>
        </select>
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={selectAllVisible}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-50"
          >
            <CheckSquare className="h-3.5 w-3.5 text-evergreen-800" /> Select All
          </button>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={clearSelection}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-600 hover:bg-stone-50"
            >
              Clear ({selectedIds.length})
            </button>
          )}
        </div>
      </div>

      {/* Screen Grid */}
      <div className="no-print">
        {loading ? (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
            Loading student ID cards...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
            No students match the selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((student) => {
              const id = student.id || '';
              const isSelected = Boolean(id && selectedIds.includes(id));
              return (
                <div
                  key={id || student.formNo}
                  className={`flex flex-col rounded-2xl border-2 bg-stone-50/70 p-2.5 transition ${
                    isSelected
                      ? 'border-gold-500 ring-2 ring-gold-500/30'
                      : 'border-stone-200 hover:border-evergreen-700/40'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between px-1">
                    <button
                      type="button"
                      onClick={() => id && toggleSelect(id)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-evergreen-900"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-evergreen-800" />
                      ) : (
                        <Square className="h-4 w-4 text-stone-400" />
                      )}
                      {isSelected ? 'Selected' : 'Select'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewStudent(student)}
                      className="text-[11px] font-bold text-evergreen-800 hover:underline"
                    >
                      Preview
                    </button>
                  </div>

                  <StudentIdCardPreview student={student} session={activeSession} compact />

                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => handleDownloadSingle(student)}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-evergreen-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-evergreen-900 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" /> Download PNG
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Print A4 Grid */}
      <div className="print-only">
        <div className="grid grid-cols-3 gap-4">
          {printTargets.map((student) => (
            <div key={student.id || student.formNo} className="break-inside-avoid">
              <StudentIdCardPreview student={student} session={activeSession} compact />
            </div>
          ))}
        </div>
      </div>

      {/* Individual Student ID Card Modal */}
      {previewStudent && (
        <div className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-hidden bg-black/60 p-3 sm:p-4">
          <div className="print-page-sheet flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border-2 border-evergreen-800 bg-white shadow-2xl">
            <div className="no-print flex shrink-0 items-center justify-between border-b border-stone-200 bg-evergreen-900 px-4 py-3 text-white">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <IdCard className="h-4 w-4 text-gold-200" />
                Individual Student ID Card
              </div>
              <button
                type="button"
                onClick={() => setPreviewStudent(null)}
                className="rounded p-1 text-evergreen-100 hover:bg-evergreen-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-stone-100 p-4 sm:p-5">
              <StudentIdCardPreview student={previewStudent} session={activeSession} />
            </div>
            <div className="no-print flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setPreviewStudent(null)}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-evergreen-50 px-3 py-1.5 text-xs font-bold text-evergreen-900"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() => handleDownloadSingle(previewStudent)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-evergreen-900 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" /> Download PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
