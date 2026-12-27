import React, { useMemo, useState } from 'react';
import {
  Download,
  FileBarChart2,
  IndianRupee,
  LogIn,
  Printer,
  Users,
  Wallet,
} from 'lucide-react';
import {
  AdmissionRecord,
  AttendanceRecord,
  ExamMarkRecord,
  ExamRecord,
  FeePayment,
  FeeStructure,
  UserRole,
} from '../types/admission';
import {
  ALL_CLASSES,
  FEE_CATEGORIES,
  isAdminRole,
  SCHOOL_INFO,
} from '../lib/constants';
import {
  exportAdmissionsCsv,
  exportFeesCsv,
  formatCurrency,
  getDocumentCompletion,
} from '../lib/utils';
import { getEffectiveFeeStructure } from '../lib/smsService';

interface ReportsViewProps {
  isSignedIn: boolean;
  role: UserRole;
  activeSession: string;
  students: AdmissionRecord[];
  payments: FeePayment[];
  structures: FeeStructure[];
  attendance: AttendanceRecord[];
  exams: ExamRecord[];
  examMarks: ExamMarkRecord[];
  onSignIn: () => void;
  onOpenAccount: (student: AdmissionRecord) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  isSignedIn,
  role,
  activeSession,
  students,
  payments,
  structures,
  attendance,
  exams,
  examMarks,
  onSignIn,
  onOpenAccount,
}) => {
  const canViewAccounts = isAdminRole(role) || role === 'Accountant';
  const [tab, setTab] = useState<'students' | 'accounts'>(canViewAccounts ? 'accounts' : 'students');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');

  const activeTab = !canViewAccounts && tab === 'accounts' ? 'students' : tab;

  // ----------- STUDENT ANALYTICS -----------
  const filteredStudents = useMemo(
    () => (classFilter === 'ALL' ? students : students.filter((s) => s.classToBeAdmitted === classFilter)),
    [students, classFilter]
  );

  const studentStats = useMemo(() => {
    const total = filteredStudents.length;
    const granted = filteredStudents.filter((s) => s.officeUse?.status === 'Granted').length;
    const pending = filteredStudents.filter((s) => (s.officeUse?.status || 'Pending') === 'Pending').length;
    const rejected = filteredStudents.filter((s) => s.officeUse?.status === 'Rejected').length;
    const male = filteredStudents.filter((s) => s.gender === 'Male').length;
    const female = filteredStudents.filter((s) => s.gender === 'Female').length;
    const completeDocs = filteredStudents.filter((s) => {
      const d = getDocumentCompletion(s);
      return d.total > 0 && d.submitted >= d.total - 1;
    }).length;
    return { total, granted, pending, rejected, male, female, completeDocs };
  }, [filteredStudents]);

  const classEnrollmentRows = useMemo(() => {
    return ALL_CLASSES.map((cls) => {
      const rows = students.filter((s) => s.classToBeAdmitted === cls);
      const male = rows.filter((s) => s.gender === 'Male').length;
      const female = rows.filter((s) => s.gender === 'Female').length;
      const granted = rows.filter((s) => s.officeUse?.status === 'Granted').length;
      const math = rows.filter((s) => s.optionalSubject === 'Mathematics').length;
      const hefs = rows.filter((s) => s.optionalSubject === 'Human Ecology & Family Science').length;
      return { cls, total: rows.length, male, female, granted, math, hefs };
    }).filter((r) => r.total > 0 || classFilter === r.cls);
  }, [students, classFilter]);

  const missingDocsStudents = useMemo(() => {
    return filteredStudents
      .map((s) => ({ student: s, docs: getDocumentCompletion(s) }))
      .filter((x) => x.docs.submitted < x.docs.total - 1);
  }, [filteredStudents]);

  const attendanceSummary = useMemo(() => {
    const map: Record<string, { present: number; total: number }> = {};
    for (const sheet of attendance) {
      if (classFilter !== 'ALL' && sheet.className !== classFilter) continue;
      if (!map[sheet.className]) map[sheet.className] = { present: 0, total: 0 };
      for (const st of Object.values(sheet.records || {})) {
        map[sheet.className].total += 1;
        if (st === 'P' || st === 'L') map[sheet.className].present += 1;
      }
    }
    return ALL_CLASSES.filter((c) => map[c]).map((cls) => ({
      cls,
      ...map[cls],
      pct: map[cls].total > 0 ? Math.round((map[cls].present / map[cls].total) * 100) : 0,
    }));
  }, [attendance, classFilter]);

  const examSummary = useMemo(() => {
    return exams
      .filter((ex) => classFilter === 'ALL' || ex.className === classFilter)
      .map((ex) => {
        const marks = examMarks.filter((m) => m.examId === ex.id);
        const maxTotal = (ex.subjects || []).reduce((sum, s) => sum + (s.maxMarks || 0), 0);
        const passCount = marks.filter((m) => {
          return (ex.subjects || []).every((s) => (m.marks?.[s.name] ?? 0) >= (s.passMarks || 0));
        }).length;
        const avgPct =
          marks.length > 0 && maxTotal > 0
            ? Math.round(
                marks.reduce((sum, m) => {
                  const got = (ex.subjects || []).reduce((a, s) => a + (m.marks?.[s.name] ?? 0), 0);
                  return sum + (got / maxTotal) * 100;
                }, 0) / marks.length
              )
            : 0;
        return {
          exam: ex,
          studentsMarked: marks.length,
          passCount,
          avgPct,
        };
      });
  }, [exams, examMarks, classFilter]);

  // ----------- ACCOUNTS / FEE ANALYTICS -----------
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (classFilter !== 'ALL' && p.className !== classFilter) return false;
      if (modeFilter !== 'ALL' && p.paymentMode !== modeFilter) return false;
      if (dateFrom && (p.paymentDate || '') < dateFrom) return false;
      if (dateTo && (p.paymentDate || '') > dateTo) return false;
      return true;
    });
  }, [payments, classFilter, modeFilter, dateFrom, dateTo]);

  const accountStats = useMemo(() => {
    const gross = filteredPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const discount = filteredPayments.reduce((sum, p) => sum + (p.discount || 0), 0);
    const net = filteredPayments.reduce((sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)), 0);
    const today = new Date().toISOString().slice(0, 10);
    const monthPrefix = today.slice(0, 7);
    const todayNet = payments
      .filter((p) => p.paymentDate === today)
      .reduce((sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)), 0);
    const monthNet = payments
      .filter((p) => (p.paymentDate || '').startsWith(monthPrefix))
      .reduce((sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)), 0);
    return { gross, discount, net, todayNet, monthNet, count: filteredPayments.length };
  }, [filteredPayments, payments]);

  const categoryBreakdown = useMemo(() => {
    return FEE_CATEGORIES.map((cat) => {
      const rows = filteredPayments.filter((p) => p.category === cat);
      const net = rows.reduce((sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)), 0);
      return { category: cat, count: rows.length, net };
    }).filter((x) => x.count > 0);
  }, [filteredPayments]);

  const modeBreakdown = useMemo(() => {
    return (['Cash', 'UPI', 'Bank Transfer', 'Cheque'] as const).map((mode) => {
      const rows = filteredPayments.filter((p) => p.paymentMode === mode);
      const net = rows.reduce((sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)), 0);
      return { mode, count: rows.length, net };
    });
  }, [filteredPayments]);

  const classFeeSummary = useMemo(() => {
    return ALL_CLASSES.map((cls) => {
      const clsStudents = students.filter((s) => s.classToBeAdmitted === cls);
      const st = getEffectiveFeeStructure(cls, structures);
      const customAnnual = (st.customItems || []).reduce(
        (sum, item) => sum + (item.frequency === 'Monthly' ? item.amount * 12 : item.amount),
        0
      );
      const annualPerStudent =
        st.admissionFee + st.annualCharges + st.examFee + st.monthlyTuition * 12 + customAnnual;
      const expected = clsStudents.length * annualPerStudent;
      const collected = filteredPayments
        .filter((p) => p.className === cls)
        .reduce((sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)), 0);
      const balance = Math.max(0, expected - collected);
      return { cls, students: clsStudents.length, expected, collected, balance };
    }).filter((r) => r.students > 0 || r.collected > 0);
  }, [students, structures, filteredPayments]);

  const studentFeeLedger = useMemo(() => {
    return filteredStudents.map((s) => {
      const st = getEffectiveFeeStructure(s.classToBeAdmitted, structures);
      const customAnnual = (st.customItems || []).reduce(
        (sum, item) => sum + (item.frequency === 'Monthly' ? item.amount * 12 : item.amount),
        0
      );
      const expected =
        st.admissionFee + st.annualCharges + st.examFee + st.monthlyTuition * 12 + customAnnual;
      const sPayments = filteredPayments.filter((p) => p.studentId === s.id);
      const grossPaid = sPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
      const netPaid = sPayments.reduce((sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)), 0);
      const balance = Math.max(0, expected - grossPaid);
      return { student: s, expected, netPaid, balance, receipts: sPayments.length };
    });
  }, [filteredStudents, structures, filteredPayments]);

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <FileBarChart2 className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Reports &amp; Analytics</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with your school Google account to generate printable and exportable student
            and account reports.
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
      {/* Print Header */}
      <div className="print-only mb-4 border-b-2 border-evergreen-900 pb-3 text-center">
        <h1 className="text-xl font-extrabold text-evergreen-950">{SCHOOL_INFO.name}</h1>
        <p className="text-xs text-stone-600">
          {SCHOOL_INFO.addressLine1} {SCHOOL_INFO.addressLine2} • Estd. {SCHOOL_INFO.estd}
        </p>
        <p className="mt-1 text-sm font-extrabold uppercase tracking-widest text-evergreen-800">
          {activeTab === 'accounts'
            ? `Financial & Fee Collection Report (Session ${activeSession})`
            : `Student Enrollment & Academic Report (Session ${activeSession})`}
        </p>
        <p className="text-[11px] text-stone-500">
          Generated on {new Date().toLocaleDateString('en-IN')}
          {classFilter !== 'ALL' ? ` • Class: ${classFilter}` : ' • All Classes'}
          {activeTab === 'accounts' && (dateFrom || dateTo)
            ? ` • Period: ${dateFrom || 'Start'} to ${dateTo || 'Today'}`
            : ''}
        </p>
      </div>

      {/* Screen Header & Tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">Report Generator</h1>
          <p className="text-xs text-stone-600">
            Generate printable A4 and CSV reports for student records, attendance, exams, and fee
            accounts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-stone-200 bg-white p-1">
            {canViewAccounts && (
              <button
                type="button"
                onClick={() => setTab('accounts')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold ${
                  activeTab === 'accounts'
                    ? 'bg-evergreen-800 text-white'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <IndianRupee className="h-3.5 w-3.5" /> Accounts &amp; Fees
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('students')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold ${
                activeTab === 'students'
                  ? 'bg-evergreen-800 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Users className="h-3.5 w-3.5" /> Students
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              activeTab === 'accounts'
                ? exportFeesCsv(filteredPayments)
                : exportAdmissionsCsv(filteredStudents)
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-800 hover:bg-stone-50"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-evergreen-900"
          >
            <Printer className="h-3.5 w-3.5" /> Print Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print grid grid-cols-1 gap-2.5 rounded-xl border border-stone-200 bg-white p-3 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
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

        {activeTab === 'accounts' && (
          <>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="ALL">All Payment Modes</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              placeholder="From Date"
              className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              placeholder="To Date"
              className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
            />
          </>
        )}
      </div>

      {/* ----------- ACCOUNTS REPORT TAB ----------- */}
      {activeTab === 'accounts' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Gross Billed', value: formatCurrency(accountStats.gross), bg: 'bg-white' },
              { label: 'Discounts', value: formatCurrency(accountStats.discount), bg: 'bg-sky-50' },
              { label: 'Net Collected', value: formatCurrency(accountStats.net), bg: 'bg-emerald-50' },
              { label: 'Today', value: formatCurrency(accountStats.todayNet), bg: 'bg-gold-50' },
              { label: 'This Month', value: formatCurrency(accountStats.monthNet), bg: 'bg-evergreen-50' },
              { label: 'Receipts', value: String(accountStats.count), bg: 'bg-white' },
            ].map((k) => (
              <div key={k.label} className={`rounded-xl border border-stone-200 p-3 shadow-xs ${k.bg}`}>
                <div className="text-[10px] font-bold uppercase text-stone-500">{k.label}</div>
                <div className="mt-0.5 text-lg font-extrabold text-evergreen-950">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Category Breakdown */}
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
              <div className="border-b border-stone-200 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
                Collection by Fee Category
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-stone-100 text-stone-700">
                    <th className="px-4 py-2">Category</th>
                    <th className="px-4 py-2 text-right">Receipts</th>
                    <th className="px-4 py-2 text-right">Net Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {categoryBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-stone-400">
                        No payments in selected range.
                      </td>
                    </tr>
                  ) : (
                    categoryBreakdown.map((c) => (
                      <tr key={c.category}>
                        <td className="px-4 py-2 font-semibold">{c.category}</td>
                        <td className="px-4 py-2 text-right">{c.count}</td>
                        <td className="px-4 py-2 text-right font-bold text-evergreen-900">
                          {formatCurrency(c.net)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Payment Mode Breakdown */}
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
              <div className="border-b border-stone-200 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
                Collection by Payment Mode
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-stone-100 text-stone-700">
                    <th className="px-4 py-2">Mode</th>
                    <th className="px-4 py-2 text-right">Receipts</th>
                    <th className="px-4 py-2 text-right">Net Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {modeBreakdown.map((m) => (
                    <tr key={m.mode}>
                      <td className="px-4 py-2 font-semibold">{m.mode}</td>
                      <td className="px-4 py-2 text-right">{m.count}</td>
                      <td className="px-4 py-2 text-right font-bold text-evergreen-900">
                        {formatCurrency(m.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Class-wise Fee Summary */}
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-200 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
              Class-wise Collection &amp; Estimated Pending Dues
            </div>
            <div className="register-scroll overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="bg-evergreen-900 text-white">
                    <th className="px-4 py-2">Class</th>
                    <th className="px-4 py-2 text-right">Students</th>
                    <th className="px-4 py-2 text-right">Est. Annual Total</th>
                    <th className="px-4 py-2 text-right">Collected (Net)</th>
                    <th className="px-4 py-2 text-right">Est. Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {classFeeSummary.map((r) => (
                    <tr key={r.cls}>
                      <td className="px-4 py-2 font-bold text-evergreen-900">{r.cls}</td>
                      <td className="px-4 py-2 text-right">{r.students}</td>
                      <td className="px-4 py-2 text-right">{formatCurrency(r.expected)}</td>
                      <td className="px-4 py-2 text-right font-bold text-emerald-800">
                        {formatCurrency(r.collected)}
                      </td>
                      <td className="px-4 py-2 text-right font-bold text-amber-800">
                        {formatCurrency(r.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Student-wise Fee Status Ledger */}
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-200 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
              Student-wise Fee Status Ledger ({studentFeeLedger.length})
            </div>
            <div className="register-scroll overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="bg-stone-100 text-stone-800">
                    <th className="px-3 py-2">Student / Adm. No.</th>
                    <th className="px-3 py-2">Class</th>
                    <th className="px-3 py-2 text-right">Receipts</th>
                    <th className="px-3 py-2 text-right">Est. Annual</th>
                    <th className="px-3 py-2 text-right">Paid (Net)</th>
                    <th className="px-3 py-2 text-right">Balance</th>
                    <th className="no-print px-3 py-2 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {studentFeeLedger.map(({ student, expected, netPaid, balance, receipts }) => (
                    <tr key={student.id || student.formNo}>
                      <td className="px-3 py-2">
                        <div className="font-bold text-stone-900">{student.studentName}</div>
                        <div className="text-[10px] text-stone-500">
                          {student.officeUse?.admNo || student.admNo || student.formNo}
                        </div>
                      </td>
                      <td className="px-3 py-2">{student.classToBeAdmitted} ({student.section || 'A'})</td>
                      <td className="px-3 py-2 text-right">{receipts}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(expected)}</td>
                      <td className="px-3 py-2 text-right font-bold text-emerald-800">
                        {formatCurrency(netPaid)}
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-amber-800">
                        {formatCurrency(balance)}
                      </td>
                      <td className="no-print px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => onOpenAccount(student)}
                          className="inline-flex items-center gap-1 rounded border border-evergreen-700/40 bg-evergreen-50 px-2 py-1 text-[10px] font-bold text-evergreen-900 hover:bg-evergreen-800 hover:text-white"
                        >
                          <Wallet className="h-3 w-3" /> Account
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------- STUDENTS REPORT TAB ----------- */}
      {activeTab === 'students' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total Students', value: studentStats.total, bg: 'bg-white' },
              { label: 'Granted', value: studentStats.granted, bg: 'bg-emerald-50' },
              { label: 'Pending', value: studentStats.pending, bg: 'bg-amber-50' },
              { label: 'Boys', value: studentStats.male, bg: 'bg-sky-50' },
              { label: 'Girls', value: studentStats.female, bg: 'bg-pink-50' },
              {
                label: 'Docs Complete',
                value: `${
                  studentStats.total > 0
                    ? Math.round((studentStats.completeDocs / studentStats.total) * 100)
                    : 0
                }%`,
                bg: 'bg-evergreen-50',
              },
            ].map((k) => (
              <div key={k.label} className={`rounded-xl border border-stone-200 p-3 shadow-xs ${k.bg}`}>
                <div className="text-[10px] font-bold uppercase text-stone-500">{k.label}</div>
                <div className="mt-0.5 text-xl font-extrabold text-evergreen-950">{k.value}</div>
              </div>
            ))}
          </div>

          {/* Class Enrollment Breakdown */}
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-200 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
              Class-wise Enrollment &amp; Optional Subjects
            </div>
            <div className="register-scroll overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="bg-evergreen-900 text-white">
                    <th className="px-4 py-2">Class</th>
                    <th className="px-4 py-2 text-right">Total</th>
                    <th className="px-4 py-2 text-right">Granted</th>
                    <th className="px-4 py-2 text-right">Boys</th>
                    <th className="px-4 py-2 text-right">Girls</th>
                    <th className="px-4 py-2 text-right">Math (XI–XII)</th>
                    <th className="px-4 py-2 text-right">HEFS (XI–XII)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {classEnrollmentRows.map((r) => (
                    <tr key={r.cls}>
                      <td className="px-4 py-2 font-bold text-evergreen-900">{r.cls}</td>
                      <td className="px-4 py-2 text-right font-bold">{r.total}</td>
                      <td className="px-4 py-2 text-right text-emerald-800">{r.granted}</td>
                      <td className="px-4 py-2 text-right">{r.male}</td>
                      <td className="px-4 py-2 text-right">{r.female}</td>
                      <td className="px-4 py-2 text-right">{r.math || '—'}</td>
                      <td className="px-4 py-2 text-right">{r.hefs || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Attendance Summary */}
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
              <div className="border-b border-stone-200 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
                Attendance Summary by Class
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-stone-100 text-stone-700">
                    <th className="px-4 py-2">Class</th>
                    <th className="px-4 py-2 text-right">Present / Total</th>
                    <th className="px-4 py-2 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {attendanceSummary.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-stone-400">
                        No attendance sheets recorded yet.
                      </td>
                    </tr>
                  ) : (
                    attendanceSummary.map((a) => (
                      <tr key={a.cls}>
                        <td className="px-4 py-2 font-semibold">{a.cls}</td>
                        <td className="px-4 py-2 text-right">
                          {a.present} / {a.total}
                        </td>
                        <td className="px-4 py-2 text-right font-bold text-evergreen-900">{a.pct}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Exam Performance Summary */}
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
              <div className="border-b border-stone-200 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
                Exam Performance Summary
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-stone-100 text-stone-700">
                    <th className="px-4 py-2">Exam / Class</th>
                    <th className="px-4 py-2 text-right">Pass / Marked</th>
                    <th className="px-4 py-2 text-right">Avg %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {examSummary.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-stone-400">
                        No exams recorded yet.
                      </td>
                    </tr>
                  ) : (
                    examSummary.map((e) => (
                      <tr key={e.exam.id}>
                        <td className="px-4 py-2">
                          <div className="font-semibold">{e.exam.name}</div>
                          <div className="text-[10px] text-stone-500">{e.exam.className}</div>
                        </td>
                        <td className="px-4 py-2 text-right">
                          {e.passCount} / {e.studentsMarked}
                        </td>
                        <td className="px-4 py-2 text-right font-bold text-evergreen-900">
                          {e.avgPct}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Incomplete Documents Report */}
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-200 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
              Pending / Incomplete Documents ({missingDocsStudents.length})
            </div>
            <div className="register-scroll overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="bg-stone-100 text-stone-700">
                    <th className="px-4 py-2">Student Name</th>
                    <th className="px-4 py-2">Class</th>
                    <th className="px-4 py-2">Mobile</th>
                    <th className="px-4 py-2 text-center">Documents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {missingDocsStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-emerald-700">
                        All students have complete document checklists.
                      </td>
                    </tr>
                  ) : (
                    missingDocsStudents.map(({ student, docs }) => (
                      <tr key={student.id || student.formNo}>
                        <td className="px-4 py-2 font-bold text-stone-900">{student.studentName}</td>
                        <td className="px-4 py-2">{student.classToBeAdmitted}</td>
                        <td className="px-4 py-2">{student.contactMobile1 || '—'}</td>
                        <td className="px-4 py-2 text-center font-bold text-amber-800">
                          {docs.submitted} / {docs.total}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Print Signature Lines */}
      <div className="print-only mt-10 flex items-center justify-between px-8 text-xs font-bold text-stone-800">
        <div className="border-t border-stone-600 px-8 pt-1">
          {activeTab === 'accounts' ? 'Accountant Signature' : 'Prepared By'}
        </div>
        <div className="border-t border-stone-600 px-8 pt-1">Signature of Principal</div>
      </div>
    </div>
  );
};
