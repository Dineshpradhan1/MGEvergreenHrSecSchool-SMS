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
  writeBatch,
} from 'firebase/firestore';
import {
  AdmissionRecord,
  DocumentChecklist,
  OfficeUseData,
  SchoolSettings,
} from '../types/admission';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { buildSampleAdmissions, DEFAULT_SETTINGS } from './constants';

const ADMISSIONS_COLLECTION = 'admissions';
const SETTINGS_COLLECTION = 'schoolSettings';

export function subscribeAdmissions(
  onData: (records: AdmissionRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, ADMISSIONS_COLLECTION),
    (snapshot) => {
      const records: AdmissionRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as Omit<AdmissionRecord, 'id'>;
        return {
          ...data,
          section: data.section || 'A',
          rollNo: data.rollNo || '',
          id: d.id,
        };
      });
      records.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onData(records);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, ADMISSIONS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeSettings(
  ownerId: string,
  onData: (settings: SchoolSettings) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, SETTINGS_COLLECTION, 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData({
          ...DEFAULT_SETTINGS,
          ...(snap.data() as SchoolSettings),
        });
      } else {
        onData({
          ...DEFAULT_SETTINGS,
          ownerId,
          updatedAt: new Date().toISOString(),
        });
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, `${SETTINGS_COLLECTION}/main`);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function saveAdmission(
  record: AdmissionRecord,
  settings?: SchoolSettings
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google to save admission records.');
  const now = new Date().toISOString();

  const { id: recordId, ...recordWithoutId } = record;
  const trimMax = (val: unknown, maxLen: number) => String(val ?? '').trim().slice(0, maxLen);
  const safeIsoDate = (val: unknown) => {
    const s = String(val ?? '').trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
  };
  const rawAge = record.age;
  const safeAge =
    rawAge === null || rawAge === undefined || Number.isNaN(Number(rawAge))
      ? null
      : Math.max(0, Math.min(120, Math.round(Number(rawAge))));

  const rawSession = trimMax(record.session, 20);
  const safeSession = /^\d{4}-\d{2,4}$/.test(rawSession)
    ? rawSession
    : DEFAULT_SETTINGS.activeSession;

  const cleanDocs: DocumentChecklist = {
    xi_hslc_admit_card: Boolean(record.documents?.xi_hslc_admit_card),
    xi_hslc_marksheet: Boolean(record.documents?.xi_hslc_marksheet),
    xi_caste_certificate: Boolean(record.documents?.xi_caste_certificate),
    xi_eligible_certificate: Boolean(record.documents?.xi_eligible_certificate),
    xi_study_break_certificate: Boolean(record.documents?.xi_study_break_certificate),
    xi_aadhaar_card: Boolean(record.documents?.xi_aadhaar_card),
    xi_passport_photo: Boolean(record.documents?.xi_passport_photo),
    xi_sports_certificate: Boolean(record.documents?.xi_sports_certificate),
    xii_class_xi_admit_card: Boolean(record.documents?.xii_class_xi_admit_card),
    xii_class_xi_marksheet: Boolean(record.documents?.xii_class_xi_marksheet),
    xii_registration_certificate: Boolean(record.documents?.xii_registration_certificate),
    xii_passport_photo: Boolean(record.documents?.xii_passport_photo),
    gen_birth_certificate: Boolean(record.documents?.gen_birth_certificate),
    gen_transfer_certificate: Boolean(record.documents?.gen_transfer_certificate),
    gen_prev_report_card: Boolean(record.documents?.gen_prev_report_card),
  };

  const allowedSubjects = new Set([
    '',
    'Mathematics',
    'Human Ecology & Family Science',
    'Computer Science',
    'Alternative English',
  ]);
  const safeOptionalSubject = allowedSubjects.has(record.optionalSubject)
    ? record.optionalSubject
    : '';
  const safeSection: AdmissionRecord['section'] =
    record.section === 'B' || record.section === 'C' ? record.section : 'A';
  const safeGender: AdmissionRecord['gender'] =
    record.gender === 'Male' || record.gender === 'Female' || record.gender === 'Other'
      ? record.gender
      : '';
  const safeStatus: AdmissionRecord['officeUse']['status'] =
    record.officeUse?.status === 'Granted' || record.officeUse?.status === 'Rejected'
      ? record.officeUse.status
      : 'Pending';

  const admNoClean = trimMax(record.admNo, 40);
  const officeAdmNoClean = trimMax(record.officeUse?.admNo || admNoClean, 40);

  const mutableFields = {
    session: safeSession,
    formNo: trimMax(record.formNo, 40),
    formFeePaid: Boolean(record.formFeePaid),
    studentName: trimMax(record.studentName, 120).toUpperCase(),
    fatherName: trimMax(record.fatherName, 120).toUpperCase(),
    motherName: trimMax(record.motherName, 120).toUpperCase(),
    fatherProfession: trimMax(record.fatherProfession, 100),
    motherProfession: trimMax(record.motherProfession, 100),
    dateOfBirth: safeIsoDate(record.dateOfBirth),
    age: safeAge,
    gender: safeGender,
    aadhaarNo: trimMax(record.aadhaarNo, 20),
    contactMobile1: trimMax(record.contactMobile1, 20),
    contactMobile2: trimMax(record.contactMobile2, 20),
    permanentAddress: trimMax(record.permanentAddress, 240),
    postOffice: trimMax(record.postOffice, 80),
    pinCode: trimMax(record.pinCode, 12),
    policeStation: trimMax(record.policeStation, 80),
    district: trimMax(record.district, 80),
    state: trimMax(record.state, 80),
    lastSchoolName: trimMax(record.lastSchoolName, 160),
    lastClass: trimMax(record.lastClass, 30),
    lastRollNo: trimMax(record.lastRollNo, 40),
    lastDivision: trimMax(record.lastDivision, 30),
    lastPercentage: trimMax(record.lastPercentage, 16),
    penNo: trimMax(record.penNo, 40).toUpperCase(),
    apaarId: trimMax(record.apaarId, 40).toUpperCase(),
    classToBeAdmitted: record.classToBeAdmitted,
    section: safeSection,
    rollNo: trimMax(record.rollNo, 20),
    admNo: officeAdmNoClean || admNoClean,
    optionalSubject: safeOptionalSubject,
    hobby1: trimMax(record.hobby1, 80),
    hobby2: trimMax(record.hobby2, 80),
    reasonForSchool: trimMax(record.reasonForSchool, 400),
    photoDataUrl: String(record.photoDataUrl ?? ''),
    documents: cleanDocs,
    declarationAccepted: Boolean(record.declarationAccepted),
    applicantSignature: trimMax(record.applicantSignature, 120),
    guardianSignature: trimMax(record.guardianSignature, 120),
    officeUse: {
      status: safeStatus,
      reasonForRejection: trimMax(record.officeUse?.reasonForRejection, 300),
      admittedInClass: trimMax(
        safeStatus === 'Granted'
          ? record.officeUse?.admittedInClass || record.classToBeAdmitted
          : record.officeUse?.admittedInClass,
        40
      ),
      admNo: officeAdmNoClean,
      receiptNo: trimMax(record.officeUse?.receiptNo, 40),
      dateOfAdm: safeIsoDate(record.officeUse?.dateOfAdm),
      admissionIncharge: trimMax(record.officeUse?.admissionIncharge, 100),
      principal: trimMax(record.officeUse?.principal, 100),
    },
    updatedAt: now,
  };

  if (recordId) {
    const path = `${ADMISSIONS_COLLECTION}/${recordId}`;
    try {
      await updateDoc(doc(db, ADMISSIONS_COLLECTION, recordId), mutableFields);
      return recordId;
    } catch (err) {
      const issues: string[] = [];
      if (!user.emailVerified) issues.push('email not verified');
      if (mutableFields.photoDataUrl && mutableFields.photoDataUrl.length > 260000) {
        issues.push(`photo too large (${mutableFields.photoDataUrl.length} chars)`);
      } else if (
        mutableFields.photoDataUrl &&
        !/^data:image\/(jpeg|jpg|png|webp);base64,/.test(mutableFields.photoDataUrl)
      ) {
        issues.push(`invalid photo prefix (${mutableFields.photoDataUrl.slice(0, 30)})`);
      }
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(mutableFields.updatedAt)) {
        issues.push(`invalid updatedAt (${mutableFields.updatedAt})`);
      }
      if (!mutableFields.studentName) issues.push('empty studentName');
      if (!mutableFields.fatherName) issues.push('empty fatherName');
      if (!mutableFields.motherName) issues.push('empty motherName');
      if (!mutableFields.formNo) issues.push('empty formNo');
      if (mutableFields.age !== null && (!Number.isInteger(mutableFields.age) || mutableFields.age < 0 || mutableFields.age > 120)) {
        issues.push(`invalid age (${String(mutableFields.age)})`);
      }
      const msg = err instanceof Error ? err.message : String(err);
      if (issues.length > 0) {
        throw new Error(`${msg} — ${issues.join(', ')}`);
      }
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  } else {
    const payload: Omit<AdmissionRecord, 'id'> = {
      ...mutableFields,
      ownerId: user.uid,
      createdAt: recordWithoutId.createdAt || now,
    };
    try {
      const ref = await addDoc(collection(db, ADMISSIONS_COLLECTION), payload);
      if (settings) {
        const nextForm = Math.max(1, Math.round((settings.nextFormNumber || 1) + 1));
        const shouldBumpAdm =
          payload.officeUse.status === 'Granted' && Boolean(payload.officeUse.admNo);
        const nextAdm = shouldBumpAdm
          ? Math.max(1, Math.round((settings.nextAdmNumber || 101) + 1))
          : Math.round(settings.nextAdmNumber || 101);
        const settingsRef = doc(db, SETTINGS_COLLECTION, 'main');
        await updateDoc(settingsRef, {
          nextFormNumber: nextForm,
          nextAdmNumber: nextAdm,
          updatedAt: new Date().toISOString(),
        }).catch(async () => {
          // Only creates initial schoolSettings/main doc when Admin saves first admission
          await saveSettings({
            ...settings,
            ownerId: user.uid,
            nextFormNumber: nextForm,
            nextAdmNumber: nextAdm,
          }).catch(() => {});
        });
      }
      return ref.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, ADMISSIONS_COLLECTION);
    }
  }
}

