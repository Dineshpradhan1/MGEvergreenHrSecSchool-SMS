import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  deleteAdmission,
  saveAdmission,
  saveSettings,
  seedSampleAdmissions,
  subscribeAdmissions,
  subscribeSettings,
  updateAdmissionDocuments,
  updateAdmissionOfficeUse,
} from './lib/admissionService';
import {
  createExam,
  deleteExam,
  deleteFeePayment,
  deleteNotice,
  deleteStaffMember,
  deleteStaffRole,
  recordFeePayment,
  resolveUserRole,
  saveAttendanceSheet,
  saveFeeStructure,
  saveNotice,
  saveStaffMember,
  saveStaffRole,
  saveStudentMarks,
  saveTimetable,
  subscribeAttendance,
  subscribeExamMarks,
  subscribeExams,
  subscribeFeePayments,
  subscribeFeeStructures,
  subscribeNotices,
  subscribeStaff,
  subscribeStaffPrivate,
  subscribeStaffRoles,
  subscribeTimetables,
  updateFeePayment,
} from './lib/smsService';
import { createBlankAdmission, DEFAULT_SETTINGS, isAdminRole } from './lib/constants';
import {
  AdmissionRecord,
  AppView,
  AttendanceRecord,
  DocumentChecklist,
  ExamMarkRecord,
  ExamRecord,
  FeePayment,
  FeeStructure,
  NoticeRecord,
  OfficeUseData,
  SchoolSettings,
  StaffMember,
  StaffRoleRecord,
  TimetableRecord,
  UserRole,
} from './types/admission';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { AdmissionFormView } from './components/AdmissionFormView';
import { RegisterView } from './components/RegisterView';
import { DatabaseView } from './components/DatabaseView';
import { IdCardsView } from './components/IdCardsView';
import { AttendanceView } from './components/AttendanceView';
import { FeesView } from './components/FeesView';
import { ExamsView } from './components/ExamsView';
import { StaffView } from './components/StaffView';
import { TimetableView } from './components/TimetableView';
import { NoticesView } from './components/NoticesView';
import { ReportsView } from './components/ReportsView';
import { SettingsRolesView } from './components/SettingsRolesView';
import { StudentProfileModal } from './components/StudentProfileModal';
import { StudentAccountModal } from './components/StudentAccountModal';

