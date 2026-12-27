import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  IdCard,
  LogIn,
  PlusCircle,
  Printer,
  Search,
  Sparkles,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import { AdmissionRecord } from '../types/admission';
import { ALL_CLASSES, SCHOOL_INFO } from '../lib/constants';
import {
  exportAdmissionsCsv,
  formatDateDisplay,
  getDocumentCompletion,
} from '../lib/utils';

interface RegisterViewProps {
  records: AdmissionRecord[];
  loading: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
  onNewForm: () => void;
  onView: (record: AdmissionRecord) => void;
  onEdit: (record: AdmissionRecord) => void;
  onOpenAccount: (record: AdmissionRecord) => void;
  onOpenIdCard: (record: AdmissionRecord) => void;
  onPrintForm: (record: AdmissionRecord) => void;
  onDelete: (id: string) => Promise<void>;
  onSeedSamples: () => Promise<void>;
}

export const RegisterView: React.FC<RegisterViewProps> = ({
  records,
  loading,
  isSignedIn,
  onSignIn,
  onNewForm,
  onView,
  onEdit,
  onOpenAccount,
  onOpenIdCard,
  onPrintForm,
  onDelete,
  onSeedSamples,
}) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [sessionFilter, setSessionFilter] = useState('ALL');
  const [seeding, setSeeding] = useState(false);

  const sessions = useMemo(() => {
    const s = new Set(records.map((r) => r.session).filter(Boolean));
    return Array.from(s).sort().reverse();
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (classFilter !== 'ALL' && r.classToBeAdmitted !== classFilter) return false;
      if (statusFilter !== 'ALL' && (r.officeUse?.status || 'Pending') !== statusFilter)
        return false;
      if (subjectFilter !== 'ALL' && r.optionalSubject !== subjectFilter) return false;
      if (sessionFilter !== 'ALL' && r.session !== sessionFilter) return false;
      if (!q) return true;
      const haystack = [
        r.studentName,
        r.fatherName,
        r.motherName,
        r.formNo,
        r.admNo,
        r.officeUse?.admNo,
        r.penNo,
        r.apaarId,
        r.aadhaarNo,
        r.contactMobile1,
        r.contactMobile2,
        r.permanentAddress,
        r.district,
        r.lastSchoolName,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [records, search, classFilter, statusFilter, subjectFilter, sessionFilter]);

  const stats = useMemo(() => {
    const granted = records.filter((r) => r.officeUse?.status === 'Granted').length;
    const rejected = records.filter((r) => r.officeUse?.status === 'Rejected').length;
    const pending = records.length - granted - rejected;
    const xi = records.filter((r) => r.classToBeAdmitted === 'Class XI').length;
    const xii = records.filter((r) => r.classToBeAdmitted === 'Class XII').length;
    return { total: records.length, granted, pending, rejected, xi, xii };
  }, [records]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSamples();
    } finally {
      setSeeding(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <img
            src="/assets/school-crest.png"
            alt="School Crest"
            className="mx-auto mb-4 h-16 w-16 rounded-full border-2 border-gold-500 bg-white p-1"
          />
          <h2 className="text-xl font-extrabold text-evergreen-900">
            Official Student Admission Register
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with your Google account to view, search, print, and export your school&apos;s
            admission register records.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-evergreen-800 px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-evergreen-900"
          >
            <LogIn className="h-4 w-4" />
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="print-landscape-register mx-auto max-w-7xl px-3 py-5 sm:px-6">
      {/* Landscape Print Header */}
      <div className="print-only mb-4 border-b-2 border-evergreen-900 pb-3 text-center">
        <h1 className="text-xl font-extrabold tracking-wide text-evergreen-950">
          {SCHOOL_INFO.name}
        </h1>
        <p className="text-xs font-medium text-stone-700">
          {SCHOOL_INFO.addressLine1} {SCHOOL_INFO.addressLine2} • Estd. {SCHOOL_INFO.estd}
        </p>
        <p className="mt-1 text-sm font-extrabold uppercase tracking-widest text-evergreen-800">
          Student Admission Register — Class XI &amp; XII
        </p>
        <p className="text-[11px] text-stone-600">
          Printed on {new Date().toLocaleDateString('en-IN')} • Total Records Shown:{' '}
          {filtered.length}
        </p>
      </div>

      {/* Header & Actions */}
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">
            Student Admission Register
          </h1>
          <p className="text-xs text-stone-600">
            Official ledger of all Class XI &amp; XII applicants and admitted students.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportAdmissionsCsv(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-800 shadow-xs hover:bg-stone-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-evergreen-50 px-3 py-2 text-xs font-bold text-evergreen-900 hover:bg-evergreen-100 disabled:opacity-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Register
          </button>
          <button
            type="button"
            onClick={onNewForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-evergreen-900"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            New Admission
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="no-print mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Forms', value: stats.total, color: 'text-evergreen-900 bg-white' },
          { label: 'Granted', value: stats.granted, color: 'text-emerald-800 bg-emerald-50' },
          { label: 'Pending', value: stats.pending, color: 'text-amber-800 bg-amber-50' },
          { label: 'Rejected', value: stats.rejected, color: 'text-red-800 bg-red-50' },
          { label: 'Class XI', value: stats.xi, color: 'text-evergreen-900 bg-evergreen-50' },
          { label: 'Class XII', value: stats.xii, color: 'text-evergreen-900 bg-gold-50' },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-xl border border-stone-200 px-4 py-3 shadow-xs ${card.color}`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wide opacity-75">
              {card.label}
            </div>
            <div className="mt-0.5 text-2xl font-extrabold">{card.value}</div>
          </div>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <div className="no-print mb-4 grid grid-cols-1 gap-2.5 rounded-xl border border-stone-200 bg-white p-3 shadow-xs sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, Form No., Adm. No., PEN, mobile..."
            className="w-full rounded-lg border border-stone-300 bg-stone-50 py-1.5 pl-9 pr-3 text-xs focus:border-evergreen-700 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Classes (Nursery – XII)</option>
          {ALL_CLASSES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Statuses</option>
          <option value="Granted">Granted</option>
          <option value="Pending">Pending</option>
          <option value="Rejected">Rejected</option>
        </select>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Optional Subjects</option>
          <option value="Mathematics">Mathematics</option>
          <option value="Human Ecology & Family Science">Human Ecology &amp; Family Science</option>
        </select>
        <select
          value={sessionFilter}
          onChange={(e) => setSessionFilter(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Sessions</option>
          {sessions.map((s) => (
            <option key={s} value={s}>
              Session {s}
            </option>
          ))}
        </select>
      </div>

      {/* Register Ledger Table */}
      <div className="overflow-hidden rounded-xl border border-stone-300 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm font-medium text-stone-500">
            Loading admission register...
          </div>
        ) : records.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="text-base font-extrabold text-evergreen-900">
              Your Admission Register is empty
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-stone-600">
              Submit your first Class XI or XII admission form, or load 5 sample student records to
              preview search, filtering, printing, and CSV export.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onNewForm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-900"
              >
                <PlusCircle className="h-4 w-4" />
                Fill First Admission Form
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeed}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500 bg-gold-50 px-4 py-2 text-xs font-bold text-evergreen-950 hover:bg-gold-100 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4 text-gold-600" />
                {seeding ? 'Loading...' : 'Load 5 Sample Records'}
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-stone-500">
            No records match your current search or filter criteria.
          </div>
        ) : (
          <div className="register-scroll overflow-x-auto">
            <table className="w-full min-w-[1150px] border-collapse text-left text-xs">
              <thead>
                <tr className="bg-evergreen-900 text-white">
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 text-center font-bold">
                    Sl.
                  </th>
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 font-bold">
                    Form No. / Adm. No.
                  </th>
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 font-bold">
                    Student Name
                  </th>
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 font-bold">
                    Father&apos;s / Mother&apos;s Name
                  </th>
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 font-bold">
                    DOB / Age / Gender
                  </th>
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 font-bold">
                    Mobile &amp; Address
                  </th>
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 font-bold">
                    Last School / Div / %
                  </th>
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 font-bold">
                    Class &amp; Subject
                  </th>
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 text-center font-bold">
                    Docs
                  </th>
                  <th className="border-r border-evergreen-800 px-2.5 py-2.5 font-bold">
                    Status / Adm. Date
                  </th>
                  <th className="no-print px-2.5 py-2.5 text-center font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {filtered.map((r, idx) => {
                  const docs = getDocumentCompletion(r);
                  const status = r.officeUse?.status || 'Pending';
                  return (
                    <tr
                      key={r.id || r.formNo}
                      className="transition hover:bg-evergreen-50/50"
                    >
                      <td className="border-r border-stone-200 px-2.5 py-2 text-center font-semibold text-stone-500">
                        {idx + 1}
                      </td>
                      <td className="border-r border-stone-200 px-2.5 py-2 whitespace-nowrap">
                        <div className="font-bold text-evergreen-900">{r.formNo}</div>
                        <div className="text-[11px] font-medium text-stone-500">
                          {r.officeUse?.admNo || r.admNo || 'Adm: —'}
                        </div>
                      </td>
                      <td className="border-r border-stone-200 px-2.5 py-2">
                        <button
                          type="button"
                          onClick={() => onView(r)}
                          className="text-left font-extrabold text-stone-900 hover:text-evergreen-800 hover:underline"
                        >
                          {r.studentName}
                        </button>
                        {(r.penNo || r.apaarId) && (
                          <div className="font-mono text-[10px] text-stone-500">
                            {r.penNo && <span>PEN: {r.penNo}</span>}
                            {r.penNo && r.apaarId && <span> • </span>}
                            {r.apaarId && <span>APAAR: {r.apaarId}</span>}
                          </div>
                        )}
                      </td>
                      <td className="border-r border-stone-200 px-2.5 py-2">
                        <div className="font-medium text-stone-800">F: {r.fatherName}</div>
                        <div className="text-[11px] text-stone-500">M: {r.motherName}</div>
                      </td>
                      <td className="border-r border-stone-200 px-2.5 py-2 whitespace-nowrap">
                        <div>{formatDateDisplay(r.dateOfBirth)}</div>
                        <div className="text-[11px] text-stone-500">
                          {r.age ? `${r.age} yrs` : '—'} • {r.gender || '—'}
                        </div>
                      </td>
                      <td className="border-r border-stone-200 px-2.5 py-2">
                        <div className="font-semibold text-stone-800">
                          {r.contactMobile1 || '—'}
                        </div>
                        <div className="max-w-[190px] truncate text-[11px] text-stone-500">
                          {[r.permanentAddress, r.district].filter(Boolean).join(', ') || '—'}
                        </div>
                      </td>
                      <td className="border-r border-stone-200 px-2.5 py-2">
                        <div className="max-w-[160px] truncate font-medium text-stone-800">
                          {r.lastSchoolName || '—'}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {r.lastDivision || '—'}
                          {r.lastPercentage ? ` (${r.lastPercentage}%)` : ''}
                        </div>
                      </td>
                      <td className="border-r border-stone-200 px-2.5 py-2 whitespace-nowrap">
                        <div className="font-bold text-evergreen-900">{r.classToBeAdmitted}</div>
                        <div className="text-[10px] text-stone-600">
                          {r.optionalSubject || 'No optional subject'}
                        </div>
                      </td>
                      <td className="border-r border-stone-200 px-2.5 py-2 text-center">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            docs.submitted >= docs.total - 1
                              ? 'bg-emerald-100 text-emerald-800'
                              : docs.submitted > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {docs.submitted}/{docs.total}
                        </span>
                      </td>
                      <td className="border-r border-stone-200 px-2.5 py-2 whitespace-nowrap">
                        {status === 'Granted' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" /> Granted
                          </span>
                        ) : status === 'Rejected' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                            <XCircle className="h-3 w-3" /> Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            <Clock className="h-3 w-3" /> Pending
                          </span>
                        )}
                        {r.officeUse?.dateOfAdm && (
                          <div className="mt-0.5 text-[10px] text-stone-500">
                            {formatDateDisplay(r.officeUse.dateOfAdm)}
                          </div>
                        )}
                      </td>
                      <td className="no-print px-2 py-2">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenAccount(r)}
                            title="Open student fees, receipts & account"
                            className="inline-flex items-center gap-1 rounded-md border border-evergreen-700/40 bg-evergreen-50 px-2 py-1 text-[11px] font-bold text-evergreen-900 transition hover:bg-evergreen-800 hover:text-white"
                          >
                            <Wallet className="h-3 w-3" />
                            <span>Account</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenIdCard(r)}
                            title="View & download Student ID Card"
                            className="inline-flex items-center gap-1 rounded-md border border-gold-500/60 bg-gold-50 px-2 py-1 text-[11px] font-bold text-evergreen-950 transition hover:bg-gold-500"
                          >
                            <IdCard className="h-3 w-3" />
                            <span>ID Card</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onView(r)}
                            title="View student profile"
                            className="rounded p-1.5 text-stone-600 hover:bg-evergreen-100 hover:text-evergreen-900"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(r)}
                            title="Edit admission form"
                            className="rounded p-1.5 text-stone-600 hover:bg-gold-100 hover:text-evergreen-950"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintForm(r)}
                            title="Print official form"
                            className="rounded p-1.5 text-stone-600 hover:bg-stone-200 hover:text-stone-900"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                r.id &&
                                window.confirm(`Delete admission record for ${r.studentName}?`)
                              ) {
                                onDelete(r.id);
                              }
                            }}
                            title="Delete record"
                            className="rounded p-1.5 text-stone-400 hover:bg-red-100 hover:text-red-700"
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
        )}
      </div>

      {/* Landscape Print Footer Signature Lines */}
      <div className="print-only mt-10 flex items-center justify-between px-8 text-xs font-bold text-stone-800">
        <div className="border-t border-stone-600 px-8 pt-1">Signature of Admission Incharge</div>
        <div className="border-t border-stone-600 px-8 pt-1">Signature of Principal</div>
      </div>
    </div>
  );
};
