import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Download,
  Edit3,
  IndianRupee,
  LayoutGrid,
  List,
  LogIn,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdmissionRecord,
  CustomFeeItem,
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
  isAdminRole,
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
  onUpdatePayment,
  onDeletePayment,
  onSaveStructure,
}) => {
  const [tab, setTab] = useState<'collect' | 'ledger' | 'structure'>('ledger');
  const [ledgerViewMode, setLedgerViewMode] = useState<'cards' | 'table'>('cards');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [bookReceiptNo, setBookReceiptNo] = useState('');
  const [category, setCategory] = useState<FeeCategory>('Tuition Fee');
  const [monthLabel, setMonthLabel] = useState('January');
  const [amount, setAmount] = useState('1500');
  const [discount, setDiscount] = useState('0');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const [receiptModal, setReceiptModal] = useState<FeePayment | null>(null);
  const [editingPayment, setEditingPayment] = useState<FeePayment | null>(null);
  const [structureClass, setStructureClass] = useState<SchoolClass>('Class XI');
  const [draftStructure, setDraftStructure] = useState<FeeStructure>(() =>
    getEffectiveFeeStructure('Class XI', structures)
  );
  const [newItemName, setNewItemName] = useState('');
  const [newItemAmount, setNewItemAmount] = useState('');
  const [newItemFreq, setNewItemFreq] = useState<CustomFeeItem['frequency']>('One-time');
  const [showNewStructureModal, setShowNewStructureModal] = useState(false);
  const [modalStructureClass, setModalStructureClass] = useState<SchoolClass>('Class I');
  const [modalDraft, setModalDraft] = useState<FeeStructure>(() =>
    getEffectiveFeeStructure('Class I', structures)
  );
  const [modalItemName, setModalItemName] = useState('');
  const [modalItemAmount, setModalItemAmount] = useState('');
  const [modalItemFreq, setModalItemFreq] = useState<CustomFeeItem['frequency']>('One-time');

  React.useEffect(() => {
    setDraftStructure(getEffectiveFeeStructure(structureClass, structures));
  }, [structureClass, structures]);

  const canAccess = isAdminRole(role) || role === 'Accountant';
  const isAdmin = isAdminRole(role);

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

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (classFilter !== 'ALL' && p.className !== classFilter) return false;
      if (modeFilter !== 'ALL' && p.paymentMode !== modeFilter) return false;
      if (!q) return true;
      return [
        p.receiptNo,
        p.bookReceiptNo || '',
        p.studentName,
        p.admNo,
        p.className,
        p.category,
        p.monthLabel,
        p.remarks,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [payments, search, categoryFilter, classFilter, modeFilter]);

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
      const gross = Math.max(0, Math.round(Number(amount) || 0));
      const disc = Math.min(gross, Math.max(0, Math.round(Number(discount) || 0)));
      const payload: Omit<FeePayment, 'id' | 'recordedBy' | 'recordedByName' | 'createdAt' | 'updatedAt'> = {
        receiptNo: nextReceiptNo,
        bookReceiptNo: bookReceiptNo.trim(),
        studentId: selectedStudent.id,
        studentName: selectedStudent.studentName,
        admNo: selectedStudent.officeUse?.admNo || selectedStudent.admNo || '',
        className: selectedStudent.classToBeAdmitted,
        section: selectedStudent.section || 'A',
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
      setReceiptModal({
        ...payload,
        recordedBy: '',
        recordedByName: 'School Accounts',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setBookReceiptNo('');
      setRemarks('');
      setDiscount('0');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment?.id) return;
    setSaving(true);
    try {
      await onUpdatePayment(editingPayment.id, {
        receiptNo: editingPayment.receiptNo,
        bookReceiptNo: editingPayment.bookReceiptNo || '',
        studentName: editingPayment.studentName,
        admNo: editingPayment.admNo,
        className: editingPayment.className,
        section: editingPayment.section,
        session: editingPayment.session,
        category: editingPayment.category,
        monthLabel: editingPayment.monthLabel,
        amount: editingPayment.amount,
        discount: editingPayment.discount || 0,
        paymentMode: editingPayment.paymentMode,
        paymentDate: editingPayment.paymentDate,
        remarks: editingPayment.remarks || '',
        recordedByName: editingPayment.recordedByName,
      });
      setEditingPayment(null);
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
            Collect student fees with Book Receipt No., view Card or Table ledger, edit/delete
            entries, and print receipts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-white p-1">
          {([
            ['ledger', 'Fee Ledger (Cards & Table)'],
            ['collect', 'Collect Fee'],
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
              <label className="text-xs font-bold text-stone-700">Book Receipt No.</label>
              <input
                type="text"
                value={bookReceiptNo}
                onChange={(e) => setBookReceiptNo(e.target.value)}
                placeholder="e.g. BK-1042"
                maxLength={40}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs font-bold text-evergreen-900"
              />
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
              <label className="text-xs font-bold text-stone-700">Month / Period (Jan – Dec)</label>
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
                max={Number(amount) || 0}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-stone-700">Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Transaction ref, remission note, etc."
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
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
        <div className="no-print space-y-4">
          <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-stone-200 bg-white p-3 shadow-xs sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search receipt, Book No., student, Adm. No..."
                className="w-full rounded-lg border border-stone-300 bg-stone-50 py-1.5 pl-9 pr-3 text-xs focus:border-evergreen-700 focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Categories</option>
              {FEE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Classes</option>
              {ALL_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Modes</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
            </select>
            <div className="flex items-center justify-end gap-1.5">
              <div className="inline-flex rounded-lg border border-stone-300 bg-stone-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setLedgerViewMode('cards')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold ${
                    ledgerViewMode === 'cards' ? 'bg-white text-evergreen-900 shadow-xs' : 'text-stone-600'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerViewMode('table')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold ${
                    ledgerViewMode === 'table' ? 'bg-white text-evergreen-900 shadow-xs' : 'text-stone-600'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                disabled={filteredPayments.length === 0}
                onClick={() => exportFeesCsv(filteredPayments)}
                title="Export CSV"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-50 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
              {payments.length === 0
                ? 'No fee payments recorded yet. Open a student Account or switch to "Collect Fee".'
                : 'No fee records match your search or filters.'}
            </div>
          ) : ledgerViewMode === 'cards' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPayments.map((p) => {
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
                        <span className="text-evergreen-900">{p.bookReceiptNo || '—'}</span>
                      </div>
                      <h4 className="mt-2 truncate text-sm font-extrabold text-stone-900">
                        {p.studentName}
                      </h4>
                      <p className="text-[11px] text-stone-500">
                        {p.className} (Sec {p.section}) • Adm: {p.admNo || '—'}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between text-xs font-bold text-evergreen-900">
                        <span>{p.category} ({p.monthLabel})</span>
                        <span className="text-[11px] font-medium text-stone-500">
                          {formatDateDisplay(p.paymentDate)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-baseline justify-between rounded-lg bg-emerald-50 px-3 py-2">
                        <span className="text-[11px] font-semibold text-emerald-800">Net Paid</span>
                        <span className="text-base font-extrabold text-emerald-900">
                          {formatCurrency(net)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex justify-between text-[11px] text-stone-500">
                        <span>Gross: {formatCurrency(p.amount)}</span>
                        <span>Discount: {formatCurrency(p.discount || 0)}</span>
                      </div>
                      {p.remarks && (
                        <p className="mt-1.5 rounded bg-stone-50 px-2 py-1 text-[11px] italic text-stone-600">
                          {p.remarks}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-stone-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setReceiptModal(p)}
                        className="inline-flex items-center gap-1 rounded-md border border-evergreen-700/40 bg-evergreen-50 px-2.5 py-1 text-[11px] font-bold text-evergreen-900 hover:bg-evergreen-100"
                      >
                        <Printer className="h-3 w-3" /> Receipt
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() => setEditingPayment({ ...p })}
                          title={isAdmin ? 'Edit fee entry' : 'Admin only'}
                          className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:bg-gold-50 hover:text-evergreen-950 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() => {
                            if (p.id && window.confirm(`Delete receipt ${p.receiptNo}?`)) {
                              onDeletePayment(p.id);
                            }
                          }}
                          title={isAdmin ? 'Delete fee entry' : 'Admin only'}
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
          ) : (
            <div className="overflow-hidden rounded-xl border border-stone-300 bg-white shadow-sm">
              <div className="register-scroll overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="bg-evergreen-900 text-white">
                      <th className="px-3 py-2.5">Receipt</th>
                      <th className="px-3 py-2.5">Book Rcpt. No.</th>
                      <th className="px-3 py-2.5">Date</th>
                      <th className="px-3 py-2.5">Student / Class</th>
                      <th className="px-3 py-2.5">Category &amp; Period</th>
                      <th className="px-3 py-2.5 text-right">Gross</th>
                      <th className="px-3 py-2.5 text-right">Discount</th>
                      <th className="px-3 py-2.5 text-right">Net Paid</th>
                      <th className="px-3 py-2.5">Mode</th>
                      <th className="px-3 py-2.5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {filteredPayments.map((p) => (
                      <tr key={p.id || p.receiptNo} className="hover:bg-evergreen-50/40">
                        <td className="px-3 py-2 font-mono font-bold text-evergreen-900">
                          {p.receiptNo}
                        </td>
                        <td className="px-3 py-2 font-mono font-semibold text-stone-700">
                          {p.bookReceiptNo || '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">{formatDateDisplay(p.paymentDate)}</td>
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
                        <td className="px-3 py-2 text-right">{formatCurrency(p.amount)}</td>
                        <td className="px-3 py-2 text-right text-sky-700">{formatCurrency(p.discount || 0)}</td>
                        <td className="px-3 py-2 text-right font-extrabold text-emerald-800">
                          {formatCurrency(Math.max(0, (p.amount || 0) - (p.discount || 0)))}
                        </td>
                        <td className="px-3 py-2">{p.paymentMode}</td>
                        <td className="px-3 py-2">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => setReceiptModal(p)}
                              className="rounded p-1.5 text-evergreen-800 hover:bg-evergreen-100"
                              title="Print receipt"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!isAdmin}
                              onClick={() => setEditingPayment({ ...p })}
                              title={isAdmin ? 'Edit fee entry' : 'Admin only'}
                              className="rounded p-1.5 text-stone-600 hover:bg-gold-100 hover:text-evergreen-950 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!isAdmin}
                              onClick={() => {
                                if (p.id && window.confirm(`Delete receipt ${p.receiptNo}?`)) {
                                  onDeletePayment(p.id);
                                }
                              }}
                              title={isAdmin ? 'Delete fee entry' : 'Admin only'}
                              className="rounded p-1.5 text-stone-400 hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!isAdmin && payments.length > 0 && (
            <p className="text-[11px] text-stone-500">
              Note: Edit and Delete on issued receipts are restricted to the Admin / Principal
              account to preserve receipt audit integrity.
            </p>
          )}
        </div>
      )}

      {tab === 'structure' && (
        <div className="no-print space-y-5">
          <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-evergreen-950">Class-wise Fee Structure</h2>
                <p className="text-[11px] text-stone-500">
                  Manage standard tuition/admission fees and custom fee heads for every class (Nursery – Class XII).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={structureClass}
                  onChange={(e) => setStructureClass(e.target.value as SchoolClass)}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold text-evergreen-900"
                >
                  {ALL_CLASSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextClass =
                        ALL_CLASSES.find((c) => !structures.some((s) => s.className === c)) ||
                        structureClass;
                      setModalStructureClass(nextClass);
                      setModalDraft(getEffectiveFeeStructure(nextClass, structures));
                      setModalItemName('');
                      setModalItemAmount('');
                      setModalItemFreq('One-time');
                      setShowNewStructureModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-3.5 py-1.5 text-xs font-extrabold text-evergreen-950 shadow-xs hover:bg-gold-600"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add New Fee Structure
                  </button>
                )}
              </div>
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

            {/* Custom Fee Items for Selected Class */}
            <div className="mt-5 border-t border-stone-200 pt-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
                  Additional / Custom Fee Heads ({(draftStructure.customItems || []).length}/20)
                </h3>
              </div>

              {(draftStructure.customItems || []).length > 0 ? (
                <div className="mb-3 space-y-2">
                  {(draftStructure.customItems || []).map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-stone-900">{item.name}</span>
                        <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold text-evergreen-950">
                          {item.frequency}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-evergreen-900">
                          {formatCurrency(item.amount)}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraftStructure({
                                ...draftStructure,
                                customItems: (draftStructure.customItems || []).filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="rounded p-1 text-stone-400 hover:bg-red-100 hover:text-red-700"
                            title="Remove fee head"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mb-3 text-[11px] text-stone-400">
                  No custom fee heads added for {structureClass} yet (e.g. Lab Fee, Library Fee, Computer Fee, Uniform).
                </p>
              )}

              {isAdmin && (draftStructure.customItems || []).length < 20 && (
                <div className="grid grid-cols-1 gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50/60 p-3 sm:grid-cols-12">
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="Fee head name (e.g. Science Lab Fee)"
                    maxLength={80}
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-5"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newItemAmount}
                    onChange={(e) => setNewItemAmount(e.target.value)}
                    placeholder="Amount (₹)"
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold sm:col-span-3"
                  />
                  <select
                    value={newItemFreq}
                    onChange={(e) => setNewItemFreq(e.target.value as CustomFeeItem['frequency'])}
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
                  >
                    <option value="One-time">One-time</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Annual">Annual</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newItemName.trim();
                      if (!trimmed) return;
                      const amt = Math.max(0, Math.round(Number(newItemAmount) || 0));
                      setDraftStructure({
                        ...draftStructure,
                        customItems: [
                          ...(draftStructure.customItems || []),
                          { name: trimmed, amount: amt, frequency: newItemFreq },
                        ],
                      });
                      setNewItemName('');
                      setNewItemAmount('');
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-evergreen-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-evergreen-900 sm:col-span-2"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              )}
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
                      customItems: draftStructure.customItems || [],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-900"
                >
                  <Save className="h-3.5 w-3.5" /> Save Fee Structure
                </button>
              </div>
            )}
          </div>

          {/* All Classes Fee Structure Summary Table */}
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-5 py-3">
              <h3 className="text-sm font-extrabold text-evergreen-950">
                Saved &amp; Effective Class Fee Structures (All Classes)
              </h3>
              <span className="text-[11px] font-semibold text-stone-500">
                {structures.length} customized / {ALL_CLASSES.length} classes
              </span>
            </div>
            <div className="register-scroll overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-evergreen-900 text-white">
                    <th className="px-3 py-2">Class</th>
                    <th className="px-3 py-2 text-right">Admission</th>
                    <th className="px-3 py-2 text-right">Monthly Tuition</th>
                    <th className="px-3 py-2 text-right">Exam</th>
                    <th className="px-3 py-2 text-right">Annual</th>
                    <th className="px-3 py-2 text-right">Transport/mo</th>
                    <th className="px-3 py-2">Custom Heads</th>
                    <th className="px-3 py-2 text-right">Est. Annual</th>
                    <th className="px-3 py-2 text-center">Status</th>
                    <th className="px-3 py-2 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {ALL_CLASSES.map((cls) => {
                    const isCustom = structures.some((s) => s.className === cls);
                    const st = getEffectiveFeeStructure(cls, structures);
                    const customAnnual = (st.customItems || []).reduce(
                      (sum, item) => sum + (item.frequency === 'Monthly' ? item.amount * 12 : item.amount),
                      0
                    );
                    const estAnnual =
                      st.admissionFee + st.annualCharges + st.examFee + st.monthlyTuition * 12 + customAnnual;
                    return (
                      <tr
                        key={cls}
                        className={
                          cls === structureClass ? 'bg-evergreen-50/70' : 'hover:bg-stone-50'
                        }
                      >
                        <td className="px-3 py-2 font-bold text-evergreen-900">{cls}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(st.admissionFee)}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(st.monthlyTuition)}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(st.examFee)}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(st.annualCharges)}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(st.transportFee)}</td>
                        <td className="px-3 py-2 text-[11px] text-stone-600">
                          {(st.customItems || []).length > 0
                            ? (st.customItems || [])
                                .map((i) => `${i.name} (${formatCurrency(i.amount)})`)
                                .join(', ')
                            : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-extrabold text-evergreen-950">
                          {formatCurrency(estAnnual)}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isCustom
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {isCustom ? 'Saved' : 'Default'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setStructureClass(cls);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2 py-1 text-[11px] font-bold text-stone-700 hover:bg-gold-50 hover:text-evergreen-950"
                          >
                            <Edit3 className="h-3 w-3" /> {isAdmin ? 'Edit' : 'View'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add New Fee Structure Modal */}
      {showNewStructureModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-hidden bg-black/55 p-3 sm:p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                await onSaveStructure({
                  className: modalStructureClass,
                  admissionFee: modalDraft.admissionFee,
                  monthlyTuition: modalDraft.monthlyTuition,
                  examFee: modalDraft.examFee,
                  annualCharges: modalDraft.annualCharges,
                  transportFee: modalDraft.transportFee,
                  customItems: modalDraft.customItems || [],
                });
                setStructureClass(modalStructureClass);
                setShowNewStructureModal(false);
              } finally {
                setSaving(false);
              }
            }}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border-2 border-evergreen-800 bg-white shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-stone-200 bg-evergreen-900 px-4 py-3 text-white">
              <h3 className="text-sm font-extrabold">Add New Fee Structure</h3>
              <button
                type="button"
                onClick={() => setShowNewStructureModal(false)}
                className="rounded p-1 text-evergreen-100 hover:bg-evergreen-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 text-xs sm:p-5">
              <div>
                <label className="font-bold text-stone-700">Select Class</label>
                <select
                  value={modalStructureClass}
                  onChange={(e) => {
                    const cls = e.target.value as SchoolClass;
                    setModalStructureClass(cls);
                    setModalDraft(getEffectiveFeeStructure(cls, structures));
                  }}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs font-bold text-evergreen-900"
                >
                  {ALL_CLASSES.map((c) => (
                    <option key={c} value={c}>
                      {c} {structures.some((s) => s.className === c) ? '(already saved — update)' : '(new)'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {([
                  ['admissionFee', 'Admission Fee (₹)'],
                  ['monthlyTuition', 'Monthly Tuition (₹)'],
                  ['examFee', 'Exam Fee (₹)'],
                  ['annualCharges', 'Annual Charges (₹)'],
                  ['transportFee', 'Monthly Transport (₹)'],
                ] as const).map(([field, label]) => (
                  <div key={field}>
                    <label className="font-bold text-stone-700">{label}</label>
                    <input
                      type="number"
                      min={0}
                      value={modalDraft[field]}
                      onChange={(e) =>
                        setModalDraft({ ...modalDraft, [field]: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 font-bold"
                    />
                  </div>
                ))}
              </div>

              <div className="border-t border-stone-200 pt-3">
                <div className="mb-2 font-extrabold uppercase tracking-wider text-evergreen-900">
                  Custom Fee Items ({(modalDraft.customItems || []).length}/20)
                </div>
                {(modalDraft.customItems || []).map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="mb-1.5 flex items-center justify-between rounded border border-stone-200 bg-stone-50 px-2.5 py-1.5"
                  >
                    <span>
                      <strong>{item.name}</strong> ({item.frequency}) —{' '}
                      <strong className="text-evergreen-900">{formatCurrency(item.amount)}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setModalDraft({
                          ...modalDraft,
                          customItems: (modalDraft.customItems || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded p-1 text-stone-400 hover:bg-red-100 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <input
                    type="text"
                    value={modalItemName}
                    onChange={(e) => setModalItemName(e.target.value)}
                    placeholder="Item name (e.g. Computer Fee)"
                    maxLength={80}
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 sm:col-span-5"
                  />
                  <input
                    type="number"
                    min={0}
                    value={modalItemAmount}
                    onChange={(e) => setModalItemAmount(e.target.value)}
                    placeholder="Amount (₹)"
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 font-bold sm:col-span-3"
                  />
                  <select
                    value={modalItemFreq}
                    onChange={(e) => setModalItemFreq(e.target.value as CustomFeeItem['frequency'])}
                    className="rounded-lg border border-stone-300 px-2 py-1.5 sm:col-span-2"
                  >
                    <option value="One-time">One-time</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Annual">Annual</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = modalItemName.trim();
                      if (!trimmed || (modalDraft.customItems || []).length >= 20) return;
                      setModalDraft({
                        ...modalDraft,
                        customItems: [
                          ...(modalDraft.customItems || []),
                          {
                            name: trimmed,
                            amount: Math.max(0, Math.round(Number(modalItemAmount) || 0)),
                            frequency: modalItemFreq,
                          },
                        ],
                      });
                      setModalItemName('');
                      setModalItemAmount('');
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-evergreen-800 px-2.5 py-1.5 font-bold text-white sm:col-span-2"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setShowNewStructureModal(false)}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-1.5 text-xs font-bold text-white"
              >
                <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Fee Structure'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Fee Payment Modal */}
      {editingPayment && isAdmin && (
        <div className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-hidden bg-black/55 p-3 sm:p-4">
          <form
            onSubmit={handleSaveEdit}
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border-2 border-evergreen-800 bg-white p-4 shadow-2xl sm:p-5"
          >
            <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-2">
              <h3 className="text-sm font-extrabold text-evergreen-950">
                Edit Fee Entry — {editingPayment.receiptNo}
              </h3>
              <button type="button" onClick={() => setEditingPayment(null)}>
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="font-bold">Receipt No.</label>
                <input
                  required
                  value={editingPayment.receiptNo}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, receiptNo: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="font-bold">Book Receipt No.</label>
                <input
                  type="text"
                  value={editingPayment.bookReceiptNo || ''}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, bookReceiptNo: e.target.value })
                  }
                  placeholder="e.g. BK-1042"
                  maxLength={40}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 font-mono font-bold text-evergreen-900"
                />
              </div>
              <div>
                <label className="font-bold">Payment Date</label>
                <input
                  type="date"
                  required
                  value={editingPayment.paymentDate}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, paymentDate: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold">Category</label>
                <select
                  value={editingPayment.category}
                  onChange={(e) =>
                    setEditingPayment({
                      ...editingPayment,
                      category: e.target.value as FeeCategory,
                    })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                >
                  {FEE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold">Month / Period (Jan – Dec)</label>
                <select
                  value={editingPayment.monthLabel}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, monthLabel: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                >
                  {MONTHS_LIST.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold">Payment Mode</label>
                <select
                  value={editingPayment.paymentMode}
                  onChange={(e) =>
                    setEditingPayment({
                      ...editingPayment,
                      paymentMode: e.target.value as PaymentMode,
                    })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="font-bold">Gross Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editingPayment.amount}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, amount: Number(e.target.value) || 0 })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 font-bold"
                />
              </div>
              <div>
                <label className="font-bold">Discount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={editingPayment.discount}
                  onChange={(e) =>
                    setEditingPayment({
                      ...editingPayment,
                      discount: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold">Remarks</label>
                <input
                  type="text"
                  value={editingPayment.remarks}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, remarks: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPayment(null)}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-1.5 text-xs font-bold text-white"
              >
                <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Update Fee Entry'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Official Fee Receipt Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-hidden bg-black/60 p-3 sm:p-4">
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
                <dt className="text-stone-500">Book Receipt No.</dt>
                <dd className="font-mono font-bold text-stone-900">
                  {receiptModal.bookReceiptNo || '—'}
                </dd>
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
