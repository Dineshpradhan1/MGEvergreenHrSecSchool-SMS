import React, { useMemo, useState } from 'react';
import { Award, LogIn, Plus, Printer, Save, Trash2, X } from 'lucide-react';
import {
  AdmissionRecord,
  ExamMarkRecord,
  ExamRecord,
  ExamSubject,
  SchoolClass,
  UserRole,
} from '../types/admission';
import { ALL_CLASSES, getDefaultSubjectsForClass, isAdminRole, SCHOOL_INFO } from '../lib/constants';
import { computeGradeAndDivision, formatDateDisplay } from '../lib/utils';

interface ExamsViewProps {
  isSignedIn: boolean;
  role: UserRole;
  session: string;
  students: AdmissionRecord[];
  exams: ExamRecord[];
  marks: ExamMarkRecord[];
  onSignIn: () => void;
  onCreateExam: (
    exam: Omit<ExamRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteExam: (id: string) => Promise<void>;
  onSaveMarks: (
    record: Omit<ExamMarkRecord, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
    existingCreatedAt?: string
  ) => Promise<void>;
}

export const ExamsView: React.FC<ExamsViewProps> = ({
  isSignedIn,
  role,
  session,
  students,
  exams,
  marks,
  onSignIn,
  onCreateExam,
  onDeleteExam,
  onSaveMarks,
}) => {
  const [selectedExamId, setSelectedExamId] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newExamName, setNewExamName] = useState('Half-Yearly Examination');
  const [newExamTerm, setNewExamTerm] = useState('Term I');
  const [newExamClass, setNewExamClass] = useState<SchoolClass>('Class XI');
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newSubjects, setNewSubjects] = useState<ExamSubject[]>(() =>
    getDefaultSubjectsForClass('Class XI')
  );
  const [reportModalStudent, setReportModalStudent] = useState<AdmissionRecord | null>(null);
  const [savingStudentId, setSavingStudentId] = useState<string | null>(null);

  // Local marks draft keyed by studentId -> subjectName -> value
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>({});
  const [draftRemarks, setDraftRemarks] = useState<Record<string, string>>({});

  const isAdmin = isAdminRole(role);
  const canEdit = isAdmin || role === 'Teacher';
  const activeExam = exams.find((e) => e.id === selectedExamId) || exams[0] || null;

  const examStudents = useMemo(() => {
    if (!activeExam) return [];
    return students
      .filter(
        (s) =>
          s.officeUse?.status !== 'Rejected' && s.classToBeAdmitted === activeExam.className
      )
      .sort((a, b) => (Number(a.rollNo) || 9999) - (Number(b.rollNo) || 9999));
  }, [students, activeExam]);

  React.useEffect(() => {
    if (!activeExam) return;
    const nextDrafts: Record<string, Record<string, string>> = {};
    const nextRemarks: Record<string, string> = {};
    for (const st of examStudents) {
      if (!st.id) continue;
      const existing = marks.find((m) => m.examId === activeExam.id && m.studentId === st.id);
      const subjMap: Record<string, string> = {};
      for (const subj of activeExam.subjects) {
        const val = existing?.marks?.[subj.name];
        subjMap[subj.name] = val !== undefined ? String(val) : '';
      }
      nextDrafts[st.id] = subjMap;
      nextRemarks[st.id] = existing?.remarks || '';
    }
    setDrafts(nextDrafts);
    setDraftRemarks(nextRemarks);
  }, [activeExam, examStudents, marks]);

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSubjects.filter((s) => s.name.trim());
    if (!newExamName.trim() || cleaned.length === 0) return;
    await onCreateExam({
      name: newExamName,
      term: newExamTerm,
      className: newExamClass,
      session,
      startDate: newStartDate,
      endDate: newEndDate,
      subjects: cleaned,
    });
    setShowCreateForm(false);
  };

  const handleSaveRow = async (st: AdmissionRecord) => {
    if (!activeExam?.id || !st.id) return;
    setSavingStudentId(st.id);
    try {
      const numericMarks: Record<string, number> = {};
      for (const subj of activeExam.subjects) {
        const raw = drafts[st.id]?.[subj.name];
        if (raw !== undefined && raw !== '') {
          numericMarks[subj.name] = Math.min(subj.maxMarks, Math.max(0, Number(raw) || 0));
        }
      }
      const existing = marks.find((m) => m.examId === activeExam.id && m.studentId === st.id);
      await onSaveMarks(
        {
          examId: activeExam.id,
          studentId: st.id,
          studentName: st.studentName,
          className: st.classToBeAdmitted,
          section: st.section || 'A',
          rollNo: st.rollNo || '',
          admNo: st.officeUse?.admNo || st.admNo || '',
          marks: numericMarks,
          remarks: draftRemarks[st.id] || '',
        },
        existing?.createdAt
      );
    } finally {
      setSavingStudentId(null);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <Award className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Exams &amp; Report Cards</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with your Google account to create exams, enter marks, and print report cards.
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

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">
            Exams, Marks &amp; Report Cards
          </h1>
          <p className="text-xs text-stone-600">
            Create exams for any class (Nursery–XII), enter marks, and print official marksheets.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-900"
          >
            <Plus className="h-4 w-4" />
            {showCreateForm ? 'Close Form' : 'Create New Exam'}
          </button>
        )}
      </div>

      {/* Create Exam Form */}
      {showCreateForm && canEdit && (
        <form
          onSubmit={handleCreateExam}
          className="no-print rounded-xl border border-gold-500/40 bg-white p-5 shadow-sm"
        >
          <h2 className="mb-3 text-sm font-extrabold text-evergreen-950">New Examination</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            <input
              type="text"
              required
              value={newExamName}
              onChange={(e) => setNewExamName(e.target.value)}
              placeholder="Exam Name"
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold sm:col-span-2"
            />
            <input
              type="text"
              value={newExamTerm}
              onChange={(e) => setNewExamTerm(e.target.value)}
              placeholder="Term (e.g. Term I)"
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
            <select
              value={newExamClass}
              onChange={(e) => {
                const c = e.target.value as SchoolClass;
                setNewExamClass(c);
                setNewSubjects(getDefaultSubjectsForClass(c));
              }}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold"
            >
              {ALL_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="date"
              value={newStartDate}
              onChange={(e) => setNewStartDate(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
            />
          </div>

          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700">Subjects &amp; Marks Schema</span>
              <button
                type="button"
                onClick={() =>
                  setNewSubjects([...newSubjects, { name: '', maxMarks: 100, passMarks: 33 }])
                }
                className="text-xs font-bold text-evergreen-800 hover:underline"
              >
                + Add Subject
              </button>
            </div>
            {newSubjects.map((s, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  value={s.name}
                  onChange={(e) => {
                    const next = [...newSubjects];
                    next[idx] = { ...s, name: e.target.value };
                    setNewSubjects(next);
                  }}
                  placeholder="Subject name"
                  className="col-span-6 rounded border border-stone-300 px-2.5 py-1 text-xs"
                />
                <input
                  type="number"
                  value={s.maxMarks}
                  onChange={(e) => {
                    const next = [...newSubjects];
                    next[idx] = { ...s, maxMarks: Number(e.target.value) || 100 };
                    setNewSubjects(next);
                  }}
                  placeholder="Max"
                  className="col-span-2 rounded border border-stone-300 px-2 py-1 text-xs"
                />
                <input
                  type="number"
                  value={s.passMarks}
                  onChange={(e) => {
                    const next = [...newSubjects];
                    next[idx] = { ...s, passMarks: Number(e.target.value) || 33 };
                    setNewSubjects(next);
                  }}
                  placeholder="Pass"
                  className="col-span-2 rounded border border-stone-300 px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setNewSubjects(newSubjects.filter((_, i) => i !== idx))}
                  className="col-span-2 rounded bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-evergreen-800 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-900"
            >
              Save Exam
            </button>
          </div>
        </form>
      )}

      {/* Exam Picker */}
      {exams.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          No exams created yet. Click <strong>Create New Exam</strong> above to get started.
        </div>
      ) : (
        <>
          <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-xs">
            <label className="text-xs font-bold text-stone-600">Select Exam:</label>
            <select
              value={activeExam?.id || ''}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold text-evergreen-900"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} — {ex.className} ({ex.term} / {ex.session})
                </option>
              ))}
            </select>
            {isAdmin && activeExam?.id && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Delete exam "${activeExam.name}"?`)) {
                    onDeleteExam(activeExam.id!);
                  }
                }}
                className="ml-auto inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Exam
              </button>
            )}
          </div>

          {activeExam && (
            <div className="no-print overflow-hidden rounded-xl border border-stone-300 bg-white shadow-sm">
              <div className="register-scroll overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-evergreen-900 text-white">
                      <th className="px-3 py-2.5 text-left">Student</th>
                      {activeExam.subjects.map((s) => (
                        <th key={s.name} className="px-2 py-2.5 text-center">
                          <div>{s.name}</div>
                          <div className="text-[10px] font-normal text-gold-200">
                            /{s.maxMarks}
                          </div>
                        </th>
                      ))}
                      <th className="px-2 py-2.5 text-center">Total / %</th>
                      <th className="px-2 py-2.5 text-center">Result</th>
                      <th className="px-3 py-2.5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {examStudents.length === 0 ? (
                      <tr>
                        <td
                          colSpan={activeExam.subjects.length + 4}
                          className="p-8 text-center text-stone-500"
                        >
                          No students enrolled in {activeExam.className}.
                        </td>
                      </tr>
                    ) : (
                      examStudents.map((st) => {
                        const row = drafts[st.id || ''] || {};
                        const maxTotal = activeExam.subjects.reduce((s, x) => s + x.maxMarks, 0);
                        let obtained = 0;
                        let failedAny = false;
                        for (const subj of activeExam.subjects) {
                          const val = Number(row[subj.name] || 0);
                          obtained += val;
                          if (row[subj.name] !== '' && val < subj.passMarks) failedAny = true;
                        }
                        const pct = maxTotal > 0 ? Math.round((obtained / maxTotal) * 1000) / 10 : 0;
                        const { grade } = computeGradeAndDivision(pct, failedAny);
                        return (
                          <tr key={st.id} className="hover:bg-evergreen-50/40">
                            <td className="whitespace-nowrap px-3 py-2 font-bold text-stone-900">
                              {st.rollNo ? `${st.rollNo}. ` : ''}
                              {st.studentName}
                            </td>
                            {activeExam.subjects.map((subj) => (
                              <td key={subj.name} className="px-1.5 py-2 text-center">
                                <input
                                  type="number"
                                  disabled={!canEdit}
                                  min={0}
                                  max={subj.maxMarks}
                                  value={row[subj.name] ?? ''}
                                  onChange={(e) =>
                                    setDrafts({
                                      ...drafts,
                                      [st.id!]: { ...row, [subj.name]: e.target.value },
                                    })
                                  }
                                  className="w-14 rounded border border-stone-300 px-1.5 py-1 text-center text-xs font-semibold"
                                />
                              </td>
                            ))}
                            <td className="whitespace-nowrap px-2 py-2 text-center font-bold">
                              {obtained}/{maxTotal} ({pct}%)
                            </td>
                            <td className="px-2 py-2 text-center">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  failedAny
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {grade}
                              </span>
                            </td>
                            <td className="px-2 py-2">
                              <div className="flex items-center justify-center gap-1">
                                {canEdit && (
                                  <button
                                    type="button"
                                    disabled={savingStudentId === st.id}
                                    onClick={() => handleSaveRow(st)}
                                    className="rounded bg-evergreen-800 px-2 py-1 text-[10px] font-bold text-white hover:bg-evergreen-900 disabled:opacity-50"
                                  >
                                    <Save className="inline h-3 w-3" /> Save
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setReportModalStudent(st)}
                                  className="rounded border border-stone-300 px-2 py-1 text-[10px] font-bold text-stone-700 hover:bg-stone-100"
                                >
                                  <Printer className="inline h-3 w-3" /> Card
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Printable Official Report Card / Marksheet */}
      {reportModalStudent && activeExam && (() => {
        const row = drafts[reportModalStudent.id || ''] || {};
        const maxTotal = activeExam.subjects.reduce((s, x) => s + x.maxMarks, 0);
        let obtained = 0;
        let failedAny = false;
        for (const subj of activeExam.subjects) {
          const val = Number(row[subj.name] || 0);
          obtained += val;
          if (val < subj.passMarks) failedAny = true;
        }
        const pct = maxTotal > 0 ? Math.round((obtained / maxTotal) * 1000) / 10 : 0;
        const result = computeGradeAndDivision(pct, failedAny);

        return (
          <div className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-hidden bg-black/60 p-3 sm:p-4">
            <div className="print-page-sheet max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-xl border-[3px] border-evergreen-900 bg-white p-4 shadow-2xl sm:p-6">
              <div className="flex items-start justify-between border-b-2 border-evergreen-900 pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/school-crest.png"
                    alt="Crest"
                    className="h-14 w-14 rounded-full border-2 border-gold-500 p-0.5"
                  />
                  <div>
                    <h2 className="text-base font-extrabold text-evergreen-950">
                      {SCHOOL_INFO.name}
                    </h2>
                    <p className="text-xs text-stone-600">
                      {SCHOOL_INFO.addressLine1} {SCHOOL_INFO.addressLine2} • Estd. {SCHOOL_INFO.estd}
                    </p>
                    <p className="mt-0.5 text-xs font-extrabold uppercase tracking-widest text-evergreen-800">
                      Progress Report Card — {activeExam.name} ({activeExam.session})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReportModalStudent(null)}
                  className="no-print rounded p-1 hover:bg-stone-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-stone-50 p-3 text-xs">
                <div>Student: <strong>{reportModalStudent.studentName}</strong></div>
                <div>Class / Sec: <strong>{reportModalStudent.classToBeAdmitted} ({reportModalStudent.section || 'A'})</strong></div>
                <div>Father: <strong>{reportModalStudent.fatherName}</strong></div>
                <div>Adm. No. / Roll: <strong>{reportModalStudent.officeUse?.admNo || reportModalStudent.admNo || '—'} / {reportModalStudent.rollNo || '—'}</strong></div>
                <div>Mother: <strong>{reportModalStudent.motherName}</strong></div>
                <div>Exam Date: <strong>{formatDateDisplay(activeExam.startDate)}</strong></div>
              </div>

              <table className="mt-4 w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-evergreen-900 text-white">
                    <th className="border border-stone-400 px-3 py-1.5 text-left">Subject</th>
                    <th className="border border-stone-400 px-2 py-1.5 text-center">Full Marks</th>
                    <th className="border border-stone-400 px-2 py-1.5 text-center">Pass Marks</th>
                    <th className="border border-stone-400 px-2 py-1.5 text-center">Obtained</th>
                    <th className="border border-stone-400 px-2 py-1.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activeExam.subjects.map((subj) => {
                    const val = Number(row[subj.name] || 0);
                    const pass = val >= subj.passMarks;
                    return (
                      <tr key={subj.name}>
                        <td className="border border-stone-400 px-3 py-1.5 font-semibold">{subj.name}</td>
                        <td className="border border-stone-400 px-2 py-1.5 text-center">{subj.maxMarks}</td>
                        <td className="border border-stone-400 px-2 py-1.5 text-center">{subj.passMarks}</td>
                        <td className="border border-stone-400 px-2 py-1.5 text-center font-bold">{val}</td>
                        <td className={`border border-stone-400 px-2 py-1.5 text-center font-bold ${pass ? 'text-emerald-700' : 'text-red-700'}`}>
                          {pass ? 'Pass' : 'Fail'}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-gold-50 font-extrabold">
                    <td className="border border-stone-400 px-3 py-2">Grand Total</td>
                    <td className="border border-stone-400 px-2 py-2 text-center">{maxTotal}</td>
                    <td className="border border-stone-400 px-2 py-2 text-center">—</td>
                    <td className="border border-stone-400 px-2 py-2 text-center">{obtained}</td>
                    <td className="border border-stone-400 px-2 py-2 text-center">{pct}%</td>
                  </tr>
                </tbody>
              </table>

              <div className="mt-4 flex flex-wrap justify-between gap-2 rounded-lg border border-evergreen-800/30 bg-evergreen-50 p-3 text-xs font-bold text-evergreen-950">
                <span>Result: {result.status}</span>
                <span>Grade: {result.grade}</span>
                <span>Division: {result.division}</span>
              </div>

              <div className="mt-10 flex justify-between px-4 text-xs font-bold text-stone-700">
                <span className="border-t border-stone-600 px-4 pt-1">Class Teacher</span>
                <span className="border-t border-stone-600 px-4 pt-1">Parent / Guardian</span>
                <span className="border-t border-stone-600 px-4 pt-1">Principal</span>
              </div>

              <div className="no-print mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportModalStudent(null)}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-1.5 text-xs font-bold text-white"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Report Card
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
