import React, { useEffect, useState } from 'react';
import { CheckCircle2, LogIn, Plus, Save, Settings, ShieldCheck, Trash2 } from 'lucide-react';
import { SchoolSettings, StaffRoleRecord, UserRole } from '../types/admission';
import { ADMIN_EMAIL, ALL_CLASSES, isAdminRole, isPrimaryAdminRole } from '../lib/constants';

interface SettingsRolesViewProps {
  isSignedIn: boolean;
  role: UserRole;
  settings: SchoolSettings;
  staffRoles: StaffRoleRecord[];
  onSignIn: () => void;
  onSaveSettings: (next: SchoolSettings) => Promise<void>;
  onSaveStaffRole: (
    record: Omit<StaffRoleRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteStaffRole: (email: string) => Promise<void>;
}

export const SettingsRolesView: React.FC<SettingsRolesViewProps> = ({
  isSignedIn,
  role,
  settings,
  staffRoles,
  onSignIn,
  onSaveSettings,
  onSaveStaffRole,
  onDeleteStaffRole,
}) => {
  const [draft, setDraft] = useState<SchoolSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [newRole, setNewRole] = useState<'Teacher' | 'Accountant' | 'Developer'>('Teacher');
  const [assignedClass, setAssignedClass] = useState('');
  const [addingRole, setAddingRole] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const isAdmin = isAdminRole(role);
  const isPrimaryAdmin = isPrimaryAdminRole(role);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await onSaveSettings(draft);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleAddRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setAddingRole(true);
    try {
      await onSaveStaffRole({
        email: email.trim().toLowerCase(),
        displayName: displayName.trim() || email.split('@')[0],
        role: newRole,
        assignedClass,
      });
      setEmail('');
      setDisplayName('');
      setAssignedClass('');
    } finally {
      setAddingRole(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <Settings className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Settings &amp; Staff Roles</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with the Admin / Principal Google account to configure school settings and
            manage staff role access.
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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-xl font-extrabold text-evergreen-950">Settings &amp; Staff Access</h1>
        <p className="text-xs text-stone-600">
          Configure academic session, numbering prefixes, signatories, and staff permissions
          (Developer Secondary Admin, Teacher, Accountant).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Session & Numbering */}
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h2 className="mb-4 flex items-center gap-2 border-b border-stone-100 pb-3 text-sm font-extrabold text-evergreen-950">
            <Settings className="h-4 w-4 text-evergreen-800" />
            Academic Session &amp; Numbering
          </h2>
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-stone-700">Active Session</label>
                <input
                  disabled={!isAdmin}
                  value={draft.activeSession}
                  onChange={(e) => setDraft({ ...draft, activeSession: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700">Form Fee (₹)</label>
                <input
                  type="number"
                  disabled={!isAdmin}
                  min={0}
                  value={draft.formFee}
                  onChange={(e) => setDraft({ ...draft, formFee: Number(e.target.value) || 0 })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-stone-700">Form Prefix</label>
                <input
                  disabled={!isAdmin}
                  value={draft.formPrefix}
                  onChange={(e) => setDraft({ ...draft, formPrefix: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700">Next Form #</label>
                <input
                  type="number"
                  disabled={!isAdmin}
                  min={1}
                  value={draft.nextFormNumber}
                  onChange={(e) =>
                    setDraft({ ...draft, nextFormNumber: Number(e.target.value) || 1 })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-stone-700">Adm. No. Prefix</label>
                <input
                  disabled={!isAdmin}
                  value={draft.admPrefix}
                  onChange={(e) => setDraft({ ...draft, admPrefix: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700">Next Adm. #</label>
                <input
                  type="number"
                  disabled={!isAdmin}
                  min={1}
                  value={draft.nextAdmNumber}
                  onChange={(e) =>
                    setDraft({ ...draft, nextAdmNumber: Number(e.target.value) || 1 })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-stone-700">Receipt Prefix</label>
                <input
                  disabled={!isAdmin}
                  value={draft.receiptPrefix || 'RCP-26-'}
                  onChange={(e) => setDraft({ ...draft, receiptPrefix: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700">Next Receipt #</label>
                <input
                  type="number"
                  disabled={!isAdmin}
                  min={1}
                  value={draft.nextReceiptNumber || 1}
                  onChange={(e) =>
                    setDraft({ ...draft, nextReceiptNumber: Number(e.target.value) || 1 })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
                />
              </div>
            </div>
            <div>
              <label className="font-bold text-stone-700">Default Admission Incharge</label>
              <input
                disabled={!isAdmin}
                value={draft.defaultAdmissionIncharge}
                onChange={(e) =>
                  setDraft({ ...draft, defaultAdmissionIncharge: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700">Default Principal</label>
              <input
                disabled={!isAdmin}
                value={draft.defaultPrincipal}
                onChange={(e) => setDraft({ ...draft, defaultPrincipal: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 disabled:bg-stone-100"
              />
            </div>
            {isAdmin && (
              <button
                type="submit"
                disabled={saving}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-900"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save School Settings'}
              </button>
            )}
            {saved && (
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Settings saved
              </div>
            )}
          </div>
        </form>

        {/* Staff Role Management */}
        <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 border-b border-stone-100 pb-3 text-sm font-extrabold text-evergreen-950">
            <ShieldCheck className="h-4 w-4 text-evergreen-800" />
            Staff Roles &amp; Permissions
          </h2>

          <div className="mb-4 rounded-lg bg-evergreen-50 p-3 text-xs text-evergreen-950">
            <div className="font-bold">Primary Admin / Principal</div>
            <div className="font-mono text-[11px]">{ADMIN_EMAIL}</div>
            <div className="mt-1.5 space-y-0.5 text-[11px] text-evergreen-800">
              <div>
                • <strong>Developer (Secondary Admin):</strong> Full system access across all modules,
                settings, fee structures, reports &amp; record management (cannot assign/revoke roles).
              </div>
              <div>
                • <strong>Teacher:</strong> View students, ID cards, student reports, mark attendance,
                manage exams/marks, timetables &amp; notices.
              </div>
              <div>
                • <strong>Accountant:</strong> Manage admissions, collect fees, issue receipts,
                view reports &amp; staff directory.
              </div>
            </div>
          </div>

          {isPrimaryAdmin && (
            <form onSubmit={handleAddRole} className="mb-4 space-y-2.5 text-xs">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Staff Google Email (e.g. developer@gmail.com)"
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Full Name"
                  className="rounded-lg border border-stone-300 px-3 py-1.5"
                />
                <select
                  value={newRole}
                  onChange={(e) =>
                    setNewRole(e.target.value as 'Teacher' | 'Accountant' | 'Developer')
                  }
                  className="rounded-lg border border-stone-300 px-2.5 py-1.5 font-bold"
                >
                  <option value="Teacher">Teacher</option>
                  <option value="Accountant">Accountant</option>
                  <option value="Developer">Developer (Secondary Admin)</option>
                </select>
              </div>
              <div className="flex gap-2">
                <select
                  value={assignedClass}
                  onChange={(e) => setAssignedClass(e.target.value)}
                  className="flex-1 rounded-lg border border-stone-300 px-2.5 py-1.5"
                >
                  <option value="">Assigned Class (optional)</option>
                  {ALL_CLASSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={addingRole}
                  className="inline-flex items-center gap-1 rounded-lg bg-evergreen-800 px-4 py-1.5 font-bold text-white hover:bg-evergreen-900"
                >
                  <Plus className="h-3.5 w-3.5" /> Assign
                </button>
              </div>
            </form>
          )}

          {isAdmin ? (
            <>
              {!isPrimaryAdmin && (
                <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                  Signed in as <strong>Developer (Secondary Admin)</strong>. You can view assigned
                  roles here, while only the Primary Admin can add or revoke roles.
                </p>
              )}
              <div className="divide-y divide-stone-100">
                {staffRoles.length === 0 ? (
                  <p className="py-4 text-center text-xs text-stone-400">
                    No additional developers, teachers, or accountants added yet.
                  </p>
                ) : (
                  staffRoles.map((sr) => (
                    <div key={sr.email} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <div className="min-w-0">
                        <div className="truncate font-bold text-stone-900">{sr.displayName}</div>
                        <div className="truncate font-mono text-[10px] text-stone-500">
                          {sr.email}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            sr.role === 'Developer'
                              ? 'bg-evergreen-900 text-gold-200'
                              : 'bg-gold-100 text-evergreen-950'
                          }`}
                        >
                          {sr.role === 'Developer' ? 'Developer (2nd Admin)' : sr.role}
                        </span>
                        {isPrimaryAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Revoke access for ${sr.email}?`)) {
                                onDeleteStaffRole(sr.email);
                              }
                            }}
                            className="rounded p-1 text-stone-400 hover:bg-red-100 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-stone-500">
              Only the Principal / Admin account can assign or revoke staff roles.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