type Toast = { type: 'success' | 'error'; message: string };

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>('');
  const [authLoading, setAuthLoading] = useState(true);

  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [admissionsLoading, setAdmissionsLoading] = useState(false);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [feePayments, setFeePayments] = useState<FeePayment[]>([]);
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [examMarks, setExamMarks] = useState<ExamMarkRecord[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [staffPrivate, setStaffPrivate] = useState<Record<string, { phone: string; email: string; monthlySalary: number }>>({});
  const [timetables, setTimetables] = useState<TimetableRecord[]>([]);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [staffRoles, setStaffRoles] = useState<StaffRoleRecord[]>([]);

  const [settings, setSettings] = useState<SchoolSettings>({
    ...DEFAULT_SETTINGS,
    ownerId: '',
    updatedAt: '',
  });
  const [form, setForm] = useState<AdmissionRecord>(() =>
    createBlankAdmission('', DEFAULT_SETTINGS)
  );
  const [saving, setSaving] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<AdmissionRecord | null>(null);
  const [accountStudent, setAccountStudent] = useState<AdmissionRecord | null>(null);
  const [idCardStudentId, setIdCardStudentId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [showExternalSignInLink, setShowExternalSignInLink] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  });

  const formatToastMessage = (message: string) => {
    const trimmed = message.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed) as { error?: string; operationType?: string; path?: string };
        if (parsed.error) {
          const context = [parsed.operationType, parsed.path].filter(Boolean).join(' ');
          return context ? `${parsed.error} (${context})` : parsed.error;
        }
      } catch {
        // Fall through to raw message
      }
    }
    return message;
  };

  const showToast = (type: Toast['type'], message: string) => {
    const clean = formatToastMessage(message);
    setToast({ type, message: clean });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === clean ? null : prev));
    }, 5500);
  };

  useEffect(() => {
    let unsubs: (() => void)[] = [];
    let cancelled = false;

    const cleanup = () => {
      unsubs.forEach((fn) => fn());
      unsubs = [];
    };

    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      cleanup();
      setUser(currentUser);

      if (!currentUser) {
        setRole('');
        setAuthLoading(false);
        setAdmissions([]);
        setAttendance([]);
        setFeePayments([]);
        setFeeStructures([]);
        setExams([]);
        setExamMarks([]);
        setStaff([]);
        setStaffPrivate({});
        setTimetables([]);
        setNotices([]);
        setStaffRoles([]);
        setAdmissionsLoading(false);
        return;
      }

      const resolvedRole = await resolveUserRole(currentUser.email, currentUser.emailVerified);
      if (cancelled) return;
      setRole(resolvedRole);
      setAuthLoading(false);

      if (!resolvedRole) {
        setAdmissionsLoading(false);
        return;
      }

      const handleErr = (label: string) => (err: Error) => {
        showToast('error', `Unable to load ${label}: ${err.message}`);
      };

      setAdmissionsLoading(true);
      unsubs.push(
        subscribeAdmissions(
          (data) => {
            setAdmissions(data);
            setAdmissionsLoading(false);
            setSelectedStudent((prev) =>
              prev?.id ? data.find((r) => r.id === prev.id) ?? null : null
            );
          },
          (err) => {
            setAdmissionsLoading(false);
            handleErr('admissions')(err);
          }
        )
      );

      unsubs.push(
        subscribeSettings(
          currentUser.uid,
          (nextSettings) => {
            setSettings(nextSettings);
            setForm((prev) => {
              if (prev.id || prev.studentName.trim()) return prev;
              return createBlankAdmission(currentUser.uid, nextSettings, prev.classToBeAdmitted);
            });
          },
          handleErr('settings')
        )
      );

      unsubs.push(subscribeAttendance(setAttendance, handleErr('attendance')));
      unsubs.push(subscribeExams(setExams, handleErr('exams')));
      unsubs.push(subscribeExamMarks(setExamMarks, handleErr('exam marks')));
      unsubs.push(subscribeStaff(setStaff, handleErr('staff')));
      unsubs.push(subscribeTimetables(setTimetables, handleErr('timetables')));
      unsubs.push(subscribeNotices(setNotices, handleErr('notices')));

      if (isAdminRole(resolvedRole) || resolvedRole === 'Accountant') {
        unsubs.push(subscribeFeePayments(setFeePayments, handleErr('fee payments')));
        unsubs.push(subscribeFeeStructures(setFeeStructures, handleErr('fee structures')));
        unsubs.push(subscribeStaffPrivate(setStaffPrivate, handleErr('staff payroll')));
      }
      if (isAdminRole(resolvedRole)) {
        unsubs.push(subscribeStaffRoles(setStaffRoles, handleErr('staff roles')));
      }
    });

    return () => {
      cancelled = true;
      unsubAuth();
      cleanup();
    };
  }, []);

  const handleSignIn = async (): Promise<User | null> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      showToast('success', `Signed in as ${result.user.displayName || result.user.email}`);
      return result.user;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setShowExternalSignInLink(true);
      }
      const msg =
        code === 'auth/unauthorized-domain'
          ? 'Sign-in domain is still propagating. Please reload in a moment or open in a new browser tab.'
          : code === 'auth/popup-blocked'
            ? 'Popup blocked by browser. Use "Open in Browser to Sign In" in the top bar.'
            : err instanceof Error
              ? err.message
              : 'Sign-in cancelled.';
      showToast('error', msg);
      return null;
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('success', 'Signed out.');
  };

  const handleNewForm = () => {
    setForm(createBlankAdmission(user?.uid || '', settings));
    setActiveView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveForm = async () => {
    let activeUser = auth.currentUser;
    if (!activeUser) {
      activeUser = await handleSignIn();
      if (!activeUser) return;
    }
    setSaving(true);
    try {
      const isUpdate = Boolean(form.id);
      await saveAdmission({ ...form, ownerId: form.ownerId || activeUser.uid }, isUpdate ? undefined : settings);
      showToast(
        'success',
        isUpdate
          ? `Updated record for ${form.studentName}.`
          : `Saved admission form ${form.formNo} for ${form.studentName}.`
      );
      if (!isUpdate) {
        setForm(
          createBlankAdmission(activeUser.uid, {
            ...settings,
            nextFormNumber: (settings.nextFormNumber || 1) + 1,
          })
        );
      } else {
        setActiveView('register');
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save admission record.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditRecord = (record: AdmissionRecord) => {
    setSelectedStudent(null);
    setForm({ ...record });
    setActiveView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrintForm = (record: AdmissionRecord) => {
    setSelectedStudent(null);
    setForm({ ...record });
    setActiveView('form');
    window.setTimeout(() => window.print(), 250);
  };

  const wrapAction = async (fn: () => Promise<void>, successMsg?: string) => {
    try {
      await fn();
      if (successMsg) showToast('success', successMsg);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Operation failed.');
    }
  };

  const pendingAdmissions = admissions.filter(
    (a) => (a.officeUse?.status || 'Pending') === 'Pending'
  ).length;

  return (
    <AppShell
      activeView={activeView}
      onSelectView={setActiveView}
      user={user}
      role={role}
      authLoading={authLoading}
      onSignIn={handleSignIn}
      onSignOut={handleSignOut}
      onNewForm={handleNewForm}
      counts={{
        students: admissions.length,
        pendingAdmissions,
        notices: notices.length,
      }}
      showExternalSignInLink={showExternalSignInLink}
    >
      {/* Toast */}
      {toast && (
        <div
          className="no-print fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-md items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold shadow-xl sm:bottom-5 sm:right-5"
          style={{
            backgroundColor: toast.type === 'success' ? '#0a4227' : '#7f1d1d',
            borderColor: toast.type === 'success' ? '#d4a017' : '#fca5a5',
            color: '#ffffff',
          }}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-200" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-200" />
          )}
          <span className="min-w-0 flex-1 break-words text-xs leading-snug sm:text-sm">
            {toast.message}
          </span>
          <button type="button" onClick={() => setToast(null)} className="shrink-0 opacity-80 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {activeView === 'dashboard' && (
        <DashboardView
          isSignedIn={Boolean(user)}
          role={role}
          userEmail={user?.email || ''}
          onSignIn={handleSignIn}
          onNavigate={setActiveView}
          onNewForm={handleNewForm}
          onSeedSamples={() =>
            wrapAction(async () => {
              const count = await seedSampleAdmissions(settings.activeSession || DEFAULT_SETTINGS.activeSession);
              showToast('success', `Loaded ${count} sample student records (Nursery–XII).`);
            })
          }
          admissions={admissions}
          attendance={attendance}
          feePayments={feePayments}
          exams={exams}
          staff={staff}
          notices={notices}
        />
      )}

      {activeView === 'form' && (
        <AdmissionFormView
          form={form}
          onChange={setForm}
          onSave={handleSaveForm}
          onReset={handleNewForm}
          saving={saving}
          isEditing={Boolean(form.id)}
          isSignedIn={Boolean(user)}
          formFee={settings.formFee}
        />
      )}

      {activeView === 'register' && (
        <RegisterView
          records={admissions}
          loading={admissionsLoading}
          isSignedIn={Boolean(user)}
          onSignIn={handleSignIn}
          onNewForm={handleNewForm}
          onView={(r) => setSelectedStudent(r)}
          onEdit={handleEditRecord}
          onOpenAccount={(r) => setAccountStudent(r)}
          onOpenIdCard={(r) => {
            setIdCardStudentId(r.id || null);
            setActiveView('idcards');
          }}
          onPrintForm={handlePrintForm}
          onDelete={(id) => wrapAction(() => deleteAdmission(id), 'Admission record deleted.')}
          onSeedSamples={() =>
            wrapAction(async () => {
              const count = await seedSampleAdmissions(settings.activeSession || DEFAULT_SETTINGS.activeSession);
              showToast('success', `Loaded ${count} sample student records (Nursery–XII).`);
            })
          }
        />
      )}

      {activeView === 'database' && (
        <DatabaseView
          records={admissions}
          settings={settings}
          isSignedIn={Boolean(user)}
          onSignIn={handleSignIn}
          onViewStudent={(r) => setSelectedStudent(r)}
          onOpenAccount={(r) => setAccountStudent(r)}
          onSaveSettings={(next) => wrapAction(() => saveSettings(next), 'School settings saved.')}
          onSeedSamples={() =>
            wrapAction(async () => {
              const count = await seedSampleAdmissions(settings.activeSession || DEFAULT_SETTINGS.activeSession);
              showToast('success', `Loaded ${count} sample student records.`);
            })
          }
        />
      )}

      {activeView === 'idcards' && (
        <IdCardsView
          records={admissions}
          loading={admissionsLoading}
          isSignedIn={Boolean(user)}
          activeSession={settings.activeSession}
          initialStudentId={idCardStudentId}
          onClearInitialStudent={() => setIdCardStudentId(null)}
          onSignIn={handleSignIn}
        />
      )}

      {activeView === 'attendance' && (
        <AttendanceView
          isSignedIn={Boolean(user)}
          role={role}
          session={settings.activeSession}
          students={admissions}
          sheets={attendance}
          onSignIn={handleSignIn}
          onSaveSheet={(sheet, createdAt) =>
            wrapAction(() => saveAttendanceSheet(sheet, createdAt), `Attendance saved for ${sheet.className} (${sheet.section}).`)
          }
        />
      )}

      {activeView === 'fees' && (
        <FeesView
          isSignedIn={Boolean(user)}
          role={role}
          settings={settings}
          students={admissions}
          payments={feePayments}
          structures={feeStructures}
          onSignIn={handleSignIn}
          onRecordPayment={(payment) =>
            wrapAction(async () => {
              await recordFeePayment(payment);
            }, `Receipt ${payment.receiptNo} recorded.`)
          }
          onUpdatePayment={(id, updates) =>
            wrapAction(() => updateFeePayment(id, updates), `Receipt ${updates.receiptNo} updated.`)
          }
          onDeletePayment={(id) => wrapAction(() => deleteFeePayment(id), 'Fee receipt deleted.')}
          onSaveStructure={(s) =>
            wrapAction(() => saveFeeStructure(s), `Fee structure saved for ${s.className}.`)
          }
        />
      )}

      {activeView === 'exams' && (
        <ExamsView
          isSignedIn={Boolean(user)}
          role={role}
          session={settings.activeSession}
          students={admissions}
          exams={exams}
          marks={examMarks}
          onSignIn={handleSignIn}
          onCreateExam={(ex) =>
            wrapAction(async () => {
              await createExam(ex);
            }, `Exam "${ex.name}" created.`)
          }
          onDeleteExam={(id) => wrapAction(() => deleteExam(id), 'Exam deleted.')}
          onSaveMarks={(rec, createdAt) =>
            wrapAction(() => saveStudentMarks(rec, createdAt), `Marks saved for ${rec.studentName}.`)
          }
        />
      )}

      {activeView === 'staff' && (
        <StaffView
          isSignedIn={Boolean(user)}
          role={role}
          staff={staff}
          staffPrivate={staffPrivate}
          onSignIn={handleSignIn}
          onSaveStaff={(m, priv) => wrapAction(() => saveStaffMember(m, priv), `Staff profile saved for ${m.name}.`)}
          onDeleteStaff={(id) => wrapAction(() => deleteStaffMember(id), 'Staff record deleted.')}
        />
      )}

      {activeView === 'timetable' && (
        <TimetableView
          isSignedIn={Boolean(user)}
          role={role}
          session={settings.activeSession}
          timetables={timetables}
          onSignIn={handleSignIn}
          onSaveTimetable={(tt, createdAt) =>
            wrapAction(() => saveTimetable(tt, createdAt), `Timetable saved for ${tt.className} (${tt.section}).`)
          }
        />
      )}

      {activeView === 'notices' && (
        <NoticesView
          isSignedIn={Boolean(user)}
          role={role}
          notices={notices}
          onSignIn={handleSignIn}
          onSaveNotice={(n) => wrapAction(() => saveNotice(n), 'Notice published.')}
          onDeleteNotice={(id) => wrapAction(() => deleteNotice(id), 'Notice deleted.')}
        />
      )}

      {activeView === 'reports' && (
        <ReportsView
          isSignedIn={Boolean(user)}
          role={role}
          activeSession={settings.activeSession}
          students={admissions}
          payments={feePayments}
          structures={feeStructures}
          attendance={attendance}
          exams={exams}
          examMarks={examMarks}
          onSignIn={handleSignIn}
          onOpenAccount={(r) => setAccountStudent(r)}
        />
      )}

      {activeView === 'settings' && (
        <SettingsRolesView
          isSignedIn={Boolean(user)}
          role={role}
          settings={settings}
          staffRoles={staffRoles}
          onSignIn={handleSignIn}
          onSaveSettings={(next) => wrapAction(() => saveSettings(next), 'School settings saved.')}
          onSaveStaffRole={(sr) =>
            wrapAction(() => saveStaffRole(sr), `${sr.role} access granted to ${sr.email}.`)
          }
          onDeleteStaffRole={(email) =>
            wrapAction(() => deleteStaffRole(email), `Access revoked for ${email}.`)
          }
        />
      )}

      {selectedStudent && (
        <StudentProfileModal
          record={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onEdit={handleEditRecord}
          onOpenAccount={(r) => {
            setSelectedStudent(null);
            setAccountStudent(r);
          }}
          onOpenIdCard={(r) => {
            setSelectedStudent(null);
            setIdCardStudentId(r.id || null);
            setActiveView('idcards');
          }}
          onPrint={handlePrintForm}
          onDelete={(id) => wrapAction(() => deleteAdmission(id), 'Admission record deleted.')}
          onSaveOfficeUse={(id, officeUse: OfficeUseData, admNo?: string) =>
            wrapAction(() => updateAdmissionOfficeUse(id, officeUse, admNo), `Admission status updated to ${officeUse.status}.`)
          }
          onSaveDocuments={async (id, docs: DocumentChecklist) => {
            try {
              await updateAdmissionDocuments(id, docs);
            } catch (err) {
              showToast('error', err instanceof Error ? err.message : 'Failed to update document status.');
              throw err;
            }
          }}
        />
      )}

      {accountStudent && (
        <StudentAccountModal
          student={accountStudent}
          role={role}
          settings={settings}
          allPayments={feePayments}
          structures={feeStructures}
          onClose={() => setAccountStudent(null)}
          onRecordPayment={(payment) =>
            wrapAction(async () => {
              await recordFeePayment(payment);
            }, `Receipt ${payment.receiptNo} recorded.`)
          }
          onUpdatePayment={(id, updates) =>
            wrapAction(() => updateFeePayment(id, updates), `Receipt ${updates.receiptNo} updated.`)
          }
          onDeletePayment={(id) => wrapAction(() => deleteFeePayment(id), 'Fee receipt deleted.')}
        />
      )}
    </AppShell>
  );
}
