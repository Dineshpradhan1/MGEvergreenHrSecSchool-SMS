import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Edit3,
  LogIn,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { StaffDepartment, StaffMember, UserRole } from '../types/admission';
import { ALL_CLASSES, isAdminRole, STAFF_DEPARTMENTS } from '../lib/constants';
import { formatCurrency } from '../lib/utils';

type PrivateMap = Record<string, { phone: string; email: string; monthlySalary: number }>;

interface StaffViewProps {
  isSignedIn: boolean;
  role: UserRole;
  staff: StaffMember[];
  staffPrivate: PrivateMap;
  onSignIn: () => void;
  onSaveStaff: (
    member: Omit<StaffMember, 'createdBy' | 'createdAt' | 'updatedAt'>,
    priv: { phone: string; email: string; monthlySalary: number }
  ) => Promise<void>;
  onDeleteStaff: (id: string) => Promise<void>;
}

interface StaffDraft extends Omit<StaffMember, 'createdBy' | 'createdAt' | 'updatedAt'> {
  phone: string;
  email: string;
  monthlySalary: number;
}

const blankStaff = (): StaffDraft => ({
  employeeId: 'EMP-',
  name: '',
  designation: 'Assistant Teacher',
  department: 'Higher Secondary',
  subjects: '',
  classTeacherOf: '',
  qualification: '',
  phone: '',
  email: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  monthlySalary: 0,
  status: 'Active',
});

