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
  const payload: Omit<AdmissionRecord, 'id'> = {
    ...recordWithoutId,
    ownerId: recordId ? recordWithoutId.ownerId || user.uid : user.uid,
    studentName: record.studentName.trim().toUpperCase(),
    fatherName: record.fatherName.trim().toUpperCase(),
    motherName: record.motherName.trim().toUpperCase(),
    formNo: record.formNo.trim(),
    admNo: record.admNo.trim(),
    section: record.section || 'A',
    rollNo: (record.rollNo || '').trim(),
    penNo: (record.penNo || '').trim().toUpperCase(),
    apaarId: (record.apaarId || '').trim().toUpperCase(),
    officeUse: {
      ...record.officeUse,
      admNo: (record.officeUse.admNo || record.admNo).trim(),
      admittedInClass:
        record.officeUse.status === 'Granted'
          ? record.officeUse.admittedInClass || record.classToBeAdmitted
          : record.officeUse.admittedInClass,
    },
    updatedAt: now,
    createdAt: record.createdAt || now,
  };

  if (recordId) {
    const path = `${ADMISSIONS_COLLECTION}/${recordId}`;
    try {
      await updateDoc(doc(db, ADMISSIONS_COLLECTION, recordId), {
        ...payload,
      });
      return recordId;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  } else {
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
