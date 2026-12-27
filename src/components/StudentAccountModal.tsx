import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  IndianRupee,
  LayoutGrid,
  List,
  Plus,
  Printer,
  Save,
  Trash2,
  UserCircle2,
  Wallet,
  X,
} from 'lucide-react';
import {
  AdmissionRecord,
  FeeCategory,
  FeePayment,
  FeeStructure,
  PaymentMode,
  SchoolSettings,
  UserRole,
} from '../types/admission';
import { FEE_CATEGORIES, isAdminRole, MONTHS_LIST, SCHOOL_INFO } from '../lib/constants';
import { exportFeesCsv, formatCurrency, formatDateDisplay } from '../lib/utils';
import { getEffectiveFeeStructure } from '../lib/smsService';

interface StudentAccountModalProps {
  student: AdmissionRecord;
  role: UserRole;
  settings: SchoolSettings;
  allPayments: FeePayment[];
  structures: FeeStructure[];
  onClose: () => void;
  onRecordPayment: (
    payment: Omit<FeePayment, 'id' | 'recordedBy' | 'recordedByName' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdatePayment: (
    id: string,
    updates: Pick<
      FeePayment,
      | 'receiptNo'
      | 'bookReceiptNo'
      | 'studentName'
      | 'admNo'
      | 'className'
      | 'section'
      | 'session'
      | 'category'
      | 'monthLabel'
      | 'amount'
      | 'discount'
      | 'paymentMode'
      | 'paymentDate'
      | 'remarks'
      | 'recordedByName'
    >
  ) => Promise<void>;
  onDeletePayment: (id: string) => Promise<void>;
}

const TUITION_MONTHS = MONTHS_LIST.filter((m) => m !== 'Annual / One-time');

export const StudentAccountModal: React.FC<StudentAccountModalProps> = ({
  student,
  role,
  settings,
  allPayments,
  structures,
  onClose,
  onRecordPayment,
  onUpdatePayment,
  onDeletePayment,
}) => {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [showForm, setShowForm] = useState(false);
  const [editingPayment, setEditingPayment] = useState<FeePayment | null>(null);
  const [printReceipt, setPrintReceipt] = useState<FeePayment | null>(null);
  const [saving, setSaving] = useState(false);

  const feeStructure = useMemo(
    () => getEffectiveFeeStructure(student.classToBeAdmitted, structures),
    [student.classToBeAdmitted, structures]
  );

  const studentPayments = useMemo(
    () =>
      allPayments
        .filter((p) => p.studentId === student.id)
        .sort((a, b) => (b.paymentDate || b.createdAt).localeCompare(a.paymentDate || a.createdAt)),
    [allPayments, student.id]
  );

  const nextReceiptNo = `${settings.receiptPrefix || 'RCP-26-'}${String(
    (settings.nextReceiptNumber || 1) + allPayments.length
  ).padStart(3, '0')}`;

  // Form state (for both adding and editing)
  const [receiptNo, setReceiptNo] = useState(nextReceiptNo);
  const [bookReceiptNo, setBookReceiptNo] = useState('');
  const [category, setCategory] = useState<FeeCategory>('Tuition Fee');
  const [monthLabel, setMonthLabel] = useState('January');
  const [amount, setAmount] = useState(String(feeStructure.monthlyTuition));
  const [discount, setDiscount] = useState('0');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState('');

  const canCreate = isAdminRole(role) || role === 'Accountant';
  const canEditDelete = isAdminRole(role);

  useEffect(() => {
    if (editingPayment) return;
    if (category === 'Tuition Fee') setAmount(String(feeStructure.monthlyTuition));
    else if (category === 'Admission Fee') setAmount(String(feeStructure.admissionFee));
    else if (category === 'Exam Fee') setAmount(String(feeStructure.examFee));
    else if (category === 'Annual Charges') setAmount(String(feeStructure.annualCharges));
    else if (category === 'Transport Fee') setAmount(String(feeStructure.transportFee));
    else if (category === 'Form Fee') setAmount(String(settings.formFee || 100));
  }, [category, editingPayment, feeStructure, settings.formFee]);

  const openAddForm = (presetCategory?: FeeCategory, presetMonth?: string) => {
    setEditingPayment(null);
    setReceiptNo(nextReceiptNo);
    setBookReceiptNo('');
    const cat = presetCategory ?? 'Tuition Fee';
    setCategory(cat);
    setMonthLabel(presetMonth ?? (cat === 'Tuition Fee' ? 'January' : 'Annual / One-time'));
    setDiscount('0');
    setPaymentMode('Cash');
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setRemarks('');
    if (cat === 'Tuition Fee') setAmount(String(feeStructure.monthlyTuition));
    else if (cat === 'Admission Fee') setAmount(String(feeStructure.admissionFee));
    else if (cat === 'Exam Fee') setAmount(String(feeStructure.examFee));
    else if (cat === 'Annual Charges') setAmount(String(feeStructure.annualCharges));
    else if (cat === 'Transport Fee') setAmount(String(feeStructure.transportFee));
    else if (cat === 'Form Fee') setAmount(String(settings.formFee || 100));
    setShowForm(true);
  };

  const openEditForm = (payment: FeePayment) => {
    setEditingPayment(payment);
    setReceiptNo(payment.receiptNo);
    setBookReceiptNo(payment.bookReceiptNo || '');
    setCategory(payment.category);
    setMonthLabel(payment.monthLabel);
    setAmount(String(payment.amount));
    setDiscount(String(payment.discount || 0));
    setPaymentMode(payment.paymentMode);
    setPaymentDate(payment.paymentDate);
    setRemarks(payment.remarks || '');
    setShowForm(true);
  };

  const summary = useMemo(() => {
    const grossPaid = studentPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalDiscount = studentPayments.reduce((sum, p) => sum + (p.discount || 0), 0);
    const netPaid = studentPayments.reduce(
      (sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)),
      0
    );
    const customAnnual = (feeStructure.customItems || []).reduce(
      (sum, item) => sum + (item.frequency === 'Monthly' ? item.amount * 12 : item.amount),
      0
    );
    const annualExpected =
      feeStructure.admissionFee +
      feeStructure.annualCharges +
      feeStructure.examFee +
      feeStructure.monthlyTuition * 12 +
      customAnnual;
    const balance = Math.max(0, annualExpected - grossPaid);

    // Map each month (Jan–Dec) to its tuition payment record so we can show Book Receipt No. on every card
    const tuitionByMonth: Record<string, FeePayment> = {};
    for (const p of studentPayments) {
      if (p.category === 'Tuition Fee' && !tuitionByMonth[p.monthLabel]) {
        tuitionByMonth[p.monthLabel] = p;
      }
    }
    return { grossPaid, totalDiscount, netPaid, annualExpected, balance, tuitionByMonth };
  }, [studentPayments, feeStructure]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student.id) return;
    setSaving(true);
    try {
      const gross = Math.max(0, Math.round(Number(amount) || 0));
      const disc = Math.min(gross, Math.max(0, Math.round(Number(discount) || 0)));
      if (editingPayment?.id) {
        await onUpdatePayment(editingPayment.id, {
          receiptNo: receiptNo.trim() || editingPayment.receiptNo,
          bookReceiptNo: bookReceiptNo.trim(),
          studentName: student.studentName,
          admNo: student.officeUse?.admNo || student.admNo || '',
          className: student.classToBeAdmitted,
          section: student.section || 'A',
          session: editingPayment.session || settings.activeSession,
          category,
          monthLabel,
          amount: gross,
          discount: disc,
          paymentMode,
          paymentDate,
          remarks,
          recordedByName: editingPayment.recordedByName,
        });
      } else {
        const payload = {
          receiptNo: receiptNo.trim() || nextReceiptNo,
          bookReceiptNo: bookReceiptNo.trim(),
          studentId: student.id,
          studentName: student.studentName,
          admNo: student.officeUse?.admNo || student.admNo || '',
          className: student.classToBeAdmitted,
          section: student.section || 'A',
          session: settings.activeSession,
          category,
          monthLabel,
          amount: gross,
          discount: disc,
          paymentMode,
          paymentDate,
          remarks,
        };
        await onRecordPayment(payload);
        setPrintReceipt({
          ...payload,
          recordedBy: '',
          recordedByName: 'School Accounts',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      setShowForm(false);
      setEditingPayment(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: FeePayment) => {
    if (!p.id) return;
    if (!window.confirm(`Delete fee entry ${p.receiptNo} (${p.category} — ${formatCurrency(p.amount)})?`)) {
      return;
    }
    await onDeletePayment(p.id);
  };

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-hidden bg-black/55 p-0 backdrop-blur-xs sm:p-5">
      <div className="print-page-sheet flex h-dvh w-full max-w-5xl flex-col overflow-hidden rounded-none border-0 bg-white shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:rounded-2xl sm:border-2 sm:border-evergreen-800">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-evergreen-800/30 bg-evergreen-900 px-3.5 py-3 text-white sm:gap-4 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
            {student.photoDataUrl ? (
              <img
                src={student.photoDataUrl}
                alt={student.studentName}
                className="h-12 w-10 shrink-0 rounded border-2 border-gold-500 bg-white object-cover sm:h-14 sm:w-12"
              />
            ) : (
              <div className="flex h-12 w-10 shrink-0 items-center justify-center rounded border-2 border-gold-500/70 bg-evergreen-800 text-gold-200 sm:h-14 sm:w-12">
                <UserCircle2 className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 shrink-0 text-gold-200 sm:h-4 sm:w-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-gold-200 sm:text-[11px]">
                  Student Fee Account
                </span>
              </div>
              <h2 className="truncate text-base font-extrabold tracking-wide sm:text-lg">
                {student.studentName}
              </h2>
              <p className="text-[11px] leading-snug text-evergreen-100 sm:text-xs">
                {student.classToBeAdmitted} (Sec {student.section || 'A'})
                {student.rollNo ? ` • Roll ${student.rollNo}` : ''} • Adm.:{' '}
                <strong>{student.officeUse?.admNo || student.admNo || '—'}</strong> • Form:{' '}
                <strong>{student.formNo}</strong> • {student.session}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close student account"
            className="no-print shrink-0 rounded-lg p-1.5 text-evergreen-100 hover:bg-evergreen-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3.5 sm:space-y-5 sm:p-5">
          {!printReceipt && (
            <div className="print-only border-b-2 border-evergreen-900 pb-2 text-center">
              <div className="text-base font-extrabold text-evergreen-950">{SCHOOL_INFO.name}</div>
              <div className="text-[11px] text-stone-600">
                {SCHOOL_INFO.addressLine1} {SCHOOL_INFO.addressLine2}
              </div>
              <div className="mt-1 text-xs font-extrabold uppercase tracking-wider text-evergreen-800">
                Student Fee Account Statement
              </div>
            </div>
          )}

          {!canCreate ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-center text-sm text-amber-950">
              <div className="font-extrabold">Accounts Access Required</div>
              <p className="mt-1 text-xs">
                Only <strong>Admin / Principal</strong> and <strong>Accountant</strong> accounts can
                access student fee records and receipts.
              </p>
            </div>
          ) : (
            <>
              {/* Financial Summary Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-stone-500">Est. Annual Fee</div>
                  <div className="mt-0.5 text-base font-extrabold text-stone-900">
                    {formatCurrency(summary.annualExpected)}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-emerald-700">Total Paid (Net)</div>
                  <div className="mt-0.5 text-base font-extrabold text-emerald-900">
                    {formatCurrency(summary.netPaid)}
                  </div>
                </div>
                <div className="rounded-xl border border-sky-200 bg-sky-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-sky-700">Concession</div>
                  <div className="mt-0.5 text-base font-extrabold text-sky-900">
                    {formatCurrency(summary.totalDiscount)}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-amber-700">Est. Balance</div>
                  <div className="mt-0.5 text-base font-extrabold text-amber-900">
                    {formatCurrency(summary.balance)}
                  </div>
                </div>
                <div className="col-span-2 rounded-xl border border-stone-200 bg-white p-3 sm:col-span-1">
                  <div className="text-[10px] font-bold uppercase text-stone-500">Form Fee / Receipts</div>
                  <div className="mt-0.5 flex items-center justify-between text-xs font-bold">
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        student.formFeePaid
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {student.formFeePaid ? 'Paid' : 'Unpaid'}
                    </span>
                    <span className="text-base font-extrabold text-evergreen-900">
                      {studentPayments.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Monthly Tuition Tracker (Jan – Dec) with Book Receipt No. on every card */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 lg:col-span-2">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
                      Monthly Tuition Tracker (Jan – Dec • {student.session})
                    </h3>
                    <span className="text-[11px] font-semibold text-stone-500">
                      {Object.keys(summary.tuitionByMonth).length}/12 months paid
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {TUITION_MONTHS.map((m) => {
                      const payment = summary.tuitionByMonth[m];
                      const paid = Boolean(payment);
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => (payment ? setPrintReceipt(payment) : openAddForm('Tuition Fee', m))}
                          className={`flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition ${
                            paid
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-950 hover:bg-emerald-100'
                              : 'border-stone-300 bg-white text-stone-600 hover:border-evergreen-700 hover:bg-evergreen-50'
                          }`}
                          title={
                            paid
                              ? `${m} Paid — Book Rcpt: ${payment.bookReceiptNo || '—'} (Click to view receipt)`
                              : `Click to record ${m} tuition`
                          }
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="text-[11px] font-extrabold">{m.slice(0, 3)}</span>
                            {paid ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            ) : (
                              <span className="text-[9px] font-semibold uppercase text-stone-400">
                                Due
                              </span>
                            )}
                          </div>
                          <div
                            className={`mt-1 w-full truncate font-mono text-[10px] ${
                              paid ? 'font-bold text-emerald-800' : 'text-stone-400'
                            }`}
                          >
                            Book: {payment?.bookReceiptNo || '—'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-3.5 text-xs">
                  <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
                    {student.classToBeAdmitted} Fee Schedule
                  </h3>
                  <dl className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <dt className="text-stone-500">Admission Fee</dt>
                      <dd className="font-bold">{formatCurrency(feeStructure.admissionFee)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-stone-500">Monthly Tuition</dt>
                      <dd className="font-bold">{formatCurrency(feeStructure.monthlyTuition)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-stone-500">Exam Fee</dt>
                      <dd className="font-bold">{formatCurrency(feeStructure.examFee)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-stone-500">Annual Charges</dt>
                      <dd className="font-bold">{formatCurrency(feeStructure.annualCharges)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-stone-500">Transport (Optional)</dt>
                      <dd className="font-bold">{formatCurrency(feeStructure.transportFee)}/mo</dd>
                    </div>
                    {(feeStructure.customItems || []).length > 0 && (
                      <div className="mt-1.5 space-y-1 border-t border-stone-100 pt-1.5">
                        {(feeStructure.customItems || []).map((item, idx) => (
                          <div key={`${item.name}-${idx}`} className="flex justify-between">
                            <dt className="text-stone-500">{item.name}</dt>
                            <dd className="font-bold">
                              {formatCurrency(item.amount)}
                              {item.frequency === 'Monthly' ? '/mo' : ''}
                            </dd>
                          </div>
                        ))}
                      </div>
                    )}
                  </dl>
                </div>
              </div>

              {/* Toolbar for Fee Entries + Card/Table Toggle */}
              <div className="no-print flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-200 pt-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-evergreen-950">
                    Fee &amp; Receipt Entries ({studentPayments.length})
                  </h3>
                  <div className="inline-flex rounded-lg border border-stone-300 bg-stone-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition ${
                        viewMode === 'cards'
                          ? 'bg-white text-evergreen-900 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" /> Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition ${
                        viewMode === 'table'
                          ? 'bg-white text-evergreen-900 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <List className="h-3.5 w-3.5" /> Table
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={studentPayments.length === 0}
                    onClick={() => exportFeesCsv(studentPayments)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPrintReceipt(null);
                      window.setTimeout(() => window.print(), 100);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-evergreen-50 px-3 py-1.5 text-xs font-bold text-evergreen-900 hover:bg-evergreen-100"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print Statement
                  </button>
                  <button
                    type="button"
                    onClick={() => openAddForm()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-3.5 py-1.5 text-xs font-bold text-white shadow hover:bg-evergreen-900"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Fee Entry
                  </button>
                </div>
              </div>

              {/* Add / Edit Fee Entry Form */}
              {showForm && (
                <form
                  onSubmit={handleSubmit}
                  className="no-print rounded-xl border-2 border-gold-500/60 bg-gold-50/40 p-4 shadow-sm"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-950">
                      <IndianRupee className="h-4 w-4 text-evergreen-800" />
                      {editingPayment
                        ? `Edit Fee Entry — ${editingPayment.receiptNo}`
                        : `Record New Fee Entry — ${nextReceiptNo}`}
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setEditingPayment(null);
                      }}
                      className="text-stone-500 hover:text-stone-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-4">
                    <div>
                      <label className="font-bold text-stone-700">Receipt No.</label>
                      <input
                        required
                        value={receiptNo}
                        onChange={(e) => setReceiptNo(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-stone-700">Book Receipt No.</label>
                      <input
                        type="text"
                        value={bookReceiptNo}
                        onChange={(e) => setBookReceiptNo(e.target.value)}
                        placeholder="e.g. BK-1042"
                        maxLength={40}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono font-bold text-evergreen-900"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-stone-700">Fee Category</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as FeeCategory)}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                      >
                        {FEE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold text-stone-700">Month / Period</label>
                      <select
                        value={monthLabel}
                        onChange={(e) => setMonthLabel(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                      >
                        {MONTHS_LIST.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold text-stone-700">Payment Date</label>
                      <input
                        type="date"
                        required
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-stone-700">Gross Amount (₹)</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-bold text-evergreen-900"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-stone-700">Discount (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-stone-700">Payment Mode</label>
                      <select
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cheque">Cheque</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="font-bold text-stone-700">Remarks</label>
                      <input
                        type="text"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Transaction ref, note, concession reason..."
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <div className="rounded-lg bg-white px-3 py-1.5 text-right ring-1 ring-evergreen-700/20">
                        <span className="text-[10px] text-stone-500">Net Paid: </span>
                        <strong className="text-sm text-evergreen-900">
                          {formatCurrency(Math.max(0, (Number(amount) || 0) - (Number(discount) || 0)))}
                        </strong>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setEditingPayment(null);
                      }}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-1.5 text-xs font-bold text-white hover:bg-evergreen-900 disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving
                        ? 'Saving...'
                        : editingPayment
                          ? 'Update Fee Entry'
                          : 'Save & Generate Receipt'}
                    </button>
                  </div>
                </form>
              )}

              {/* Fee Records — Empty / Cards / Table */}
              {studentPayments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-10 text-center text-xs text-stone-500">
                  No fee entries recorded for <strong>{student.studentName}</strong> yet. Click{' '}
                  <strong>Add Fee Entry</strong> (or any month card above) to record the first
                  payment.
                </div>
              ) : (
                <>
                  {viewMode === 'cards' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {studentPayments.map((p) => {
                        const net = Math.max(0, (p.amount || 0) - (p.discount || 0));
                        return (
                          <div
                            key={p.id || p.receiptNo}
                            className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-xs transition hover:border-evergreen-700/60 hover:shadow-md"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <span className="rounded bg-evergreen-50 px-2 py-0.5 font-mono text-[11px] font-bold text-evergreen-900 ring-1 ring-evergreen-700/20">
                                  {p.receiptNo}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold text-evergreen-950">
                                  <CreditCard className="h-3 w-3" /> {p.paymentMode}
                                </span>
                              </div>
                              <div className="mt-1.5 font-mono text-[11px] font-bold text-stone-700">
                                Book Rcpt No.:{' '}
                                <span className="text-evergreen-900">
                                  {p.bookReceiptNo || '—'}
                                </span>
                              </div>
                              <div className="mt-2 text-sm font-extrabold text-stone-900">
                                {p.category}
                              </div>
                              <div className="text-[11px] font-medium text-stone-500">
                                {p.monthLabel} • {formatDateDisplay(p.paymentDate)}
                              </div>

                              <div className="mt-3 flex items-baseline justify-between rounded-lg bg-emerald-50 px-3 py-2">
                                <span className="text-[11px] font-semibold text-emerald-800">
                                  Net Paid
                                </span>
                                <span className="text-base font-extrabold text-emerald-900">
                                  {formatCurrency(net)}
                                </span>
                              </div>

                              <div className="mt-2 flex justify-between text-[11px] text-stone-500">
                                <span>Gross: {formatCurrency(p.amount)}</span>
                                <span>Discount: {formatCurrency(p.discount || 0)}</span>
                              </div>
                              {p.remarks && (
                                <p className="mt-1.5 rounded bg-stone-50 px-2 py-1 text-[11px] italic text-stone-600">
                                  {p.remarks}
                                </p>
                              )}
                            </div>

                            <div className="no-print mt-3 flex items-center justify-between gap-1.5 border-t border-stone-100 pt-2.5">
                              <button
                                type="button"
                                onClick={() => setPrintReceipt(p)}
                                className="inline-flex items-center gap-1 rounded-md border border-evergreen-700/40 bg-evergreen-50 px-2.5 py-1 text-[11px] font-bold text-evergreen-900 hover:bg-evergreen-100"
                              >
                                <Printer className="h-3 w-3" /> Receipt
                              </button>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={!canEditDelete}
                                  onClick={() => openEditForm(p)}
                                  title={canEditDelete ? 'Edit fee entry' : 'Admin only'}
                                  className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:bg-gold-50 hover:text-evergreen-950 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Edit3 className="h-3 w-3" /> Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={!canEditDelete}
                                  onClick={() => handleDelete(p)}
                                  title={canEditDelete ? 'Delete fee entry' : 'Admin only'}
                                  className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Trash2 className="h-3 w-3" /> Delete
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {viewMode === 'table' && (
                    <div className="overflow-hidden rounded-xl border border-stone-300 bg-white shadow-xs">
                      <div className="register-scroll overflow-x-auto">
                        <table className="w-full min-w-[860px] border-collapse text-left text-xs">
                          <thead>
                            <tr className="bg-evergreen-900 text-white">
                              <th className="px-3 py-2.5">Receipt No.</th>
                              <th className="px-3 py-2.5">Book Rcpt. No.</th>
                              <th className="px-3 py-2.5">Date</th>
                              <th className="px-3 py-2.5">Category &amp; Period</th>
                              <th className="px-3 py-2.5 text-right">Gross</th>
                              <th className="px-3 py-2.5 text-right">Discount</th>
                              <th className="px-3 py-2.5 text-right">Net Paid</th>
                              <th className="px-3 py-2.5">Mode</th>
                              <th className="px-3 py-2.5">Remarks</th>
                              <th className="no-print px-3 py-2.5 text-center">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-200">
                            {studentPayments.map((p) => {
                              const net = Math.max(0, (p.amount || 0) - (p.discount || 0));
                              return (
                                <tr key={p.id || p.receiptNo} className="hover:bg-evergreen-50/40">
                                  <td className="px-3 py-2 font-mono font-bold text-evergreen-900">
                                    {p.receiptNo}
                                  </td>
                                  <td className="px-3 py-2 font-mono font-semibold text-stone-700">
                                    {p.bookReceiptNo || '—'}
                                  </td>
                                  <td className="whitespace-nowrap px-3 py-2">
                                    {formatDateDisplay(p.paymentDate)}
                                  </td>
                                  <td className="px-3 py-2">
                                    <div className="font-bold text-stone-900">{p.category}</div>
                                    <div className="text-[10px] text-stone-500">{p.monthLabel}</div>
                                  </td>
                                  <td className="px-3 py-2 text-right">{formatCurrency(p.amount)}</td>
                                  <td className="px-3 py-2 text-right text-sky-700">
                                    {formatCurrency(p.discount || 0)}
                                  </td>
                                  <td className="px-3 py-2 text-right font-extrabold text-emerald-800">
                                    {formatCurrency(net)}
                                  </td>
                                  <td className="px-3 py-2">{p.paymentMode}</td>
                                  <td className="max-w-[160px] truncate px-3 py-2 text-[11px] text-stone-500">
                                    {p.remarks || '—'}
                                  </td>
                                  <td className="no-print px-2 py-2">
                                    <div className="flex items-center justify-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setPrintReceipt(p)}
                                        title="Print receipt"
                                        className="rounded p-1.5 text-evergreen-800 hover:bg-evergreen-100"
                                      >
                                        <Printer className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={!canEditDelete}
                                        onClick={() => openEditForm(p)}
                                        title={canEditDelete ? 'Edit fee entry' : 'Admin only'}
                                        className="rounded p-1.5 text-stone-600 hover:bg-gold-100 hover:text-evergreen-950 disabled:cursor-not-allowed disabled:opacity-40"
                                      >
                                        <Edit3 className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={!canEditDelete}
                                        onClick={() => handleDelete(p)}
                                        title={canEditDelete ? 'Delete fee entry' : 'Admin only'}
                                        className="rounded p-1.5 text-stone-400 hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {!canEditDelete && (
                    <p className="no-print text-[11px] text-stone-500">
                      Note: Edit and Delete on issued receipts are restricted to the Admin /
                      Principal account to preserve the fee audit trail.
                    </p>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="no-print flex shrink-0 items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-3.5 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3">
          <div className="min-w-0 truncate text-xs text-stone-600">
            Contact: <strong>{student.contactMobile1 || '—'}</strong>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-stone-300 bg-white px-4 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-100"
          >
            Close Account
          </button>
        </div>
      </div>

      {/* Single Receipt Print Modal */}
      {printReceipt && (
        <div className="fixed inset-0 z-[60] flex h-dvh items-center justify-center overflow-hidden bg-black/65 p-3 sm:p-4">
          <div className="print-page-sheet max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border-2 border-evergreen-800 bg-white p-4 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between border-b-2 border-evergreen-900 pb-3">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/school-crest.png"
                  alt="School Crest"
                  className="h-12 w-12 rounded-full border border-gold-500 p-0.5"
                />
                <div>
                  <h3 className="text-sm font-extrabold text-evergreen-950">{SCHOOL_INFO.name}</h3>
                  <p className="text-[11px] text-stone-600">
                    {SCHOOL_INFO.addressLine1} {SCHOOL_INFO.addressLine2}
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-evergreen-800">
                    Official Fee Receipt
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrintReceipt(null)}
                className="no-print rounded p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-stone-500">Receipt No.</dt>
                <dd className="font-mono font-bold text-evergreen-900">{printReceipt.receiptNo}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Book Receipt No.</dt>
                <dd className="font-mono font-bold text-stone-900">
                  {printReceipt.bookReceiptNo || '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Date</dt>
                <dd className="font-semibold">{formatDateDisplay(printReceipt.paymentDate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Student Name</dt>
                <dd className="font-extrabold">{printReceipt.studentName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Class / Section / Adm. No.</dt>
                <dd>
                  {printReceipt.className} ({printReceipt.section}) • {printReceipt.admNo || '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Fee Category / Period</dt>
                <dd className="font-semibold">
                  {printReceipt.category} ({printReceipt.monthLabel})
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Payment Mode</dt>
                <dd>{printReceipt.paymentMode}</dd>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2">
                <dt className="font-bold">Gross Amount</dt>
                <dd>{formatCurrency(printReceipt.amount)}</dd>
              </div>
              {printReceipt.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount / Concession</dt>
                  <dd>- {formatCurrency(printReceipt.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t-2 border-evergreen-900 pt-2 text-sm font-extrabold text-evergreen-950">
                <dt>Net Amount Paid</dt>
                <dd>{formatCurrency(Math.max(0, printReceipt.amount - (printReceipt.discount || 0)))}</dd>
              </div>
            </dl>
            {printReceipt.remarks && (
              <p className="mt-3 rounded bg-stone-50 p-2 text-[11px] text-stone-600">
                Remarks: {printReceipt.remarks}
              </p>
            )}
            <div className="mt-8 flex justify-between text-[11px] font-bold text-stone-700">
              <span>Accountant Signature</span>
              <span>Principal / Stamp</span>
            </div>
            <div className="no-print mt-5 flex justify-end gap-2 border-t border-stone-200 pt-3">
              <button
                type="button"
                onClick={() => setPrintReceipt(null)}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-1.5 text-xs font-bold text-white"
              >
                <Printer className="h-3.5 w-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
