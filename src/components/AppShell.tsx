import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Database,
  ExternalLink,
  FileBarChart2,
  IdCard,
  IndianRupee,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { AppView, UserRole } from '../types/admission';
import { SCHOOL_INFO } from '../lib/constants';

interface AppShellProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  user: User | null;
  role: UserRole;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onNewForm: () => void;
  counts: {
    students: number;
    pendingAdmissions: number;
    notices: number;
  };
  showExternalSignInLink: boolean;
  children: React.ReactNode;
}

interface NavGroup {
  title: string;
  items: {
    id: AppView;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    roles?: UserRole[]; // omitted = visible to all (including signed-out preview)
  }[];
}

export const AppShell: React.FC<AppShellProps> = ({
  activeView,
  onSelectView,
  user,
  role,
  authLoading,
  onSignIn,
  onSignOut,
  onNewForm,
  counts,
  showExternalSignInLink,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navGroups: NavGroup[] = [
    {
      title: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: 'notices', label: 'Notices & Circulars', icon: <Bell className="h-4 w-4" />, badge: user && counts.notices > 0 ? counts.notices : undefined },
      ],
    },
    {
      title: 'Admissions & Students',
      items: [
        { id: 'form', label: 'Admission Form', icon: <ClipboardList className="h-4 w-4" /> },
        { id: 'register', label: 'Student Register', icon: <BookOpen className="h-4 w-4" />, badge: user && counts.students > 0 ? counts.students : undefined },
        { id: 'database', label: 'Student Database', icon: <Database className="h-4 w-4" /> },
        { id: 'idcards', label: 'ID Cards', icon: <IdCard className="h-4 w-4" /> },
      ],
    },
    {
      title: 'Academics',
      items: [
        { id: 'attendance', label: 'Daily Attendance', icon: <ClipboardCheck className="h-4 w-4" /> },
        { id: 'exams', label: 'Exams & Report Cards', icon: <Award className="h-4 w-4" /> },
        { id: 'timetable', label: 'Class Timetable', icon: <CalendarClock className="h-4 w-4" /> },
      ],
    },
    {
      title: 'Administration',
      items: [
        { id: 'fees', label: 'Fees & Receipts', icon: <IndianRupee className="h-4 w-4" />, roles: ['Admin', 'Developer', 'Accountant', ''] },
        { id: 'reports', label: 'Reports', icon: <FileBarChart2 className="h-4 w-4" /> },
        { id: 'staff', label: 'Teachers & Staff', icon: <Users className="h-4 w-4" /> },
        { id: 'settings', label: 'Settings & Roles', icon: <Settings className="h-4 w-4" /> },
      ],
    },
  ];

  const standaloneUrl = typeof window !== 'undefined' ? window.location.href : '#';

  const handleSelect = (view: AppView) => {
    onSelectView(view);
    setMobileOpen(false);
  };

  const roleBadgeLabel =
    role === 'Admin'
      ? 'Admin / Principal'
      : role === 'Developer'
        ? 'Developer (2nd Admin)'
        : role === 'Teacher'
          ? 'Teacher'
          : role === 'Accountant'
            ? 'Accountant'
            : user
              ? 'Pending Role'
              : '';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-evergreen-900 text-white">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-evergreen-800 px-4 py-4">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-3 text-left"
        >
          <img
            src="/assets/school-crest.png"
            alt="M.G. Evergreen Crest"
            className="h-10 w-10 rounded-full border-2 border-gold-500 bg-white object-contain p-0.5 shadow"
          />
          <div className="leading-tight">
            <div className="text-sm font-extrabold tracking-wide text-white">
              {SCHOOL_INFO.shortName}
            </div>
            <div className="text-[10px] font-medium text-gold-200">
              School Management • Estd. {SCHOOL_INFO.estd}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded p-1 text-evergreen-100 hover:bg-evergreen-800 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.title}>
            <div className="mb-1.5 px-2.5 text-[10px] font-extrabold uppercase tracking-widest text-evergreen-100/50">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                if (item.roles && user && role && !item.roles.includes(role)) {
                  return null;
                }
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-gold-500 text-evergreen-950 shadow-sm'
                        : 'text-evergreen-50/90 hover:bg-evergreen-800/80 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                          active
                            ? 'bg-evergreen-950 text-gold-100'
                            : 'bg-evergreen-800 text-gold-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User Card */}
      <div className="border-t border-evergreen-800 p-3">
        {user ? (
          <div className="rounded-lg bg-evergreen-950/60 p-2.5">
            <div className="flex items-center gap-2.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="h-8 w-8 rounded-full border border-gold-500/70 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-500 text-xs font-bold text-evergreen-950">
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-white">
                  {user.displayName || 'School Staff'}
                </div>
                <div className="flex items-center gap-1 text-[10px] text-gold-200">
                  <ShieldCheck className="h-3 w-3 shrink-0" />
                  <span className="truncate">{roleBadgeLabel}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                className="rounded p-1.5 text-evergreen-100 hover:bg-evergreen-800 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authLoading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-evergreen-950 shadow transition hover:bg-gold-50"
          >
            <LogIn className="h-4 w-4" />
            {authLoading ? 'Loading...' : 'Sign in with Google'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-stone-100">
      {/* Desktop Sidebar */}
      <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-evergreen-950/20 shadow-lg lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex h-dvh lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative h-dvh w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Top Bar */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-stone-200 bg-white/95 px-4 py-2.5 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-stone-200 p-1.5 text-evergreen-900 hover:bg-stone-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="leading-tight">
              <div className="text-xs font-extrabold tracking-wide text-evergreen-950 sm:text-sm">
                {SCHOOL_INFO.name}
              </div>
              <div className="text-[11px] text-stone-500">
                Nursery to Class XII • Tuishimi, Tengnoupal, P.O. Pallel, Manipur
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {showExternalSignInLink && !user && (
              <a
                href={standaloneUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1 rounded-md border border-gold-500/60 bg-gold-50 px-2.5 py-1.5 text-xs font-bold text-evergreen-900 hover:bg-gold-100 sm:inline-flex"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in Browser to Sign In
              </a>
            )}
            <button
              type="button"
              onClick={onNewForm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-evergreen-900"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Admission</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 pb-10">{children}</main>

        {/* Footer */}
        <footer className="no-print border-t border-stone-200 bg-white px-4 py-3 text-center text-xs text-stone-500">
          <strong>{SCHOOL_INFO.name}</strong> — {SCHOOL_INFO.addressLine1}{' '}
          {SCHOOL_INFO.addressLine2} • {SCHOOL_INFO.motto} • Estd. {SCHOOL_INFO.estd}
        </footer>
      </div>
    </div>
  );
};
