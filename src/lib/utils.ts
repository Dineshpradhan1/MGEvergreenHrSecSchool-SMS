import { AdmissionRecord, AttendanceRecord, FeePayment } from '../types/admission';
import {
  CLASS_XI_DOCUMENTS,
  CLASS_XII_DOCUMENTS,
  GENERAL_SCHOOL_DOCUMENTS,
} from './constants';

export function calculateAgeFromDob(dob: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 && age < 120 ? age : null;
}

export function formatAadhaar(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 12);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function maskAadhaar(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 4) return raw || '—';
  return `XXXX XXXX ${digits.slice(-4)}`;
}

export function formatDateDisplay(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatCurrency(amount: number): string {
  return `₹${Math.round(amount || 0).toLocaleString('en-IN')}`;
}

export function getDocumentChecklistForClass(className: string) {
  if (className === 'Class XI') return CLASS_XI_DOCUMENTS;
  if (className === 'Class XII') return CLASS_XII_DOCUMENTS;
  return GENERAL_SCHOOL_DOCUMENTS;
}

export function getDocumentCompletion(record: AdmissionRecord): {
  submitted: number;
  total: number;
} {
  const items = getDocumentChecklistForClass(record.classToBeAdmitted);
  const submitted = items.filter((item) => Boolean(record.documents?.[item.key])).length;
  return { submitted, total: items.length };
}

export function computeGradeAndDivision(percentage: number, failedAnySubject: boolean) {
  if (failedAnySubject) {
    return { grade: 'F', division: 'Needs Improvement', status: 'Fail' as const };
  }
  if (percentage >= 75) {
    return { grade: 'A+', division: '1st Div (Distinction)', status: 'Pass' as const };
  }
  if (percentage >= 60) {
    return { grade: 'A', division: '1st Division', status: 'Pass' as const };
  }
  if (percentage >= 45) {
    return { grade: 'B', division: '2nd Division', status: 'Pass' as const };
  }
  if (percentage >= 33) {
    return { grade: 'C', division: '3rd Division', status: 'Pass' as const };
  }
  return { grade: 'F', division: 'Fail', status: 'Fail' as const };
}

export function compressPassportPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const targetW = 320;
        const targetH = 400;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing is not supported in this browser.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);

        const srcRatio = img.width / img.height;
        const dstRatio = targetW / targetH;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > dstRatio) {
          sw = img.height * dstRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / dstRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 210_000 && quality > 0.4) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 240_000) {
          reject(new Error('Image is still too large after compression. Please use a smaller photo.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(csvContent: string, filename: string) {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAdmissionsCsv(records: AdmissionRecord[], filename?: string): void {
  const headers = [
    'Sl. No.', 'Session', 'Form No.', 'Admission No.', 'Status', 'Date of Adm.',
    'Class', 'Section', 'Roll No.', 'Student Name', 'Father Name', 'Mother Name',
    'Father Profession', 'Mother Profession', 'Date of Birth', 'Age', 'Gender',
    'Aadhaar No.', 'Mobile (i)', 'Mobile (ii)', 'Permanent Address', 'P.O.',
    'PIN', 'P.S.', 'District', 'State', 'Last School', 'Last Class', 'Roll No. (Prev)',
    'Division', 'P.C. %', 'PEN No.', 'APAAR ID', 'Optional Subject', 'Hobby (i)', 'Hobby (ii)',
    'Reason for Choosing School', 'Form Fee Paid', 'Docs Submitted', 'Receipt No.',
    'Reason for Rejection', 'Admission Incharge', 'Principal',
  ];
  const rows = records.map((r, idx) => {
    const docs = getDocumentCompletion(r);
    return [
      idx + 1, r.session, r.formNo, r.officeUse?.admNo || r.admNo,
      r.officeUse?.status || 'Pending', r.officeUse?.dateOfAdm || '',
      r.classToBeAdmitted, r.section || 'A', r.rollNo || '',
      r.studentName, r.fatherName, r.motherName, r.fatherProfession,
      r.motherProfession, r.dateOfBirth, r.age ?? '', r.gender, r.aadhaarNo,
      r.contactMobile1, r.contactMobile2, r.permanentAddress, r.postOffice,
      r.pinCode, r.policeStation, r.district, r.state, r.lastSchoolName,
      r.lastClass, r.lastRollNo, r.lastDivision, r.lastPercentage, r.penNo, r.apaarId || '',
      r.optionalSubject, r.hobby1, r.hobby2, r.reasonForSchool,
      r.formFeePaid ? 'Yes' : 'No', `${docs.submitted}/${docs.total}`,
      r.officeUse?.receiptNo || '', r.officeUse?.reasonForRejection || '',
      r.officeUse?.admissionIncharge || '', r.officeUse?.principal || '',
    ].map(escapeCsvCell).join(',');
  });
  triggerCsvDownload(
    [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n'),
    filename || `MG_Evergreen_Student_Register_${new Date().toISOString().slice(0, 10)}.csv`
  );
}

export function exportAdmissionsJson(records: AdmissionRecord[]): void {
  const sanitized = records.map(({ ownerId: _ownerId, ...rest }) => rest);
  const blob = new Blob([JSON.stringify(sanitized, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `MG_Evergreen_Student_Database_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAttendanceCsv(
  students: AdmissionRecord[],
  sheets: AttendanceRecord[],
  monthLabel: string
) {
  const sortedDates = Array.from(new Set(sheets.map((s) => s.date))).sort();
  const headers = ['Roll No.', 'Student Name', 'Adm. No.', ...sortedDates, 'Present', 'Absent', 'Late', 'Excused', '%'];
  const rows = students.map((st) => {
    const id = st.id || '';
    let p = 0, a = 0, l = 0, e = 0;
    const dayCells = sortedDates.map((d) => {
      const sheet = sheets.find((s) => s.date === d);
      const val = sheet?.records?.[id] || '';
      if (val === 'P') p++;
      if (val === 'A') a++;
      if (val === 'L') l++;
      if (val === 'E') e++;
      return val;
    });
    const total = p + a + l + e;
    const pct = total > 0 ? `${Math.round(((p + l) / total) * 100)}%` : '—';
    return [st.rollNo || '', st.studentName, st.officeUse?.admNo || st.admNo, ...dayCells, p, a, l, e, pct]
      .map(escapeCsvCell)
      .join(',');
  });
  triggerCsvDownload(
    [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n'),
    `MG_Evergreen_Attendance_${monthLabel}.csv`
  );
}

export function exportFeesCsv(payments: FeePayment[]) {
  const headers = [
    'Receipt No.', 'Book Receipt No.', 'Date', 'Student Name', 'Adm. No.', 'Class', 'Section',
    'Session', 'Category', 'Month/Period', 'Amount (INR)', 'Discount (INR)',
    'Net Paid (INR)', 'Payment Mode', 'Remarks', 'Recorded By',
  ];
  const rows = payments.map((p) => [
    p.receiptNo, p.bookReceiptNo || '', p.paymentDate, p.studentName, p.admNo, p.className, p.section,
    p.session, p.category, p.monthLabel, p.amount, p.discount || 0,
    Math.max(0, (p.amount || 0) - (p.discount || 0)), p.paymentMode, p.remarks,
    p.recordedByName,
  ].map(escapeCsvCell).join(','));
  triggerCsvDownload(
    [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n'),
    `MG_Evergreen_Fee_Ledger_${new Date().toISOString().slice(0, 10)}.csv`
  );
}
