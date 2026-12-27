import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  LogIn,
  Printer,
  Save,
} from 'lucide-react';
import {
  AdmissionRecord,
  AttendanceRecord,
  AttendanceStatus,
  SchoolClass,
  SectionName,
  UserRole,
} from '../types/admission';
import { ALL_CLASSES, isAdminRole, SCHOOL_INFO, SECTIONS } from '../lib/constants';
import { exportAttendanceCsv, formatDateDisplay } from '../lib/utils';

interface AttendanceViewProps {
  isSignedIn: boolean;
  role: UserRole;
  session: string;
  students: AdmissionRecord[];
  sheets: AttendanceRecord[];
  onSignIn: () => void;
  onSaveSheet: (
    sheet: Omit<AttendanceRecord, 'id' | 'markedBy' | 'markedByName' | 'createdAt' | 'updatedAt'>,
    existingCreatedAt?: string
  ) => Promise<void>;
}

const STATUS_STYLE: Record<AttendanceStatus, string> = {
  P: 'bg-emerald-600 text-white border-emerald-700',
  A: 'bg-red-600 text-white border-red-700',
  L: 'bg-amber-500 text-white border-amber-600',
  E: 'bg-sky-600 text-white border-sky-700',
};

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  isSignedIn,
  role,
  session,
  students,
  sheets,
  onSignIn,
  onSaveSheet,
}) => {
  const [tab, setTab] = useState<'mark' | 'monthly'>('mark');
  const [selectedClass, setSelectedClass] = useState<SchoolClass>('Class XI');
  const [selectedSection, setSelectedSection] = useState<SectionName>('A');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [draftMarks, setDraftMarks] = useState<Record<string, AttendanceStatus>>({});
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const canEdit = isAdminRole(role) || role === 'Teacher';

  const classStudents = useMemo(() => {
    return students
      .filter(
        (s) =>
          s.officeUse?.status !== 'Rejected' &&
          s.classToBeAdmitted === selectedClass &&
          (s.section || 'A') === selectedSection
      )
      .sort((a, b) => {
        const ra = Number(a.rollNo) || 9999;
        const rb = Number(b.rollNo) || 9999;
        if (ra !== rb) return ra - rb;
        return a.studentName.localeCompare(b.studentName);
      });
  }, [students, selectedClass, selectedSection]);

  const existingSheet = useMemo(
    () =>
      sheets.find(
        (sh) =>
          sh.date === selectedDate &&
          sh.className === selectedClass &&
          sh.section === selectedSection
      ),
    [sheets, selectedDate, selectedClass, selectedSection]
  );

  useEffect(() => {
    const initial: Record<string, AttendanceStatus> = {};
    for (const st of classStudents) {
      if (!st.id) continue;
      initial[st.id] = existingSheet?.records?.[st.id] || 'P';
    }
    setDraftMarks(initial);
    setNotes(existingSheet?.notes || '');
  }, [existingSheet, classStudents]);

  const monthlySheets = useMemo(
    () =>
      sheets
        .filter(
          (sh) =>
            sh.className === selectedClass &&
            sh.section === selectedSection &&
            sh.date.startsWith(selectedMonth)
        )
        .sort((a, b) => a.date.localeCompare(b.date)),
    [sheets, selectedClass, selectedSection, selectedMonth]
  );

  const markAll = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = {};
    for (const st of classStudents) {
      if (st.id) next[st.id] = status;
    }
    setDraftMarks(next);
  };

  const summary = useMemo(() => {
    const vals = Object.values(draftMarks);
    return {
      total: classStudents.length,
      P: vals.filter((v) => v === 'P').length,
      A: vals.filter((v) => v === 'A').length,
      L: vals.filter((v) => v === 'L').length,
      E: vals.filter((v) => v === 'E').length,
    };
  }, [draftMarks, classStudents.length]);

  const handleSave = async () => {
    if (!canEdit || classStudents.length === 0) return;
    setSaving(true);
    try {
      await onSaveSheet(
        {
          date: selectedDate,
          className: selectedClass,
          section: selectedSection,
          session,
          records: draftMarks,
          notes,
        },
        existingSheet?.createdAt
      );
    } finally {
      setSaving(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <ClipboardCheck className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Daily Student Attendance</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with your Google account to mark daily attendance and view monthly registers.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-evergreen-800 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-evergreen-900"
          >
            <LogIn className="h-4 w-4" />
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="print-landscape-register mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="print-only mb-4 border-b-2 border-evergreen-900 pb-2 text-center">
        <h1 className="text-lg font-extrabold text-evergreen-950">{SCHOOL_INFO.name}</h1>
        <p className="text-xs font-bold uppercase tracking-wider text-evergreen-800">
          Attendance Register — {selectedClass} (Section {selectedSection}) •{' '}
          {tab === 'mark' ? formatDateDisplay(selectedDate) : selectedMonth}
        </p>
      </div>

      {/* Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">Daily Student Attendance</h1>
          <p className="text-xs text-stone-600">
            Mark Present (P), Absent (A), Late (L), or Excused (E) and export monthly registers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-stone-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('mark')}
            className={`rounded-md px-3 py-1.5 text-xs font-bold ${
              tab === 'mark' ? 'bg-evergreen-800 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Mark Daily Attendance
          </button>
          <button
            type="button"
            onClick={() => setTab('monthly')}
            className={`rounded-md px-3 py-1.5 text-xs font-bold ${
              tab === 'monthly' ? 'bg-evergreen-800 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Monthly Register
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="no-print flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
        <div>
          <label className="block text-[11px] font-bold text-stone-600">Class</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value as SchoolClass)}
            className="mt-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold text-evergreen-900"
          >
            {ALL_CLASSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-stone-600">Section</label>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value as SectionName)}
            className="mt-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold"
          >
            {SECTIONS.map((s) => (
              <option key={s} value={s}>Sec {s}</option>
            ))}
          </select>
        </div>
        {tab === 'mark' ? (
          <div>
            <label className="block text-[11px] font-bold text-stone-600">Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="mt-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
            />
          </div>
        ) : (
          <div>
            <label className="block text-[11px] font-bold text-stone-600">Month</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="mt-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
            />
          </div>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {tab === 'mark' && canEdit && classStudents.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => markAll('P')}
                className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                Mark All Present
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-1.5 text-xs font-bold text-white hover:bg-evergreen-900 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : existingSheet ? 'Update Sheet' : 'Save Attendance'}
              </button>
            </>
          )}
          {tab === 'monthly' && (
            <>
              <button
                type="button"
                onClick={() =>
                  exportAttendanceCsv(
                    classStudents,
                    monthlySheets,
                    `${selectedClass}_${selectedSection}_${selectedMonth}`
                  )
                }
                disabled={classStudents.length === 0 || monthlySheets.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-evergreen-50 px-3 py-1.5 text-xs font-bold text-evergreen-900 hover:bg-evergreen-100"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
            </>
          )}
        </div>
      </div>

      {/* Empty Class */}
      {classStudents.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          No students found in <strong>{selectedClass} (Section {selectedSection})</strong>. Admit
          students to this class or choose another class above.
        </div>
      ) : tab === 'mark' ? (
        <>
          {/* Summary Pills */}
          <div className="no-print flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-full bg-white px-3 py-1 text-stone-800 ring-1 ring-stone-200">
              Total: {summary.total}
            </span>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">
              Present: {summary.P}
            </span>
            <span className="rounded-full bg-red-100 px-3 py-1 text-red-800">
              Absent: {summary.A}
            </span>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">
              Late: {summary.L}
            </span>
            <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-800">
              Excused: {summary.E}
            </span>
            {existingSheet && (
              <span className="ml-auto inline-flex items-center gap-1 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved by {existingSheet.markedByName}
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-stone-300 bg-white shadow-sm">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-evergreen-900 text-white">
                  <th className="w-16 px-3 py-2.5 text-center">Roll</th>
                  <th className="px-3 py-2.5">Student Name</th>
                  <th className="px-3 py-2.5">Adm. No.</th>
                  <th className="px-3 py-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {classStudents.map((st, idx) => {
                  const id = st.id || String(idx);
                  const current = draftMarks[id] || 'P';
                  return (
                    <tr key={id} className="hover:bg-evergreen-50/40">
                      <td className="px-3 py-2.5 text-center font-bold text-stone-600">
                        {st.rollNo || idx + 1}
                      </td>
                      <td className="px-3 py-2.5 font-extrabold text-stone-900">
                        {st.studentName}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-stone-500">
                        {st.officeUse?.admNo || st.admNo || '—'}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-center gap-1.5">
                          {(['P', 'A', 'L', 'E'] as AttendanceStatus[]).map((code) => {
                            const label =
                              code === 'P' ? 'Present' : code === 'A' ? 'Absent' : code === 'L' ? 'Late' : 'Excused';
                            const active = current === code;
                            return (
                              <button
                                key={code}
                                type="button"
                                disabled={!canEdit}
                                onClick={() => setDraftMarks({ ...draftMarks, [id]: code })}
                                className={`rounded-md border px-2.5 py-1 text-[11px] font-bold transition ${
                                  active
                                    ? STATUS_STYLE[code]
                                    : 'border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
                                } disabled:cursor-default`}
                              >
                                <span className="hidden sm:inline">{label}</span>
                                <span className="sm:hidden">{code}</span>
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="no-print rounded-xl border border-stone-200 bg-white p-4">
            <label className="text-xs font-bold text-stone-700">Daily Remarks / Notes</label>
            <input
              type="text"
              disabled={!canEdit}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Half-day due to rain, sports practice..."
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
          </div>
        </>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-300 bg-white shadow-sm">
          <div className="register-scroll overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-evergreen-900 text-white">
                  <th className="sticky left-0 bg-evergreen-900 px-3 py-2 text-left">Student</th>
                  {monthlySheets.map((sh) => (
                    <th key={sh.date} className="px-2 py-2 text-center font-mono text-[10px]">
                      {sh.date.slice(8)}
                    </th>
                  ))}
                  <th className="px-2 py-2 text-center">P</th>
                  <th className="px-2 py-2 text-center">A</th>
                  <th className="px-2 py-2 text-center">L</th>
                  <th className="px-2 py-2 text-center">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {classStudents.map((st, idx) => {
                  const id = st.id || String(idx);
                  let p = 0, a = 0, l = 0, total = 0;
                  return (
                    <tr key={id} className="hover:bg-stone-50">
                      <td className="sticky left-0 whitespace-nowrap bg-white px-3 py-2 font-bold text-stone-900">
                        {st.rollNo ? `${st.rollNo}. ` : ''}{st.studentName}
                      </td>
                      {monthlySheets.map((sh) => {
                        const val = sh.records?.[id];
                        if (val) {
                          total++;
                          if (val === 'P') p++;
                          if (val === 'A') a++;
                          if (val === 'L') l++;
                        }
                        return (
                          <td key={sh.date} className="px-2 py-2 text-center font-bold">
                            <span
                              className={
                                val === 'P'
                                  ? 'text-emerald-700'
                                  : val === 'A'
                                    ? 'text-red-600'
                                    : val === 'L'
                                      ? 'text-amber-600'
                                      : 'text-stone-400'
                              }
                            >
                              {val || '·'}
                            </span>
                          </td>
                        );
                      })}
                      <td className="px-2 py-2 text-center font-bold text-emerald-700">{p}</td>
                      <td className="px-2 py-2 text-center font-bold text-red-600">{a}</td>
                      <td className="px-2 py-2 text-center font-bold text-amber-600">{l}</td>
                      <td className="px-2 py-2 text-center font-extrabold text-evergreen-900">
                        {total > 0 ? `${Math.round(((p + l) / total) * 100)}%` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {monthlySheets.length === 0 && (
            <div className="p-8 text-center text-xs text-stone-500">
              No attendance recorded for {selectedMonth} yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
