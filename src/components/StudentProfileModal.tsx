import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FileCheck,
  IdCard,
  Printer,
  Save,
  Trash2,
  UserCircle2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdmissionRecord,
  AdmissionStatus,
  DocumentChecklist,
  OfficeUseData,
} from '../types/admission';
import { formatDateDisplay, getDocumentChecklistForClass, getDocumentCompletion, maskAadhaar } from '../lib/utils';

interface StudentProfileModalProps {
  record: AdmissionRecord;
  onClose: () => void;
  onEdit: (record: AdmissionRecord) => void;
  onOpenAccount: (record: AdmissionRecord) => void;
  onOpenIdCard: (record: AdmissionRecord) => void;
  onPrint: (record: AdmissionRecord) => void;
  onDelete: (id: string) => Promise<void>;
  onSaveOfficeUse: (id: string, officeUse: OfficeUseData, admNo?: string) => Promise<void>;
  onSaveDocuments: (id: string, docs: DocumentChecklist) => Promise<void>;
}

export const StudentProfileModal: React.FC<StudentProfileModalProps> = ({
  record,
  onClose,
  onEdit,
  onOpenAccount,
  onOpenIdCard,
  onPrint,
  onDelete,
  onSaveOfficeUse,
  onSaveDocuments,
}) => {
  const [showAadhaar, setShowAadhaar] = useState(false);
  const [officeUse, setOfficeUse] = useState<OfficeUseData>({ ...record.officeUse });
  const [docs, setDocs] = useState<DocumentChecklist>({ ...record.documents });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const docItems = getDocumentChecklistForClass(record.classToBeAdmitted);
  const docProgress = getDocumentCompletion({ ...record, documents: docs });

  const handleToggleDoc = async (key: keyof DocumentChecklist) => {
    const next = { ...docs, [key]: !docs[key] };
    setDocs(next);
    if (record.id) {
      try {
        await onSaveDocuments(record.id, next);
      } catch {
        setDocs(docs);
      }
    }
  };

  const handleUpdateOffice = async (statusOverride?: AdmissionStatus) => {
    if (!record.id) return;
    setSaving(true);
    try {
      const next: OfficeUseData = {
        ...officeUse,
        status: statusOverride ?? officeUse.status,
        admittedInClass:
          (statusOverride ?? officeUse.status) === 'Granted'
            ? officeUse.admittedInClass || record.classToBeAdmitted
            : officeUse.admittedInClass,
        dateOfAdm:
          (statusOverride ?? officeUse.status) === 'Granted' && !officeUse.dateOfAdm
            ? new Date().toISOString().slice(0, 10)
            : officeUse.dateOfAdm,
      };
      setOfficeUse(next);
      await onSaveOfficeUse(record.id, next, next.admNo || record.admNo);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!record.id) return;
    if (!window.confirm(`Delete admission record for ${record.studentName}?`)) return;
    setDeleting(true);
    try {
      await onDelete(record.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  const statusBadge = () => {
    const st = officeUse.status;
    if (st === 'Granted') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" /> Granted
        </span>
      );
    }
    if (st === 'Rejected') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
          <XCircle className="h-3.5 w-3.5" /> Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
        <Clock className="h-3.5 w-3.5" /> Pending
      </span>
    );
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-hidden bg-black/50 p-0 backdrop-blur-xs sm:p-6">
      <div className="flex h-dvh w-full max-w-4xl flex-col overflow-hidden rounded-none border-0 bg-white shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:rounded-xl sm:border sm:border-stone-200">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-evergreen-800/20 bg-evergreen-900 px-3.5 py-3 text-white sm:gap-4 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            {record.photoDataUrl ? (
              <img
                src={record.photoDataUrl}
                alt={record.studentName}
                className="h-14 w-12 shrink-0 rounded border-2 border-gold-500 bg-white object-cover sm:h-16 sm:w-14"
              />
            ) : (
              <div className="flex h-14 w-12 shrink-0 items-center justify-center rounded border-2 border-gold-500/60 bg-evergreen-800 text-gold-200 sm:h-16 sm:w-14">
                <UserCircle2 className="h-8 w-8 sm:h-9 sm:w-9" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-base font-extrabold tracking-wide sm:text-lg">
                  {record.studentName}
                </h2>
                {statusBadge()}
              </div>
              <p className="mt-0.5 text-[11px] text-evergreen-100 sm:text-xs">
                Form No.: <strong className="text-gold-200">{record.formNo}</strong> • Adm. No.:{' '}
                <strong className="text-gold-200">
                  {officeUse.admNo || record.admNo || 'Not assigned'}
                </strong>{' '}
                • {record.classToBeAdmitted} ({record.session})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student profile"
            className="shrink-0 rounded-lg p-1.5 text-evergreen-100 transition hover:bg-evergreen-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Personal & Family */}
            <section className="rounded-lg border border-stone-200 bg-stone-50/70 p-4">
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-evergreen-800">
                Student &amp; Family Particulars
              </h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-stone-500">Father&apos;s Name</dt>
                  <dd className="text-right font-semibold">{record.fatherName || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-stone-500">Father&apos;s Profession</dt>
                  <dd className="text-right">{record.fatherProfession || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-stone-500">Mother&apos;s Name</dt>
                  <dd className="text-right font-semibold">{record.motherName || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-stone-500">Mother&apos;s Profession</dt>
                  <dd className="text-right">{record.motherProfession || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-stone-500">Date of Birth / Age</dt>
                  <dd className="text-right">
                    {formatDateDisplay(record.dateOfBirth)} ({record.age ?? '—'} yrs)
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-stone-500">Gender</dt>
                  <dd className="text-right">{record.gender || '—'}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-stone-500">Aadhaar No.</dt>
                  <dd className="flex items-center gap-1.5 font-mono text-xs font-semibold">
                    {showAadhaar ? record.aadhaarNo || '—' : maskAadhaar(record.aadhaarNo)}
                    {record.aadhaarNo && (
                      <button
                        type="button"
                        onClick={() => setShowAadhaar((v) => !v)}
                        className="text-evergreen-700 hover:text-evergreen-900"
                        title={showAadhaar ? 'Hide Aadhaar' : 'Reveal Aadhaar'}
                      >
                        {showAadhaar ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-stone-500">Mobile (i) / (ii)</dt>
                  <dd className="text-right font-medium">
                    {record.contactMobile1 || '—'}
                    {record.contactMobile2 ? ` / ${record.contactMobile2}` : ''}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Address & Previous Academic */}
            <section className="space-y-4">
              <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-4">
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-evergreen-800">
                  Permanent Address
                </h3>
                <p className="text-sm text-stone-800">{record.permanentAddress || '—'}</p>
                <p className="mt-1 text-xs text-stone-600">
                  P.O.: <strong>{record.postOffice || '—'}</strong> • PIN:{' '}
                  <strong>{record.pinCode || '—'}</strong> • P.S.:{' '}
                  <strong>{record.policeStation || '—'}</strong>
                </p>
                <p className="mt-0.5 text-xs text-stone-600">
                  District: <strong>{record.district || '—'}</strong> • State:{' '}
                  <strong>{record.state || '—'}</strong>
                </p>
              </div>

              <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-4">
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-evergreen-800">
                  Academic Background &amp; Preferences
                </h3>
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">Last School</dt>
                    <dd className="text-right font-medium">{record.lastSchoolName || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">Class / Roll No.</dt>
                    <dd className="text-right">
                      {record.lastClass || '—'} / {record.lastRollNo || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">Division / P.C. %</dt>
                    <dd className="text-right font-semibold">
                      {record.lastDivision || '—'} ({record.lastPercentage ? `${record.lastPercentage}%` : '—'})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">PEN No.</dt>
                    <dd className="font-mono text-xs font-semibold">{record.penNo || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">APAAR ID</dt>
                    <dd className="font-mono text-xs font-semibold">{record.apaarId || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">Optional Subject</dt>
                    <dd className="text-right font-semibold text-evergreen-800">
                      {record.optionalSubject || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">Hobbies</dt>
                    <dd className="text-right">
                      {[record.hobby1, record.hobby2].filter(Boolean).join(', ') || '—'}
                    </dd>
                  </div>
                </dl>
                {record.reasonForSchool && (
                  <p className="mt-2 rounded bg-white p-2 text-xs italic text-stone-600">
                    &ldquo;{record.reasonForSchool}&rdquo;
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Document Verification */}
          <section className="mt-5 rounded-lg border border-stone-200 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-evergreen-800">
                <FileCheck className="h-4 w-4" />
                {record.classToBeAdmitted} Documents Submitted
              </h3>
              <span className="rounded-full bg-evergreen-100 px-2.5 py-0.5 text-xs font-bold text-evergreen-900">
                {docProgress.submitted} / {docProgress.total} Checked
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {docItems.map((item) => (
                <label
                  key={item.key}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 text-xs transition ${
                    docs[item.key]
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(docs[item.key])}
                    onChange={() => handleToggleDoc(item.key)}
                    className="mt-0.5 h-4 w-4 accent-evergreen-700"
                  />
                  <span className="flex-1">
                    <strong>{item.slNo}.</strong> {item.label}
                  </span>
                  <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600">
                    {item.copies} copy
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Office Use Quick Update */}
          <section className="mt-5 rounded-lg border border-gold-500/40 bg-gold-50/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-evergreen-900">
                Office Use Only — Admission Decision
              </h3>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleUpdateOffice('Granted')}
                  className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Grant Admission
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleUpdateOffice('Rejected')}
                  className="inline-flex items-center gap-1 rounded bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[11px] font-semibold text-stone-600">Status</label>
                <select
                  value={officeUse.status}
                  onChange={(e) =>
                    setOfficeUse({ ...officeUse, status: e.target.value as AdmissionStatus })
                  }
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="Pending">Pending</option>
                  <option value="Granted">Granted</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-600">Admission No.</label>
                <input
                  type="text"
                  value={officeUse.admNo}
                  onChange={(e) => setOfficeUse({ ...officeUse, admNo: e.target.value })}
                  placeholder="ADM-26-101"
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-600">Receipt No.</label>
                <input
                  type="text"
                  value={officeUse.receiptNo}
                  onChange={(e) => setOfficeUse({ ...officeUse, receiptNo: e.target.value })}
                  placeholder="RCP-2026-001"
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-600">Admitted in Class</label>
                <input
                  type="text"
                  value={officeUse.admittedInClass}
                  onChange={(e) => setOfficeUse({ ...officeUse, admittedInClass: e.target.value })}
                  placeholder={record.classToBeAdmitted}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-600">Date of Adm.</label>
                <input
                  type="date"
                  value={officeUse.dateOfAdm}
                  onChange={(e) => setOfficeUse({ ...officeUse, dateOfAdm: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-600">
                  Reason for Rejection
                </label>
                <input
                  type="text"
                  value={officeUse.reasonForRejection}
                  onChange={(e) =>
                    setOfficeUse({ ...officeUse, reasonForRejection: e.target.value })
                  }
                  placeholder="If rejected..."
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleUpdateOffice()}
                className="inline-flex items-center gap-1.5 rounded-md bg-evergreen-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-evergreen-900 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Office Use Update'}
              </button>
            </div>
          </section>
        </div>

        {/* Footer actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-3.5 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3">
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting ? 'Deleting...' : 'Delete Record'}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenIdCard(record)}
              className="inline-flex items-center gap-1.5 rounded-md border border-gold-500/70 bg-gold-50 px-3 py-1.5 text-xs font-bold text-evergreen-950 hover:bg-gold-100"
            >
              <IdCard className="h-3.5 w-3.5" />
              ID Card
            </button>
            <button
              type="button"
              onClick={() => onOpenAccount(record)}
              className="inline-flex items-center gap-1.5 rounded-md border border-evergreen-700 bg-evergreen-50 px-3 py-1.5 text-xs font-bold text-evergreen-900 hover:bg-evergreen-100"
            >
              <Wallet className="h-3.5 w-3.5" />
              Account &amp; Fees
            </button>
            <button
              type="button"
              onClick={() => onPrint(record)}
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Official Form
            </button>
            <button
              type="button"
              onClick={() => onEdit(record)}
              className="inline-flex items-center gap-1.5 rounded-md bg-evergreen-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-evergreen-900"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Full Form
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