export async function updateAdmissionOfficeUse(
  id: string,
  officeUse: OfficeUseData,
  admNo?: string
): Promise<void> {
  const path = `${ADMISSIONS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, ADMISSIONS_COLLECTION, id), {
      officeUse,
      admNo: admNo ?? officeUse.admNo,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateAdmissionDocuments(
  id: string,
  documents: DocumentChecklist
): Promise<void> {
  const path = `${ADMISSIONS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, ADMISSIONS_COLLECTION, id), {
      documents,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAdmission(id: string): Promise<void> {
  const path = `${ADMISSIONS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, ADMISSIONS_COLLECTION, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveSettings(settings: SchoolSettings): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google to update school settings.');
  const path = `${SETTINGS_COLLECTION}/main`;
  const ref = doc(db, SETTINGS_COLLECTION, 'main');
  try {
    const fields = {
      activeSession: settings.activeSession.trim() || DEFAULT_SETTINGS.activeSession,
      formPrefix: settings.formPrefix.trim() || DEFAULT_SETTINGS.formPrefix,
      nextFormNumber: Math.max(1, Math.round(Number(settings.nextFormNumber) || 1)),
      admPrefix: settings.admPrefix.trim() || DEFAULT_SETTINGS.admPrefix,
      nextAdmNumber: Math.max(1, Math.round(Number(settings.nextAdmNumber) || 1)),
      receiptPrefix: settings.receiptPrefix?.trim() || DEFAULT_SETTINGS.receiptPrefix,
      nextReceiptNumber: Math.max(1, Math.round(Number(settings.nextReceiptNumber) || 1)),
      formFee: Math.max(0, Math.round(Number(settings.formFee) || 0)),
      defaultAdmissionIncharge: settings.defaultAdmissionIncharge.trim(),
      defaultPrincipal: settings.defaultPrincipal.trim(),
      updatedAt: new Date().toISOString(),
    };
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, fields);
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        ...fields,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function seedSampleAdmissions(session: string): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google first.');
  const samples = buildSampleAdmissions(user.uid, session);
  try {
    const batch = writeBatch(db);
    for (const sample of samples) {
      const ref = doc(collection(db, ADMISSIONS_COLLECTION));
      batch.set(ref, sample);
    }
    await batch.commit();
    return samples.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, ADMISSIONS_COLLECTION);
  }
}
