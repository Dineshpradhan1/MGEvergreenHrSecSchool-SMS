import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Printer,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  AdmissionRecord,
  AdmissionStatus,
  DocumentChecklist,
  Gender,
  OptionalSubject,
  TargetClass,
} from '../types/admission';
import {
  ALL_CLASSES,
  CLASS_XI_DOCUMENTS,
  CLASS_XII_DOCUMENTS,
  GENERAL_SCHOOL_DOCUMENTS,
  isHigherSecondary,
  MANIPUR_DISTRICTS,
  SCHOOL_INFO,
  SECTIONS,
} from '../lib/constants';
import { SectionName } from '../types/admission';
import { calculateAgeFromDob, compressPassportPhoto, formatAadhaar } from '../lib/utils';

interface AdmissionFormViewProps {
  form: AdmissionRecord;
  onChange: (next: AdmissionRecord) => void;
  onSave: () => Promise<void>;
  onReset: () => void;
  saving: boolean;
  isEditing: boolean;
  isSignedIn: boolean;
  formFee: number;
}

export const AdmissionFormView: React.FC<AdmissionFormViewProps> = ({
  form,
  onChange,
  onSave,
  onReset,
  saving,
  isEditing,
  isSignedIn,
  formFee,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoError, setPhotoError] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');

  const updateField = <K extends keyof AdmissionRecord>(key: K, value: AdmissionRecord[K]) => {
    onChange({ ...form, [key]: value });
  };

  const updateOffice = <K extends keyof AdmissionRecord['officeUse']>(
    key: K,
    value: AdmissionRecord['officeUse'][K]
  ) => {
    onChange({
      ...form,
      officeUse: {
        ...form.officeUse,
        [key]: value,
      },
    });
  };

  const toggleDoc = (key: keyof DocumentChecklist) => {
    onChange({
      ...form,
      documents: {
        ...form.documents,
        [key]: !form.documents[key],
      },
    });
  };

  const handleDobChange = (dob: string) => {
    const computedAge = calculateAgeFromDob(dob);
    onChange({
      ...form,
      dateOfBirth: dob,
      age: computedAge,
    });
  };

  const handlePhotoUpload = async (file?: File | null) => {
    if (!file) return;
    setPhotoError('');
    try {
      const dataUrl = await compressPassportPhoto(file);
      updateField('photoDataUrl', dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');
    if (!form.formNo.trim()) {
      setValidationError('Please enter a Form No.');
      return;
    }
    if (!form.studentName.trim()) {
      setValidationError('Please enter the Name of Student.');
      return;
    }
    if (!form.fatherName.trim()) {
      setValidationError("Please enter the Father's Name.");
      return;
    }
    if (!form.motherName.trim()) {
      setValidationError("Please enter the Mother's Name.");
      return;
    }
    await onSave();
  };

  const handlePrint = () => {
    window.print();
  };

  const activeDocRows = Math.max(CLASS_XI_DOCUMENTS.length, CLASS_XII_DOCUMENTS.length);

  return (
    <div className="mx-auto max-w-[960px] px-2 py-4 sm:px-4 sm:py-6">
      {/* Top Action Toolbar (screen only) */}
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
        <div>
          <h1 className="text-sm font-extrabold text-evergreen-900 sm:text-base">
            {isEditing ? `Editing Admission Form — ${form.formNo}` : 'New Admission Form (Class XI & XII)'}
          </h1>
          <p className="text-xs text-stone-500">
            {isSignedIn
              ? 'Complete the fields below and save to the student register.'
              : 'Fill out the form freely — you will be asked to sign in with Google when saving.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isEditing ? 'Cancel Edit' : 'Reset'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-evergreen-50 px-3 py-1.5 text-xs font-semibold text-evergreen-900 transition hover:bg-evergreen-100"
          >
            <Printer className="h-3.5 w-3.5" />
            Print A4 Form
          </button>
          <button
            type="submit"
            form="admission-form"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-evergreen-900 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving
              ? 'Saving...'
              : isEditing
                ? 'Update Record'
                : isSignedIn
                  ? 'Save Admission Record'
                  : 'Sign in & Save'}
          </button>
        </div>
      </div>

      {validationError && (
        <div className="no-print mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800">
          {validationError}
        </div>
      )}

      {/* Official Printed Paper Sheet */}
      <form
        id="admission-form"
        onSubmit={handleSubmit}
        className="print-page-sheet overflow-hidden rounded-xl border-[3px] border-evergreen-800 bg-white shadow-xl"
      >
        {/* Official School Header Image */}
        <div className="relative bg-white">
          <img
            src="/assets/school-header.jpg"
            alt={`${SCHOOL_INFO.name} — ${SCHOOL_INFO.addressLine1} ${SCHOOL_INFO.addressLine2}`}
            className="block h-auto w-full object-cover"
          />
          {/* Subtle interactive Form Fee paid indicator in corner (screen only) */}
          <div className="no-print absolute right-3 bottom-2 rounded-full bg-evergreen-950/90 px-2.5 py-1 text-[11px] font-bold text-gold-200 shadow">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.formFeePaid}
                onChange={(e) => updateField('formFeePaid', e.target.checked)}
                className="h-3.5 w-3.5 accent-gold-500"
              />
              Rs. {formFee}/- Paid
            </label>
          </div>
        </div>

        {/* ADMISSION FORM Ribbon */}
        <div className="relative -mt-1 flex flex-col items-center border-t-4 border-evergreen-800 bg-gradient-to-b from-evergreen-900/5 to-transparent pb-3 pt-1">
          <div className="rounded-full border-2 border-white bg-evergreen-800 px-8 py-1 text-center text-base font-extrabold tracking-widest text-white shadow sm:text-xl">
            ADMISSION FORM
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="h-[2px] w-8 rounded bg-gold-500" />
            <span className="rounded-full bg-gold-100 px-3.5 py-0.5 text-xs font-extrabold tracking-wide text-evergreen-950 ring-1 ring-gold-500/40">
              {isHigherSecondary(form.classToBeAdmitted)
                ? 'For Class XI & XII'
                : `For ${form.classToBeAdmitted} (Nursery – Class XII)`}
            </span>
            <span className="h-[2px] w-8 rounded bg-gold-500" />
          </div>
        </div>

        {/* Form Body */}
        <div className="space-y-2.5 px-4 pb-5 pt-1 sm:px-7">
          {/* Top row: Form No + Session + Photo box */}
          <div className="flex flex-col-reverse gap-4 md:flex-row md:items-start">
            <div className="flex-1 space-y-2.5">
              <div className="flex flex-wrap items-end gap-4">
                <div className="flex min-w-[200px] flex-1 items-end gap-2">
                  <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                    Form No. :
                  </label>
                  <input
                    type="text"
                    required
                    value={form.formNo}
                    onChange={(e) => updateField('formNo', e.target.value)}
                    placeholder="MGE-26-001"
                    className="form-line-input font-bold tracking-wide text-evergreen-900"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                    Session :
                  </label>
                  <input
                    type="text"
                    value={form.session}
                    onChange={(e) => updateField('session', e.target.value)}
                    placeholder="2026-27"
                    className="form-line-input w-24 text-center font-semibold"
                  />
                </div>
              </div>

              <div className="flex items-end gap-2">
                <label className="w-44 shrink-0 text-xs font-bold text-stone-800 sm:w-52 sm:text-[13px]">
                  Name of Student (Block Letters) :
                </label>
                <input
                  type="text"
                  required
                  value={form.studentName}
                  onChange={(e) => updateField('studentName', e.target.value.toUpperCase())}
                  placeholder="ENTER FULL NAME IN BLOCK LETTERS"
                  className="form-line-input font-bold uppercase tracking-wide"
                />
              </div>

              <div className="flex items-end gap-2">
                <label className="w-44 shrink-0 text-xs font-bold text-stone-800 sm:w-52 sm:text-[13px]">
                  Name of Father (Block Letters) :
                </label>
                <input
                  type="text"
                  required
                  value={form.fatherName}
                  onChange={(e) => updateField('fatherName', e.target.value.toUpperCase())}
                  placeholder="FATHER'S FULL NAME"
                  className="form-line-input font-semibold uppercase"
                />
              </div>

              <div className="flex items-end gap-2">
                <label className="w-44 shrink-0 text-xs font-bold text-stone-800 sm:w-52 sm:text-[13px]">
                  Name of Mother (Block Letters) :
                </label>
                <input
                  type="text"
                  required
                  value={form.motherName}
                  onChange={(e) => updateField('motherName', e.target.value.toUpperCase())}
                  placeholder="MOTHER'S FULL NAME"
                  className="form-line-input font-semibold uppercase"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-end gap-2">
                  <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                    Profession: Father:
                  </label>
                  <input
                    type="text"
                    value={form.fatherProfession}
                    onChange={(e) => updateField('fatherProfession', e.target.value)}
                    className="form-line-input"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                    Mother:
                  </label>
                  <input
                    type="text"
                    value={form.motherProfession}
                    onChange={(e) => updateField('motherProfession', e.target.value)}
                    className="form-line-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="flex items-end gap-2 sm:col-span-5">
                  <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                    Date of Birth:
                  </label>
                  <input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => handleDobChange(e.target.value)}
                    className="form-line-input text-xs sm:text-sm"
                  />
                </div>
                <div className="flex items-end gap-2 sm:col-span-3">
                  <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                    Age:
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    step={1}
                    value={form.age ?? ''}
                    onChange={(e) =>
                      updateField('age', e.target.value ? Math.round(Number(e.target.value)) : null)
                    }
                    className="form-line-input text-center"
                  />
                </div>
                <div className="flex items-end gap-2 sm:col-span-4">
                  <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                    Gender:
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value as Gender)}
                    className="form-line-input"
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Passport Size Photograph Box */}
            <div className="flex shrink-0 flex-col items-center md:w-36">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="group relative flex h-44 w-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-stone-400 bg-stone-50 text-center transition hover:border-evergreen-700 hover:bg-evergreen-50/40"
              >
                {form.photoDataUrl ? (
                  <>
                    <img
                      src={form.photoDataUrl}
                      alt="Passport Photograph"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateField('photoDataUrl', '');
                      }}
                      className="no-print absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white opacity-0 shadow transition group-hover:opacity-100"
                      title="Remove photograph"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <div className="px-3 text-stone-500">
                    <Camera className="mx-auto mb-1.5 h-6 w-6 text-stone-400 group-hover:text-evergreen-700" />
                    <div className="text-[10px] font-bold uppercase leading-tight tracking-wide">
                      Recent
                      <br />
                      Passport Size
                      <br />
                      Photograph
                    </div>
                    <div className="no-print mt-1.5 text-[9px] text-evergreen-700">
                      Click to upload
                    </div>
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
              />
              {photoError && (
                <p className="no-print mt-1 max-w-[144px] text-center text-[10px] text-red-600">
                  {photoError}
                </p>
              )}
            </div>
          </div>

          {/* Aadhaar & Contact */}
          <div className="flex items-end gap-2">
            <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
              Aadhaar No. (Student):
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={form.aadhaarNo}
              onChange={(e) => updateField('aadhaarNo', formatAadhaar(e.target.value))}
              placeholder="XXXX XXXX XXXX"
              maxLength={14}
              className="form-line-input font-mono tracking-wider"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                Contact No. (Mobile): i)
              </label>
              <input
                type="tel"
                inputMode="tel"
                value={form.contactMobile1}
                onChange={(e) => updateField('contactMobile1', e.target.value.slice(0, 15))}
                placeholder="10-digit mobile number"
                className="form-line-input"
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                ii)
              </label>
              <input
                type="tel"
                inputMode="tel"
                value={form.contactMobile2}
                onChange={(e) => updateField('contactMobile2', e.target.value.slice(0, 15))}
                placeholder="Alternate mobile number"
                className="form-line-input"
              />
            </div>
          </div>

          {/* Permanent Address */}
          <div className="flex items-end gap-2">
            <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
              Full Permanent Address:
            </label>
            <input
              type="text"
              value={form.permanentAddress}
              onChange={(e) => updateField('permanentAddress', e.target.value)}
              placeholder="Village / Locality / Ward No."
              className="form-line-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                P.O.:
              </label>
              <input
                type="text"
                value={form.postOffice}
                onChange={(e) => updateField('postOffice', e.target.value)}
                className="form-line-input"
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                PIN:
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={form.pinCode}
                onChange={(e) =>
                  updateField('pinCode', e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="795135"
                className="form-line-input font-mono"
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                P.S.:
              </label>
              <input
                type="text"
                value={form.policeStation}
                onChange={(e) => updateField('policeStation', e.target.value)}
                className="form-line-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                District:
              </label>
              <input
                list="manipur-districts"
                type="text"
                value={form.district}
                onChange={(e) => updateField('district', e.target.value)}
                className="form-line-input"
              />
              <datalist id="manipur-districts">
                {MANIPUR_DISTRICTS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                State:
              </label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
                className="form-line-input"
              />
            </div>
          </div>

          {/* Last School Details */}
          <div className="flex items-end gap-2">
            <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
              Name of Last School:
            </label>
            <input
              type="text"
              value={form.lastSchoolName}
              onChange={(e) => updateField('lastSchoolName', e.target.value)}
              className="form-line-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="flex items-end gap-1.5">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                Class:
              </label>
              <input
                type="text"
                value={form.lastClass}
                onChange={(e) => updateField('lastClass', e.target.value)}
                placeholder="X / XI"
                className="form-line-input"
              />
            </div>
            <div className="flex items-end gap-1.5">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                Roll No.:
              </label>
              <input
                type="text"
                value={form.lastRollNo}
                onChange={(e) => updateField('lastRollNo', e.target.value)}
                className="form-line-input"
              />
            </div>
            <div className="flex items-end gap-1.5">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                Division:
              </label>
              <input
                list="division-options"
                type="text"
                value={form.lastDivision}
                onChange={(e) => updateField('lastDivision', e.target.value)}
                className="form-line-input"
              />
              <datalist id="division-options">
                <option value="1st Division" />
                <option value="2nd Division" />
                <option value="3rd Division" />
                <option value="Star Mark" />
              </datalist>
            </div>
            <div className="flex items-end gap-1.5">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                P.C. %:
              </label>
              <input
                type="text"
                value={form.lastPercentage}
                onChange={(e) => updateField('lastPercentage', e.target.value.slice(0, 8))}
                placeholder="e.g. 78.5"
                className="form-line-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                PEN No.:
              </label>
              <input
                type="text"
                value={form.penNo}
                onChange={(e) => updateField('penNo', e.target.value.toUpperCase())}
                placeholder="Permanent Education Number"
                maxLength={40}
                className="form-line-input font-mono uppercase"
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                APAAR ID:
              </label>
              <input
                type="text"
                value={form.apaarId || ''}
                onChange={(e) => updateField('apaarId', e.target.value.toUpperCase())}
                placeholder="12-digit APAAR ID"
                maxLength={40}
                className="form-line-input font-mono uppercase"
              />
            </div>
          </div>

          {/* Class to be admitted, Section, Roll No & Adm No */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <div className="flex items-end gap-2 sm:col-span-5">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                Class to be admitted:
              </label>
              <select
                value={form.classToBeAdmitted}
                onChange={(e) => {
                  const nextClass = e.target.value as TargetClass;
                  const prevIdx = ALL_CLASSES.indexOf(nextClass) - 1;
                  onChange({
                    ...form,
                    classToBeAdmitted: nextClass,
                    lastClass: prevIdx >= 0 ? ALL_CLASSES[prevIdx] : '',
                    optionalSubject: isHigherSecondary(nextClass) ? form.optionalSubject : '',
                  });
                }}
                className="form-line-input font-bold text-evergreen-900"
              >
                {ALL_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-1.5 sm:col-span-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800">
                Sec:
              </label>
              <select
                value={form.section || 'A'}
                onChange={(e) => updateField('section', e.target.value as SectionName)}
                className="form-line-input font-bold"
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-1.5 sm:col-span-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800">
                Roll:
              </label>
              <input
                type="text"
                value={form.rollNo || ''}
                onChange={(e) => updateField('rollNo', e.target.value.slice(0, 12))}
                placeholder="No."
                className="form-line-input text-center"
              />
            </div>
            <div className="flex items-end gap-1.5 sm:col-span-3">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800">
                Adm. No.:
              </label>
              <input
                type="text"
                value={form.admNo}
                onChange={(e) =>
                  onChange({
                    ...form,
                    admNo: e.target.value,
                    officeUse: { ...form.officeUse, admNo: e.target.value },
                  })
                }
                placeholder="Auto/Manual"
                className="form-line-input font-semibold"
              />
            </div>
          </div>

          {/* Optional Subject Preference (Class XI & XII only) */}
          {isHigherSecondary(form.classToBeAdmitted) && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-1 text-xs font-bold text-stone-800 sm:text-[13px]">
              <span>Optional Subject Preference (Tick one):</span>
              {(['Mathematics', 'Human Ecology & Family Science'] as OptionalSubject[]).map((subj) => {
                const checked = form.optionalSubject === subj;
                return (
                  <label
                    key={subj}
                    className="flex cursor-pointer items-center gap-1.5 font-semibold text-stone-900"
                  >
                    <input
                      type="radio"
                      name="optionalSubject"
                      checked={checked}
                      onChange={() => updateField('optionalSubject', subj)}
                      className="sr-only"
                    />
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full border-2 text-[10px] ${
                        checked
                          ? 'border-evergreen-800 bg-evergreen-800 text-white'
                          : 'border-stone-500 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    {subj}
                  </label>
                );
              })}
            </div>
          )}

          {/* Hobbies */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                Hobby: i)
              </label>
              <input
                type="text"
                value={form.hobby1}
                onChange={(e) => updateField('hobby1', e.target.value)}
                className="form-line-input"
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                ii)
              </label>
              <input
                type="text"
                value={form.hobby2}
                onChange={(e) => updateField('hobby2', e.target.value)}
                className="form-line-input"
              />
            </div>
          </div>

          {/* Reason */}
          <div className="flex items-end gap-2">
            <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
              Reason for choosing this school:
            </label>
            <input
              type="text"
              value={form.reasonForSchool}
              onChange={(e) => updateField('reasonForSchool', e.target.value)}
              className="form-line-input"
            />
          </div>

          {/* DOCUMENTS TABLE */}
          <div className="mt-4 overflow-hidden rounded-lg border-2 border-evergreen-800">
            <div className="bg-evergreen-900 px-3 py-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-white sm:text-xs">
              Documents to be submitted along with form at the time of admission
            </div>
            {!isHigherSecondary(form.classToBeAdmitted) ? (
              <table className="w-full border-collapse text-[11px] sm:text-xs">
                <thead>
                  <tr className="bg-evergreen-50 text-evergreen-950">
                    <th className="w-12 border border-stone-400 px-2 py-1 text-center font-bold">
                      Sl. No.
                    </th>
                    <th className="border border-stone-400 bg-gold-100/80 px-2 py-1 text-left font-bold">
                      {form.classToBeAdmitted} Requirements (Nursery – Class X)
                    </th>
                    <th className="w-20 border border-stone-400 px-2 py-1 text-center font-bold">
                      Copies
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {GENERAL_SCHOOL_DOCUMENTS.map((docItem) => (
                    <tr key={docItem.key} className="bg-white">
                      <td className="border border-stone-400 px-2 py-1 text-center font-semibold">
                        {docItem.slNo}
                      </td>
                      <td className="border border-stone-400 bg-gold-50/30 px-2 py-1">
                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={Boolean(form.documents[docItem.key])}
                            onChange={() => toggleDoc(docItem.key)}
                            className="h-3.5 w-3.5 accent-evergreen-700"
                          />
                          <span>{docItem.label}</span>
                        </label>
                      </td>
                      <td className="border border-stone-400 px-2 py-1 text-center font-semibold">
                        {docItem.copies}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[11px] sm:text-xs">
                <thead>
                  <tr className="bg-evergreen-50 text-evergreen-950">
                    <th className="w-10 border border-stone-400 px-1.5 py-1 text-center font-bold">
                      Sl. No.
                    </th>
                    <th
                      className={`border border-stone-400 px-2 py-1 text-left font-bold ${
                        form.classToBeAdmitted === 'Class XI' ? 'bg-gold-100/80' : ''
                      }`}
                    >
                      Class XI Requirements
                    </th>
                    <th className="w-14 border border-stone-400 px-1 py-1 text-center font-bold">
                      Copies
                    </th>
                    <th className="w-10 border border-stone-400 border-l-2 border-l-evergreen-800 px-1.5 py-1 text-center font-bold">
                      Sl. No.
                    </th>
                    <th
                      className={`border border-stone-400 px-2 py-1 text-left font-bold ${
                        form.classToBeAdmitted === 'Class XII' ? 'bg-gold-100/80' : ''
                      }`}
                    >
                      Class XII Requirements
                    </th>
                    <th className="w-14 border border-stone-400 px-1 py-1 text-center font-bold">
                      Copies
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: activeDocRows }).map((_, idx) => {
                    const xi = CLASS_XI_DOCUMENTS[idx];
                    const xii = CLASS_XII_DOCUMENTS[idx];
                    return (
                      <tr key={idx} className="bg-white">
                        <td className="border border-stone-400 px-1.5 py-1 text-center font-semibold">
                          {xi ? xi.slNo : ''}
                        </td>
                        <td
                          className={`border border-stone-400 px-2 py-1 ${
                            form.classToBeAdmitted === 'Class XI' && xi ? 'bg-gold-50/40' : ''
                          }`}
                        >
                          {xi && (
                            <label className="flex cursor-pointer items-start gap-1.5">
                              <input
                                type="checkbox"
                                checked={Boolean(form.documents[xi.key])}
                                onChange={() => toggleDoc(xi.key)}
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-evergreen-700"
                              />
                              <span className="leading-snug">{xi.label}</span>
                            </label>
                          )}
                        </td>
                        <td className="border border-stone-400 px-1 py-1 text-center font-semibold">
                          {xi ? xi.copies : ''}
                        </td>
                        <td className="border border-stone-400 border-l-2 border-l-evergreen-800 px-1.5 py-1 text-center font-semibold">
                          {xii ? xii.slNo : ''}
                        </td>
                        <td
                          className={`border border-stone-400 px-2 py-1 ${
                            form.classToBeAdmitted === 'Class XII' && xii ? 'bg-gold-50/40' : ''
                          }`}
                        >
                          {xii && (
                            <label className="flex cursor-pointer items-start gap-1.5">
                              <input
                                type="checkbox"
                                checked={Boolean(form.documents[xii.key])}
                                onChange={() => toggleDoc(xii.key)}
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-evergreen-700"
                              />
                              <span className="leading-snug">{xii.label}</span>
                            </label>
                          )}
                        </td>
                        <td className="border border-stone-400 px-1 py-1 text-center font-semibold">
                          {xii ? xii.copies : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
          </div>

          {/* DECLARATION BOX */}
          <div className="relative mt-5 rounded-xl border border-stone-400 bg-gold-50 px-4 pb-4 pt-5 sm:px-6">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-evergreen-900 px-5 py-0.5 text-xs font-extrabold tracking-widest text-white shadow">
              DECLARATION
            </div>
            <p className="text-center text-xs font-medium leading-relaxed text-stone-800 sm:text-[13px]">
              {SCHOOL_INFO.declarationText}
            </p>
            <label className="no-print mt-2 flex cursor-pointer items-center justify-center gap-2 text-xs font-semibold text-evergreen-900">
              <input
                type="checkbox"
                checked={form.declarationAccepted}
                onChange={(e) => updateField('declarationAccepted', e.target.checked)}
                className="h-3.5 w-3.5 accent-evergreen-800"
              />
              I confirm that the above declaration has been read and accepted.
            </label>
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:divide-x sm:divide-stone-400">
              <div className="flex flex-col items-center sm:pr-4">
                <input
                  type="text"
                  value={form.applicantSignature}
                  onChange={(e) => updateField('applicantSignature', e.target.value)}
                  placeholder="Applicant name / signature"
                  className="form-line-input max-w-[240px] text-center font-serif italic"
                />
                <span className="mt-1 text-xs font-bold text-stone-800">
                  Signature of Applicant
                </span>
              </div>
              <div className="flex flex-col items-center sm:pl-4">
                <input
                  type="text"
                  value={form.guardianSignature}
                  onChange={(e) => updateField('guardianSignature', e.target.value)}
                  placeholder="Parent / guardian name / signature"
                  className="form-line-input max-w-[240px] text-center font-serif italic"
                />
                <span className="mt-1 text-xs font-bold text-stone-800">
                  Signature of Parent/Guardian
                </span>
              </div>
            </div>
          </div>

          {/* OFFICE USE ONLY BOX */}
          <div className="relative mt-5 rounded-xl border-2 border-stone-500 bg-white px-4 pb-4 pt-5 sm:px-6">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-evergreen-950 px-5 py-0.5 text-xs font-extrabold tracking-widest text-white shadow">
              OFFICE USE ONLY
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-stone-800 sm:text-[13px]">
                <span>Admission Status:</span>
                {(['Granted', 'Rejected'] as AdmissionStatus[]).map((st) => {
                  const active = form.officeUse.status === st;
                  return (
                    <label key={st} className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() =>
                          updateOffice('status', active ? 'Pending' : st)
                        }
                        className="h-4 w-4 accent-evergreen-800"
                      />
                      <span>{st}</span>
                    </label>
                  );
                })}
              </div>
              <div className="flex items-end gap-2">
                <label className="whitespace-nowrap text-xs font-bold text-stone-800 sm:text-[13px]">
                  Reason for Rejection:
                </label>
                <input
                  type="text"
                  value={form.officeUse.reasonForRejection}
                  onChange={(e) => updateOffice('reasonForRejection', e.target.value)}
                  className="form-line-input"
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-x-5 gap-y-2.5 sm:grid-cols-2">
              <div className="flex min-w-0 items-end gap-1.5">
                <label className="whitespace-nowrap text-[11px] font-bold text-stone-800 sm:text-xs">
                  Admitted in Class:
                </label>
                <input
                  type="text"
                  value={form.officeUse.admittedInClass}
                  onChange={(e) => updateOffice('admittedInClass', e.target.value)}
                  className="form-line-input min-w-0 flex-1 text-xs"
                />
              </div>
              <div className="flex min-w-0 items-end gap-1.5">
                <label className="whitespace-nowrap text-[11px] font-bold text-stone-800 sm:text-xs">
                  Adm. No.:
                </label>
                <input
                  type="text"
                  value={form.officeUse.admNo}
                  onChange={(e) =>
                    onChange({
                      ...form,
                      admNo: e.target.value,
                      officeUse: { ...form.officeUse, admNo: e.target.value },
                    })
                  }
                  className="form-line-input min-w-0 flex-1 text-xs font-semibold"
                />
              </div>
              <div className="flex min-w-0 items-end gap-1.5">
                <label className="whitespace-nowrap text-[11px] font-bold text-stone-800 sm:text-xs">
                  Receipt No.:
                </label>
                <input
                  type="text"
                  value={form.officeUse.receiptNo}
                  onChange={(e) => updateOffice('receiptNo', e.target.value)}
                  className="form-line-input min-w-0 flex-1 text-xs"
                />
              </div>
              <div className="flex min-w-0 items-end gap-1.5">
                <label className="whitespace-nowrap text-[11px] font-bold text-stone-800 sm:text-xs">
                  Date of Adm.:
                </label>
                <input
                  type="date"
                  value={form.officeUse.dateOfAdm}
                  onChange={(e) => updateOffice('dateOfAdm', e.target.value)}
                  className="form-line-input min-w-0 flex-1 text-xs"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="flex items-end gap-2">
                <label className="whitespace-nowrap text-xs font-bold text-stone-800">
                  Sign. of Admission Incharge
                </label>
                <input
                  type="text"
                  value={form.officeUse.admissionIncharge}
                  onChange={(e) => updateOffice('admissionIncharge', e.target.value)}
                  className="form-line-input text-center text-xs"
                />
              </div>
              <div className="flex items-end gap-2">
                <label className="whitespace-nowrap text-xs font-bold text-stone-800">
                  Sign. of Principal
                </label>
                <input
                  type="text"
                  value={form.officeUse.principal}
                  onChange={(e) => updateOffice('principal', e.target.value)}
                  className="form-line-input text-center text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Bottom Save Bar (screen only) */}
      <div className="no-print mt-4 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-white px-4 py-2 text-xs font-bold text-evergreen-900 hover:bg-evergreen-50"
        >
          <Printer className="h-4 w-4" />
          Print Official Form
        </button>
        <button
          type="submit"
          form="admission-form"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-5 py-2 text-xs font-bold text-white shadow hover:bg-evergreen-900 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving
            ? 'Saving...'
            : isEditing
              ? 'Update Admission Record'
              : 'Save Admission Record'}
        </button>
      </div>
    </div>
  );
};
