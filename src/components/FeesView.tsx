import React, { useMemo, useState } from 'react';
import {
  Download,
  IndianRupee,
  LogIn,
  Plus,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdmissionRecord,
  FeeCategory,
  FeePayment,
  FeeStructure,
  PaymentMode,
  SchoolClass,
  SchoolSettings,
  UserRole,
} from '../types/admission';
import {
  ALL_CLASSES,
  FEE_CATEGORIES,
  MONTHS_LIST,
  SCHOOL_INFO,
} from '../lib/constants';
import { exportFeesCsv, formatCurrency, formatDateDisplay } from '../lib/utils';
import { getEffectiveFeeStructure } from '../lib/smsService';

interface FeesViewProps {
  isSignedIn: boolean;
  role: UserRole;
  settings: SchoolSettings;
  students: AdmissionRecord[];
  payments: FeePayment[];
  structures: FeeStructure[];
  onSignIn: () => void;
  onRecordPayment: (
    payment: Omit<FeePayment, 'id' | 'recordedBy' | 'recordedByName' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeletePayment: (id: string) => Promise<void>;
  onSaveStructure: (structure: Omit<FeeStructure, 'id' | 'updatedBy' | 'updatedAt'>) => Promise<void>;
}

export const FeesView: React.FC<FeesViewProps> = ({
  isSignedIn,
  role,
  settings,
  students,
  payments,
  structures,
  onSignIn,
  onRecordPayment,
  onDeletePayment,
  onSaveStructure,
}) => {
  const [tab, setTab] = useState<'collect' | 'ledger' | 'structure'>('collect');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [category, setCategory] = useState<FeeCategory>('Tuition Fee');
  const [monthLabel, setMonthLabel] = useState('June');
  const [amount, setAmount] = useState('1500');
  const [discount, setDiscount] = useState('0');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [receiptModal, setReceiptModal] = useState<FeePayment | null>(null);
  const [structureClass, setStructureClass] = useState<SchoolClass>('Class XI');
  const [draftStructure, setDraftStructure] = useState<FeeStructure>(() =>
    getEffectiveFeeStructure('Class XI', structures)
  );

  React.useEffect(() => {
    setDraftStructure(getEffectiveFeeStructure(structureClass, structures));
  }, [structureClass, structures]);

  const canAccess = role === 'Admin' || role === 'Accountant';
  const isAdmin = role === 'Admin';

  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  React.useEffect(() => {
    if (!selectedStudent) return;
    const st = getEffectiveFeeStructure(selectedStudent.classToBeAdmitted, structures);
    if (category === 'Tuition Fee') setAmount(String(st.monthlyTuition));
    else if (category === 'Admission Fee') setAmount(String(st.admissionFee));
    else if (category === 'Exam Fee') setAmount(String(st.examFee));
    else if (category === 'Annual Charges') setAmount(String(st.annualCharges));
    else if (category === 'Transport Fee') setAmount(String(st.transportFee));
    else if (category === 'Form Fee') setAmount(String(settings.formFee || 100));
  }, [selectedStudent, category, structures, settings.formFee]);

  const nextReceiptNo = `${settings.receiptPrefix || 'RCP-26-'}${String(
    (settings.nextReceiptNumber || 1) + payments.length
  ).padStart(3, '0')}`;

  const totals = useMemo(() => {
    const collected = payments.reduce(
      (sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)),
      0
    );
    const today = new Date().toISOString().slice(0, 10);
    const todayCollected = payments
      .filter((p) => p.paymentDate === today)
      .reduce((sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)), 0);
    return { collected, todayCollected, count: payments.length };
  }, [payments]);

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !selectedStudent.id) return;
    setSaving(true);
    try {
      const payload: Omit<FeePayment, 'id' | 'recordedBy' | 'recordedByName' | 'createdAt' | 'updatedAt'> = {
        receiptNo: nextReceiptNo,
        studentId: selectedStudent.id,
        studentName: selectedStudent.studentName,
        admNo: selectedStudent.officeUse?.admNo || selectedStudent.admNo || '',
        className: selectedStudent.classToBeAdmitted,
        section: selectedStudent.section || 'A',
        session: settings.activeSession,
        category,
        monthLabel,
        amount: Number(amount) || 0,
        discount: Number(discount) || 0,
        paymentMode,
        paymentDate,
        remarks,
      };
      await onRecordPayment(payload);
      setReceiptModal({
        ...payload,
        recordedBy: '',
        recordedByName: 'School Accounts',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setRemarks('');
      setDiscount('0');
    } finally {
      setSaving(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <IndianRupee className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Fees &amp; Receipts</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with an Admin or Accountant Google account to manage fees and receipts.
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

  if (!canAccess) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-amber-950">
          <h2 className="text-lg font-extrabold">Accounts Access Required</h2>
          <p className="mt-2 text-xs">
            Only <strong>Admin / Principal</strong> and <strong>Accountant</strong> accounts can
            view or collect student fees.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">Fee Collection &amp; Receipts</h1>
          <p className="text-xs text-stone-600">
            Collect student fees, issue printable receipts, and manage class-wise fee schedules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-white p-1">
          {([
            ['collect', 'Collect Fee'],
            ['ledger', 'Fee Ledger'],
            ['structure', 'Fee Structure'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-bold ${
                tab === id ? 'bg-evergreen-800 text-white' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Total Collected</div>
          <div className="mt-1 text-2xl font-extrabold text-evergreen-900">
            {formatCurrency(totals.collected)}
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-emerald-50 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-emerald-700">Collected Today</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-900">
            {formatCurrency(totals.todayCollected)}
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Receipts Issued</div>
          <div className="mt-1 text-2xl font-extrabold text-evergreen-900">{totals.count}</div>
        </div>
      </div>

      {tab === 'collect' && (
        <form
          onSubmit={handleCollect}
          className="no-print rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="text-sm font-extrabold text-evergreen-950">Record New Fee Payment</h2>
            <span className="rounded-full bg-gold-100 px-3 py-1 font-mono text-xs font-bold text-evergreen-950">
              Receipt: {nextReceiptNo}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-stone-700">Select Student *</label>
              <select
                required
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="">-- Choose a student --</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentName} — {s.classToBeAdmitted} ({s.section || 'A'}) [{s.officeUse?.admNo || s.formNo}]
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-stone-700">Payment Date</label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-stone-700">Fee Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FeeCategory)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {FEE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-stone-700">Month / Period</label>
              <select
                value={monthLabel}
                onChange={(e) => setMonthLabel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {MONTHS_LIST.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-stone-700">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-stone-700">Amount (₹)</label>
              <input
                type="number"
                required
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-bold text-evergreen-900"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-stone-700">Concession / Discount (₹)</label>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-col justify-end">
              <div className="rounded-lg bg-evergreen-50 px-3 py-2 text-right">
                <span className="text-[11px] font-semibold text-stone-600">Net Payable: </span>
                <span className="text-base font-extrabold text-evergreen-900">
                  {formatCurrency(Math.max(0, (Number(amount) || 0) - (Number(discount) || 0)))}
                </span>
              </div>
            </div>

            <div className="sm:col-span-3">
              <label className="text-xs font-bold text-stone-700">Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Transaction ref, remission note, etc."
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving || !selectedStudentId}
              className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-5 py-2 text-xs font-bold text-white shadow hover:bg-evergreen-900 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Recording...' : 'Record Payment & Print Receipt'}
            </button>
          </div>
        </form>
      )}

      {tab === 'ledger' && (
        <div className="no-print space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={payments.length === 0}
              onClick={() => exportFeesCsv(payments)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" /> Export Fee Ledger CSV
            </button>
          </div>
          <div className="overflow-hidden rounded-xl border border-stone-300 bg-white shadow-sm">
            <div className="register-scroll overflow-x-auto">
              <table className="w-full min-w-[850px] border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-evergreen-900 text-white">
                    <th className="px-3 py-2.5">Receipt</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Student / Class</th>
                    <th className="px-3 py-2.5">Category &amp; Period</th>
                    <th className="px-3 py-2.5 text-right">Net Paid</th>
                    <th className="px-3 py-2.5">Mode</th>
                    <th className="px-3 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-evergreen-50/40">
                      <td className="px-3 py-2 font-mono font-bold text-evergreen-900">
                        {p.receiptNo}
                      </td>
                      <td className="px-3 py-2">{formatDateDisplay(p.paymentDate)}</td>
                      <td className="px-3 py-2">
                        <div className="font-bold text-stone-900">{p.studentName}</div>
                        <div className="text-[10px] text-stone-500">
                          {p.className} ({p.section}) • {p.admNo || '—'}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-semibold">{p.category}</div>
                        <div className="text-[10px] text-stone-500">{p.monthLabel}</div>
                      </td>
                      <td className="px-3 py-2 text-right font-extrabold text-emerald-800">
                        {formatCurrency(Math.max(0, (p.amount || 0) - (p.discount || 0)))}
                      </td>
                      <td className="px-3 py-2">{p.paymentMode}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setReceiptModal(p)}
                            className="rounded p-1.5 text-evergreen-800 hover:bg-evergreen-100"
                            title="Print receipt"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          {isAdmin && p.id && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete receipt ${p.receiptNo}?`)) {
                                  onDeletePayment(p.id!);
                                }
                              }}
                              className="rounded p-1.5 text-stone-400 hover:bg-red-100 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-stone-500">
                        No fee payments recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'structure' && (
        <div className="no-print rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-evergreen-950">Class-wise Fee Structure</h2>
            <select
              value={structureClass}
              onChange={(e) => setStructureClass(e.target.value as SchoolClass)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold text-evergreen-900"
            >
              {ALL_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {([
              ['admissionFee', 'Admission Fee (₹)'],
              ['monthlyTuition', 'Monthly Tuition (₹)'],
              ['examFee', 'Exam Fee (₹)'],
              ['annualCharges', 'Annual Charges (₹)'],
              ['transportFee', 'Monthly Transport (₹)'],
            ] as const).map(([field, label]) => (
              <div key={field}>
                <label className="text-xs font-bold text-stone-700">{label}</label>
                <input
                  type="number"
                  disabled={!isAdmin}
                  min={0}
                  value={draftStructure[field]}
                  onChange={(e) =>
                    setDraftStructure({
                      ...draftStructure,
                      [field]: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-bold disabled:bg-stone-100"
                />
              </div>
            ))}
          </div>
          {isAdmin && (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onSaveStructure({
                    className: structureClass,
                    admissionFee: draftStructure.admissionFee,
                    monthlyTuition: draftStructure.monthlyTuition,
                    examFee: draftStructure.examFee,
                    annualCharges: draftStructure.annualCharges,
                    transportFee: draftStructure.transportFee,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-900"
              >
                <Save className="h-3.5 w-3.5" /> Save Fee Structure
              </button>
            </div>
          )}
        </div>
      )}

      {/* Printable Official Fee Receipt Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="print-page-sheet w-full max-w-lg rounded-xl border-2 border-evergreen-800 bg-white p-6 shadow-2xl">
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
                onClick={() => setReceiptModal(null)}
                className="no-print rounded p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-stone-500">Receipt No.</dt>
                <dd className="font-mono font-bold text-evergreen-900">{receiptModal.receiptNo}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Date</dt>
                <dd className="font-semibold">{formatDateDisplay(receiptModal.paymentDate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Student Name</dt>
                <dd className="font-extrabold">{receiptModal.studentName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Class / Section / Adm. No.</dt>
                <dd>
                  {receiptModal.className} ({receiptModal.section}) • {receiptModal.admNo || '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Fee Category / Period</dt>
                <dd className="font-semibold">
                  {receiptModal.category} ({receiptModal.monthLabel})
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Payment Mode</dt>
                <dd>{receiptModal.paymentMode}</dd>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2">
                <dt className="font-bold">Gross Amount</dt>
                <dd>{formatCurrency(receiptModal.amount)}</dd>
              </div>
              {receiptModal.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount / Concession</dt>
                  <dd>- {formatCurrency(receiptModal.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t-2 border-evergreen-900 pt-2 text-sm font-extrabold text-evergreen-950">
                <dt>Net Amount Paid</dt>
                <dd>{formatCurrency(Math.max(0, receiptModal.amount - (receiptModal.discount || 0)))}</dd>
              </div>
            </dl>
            {receiptModal.remarks && (
              <p className="mt-3 rounded bg-stone-50 p-2 text-[11px] text-stone-600">
                Remarks: {receiptModal.remarks}
              </p>
            )}
            <div className="mt-8 flex justify-between text-[11px] font-bold text-stone-700">
              <span>Accountant Signature</span>
              <span>Principal / Stamp</span>
            </div>
            <div className="no-print mt-5 flex justify-end gap-2 border-t border-stone-200 pt-3">
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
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
