import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import {
  AttendanceRecord,
  ExamMarkRecord,
  ExamRecord,
  FeePayment,
  FeeStructure,
  NoticeRecord,
  SchoolClass,
  StaffMember,
  StaffRoleRecord,
  TimetableRecord,
  UserRole,
} from '../types/admission';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { ADMIN_EMAIL, classToKey, getDefaultFeeForClass } from './constants';

// ---------------- ROLE RESOLUTION ----------------
export async function resolveUserRole(email?: string | null, emailVerified?: boolean): Promise<UserRole> {
  if (!email) return '';
  const normalized = email.trim().toLowerCase();
  if (normalized === ADMIN_EMAIL && emailVerified) {
    return 'Admin';
  }
  if (!emailVerified) return '';
  try {
    const snap = await getDoc(doc(db, 'staffRoles', normalized));
    if (snap.exists()) {
      const role = snap.data().role;
      if (role === 'Teacher' || role === 'Accountant' || role === 'Developer') return role;
    }
    return '';
  } catch {
    return '';
  }
}

export function subscribeStaffRoles(
  onData: (rows: StaffRoleRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'staffRoles'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as StaffRoleRecord), id: d.id }));
      rows.sort((a, b) => a.email.localeCompare(b.email));
      onData(rows);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'staffRoles'); } catch (e) { onError(e as Error); }
    }
  );
}

export async function saveStaffRole(record: Omit<StaffRoleRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const email = record.email.trim().toLowerCase();
  const now = new Date().toISOString();
  const ref = doc(db, 'staffRoles', email);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        displayName: record.displayName.trim(),
        role: record.role,
        assignedClass: record.assignedClass.trim(),
        updatedAt: now,
      });
    } else {
      await setDoc(ref, {
        email,
        displayName: record.displayName.trim(),
        role: record.role,
        assignedClass: record.assignedClass.trim(),
        createdBy: user.uid,
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `staffRoles/${email}`);
  }
}