export const StaffView: React.FC<StaffViewProps> = ({
  isSignedIn,
  role,
  staff,
  staffPrivate,
  onSignIn,
  onSaveStaff,
  onDeleteStaff,
}) => {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [editing, setEditing] = useState<StaffDraft | null>(null);
  const [saving, setSaving] = useState(false);

  const isAdmin = isAdminRole(role);
  const canViewPrivate = isAdminRole(role) || role === 'Accountant';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((m) => {
      if (deptFilter !== 'ALL' && m.department !== deptFilter) return false;
      if (!q) return true;
      const priv = m.id ? staffPrivate[m.id] : undefined;
      return [m.name, m.employeeId, m.designation, m.subjects, priv?.phone || '', priv?.email || '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [staff, staffPrivate, search, deptFilter]);

  const totalPayroll = useMemo(
    () =>
      staff
        .filter((s) => s.status === 'Active')
        .reduce((sum, s) => sum + ((s.id && staffPrivate[s.id]?.monthlySalary) || 0), 0),
    [staff, staffPrivate]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    setSaving(true);
    try {
      const { phone, email, monthlySalary, ...publicPart } = editing;
      await onSaveStaff(publicPart, { phone, email, monthlySalary });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <Users className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Teachers &amp; Staff Directory</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with your Google account to view the faculty and staff directory.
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">Teachers &amp; Staff Directory</h1>
          <p className="text-xs text-stone-600">
            Manage faculty profiles, subject assignments, class teachers, and payroll notes.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                ...blankStaff(),
                employeeId: `EMP-${String(staff.length + 1).padStart(3, '0')}`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-900"
          >
            <Plus className="h-4 w-4" /> Add Staff Member
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Total Staff</div>
          <div className="mt-1 text-2xl font-extrabold text-evergreen-900">{staff.length}</div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-emerald-50 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-emerald-700">Active</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-900">
            {staff.filter((s) => s.status === 'Active').length}
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Monthly Payroll (Active)</div>
          <div className="mt-1 text-2xl font-extrabold text-evergreen-900">
            {canViewPrivate ? formatCurrency(totalPayroll) : '—'}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5 rounded-xl border border-stone-200 bg-white p-3 shadow-xs">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, ID, designation, subject..."
            className="w-full rounded-lg border border-stone-300 py-1.5 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Departments</option>
          {STAFF_DEPARTMENTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          No staff records yet. {isAdmin && 'Click "Add Staff Member" to add teachers and office staff.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => {
            const priv = m.id ? staffPrivate[m.id] : undefined;
            return (
              <div key={m.id} className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[10px] font-bold text-evergreen-800">
                      {m.employeeId}
                    </div>
                    <h3 className="text-sm font-extrabold text-stone-900">{m.name}</h3>
                    <div className="text-xs font-medium text-stone-600">{m.designation}</div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      m.status === 'Active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : m.status === 'On Leave'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-stone-600">
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-evergreen-700" />
                    <span>{m.department}</span>
                    {m.classTeacherOf && (
                      <span className="ml-auto rounded bg-gold-100 px-1.5 py-0.5 text-[10px] font-bold text-evergreen-950">
                        CT: {m.classTeacherOf}
                      </span>
                    )}
                  </div>
                  {m.subjects && <div>Subjects: <strong className="text-stone-800">{m.subjects}</strong></div>}
                  {m.qualification && <div>Qualification: {m.qualification}</div>}
                  {canViewPrivate && priv?.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3 w-3 text-stone-400" /> {priv.phone}
                    </div>
                  )}
                  {canViewPrivate && priv?.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="h-3 w-3 text-stone-400" /> {priv.email}
                    </div>
                  )}
                  {canViewPrivate && priv && priv.monthlySalary > 0 && (
                    <div className="pt-1 font-bold text-evergreen-900">
                      Salary: {formatCurrency(priv.monthlySalary)} / mo
                    </div>
                  )}
                </div>

                {isAdmin && (
                  <div className="mt-4 flex justify-end gap-1.5 border-t border-stone-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...m,
                          phone: priv?.phone || '',
                          email: priv?.email || '',
                          monthlySalary: priv?.monthlySalary || 0,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-stone-50"
                    >
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (m.id && window.confirm(`Remove staff member ${m.name}?`)) {
                          onDeleteStaff(m.id);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editing && isAdmin && (
        <div className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-hidden bg-black/50 p-3 sm:p-4">
          <form
            onSubmit={handleSubmit}
            className="max-h-[92dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-xl bg-white p-4 shadow-2xl sm:p-5"
          >
            <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-2">
              <h3 className="text-sm font-extrabold text-evergreen-950">
                {editing.id ? 'Edit Staff Member' : 'Add Staff Member'}
              </h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="font-bold">Employee ID *</label>
                <input
                  required
                  value={editing.employeeId}
                  onChange={(e) => setEditing({ ...editing, employeeId: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as StaffMember['status'] })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold">Full Name *</label>
                <input
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold">Designation *</label>
                <input
                  required
                  value={editing.designation}
                  onChange={(e) => setEditing({ ...editing, designation: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold">Department</label>
                <select
                  value={editing.department}
                  onChange={(e) =>
                    setEditing({ ...editing, department: e.target.value as StaffDepartment })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                >
                  {STAFF_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold">Subjects Taught</label>
                <input
                  value={editing.subjects}
                  onChange={(e) => setEditing({ ...editing, subjects: e.target.value })}
                  placeholder="e.g., Mathematics, Physics"
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold">Class Teacher Of</label>
                <select
                  value={editing.classTeacherOf}
                  onChange={(e) => setEditing({ ...editing, classTeacherOf: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                >
                  <option value="">None</option>
                  {ALL_CLASSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold">Qualification</label>
                <input
                  value={editing.qualification}
                  onChange={(e) => setEditing({ ...editing, qualification: e.target.value })}
                  placeholder="M.Sc., B.Ed."
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold">Monthly Salary (₹) — Private</label>
                <input
                  type="number"
                  min={0}
                  value={editing.monthlySalary}
                  onChange={(e) =>
                    setEditing({ ...editing, monthlySalary: Number(e.target.value) || 0 })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold">Phone — Private</label>
                <input
                  value={editing.phone}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold">Email — Private</label>
                <input
                  type="email"
                  value={editing.email}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-evergreen-800 px-4 py-1.5 text-xs font-bold text-white"
              >
                {saving ? 'Saving...' : 'Save Staff'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
