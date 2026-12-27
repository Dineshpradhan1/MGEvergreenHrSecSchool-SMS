import React from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  IndianRupee,
  LogIn,
  Pin,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  AdmissionRecord,
  AppView,
  AttendanceRecord,
  ExamRecord,
  FeePayment,
  NoticeRecord,
  StaffMember,
  UserRole,
} from '../types/admission';
import { isAdminRole, SCHOOL_INFO } from '../lib/constants';
import { formatCurrency, formatDateDisplay } from '../lib/utils';

interface DashboardViewProps {
  isSignedIn: boolean;
  role: UserRole;
  userEmail: string;
  onSignIn: () => void;
  onNavigate: (view: AppView) => void;
  onNewForm: () => void;
  onSeedSamples: () => Promise<void>;
  admissions: AdmissionRecord[];
  attendance: AttendanceRecord[];
  feePayments: FeePayment[];
  exams: ExamRecord[];
  staff: StaffMember[];
  notices: NoticeRecord[];
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  isSignedIn,
  role,
  userEmail,
  onSignIn,
  onNavigate,
  onNewForm,
  onSeedSamples,
  admissions,
  attendance,
  feePayments,
  exams,
  staff,
  notices,
}) => {
  const [seeding, setSeeding] = React.useState(false);
  const canViewAccounts = isAdminRole(role) || role === 'Accountant';

  const today = new Date().toISOString().slice(0, 10);
  const activeStudents = admissions.filter((a) => a.officeUse?.status === 'Granted');
  const pendingAdmissions = admissions.filter((a) => (a.officeUse?.status || 'Pending') === 'Pending');

  const todaySheets = attendance.filter((a) => a.date === today);
  let todayPresent = 0;
  let todayTotal = 0;
  for (const s of todaySheets) {
    const vals = Object.values(s.records || {});
    todayTotal += vals.length;
    todayPresent += vals.filter((v) => v === 'P' || v === 'L').length;
  }
  const attendancePct = todayTotal > 0 ? Math.round((todayPresent / todayTotal) * 100) : null;

  const totalFeesCollected = feePayments.reduce(
    (sum, p) => sum + Math.max(0, (p.amount || 0) - (p.discount || 0)),
    0
  );
  const activeStaff = staff.filter((s) => s.status === 'Active').length;
  const recentAdmissions = admissions.slice(0, 5);
  const pinnedNotices = notices.slice(0, 4);

  const classDistribution = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of activeStudents) {
      map[r.classToBeAdmitted] = (map[r.classToBeAdmitted] || 0) + 1;
    }
    return Object.entries(map).slice(0, 6);
  }, [activeStudents]);

  const quickActions: { label: string; desc: string; view: AppView; icon: React.ReactNode; show: boolean }[] = [
    {
      label: 'New Admission Form',
      desc: 'Nursery to Class XII',
      view: 'form',
      icon: <ClipboardList className="h-5 w-5 text-evergreen-800" />,
      show: true,
    },
    {
      label: 'Mark Daily Attendance',
      desc: 'Class & section wise',
      view: 'attendance',
      icon: <ClipboardCheck className="h-5 w-5 text-evergreen-800" />,
      show: true,
    },
    {
      label: 'Collect Fees & Receipts',
      desc: 'Printable fee receipts',
      view: 'fees',
      icon: <IndianRupee className="h-5 w-5 text-evergreen-800" />,
      show: canViewAccounts || !isSignedIn,
    },
    {
      label: 'Exams & Report Cards',
      desc: 'Enter marks & print',
      view: 'exams',
      icon: <Award className="h-5 w-5 text-evergreen-800" />,
      show: true,
    },
    {
      label: 'Teachers & Staff',
      desc: 'Directory & assignments',
      view: 'staff',
      icon: <Users className="h-5 w-5 text-evergreen-800" />,
      show: true,
    },
    {
      label: 'Class Timetable',
      desc: 'Mon–Sat weekly periods',
      view: 'timetable',
      icon: <CalendarClock className="h-5 w-5 text-evergreen-800" />,
      show: true,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Hero School Banner */}
      <div className="overflow-hidden rounded-2xl border border-evergreen-800/20 bg-evergreen-900 text-white shadow-md">
        <div className="grid grid-cols-1 items-center gap-4 p-6 md:grid-cols-12">
          <div className="md:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-gold-500/20 px-3 py-1 text-[11px] font-bold text-gold-200 ring-1 ring-gold-500/40">
              <span>{SCHOOL_INFO.motto}</span>
              <span>•</span>
              <span>Estd. {SCHOOL_INFO.estd}</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {SCHOOL_INFO.name}
            </h1>
            <p className="mt-1.5 text-sm text-evergreen-100/90">
              Full School Management System (Nursery – Class XII): Admissions, Student Register,
              Daily Attendance, Fees &amp; Receipts, Exams &amp; Report Cards, Staff Directory,
              Timetables &amp; Notices.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onNewForm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-extrabold text-evergreen-950 shadow hover:bg-gold-200"
              >
                <ClipboardList className="h-4 w-4" />
                Fill Admission Form
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-100/40 bg-evergreen-800/80 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-700"
              >
                <BookOpen className="h-4 w-4" />
                Open Student Register
              </button>
              {!isSignedIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-evergreen-900 shadow hover:bg-stone-100"
                >
                  <LogIn className="h-4 w-4" />
                  Sign in with Google
                </button>
              )}
              {isSignedIn && role && admissions.length === 0 && (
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gold-200/70 bg-evergreen-950/60 px-4 py-2 text-xs font-bold text-gold-200 hover:bg-evergreen-950"
                >
                  <Sparkles className="h-4 w-4" />
                  {seeding ? 'Loading...' : 'Load Sample Students'}
                </button>
              )}
            </div>
          </div>
          <div className="hidden justify-end md:col-span-4 md:flex">
            <img
              src="/assets/school-header.jpg"
              alt="Campus Banner"
              className="max-h-36 rounded-xl border-2 border-gold-500/70 bg-white object-cover shadow-lg"
            />
          </div>
        </div>
      </div>

      {/* Role notice for signed-in user without an assigned staff role */}
      {isSignedIn && !role && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <div className="font-extrabold">Staff Role Assignment Pending</div>
            <p className="mt-0.5 text-xs text-amber-900">
              Your Google account (<strong>{userEmail}</strong>) is signed in, but has not yet been
              assigned a staff role (Teacher, Accountant, or Developer). Please ask the Principal / Admin to add
              your email under <strong>Settings &amp; Roles</strong>.
            </p>
          </div>
        </div>
      )}

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Enrolled Students</div>
          <div className="mt-1 text-2xl font-extrabold text-evergreen-900">{activeStudents.length}</div>
          <div className="text-[11px] text-stone-500">{admissions.length} total forms</div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Pending Forms</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-700">{pendingAdmissions.length}</div>
          <div className="text-[11px] text-stone-500">Awaiting review</div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Attendance Today</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-700">
            {attendancePct !== null ? `${attendancePct}%` : '—'}
          </div>
          <div className="text-[11px] text-stone-500">
            {todaySheets.length} classes marked
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Fees Collected</div>
          <div className="mt-1 text-xl font-extrabold text-evergreen-900">
            {canViewAccounts ? formatCurrency(totalFeesCollected) : '—'}
          </div>
          <div className="text-[11px] text-stone-500">
            {canViewAccounts ? `${feePayments.length} receipts` : 'Accounts only'}
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Active Staff</div>
          <div className="mt-1 text-2xl font-extrabold text-evergreen-900">{activeStaff}</div>
          <div className="text-[11px] text-stone-500">{staff.length} total profiles</div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-stone-500">Exams Created</div>
          <div className="mt-1 text-2xl font-extrabold text-evergreen-900">{exams.length}</div>
          <div className="text-[11px] text-stone-500">{notices.length} active notices</div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div>
        <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-evergreen-900">
          Quick Modules
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {quickActions
            .filter((q) => q.show)
            .map((action) => (
              <button
                key={action.view}
                type="button"
                onClick={() => onNavigate(action.view)}
                className="group flex flex-col items-start rounded-xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:border-evergreen-700 hover:bg-evergreen-50/40 hover:shadow-md"
              >
                <div className="rounded-lg bg-evergreen-50 p-2 group-hover:bg-evergreen-100">
                  {action.icon}
                </div>
                <div className="mt-3 text-xs font-extrabold text-stone-900">{action.label}</div>
                <div className="mt-0.5 text-[11px] text-stone-500">{action.desc}</div>
              </button>
            ))}
        </div>
      </div>

      {/* Bottom Panels */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Recent Admissions */}
        <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-evergreen-950">Recent Admissions</h3>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="inline-flex items-center gap-1 text-xs font-bold text-evergreen-800 hover:underline"
            >
              View Register <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {recentAdmissions.length === 0 ? (
            <div className="rounded-lg bg-stone-50 p-6 text-center text-xs text-stone-500">
              {isSignedIn
                ? 'No admission records yet. Submit a form or load sample records.'
                : 'Sign in with Google to view live student and admission records.'}
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {recentAdmissions.map((r) => {
                const st = r.officeUse?.status || 'Pending';
                return (
                  <div key={r.id || r.formNo} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="truncate font-bold text-stone-900">{r.studentName}</div>
                      <div className="text-[11px] text-stone-500">
                        {r.formNo} • {r.classToBeAdmitted} ({r.section || 'A'})
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        st === 'Granted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : st === 'Rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {st === 'Granted' ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Granted
                        </span>
                      ) : (
                        st
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {classDistribution.length > 0 && (
            <div className="mt-5 border-t border-stone-100 pt-4">
              <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-stone-500">
                Enrollment by Class
              </div>
              <div className="flex flex-wrap gap-2">
                {classDistribution.map(([cls, count]) => (
                  <span
                    key={cls}
                    className="rounded-full bg-evergreen-50 px-3 py-1 text-xs font-bold text-evergreen-900 ring-1 ring-evergreen-700/20"
                  >
                    {cls}: {count}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* School Notices */}
        <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-evergreen-950">
              <Bell className="h-4 w-4 text-evergreen-800" />
              Latest Notices
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('notices')}
              className="text-xs font-bold text-evergreen-800 hover:underline"
            >
              See all
            </button>
          </div>
          {pinnedNotices.length === 0 ? (
            <div className="rounded-lg bg-stone-50 p-6 text-center text-xs text-stone-500">
              No school circulars posted yet.
            </div>
          ) : (
            <div className="space-y-3">
              {pinnedNotices.map((n) => (
                <div key={n.id} className="rounded-lg border border-stone-200 bg-stone-50/70 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1 text-xs font-bold text-stone-900">
                      {n.pinned && <Pin className="h-3 w-3 shrink-0 text-gold-600" />}
                      <span className="line-clamp-1">{n.title}</span>
                    </div>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        n.priority === 'Urgent'
                          ? 'bg-red-100 text-red-800'
                          : n.priority === 'Important'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-evergreen-100 text-evergreen-900'
                      }`}
                    >
                      {n.category}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-stone-600">{n.body}</p>
                  <div className="mt-1 text-[10px] text-stone-400">
                    {formatDateDisplay(n.publishDate)} • {n.audience}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