export async function deleteStaffRole(email: string) {
  const id = email.trim().toLowerCase();
  try {
    await deleteDoc(doc(db, 'staffRoles', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staffRoles/${id}`);
  }
}

// ---------------- ATTENDANCE ----------------
export function subscribeAttendance(
  onData: (rows: AttendanceRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'attendance'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as AttendanceRecord), id: d.id }));
      rows.sort((a, b) => b.date.localeCompare(a.date));
      onData(rows);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'attendance'); } catch (e) { onError(e as Error); }
    }
  );
}

export async function saveAttendanceSheet(sheet: Omit<AttendanceRecord, 'id' | 'markedBy' | 'markedByName' | 'createdAt' | 'updatedAt'>, existingCreatedAt?: string) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const id = `${sheet.date}_${classToKey(sheet.className)}_${sheet.section}`;
  const now = new Date().toISOString();
  try {
    await setDoc(doc(db, 'attendance', id), {
      date: sheet.date,
      className: sheet.className,
      section: sheet.section,
      session: sheet.session,
      records: sheet.records,
      notes: sheet.notes.trim(),
      markedBy: user.uid,
      markedByName: user.displayName || user.email || 'Staff',
      createdAt: existingCreatedAt || now,
      updatedAt: now,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `attendance/${id}`);
  }
}

// ---------------- FEES & STRUCTURES ----------------
export function subscribeFeeStructures(
  onData: (rows: FeeStructure[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'feeStructures'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as FeeStructure), id: d.id }));
      onData(rows);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'feeStructures'); } catch (e) { onError(e as Error); }
    }
  );
}

export async function saveFeeStructure(structure: Omit<FeeStructure, 'id' | 'updatedBy' | 'updatedAt'>) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const id = classToKey(structure.className);
  const customItems = (structure.customItems || [])
    .map((item) => ({
      name: String(item.name || '').trim().slice(0, 80),
      amount: Math.max(0, Math.min(500000, Math.round(Number(item.amount) || 0))),
      frequency:
        item.frequency === 'Monthly' || item.frequency === 'Annual' || item.frequency === 'One-time'
          ? item.frequency
          : ('One-time' as const),
    }))
    .filter((item) => item.name.length > 0)
    .slice(0, 15);
  try {
    await setDoc(doc(db, 'feeStructures', id), {
      className: structure.className,
      admissionFee: Math.max(0, Math.round(Number(structure.admissionFee) || 0)),
      monthlyTuition: Math.max(0, Math.round(Number(structure.monthlyTuition) || 0)),
      examFee: Math.max(0, Math.round(Number(structure.examFee) || 0)),
      annualCharges: Math.max(0, Math.round(Number(structure.annualCharges) || 0)),
      transportFee: Math.max(0, Math.round(Number(structure.transportFee) || 0)),
      customItems,
      updatedBy: user.uid,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `feeStructures/${id}`);
  }
}

export function getEffectiveFeeStructure(className: SchoolClass, list: FeeStructure[]): FeeStructure {
  const found = list.find((s) => s.className === className);
  if (found) return { ...found, customItems: Array.isArray(found.customItems) ? found.customItems : [] };
  return {
    className,
    ...getDefaultFeeForClass(className),
    customItems: [],
    updatedBy: '',
    updatedAt: '',
  };
}

export function subscribeFeePayments(
  onData: (rows: FeePayment[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'feePayments'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as FeePayment), id: d.id }));
      rows.sort((a, b) => (b.paymentDate || b.createdAt).localeCompare(a.paymentDate || a.createdAt));
      onData(rows);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'feePayments'); } catch (e) { onError(e as Error); }
    }
  );
}

export async function recordFeePayment(
  payment: Omit<FeePayment, 'id' | 'recordedBy' | 'recordedByName' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const now = new Date().toISOString();
  const gross = Math.max(0, Math.round(Number(payment.amount) || 0));
  const disc = Math.min(gross, Math.max(0, Math.round(Number(payment.discount) || 0)));
  try {
    const ref = await addDoc(collection(db, 'feePayments'), {
      ...payment,
      bookReceiptNo: (payment.bookReceiptNo || '').trim(),
      amount: gross,
      discount: disc,
      remarks: payment.remarks.trim(),
      recordedBy: user.uid,
      recordedByName: user.displayName || user.email || 'Accounts',
      createdAt: now,
      updatedAt: now,
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'feePayments');
  }
}

export async function updateFeePayment(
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
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const gross = Math.max(0, Math.round(Number(updates.amount) || 0));
  const disc = Math.min(gross, Math.max(0, Math.round(Number(updates.discount) || 0)));
  try {
    await updateDoc(doc(db, 'feePayments', id), {
      receiptNo: updates.receiptNo.trim(),
      bookReceiptNo: (updates.bookReceiptNo || '').trim(),
      studentName: updates.studentName.trim().toUpperCase(),
      admNo: updates.admNo.trim(),
      className: updates.className,
      section: updates.section,
      session: updates.session.trim(),
      category: updates.category,
      monthLabel: updates.monthLabel,
      amount: gross,
      discount: disc,
      paymentMode: updates.paymentMode,
      paymentDate: updates.paymentDate,
      remarks: updates.remarks.trim(),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `feePayments/${id}`);
  }
}

export async function deleteFeePayment(id: string) {
  try {
    await deleteDoc(doc(db, 'feePayments', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `feePayments/${id}`);
  }
}

// ---------------- EXAMS & MARKS ----------------
export function subscribeExams(
  onData: (rows: ExamRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'exams'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as ExamRecord), id: d.id }));
      rows.sort((a, b) => (b.startDate || b.createdAt).localeCompare(a.startDate || a.createdAt));
      onData(rows);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'exams'); } catch (e) { onError(e as Error); }
    }
  );
}

export async function createExam(
  exam: Omit<ExamRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const now = new Date().toISOString();
  try {
    const ref = await addDoc(collection(db, 'exams'), {
      ...exam,
      name: exam.name.trim(),
      term: exam.term.trim(),
      createdBy: user.uid,
      createdAt: now,
      updatedAt: now,
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'exams');
  }
}

export async function deleteExam(id: string) {
  try {
    await deleteDoc(doc(db, 'exams', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `exams/${id}`);
  }
}

export function subscribeExamMarks(
  onData: (rows: ExamMarkRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'examMarks'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as ExamMarkRecord), id: d.id }));
      onData(rows);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'examMarks'); } catch (e) { onError(e as Error); }
    }
  );
}

export async function saveStudentMarks(
  record: Omit<ExamMarkRecord, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  existingCreatedAt?: string
) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const id = `${record.examId}_${record.studentId}`;
  const now = new Date().toISOString();
  try {
    await setDoc(doc(db, 'examMarks', id), {
      ...record,
      remarks: record.remarks.trim(),
      updatedBy: user.uid,
      createdAt: existingCreatedAt || now,
      updatedAt: now,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `examMarks/${id}`);
  }
}

// ---------------- STAFF DIRECTORY & PRIVATE PAYROLL ----------------
export function subscribeStaff(
  onData: (rows: StaffMember[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'staff'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as StaffMember), id: d.id }));
      rows.sort((a, b) => a.name.localeCompare(b.name));
      onData(rows);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'staff'); } catch (e) { onError(e as Error); }
    }
  );
}

export function subscribeStaffPrivate(
  onData: (rows: Record<string, { phone: string; email: string; monthlySalary: number }>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'staffPrivate'),
    (snap) => {
      const map: Record<string, { phone: string; email: string; monthlySalary: number }> = {};
      for (const d of snap.docs) {
        const data = d.data();
        map[d.id] = {
          phone: String(data.phone || ''),
          email: String(data.email || ''),
          monthlySalary: Number(data.monthlySalary || 0),
        };
      }
      onData(map);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'staffPrivate'); } catch (e) { onError(e as Error); }
    }
  );
}

export async function saveStaffMember(
  member: Omit<StaffMember, 'createdBy' | 'createdAt' | 'updatedAt'>,
  priv?: { phone: string; email: string; monthlySalary: number }
) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const now = new Date().toISOString();
  const { id, ...rest } = member;
  const payload = {
    employeeId: rest.employeeId.trim().toUpperCase(),
    name: rest.name.trim(),
    designation: rest.designation.trim(),
    department: rest.department,
    subjects: rest.subjects.trim(),
    classTeacherOf: rest.classTeacherOf.trim(),
    qualification: rest.qualification.trim(),
    joiningDate: rest.joiningDate,
    status: rest.status,
    updatedAt: now,
  };
  try {
    let staffId = id;
    if (staffId) {
      await updateDoc(doc(db, 'staff', staffId), payload);
    } else {
      const ref = await addDoc(collection(db, 'staff'), {
        ...payload,
        createdBy: user.uid,
        createdAt: now,
      });
      staffId = ref.id;
    }
    if (priv && staffId) {
      await setDoc(doc(db, 'staffPrivate', staffId), {
        staffId,
        phone: priv.phone.trim(),
        email: priv.email.trim().toLowerCase(),
        monthlySalary: Math.max(0, Math.round(Number(priv.monthlySalary) || 0)),
        updatedBy: user.uid,
        updatedAt: now,
      });
    }
  } catch (err) {
    handleFirestoreError(err, id ? OperationType.UPDATE : OperationType.CREATE, id ? `staff/${id}` : 'staff');
  }
}

export async function deleteStaffMember(id: string) {
  try {
    await deleteDoc(doc(db, 'staff', id));
    await deleteDoc(doc(db, 'staffPrivate', id)).catch(() => {});
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staff/${id}`);
  }
}

// ---------------- TIMETABLES ----------------
export function subscribeTimetables(
  onData: (rows: TimetableRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'timetables'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as TimetableRecord), id: d.id }));
      onData(rows);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'timetables'); } catch (e) { onError(e as Error); }
    }
  );
}

