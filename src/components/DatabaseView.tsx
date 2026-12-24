import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileJson,
  LogIn,
  MapPin,
  Phone,
  Save,
  Search,
  Settings,
  Sparkles,
  UserCircle2,
  Wallet,
} from 'lucide-react';
import { AdmissionRecord, SchoolSettings } from '../types/admission';
import {
  exportAdmissionsCsv,
  exportAdmissionsJson,
  getDocumentCompletion,
} from '../lib/utils';

interface DatabaseViewProps {
  records: AdmissionRecord[];
  settings: SchoolSettings;
  isSignedIn: boolean;
  onSignIn: () => void;
  onViewStudent: (record: AdmissionRecord) => void;
  onOpenAccount: (record: AdmissionRecord) => void;
  onSaveSettings: (settings: SchoolSettings) => Promise<void>;
  onSeedSamples: () => Promise<void>;
}

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  records,
  settings,
  isSignedIn,
  onSignIn,
  onViewStudent,
  onOpenAccount,
  onSaveSettings,
  onSeedSamples,
}) => {
  const [search, setSearch] = useState('');
  const [draftSettings, setDraftSettings] = useState<SchoolSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Sync draft settings when loaded from server
  React.useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) =>
      [
        r.studentName,
        r.fatherName,
        r.formNo,
        r.officeUse?.admNo || r.admNo,
        r.district,
        r.classToBeAdmitted,
        r.optionalSubject,
        r.contactMobile1,
        r.penNo,
        r.apaarId,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [records, search]);

  const analytics = useMemo(() => {
    const total = records.length || 1;
    const xi = records.filter((r) => r.classToBeAdmitted === 'Class XI').length;
    const xii = records.filter((r) => r.classToBeAdmitted === 'Class XII').length;
    const math = records.filter((r) => r.optionalSubject === 'Mathematics').length;
    const hefs = records.filter(
      (r) => r.optionalSubject === 'Human Ecology & Family Science'
    ).length;
    const male = records.filter((r) => r.gender === 'Male').length;
    const female = records.filter((r) => r.gender === 'Female').length;
    const granted = records.filter((r) => r.officeUse?.status === 'Granted').length;

    const districtCounts: Record<string, number> = {};
    for (const r of records) {
      const d = r.district?.trim() || 'Unspecified';
      districtCounts[d] = (districtCounts[d] || 0) + 1;
    }
    const topDistricts = Object.entries(districtCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return { total: records.length, denom: total, xi, xii, math, hefs, male, female, granted, topDistricts };
  }, [records]);

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSaved(false);
    try {
      await onSaveSettings(draftSettings);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
    } finally {
      setSavingSettings(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <Database className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Student Database</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with your Google account to browse student profiles, view enrollment
            analytics, export backups, and configure register numbering.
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
    <div className="mx-auto max-w-7xl space-y-6 px-3 py-5 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">Student Database</h1>
          <p className="text-xs text-stone-600">
            Complete directory of student profiles, enrollment breakdown, backups, and register
            settings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportAdmissionsCsv(records)}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-800 hover:bg-stone-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => exportAdmissionsJson(records)}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-evergreen-50 px-3 py-2 text-xs font-bold text-evergreen-900 hover:bg-evergreen-100 disabled:opacity-50"
          >
            <FileJson className="h-3.5 w-3.5" />
            Backup JSON
          </button>
          {records.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                try {
                  await onSeedSamples();
                } finally {
                  setSeeding(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500 bg-gold-50 px-3 py-2 text-xs font-bold text-evergreen-950 hover:bg-gold-100 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-600" />
              {seeding ? 'Loading...' : 'Load Sample Records'}
            </button>
          )}
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Class & Subject Split */}
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-evergreen-800">
            Class &amp; Admission Split
          </h3>
          <div className="mt-3 space-y-3 text-xs">
            {[
              { label: 'Class XI', count: analytics.xi, bar: 'bg-evergreen-700' },
              { label: 'Class XII', count: analytics.xii, bar: 'bg-gold-500' },
              { label: 'Admitted (Granted)', count: analytics.granted, bar: 'bg-emerald-600' },
            ].map((row) => (
              <div key={row.label}>
                <div className="mb-1 flex justify-between font-semibold">
                  <span>{row.label}</span>
                  <span>
                    {row.count} ({Math.round((row.count / analytics.denom) * 100)}%)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={`h-full rounded-full ${row.bar}`}
                    style={{ width: `${Math.round((row.count / analytics.denom) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Optional Subject & Gender */}
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-evergreen-800">
            Subject Preference &amp; Gender
          </h3>
          <div className="mt-3 space-y-3 text-xs">
            {[
              { label: 'Mathematics', count: analytics.math, bar: 'bg-evergreen-800' },
              {
                label: 'Human Ecology & Family Science',
                count: analytics.hefs,
                bar: 'bg-teal-600',
              },
              { label: 'Male / Female', count: analytics.male, custom: `${analytics.male} M / ${analytics.female} F`, bar: 'bg-stone-500' },
            ].map((row) => (
              <div key={row.label}>
                <div className="mb-1 flex justify-between font-semibold">
                  <span className="truncate pr-2">{row.label}</span>
                  <span>{row.custom ?? row.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={`h-full rounded-full ${row.bar}`}
                    style={{ width: `${Math.round((row.count / analytics.denom) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* District Breakdown */}
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-evergreen-800">
            Top Districts
          </h3>
          {analytics.topDistricts.length === 0 ? (
            <p className="mt-4 text-xs text-stone-400">No records yet.</p>
          ) : (
            <div className="mt-3 space-y-2 text-xs">
              {analytics.topDistricts.map(([district, count]) => (
                <div key={district} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate font-medium text-stone-700">
                    <MapPin className="h-3 w-3 shrink-0 text-evergreen-700" />
                    {district}
                  </span>
                  <span className="rounded-full bg-evergreen-50 px-2 py-0.5 font-bold text-evergreen-900">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Split: Directory Cards + Settings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Directory Cards */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 shadow-xs">
            <Search className="h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter student cards by name, district, Form No., or mobile..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
            <span className="whitespace-nowrap rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-600">
              {filtered.length} students
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
              {records.length === 0
                ? 'No student records stored yet. Fill an Admission Form or load sample records to start.'
                : 'No matching student profiles found.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filtered.map((r) => {
                const docs = getDocumentCompletion(r);
                const status = r.officeUse?.status || 'Pending';
                return (
                  <div
                    key={r.id || r.formNo}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:border-evergreen-700 hover:shadow-md"
                  >
                    <div
                      onClick={() => onViewStudent(r)}
                      className="flex cursor-pointer items-start gap-3.5"
                    >
                      {r.photoDataUrl ? (
                        <img
                          src={r.photoDataUrl}
                          alt={r.studentName}
                          className="h-16 w-14 shrink-0 rounded-md border border-stone-300 object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-md border border-stone-200 bg-evergreen-50 text-evergreen-700">
                          <UserCircle2 className="h-8 w-8" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="truncate text-sm font-extrabold text-stone-900">
                            {r.studentName}
                          </h4>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              status === 'Granted'
                                ? 'bg-emerald-100 text-emerald-800'
                                : status === 'Rejected'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-semibold text-evergreen-800">
                          {r.classToBeAdmitted} (Sec {r.section || 'A'}) • {r.formNo}
                          {r.officeUse?.admNo ? ` • ${r.officeUse.admNo}` : ''}
                        </p>
                        <p className="mt-1 truncate text-[11px] text-stone-500">
                          {r.optionalSubject || 'Subject not selected'}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-600">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3 text-stone-400" />
                            {r.contactMobile1 || '—'}
                          </span>
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold">
                            Docs {docs.submitted}/{docs.total}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 border-t border-stone-100 pt-2">
                      <button
                        type="button"
                        onClick={() => onViewStudent(r)}
                        className="rounded-md border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-50"
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAccount(r)}
                        className="inline-flex items-center gap-1 rounded-md border border-evergreen-700/40 bg-evergreen-50 px-2.5 py-1 text-[11px] font-bold text-evergreen-900 hover:bg-evergreen-800 hover:text-white"
                      >
                        <Wallet className="h-3 w-3" /> Account
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Register & Session Settings */}
        <form
          onSubmit={handleSettingsSubmit}
          className="h-fit rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 flex items-center gap-2 border-b border-stone-100 pb-3">
            <Settings className="h-4 w-4 text-evergreen-800" />
            <h3 className="text-sm font-extrabold text-evergreen-950">
              Session &amp; Numbering Settings
            </h3>
          </div>
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-stone-700">Active Academic Session</label>
              <input
                type="text"
                value={draftSettings.activeSession}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, activeSession: e.target.value })
                }
                placeholder="2026-27"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="font-bold text-stone-700">Form No. Prefix</label>
                <input
                  type="text"
                  value={draftSettings.formPrefix}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, formPrefix: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700">Next Form #</label>
                <input
                  type="number"
                  min={1}
                  value={draftSettings.nextFormNumber}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      nextFormNumber: Number(e.target.value) || 1,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="font-bold text-stone-700">Adm. No. Prefix</label>
                <input
                  type="text"
                  value={draftSettings.admPrefix}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, admPrefix: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700">Next Adm. #</label>
                <input
                  type="number"
                  min={1}
                  value={draftSettings.nextAdmNumber}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      nextAdmNumber: Number(e.target.value) || 1,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5"
                />
              </div>
            </div>
            <div>
              <label className="font-bold text-stone-700">Form Fee (Rs.)</label>
              <input
                type="number"
                min={0}
                value={draftSettings.formFee}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    formFee: Number(e.target.value) || 0,
                  })
                }
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700">Default Admission Incharge</label>
              <input
                type="text"
                value={draftSettings.defaultAdmissionIncharge}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    defaultAdmissionIncharge: e.target.value,
                  })
                }
                placeholder="Name printed on office block"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700">Default Principal</label>
              <input
                type="text"
                value={draftSettings.defaultPrincipal}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    defaultPrincipal: e.target.value,
                  })
                }
                placeholder="Name printed on office block"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5"
              />
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-900 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
            {settingsSaved && (
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Settings saved
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