export async function saveTimetable(
  timetable: Omit<TimetableRecord, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  existingCreatedAt?: string
) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const id = `${classToKey(timetable.className)}_${timetable.section}`;
  const now = new Date().toISOString();
  try {
    await setDoc(doc(db, 'timetables', id), {
      className: timetable.className,
      section: timetable.section,
      session: timetable.session,
      periods: timetable.periods,
      schedule: timetable.schedule,
      updatedBy: user.uid,
      createdAt: existingCreatedAt || now,
      updatedAt: now,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `timetables/${id}`);
  }
}

// ---------------- NOTICES ----------------
export function subscribeNotices(
  onData: (rows: NoticeRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'notices'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as NoticeRecord), id: d.id }));
      rows.sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.publishDate || b.createdAt).localeCompare(a.publishDate || a.createdAt);
      });
      onData(rows);
    },
    (err) => {
      try { handleFirestoreError(err, OperationType.LIST, 'notices'); } catch (e) { onError(e as Error); }
    }
  );
}

export async function saveNotice(
  notice: Omit<NoticeRecord, 'authorId' | 'authorName' | 'createdAt' | 'updatedAt'>
) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const now = new Date().toISOString();
  const { id, ...rest } = notice;
  try {
    if (id) {
      await updateDoc(doc(db, 'notices', id), {
        ...rest,
        title: rest.title.trim(),
        body: rest.body.trim(),
        updatedAt: now,
      });
    } else {
      await addDoc(collection(db, 'notices'), {
        ...rest,
        title: rest.title.trim(),
        body: rest.body.trim(),
        authorId: user.uid,
        authorName: user.displayName || user.email || 'School Office',
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (err) {
    handleFirestoreError(err, id ? OperationType.UPDATE : OperationType.CREATE, id ? `notices/${id}` : 'notices');
  }
}

export async function deleteNotice(id: string) {
  try {
    await deleteDoc(doc(db, 'notices', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `notices/${id}`);
  }
}
