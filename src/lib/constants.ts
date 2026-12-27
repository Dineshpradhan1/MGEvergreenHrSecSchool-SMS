import {
  AdmissionRecord,
  DayOfWeek,
  DocumentChecklist,
  ExamSubject,
  FeeCategory,
  NoticeCategory,
  SchoolClass,
  SchoolSettings,
  SectionName,
  StaffDepartment,
  UserRole,
} from '../types/admission';

export const ADMIN_EMAIL = 'dineshpradhan9844@gmail.com';

export function isAdminRole(role: UserRole): boolean {
  return role === 'Admin' || role === 'Developer';
}

export function isPrimaryAdminRole(role: UserRole): boolean {
  return role === 'Admin';
}

export const SCHOOL_INFO = {
  name: 'M.G. EVERGREEN HR. SECONDARY SCHOOL',
  shortName: 'M.G. Evergreen',
  addressLine1: 'Tuishimi, Tengnoupal District,',
  addressLine2: 'P.O. Pallel, Manipur.',
  estd: '1990',
  motto: 'SHINE & LEAD',
  formFeeLabel: 'Rs. 100/- prepaid',
  declarationText:
    'It is certified that the above particulars are true to the best of our knowledge. We agree to abide by the rules and the decision of the school. We hereby declare that violation of the rules will amount to expulsion from the school.',
};

export const ALL_CLASSES: SchoolClass[] = [
  'Nursery',
  'LKG',
  'UKG',
  'Class I',
  'Class II',
  'Class III',
  'Class IV',
  'Class V',
  'Class VI',
  'Class VII',
  'Class VIII',
  'Class IX',
  'Class X',
  'Class XI',
  'Class XII',
];

export const SECTIONS: SectionName[] = ['A', 'B', 'C'];

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DEFAULT_PERIODS: string[] = [
  'P1 (9:00–9:45)',
  'P2 (9:45–10:30)',
  'P3 (10:30–11:15)',
  'P4 (11:30–12:15)',
  'P5 (12:15–1:00)',
  'P6 (1:30–2:15)',
  'P7 (2:15–3:00)',
];

export const FEE_CATEGORIES: FeeCategory[] = [
  'Tuition Fee',
  'Admission Fee',
  'Exam Fee',
  'Annual Charges',
  'Transport Fee',
  'Form Fee',
  'Miscellaneous',
];

export const MONTHS_LIST: string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
  'Annual / One-time',
];

export const STAFF_DEPARTMENTS: StaffDepartment[] = [
  'Pre-Primary',
  'Primary',
  'High School',
  'Higher Secondary',
  'Administration',
  'Support Staff',
];

export const NOTICE_CATEGORIES: NoticeCategory[] = [
  'General',
  'Academic',
  'Examination',
  'Holiday',
  'Fee Notice',
  'Event',
];

export function classToKey(className: string): string {
  return className.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function isHigherSecondary(className: SchoolClass): boolean {
  return className === 'Class XI' || className === 'Class XII';
}

export function getDefaultSubjectsForClass(className: SchoolClass): ExamSubject[] {
  if (className === 'Nursery' || className === 'LKG' || className === 'UKG') {
    return [
      { name: 'English', maxMarks: 50, passMarks: 17 },
      { name: 'Numbers', maxMarks: 50, passMarks: 17 },
      { name: 'Rhymes & Oral', maxMarks: 50, passMarks: 17 },
      { name: 'Drawing', maxMarks: 50, passMarks: 17 },
    ];
  }
  if (className === 'Class XI' || className === 'Class XII') {
    return [
      { name: 'English', maxMarks: 100, passMarks: 33 },
      { name: 'MIL / Alt. English', maxMarks: 100, passMarks: 33 },
      { name: 'Physics', maxMarks: 100, passMarks: 33 },
      { name: 'Chemistry', maxMarks: 100, passMarks: 33 },
      { name: 'Biology', maxMarks: 100, passMarks: 33 },
      { name: 'Optional (Math / HEFS)', maxMarks: 100, passMarks: 33 },
    ];
  }
  return [
    { name: 'English', maxMarks: 100, passMarks: 33 },
    { name: 'MIL (Manipuri)', maxMarks: 100, passMarks: 33 },
    { name: 'Mathematics', maxMarks: 100, passMarks: 33 },
    { name: 'Science', maxMarks: 100, passMarks: 33 },
    { name: 'Social Science', maxMarks: 100, passMarks: 33 },
  ];
}

export function getDefaultFeeForClass(className: SchoolClass) {
  if (['Nursery', 'LKG', 'UKG'].includes(className)) {
    return { admissionFee: 1500, monthlyTuition: 500, examFee: 300, annualCharges: 800, transportFee: 600 };
  }
  if (['Class I', 'Class II', 'Class III', 'Class IV', 'Class V'].includes(className)) {
    return { admissionFee: 2000, monthlyTuition: 700, examFee: 400, annualCharges: 1000, transportFee: 600 };
  }
  if (['Class VI', 'Class VII', 'Class VIII'].includes(className)) {
    return { admissionFee: 2500, monthlyTuition: 900, examFee: 500, annualCharges: 1200, transportFee: 700 };
  }
  if (['Class IX', 'Class X'].includes(className)) {
    return { admissionFee: 3000, monthlyTuition: 1100, examFee: 700, annualCharges: 1500, transportFee: 700 };
  }
  return { admissionFee: 4000, monthlyTuition: 1500, examFee: 900, annualCharges: 2000, transportFee: 800 };
}

export interface DocumentRequirementItem {
  key: keyof DocumentChecklist;
  slNo: number;
  label: string;
  copies: string;
}

export const CLASS_XI_DOCUMENTS: DocumentRequirementItem[] = [
  { key: 'xi_hslc_admit_card', slNo: 1, label: 'HSLC Admission Card', copies: '3' },
  { key: 'xi_hslc_marksheet', slNo: 2, label: 'HSLC Marksheet', copies: '3' },
  { key: 'xi_caste_certificate', slNo: 3, label: 'Caste Certificate (ST/SC/OBC)', copies: '3' },
  {
    key: 'xi_eligible_certificate',
    slNo: 4,
    label: 'Eligible Certificate (only for outside state Board)',
    copies: '3',
  },
  {
    key: 'xi_study_break_certificate',
    slNo: 5,
    label:
      'Study break certificate if he/she has break for more than 3 years. (to be issued by Oath commissioner in original copy)',
    copies: '1',
  },
  { key: 'xi_aadhaar_card', slNo: 6, label: 'Aadhaar Card', copies: '1' },
  {
    key: 'xi_passport_photo',
    slNo: 7,
    label: 'Passport Size Photo (in full school dress)',
    copies: '3',
  },
  {
    key: 'xi_sports_certificate',
    slNo: 8,
    label: 'Sports certificate for availing remission',
    copies: '—',
  },
];

export const CLASS_XII_DOCUMENTS: DocumentRequirementItem[] = [
  {
    key: 'xii_class_xi_admit_card',
    slNo: 1,
    label: 'Class XI Admission Card',
    copies: '3',
  },
  {
    key: 'xii_class_xi_marksheet',
    slNo: 2,
    label: 'Class XI Marksheet',
    copies: '3',
  },
  {
    key: 'xii_registration_certificate',
    slNo: 3,
    label: 'Registration Certificate',
    copies: '3',
  },
  {
    key: 'xii_passport_photo',
    slNo: 4,
    label: 'Passport Size Photo (in full school dress)',
    copies: '3',
  },
];

export const GENERAL_SCHOOL_DOCUMENTS: DocumentRequirementItem[] = [
  { key: 'gen_birth_certificate', slNo: 1, label: 'Birth Certificate', copies: '2' },
  { key: 'xi_aadhaar_card', slNo: 2, label: 'Aadhaar Card (Student)', copies: '1' },
  { key: 'gen_prev_report_card', slNo: 3, label: 'Previous Class Report Card', copies: '2' },
  { key: 'gen_transfer_certificate', slNo: 4, label: 'Transfer Certificate (Original)', copies: '1' },
  { key: 'xi_caste_certificate', slNo: 5, label: 'Caste Certificate (ST/SC/OBC)', copies: '2' },
  { key: 'xi_passport_photo', slNo: 6, label: 'Passport Size Photo (in full school dress)', copies: '3' },
];

export const EMPTY_DOCUMENTS: DocumentChecklist = {
  xi_hslc_admit_card: false,
  xi_hslc_marksheet: false,
  xi_caste_certificate: false,
  xi_eligible_certificate: false,
  xi_study_break_certificate: false,
  xi_aadhaar_card: false,
  xi_passport_photo: false,
  xi_sports_certificate: false,
  xii_class_xi_admit_card: false,
  xii_class_xi_marksheet: false,
  xii_registration_certificate: false,
  xii_passport_photo: false,
  gen_birth_certificate: false,
  gen_transfer_certificate: false,
  gen_prev_report_card: false,
};

export const MANIPUR_DISTRICTS = [
  'Tengnoupal',
  'Chandel',
  'Kakching',
  'Thoubal',
  'Imphal East',
  'Imphal West',
  'Bishnupur',
  'Churachandpur',
  'Senapati',
  'Ukhrul',
  'Tamenglong',
  'Kangpokpi',
  'Kamjong',
  'Noney',
  'Pherzawl',
  'Jiribam',
];

export const DEFAULT_SETTINGS: Omit<SchoolSettings, 'ownerId' | 'updatedAt'> = {
  activeSession: '2026-27',
  formPrefix: 'MGE-26-',
  nextFormNumber: 1,
  admPrefix: 'ADM-26-',
  nextAdmNumber: 101,
  receiptPrefix: 'RCP-26-',
  nextReceiptNumber: 1,
  formFee: 100,
  defaultAdmissionIncharge: '',
  defaultPrincipal: '',
};

export function createBlankAdmission(
  ownerId: string,
  settings?: Partial<SchoolSettings>,
  targetClass: SchoolClass = 'Class XI'
): AdmissionRecord {
  const now = new Date().toISOString();
  const formNum = settings?.nextFormNumber ?? 1;
  const formPrefix = settings?.formPrefix ?? DEFAULT_SETTINGS.formPrefix;
  const session = settings?.activeSession ?? DEFAULT_SETTINGS.activeSession;
  const prevIdx = ALL_CLASSES.indexOf(targetClass) - 1;

  return {
    ownerId,
    session,
    formNo: `${formPrefix}${String(formNum).padStart(3, '0')}`,
    formFeePaid: true,
    studentName: '',
    fatherName: '',
    motherName: '',
    fatherProfession: '',
    motherProfession: '',
    dateOfBirth: '',
    age: null,
    gender: '',
    aadhaarNo: '',
    contactMobile1: '',
    contactMobile2: '',
    permanentAddress: '',
    postOffice: 'Pallel',
    pinCode: '795135',
    policeStation: 'Pallel',
    district: 'Tengnoupal',
    state: 'Manipur',
    lastSchoolName: '',
    lastClass: prevIdx >= 0 ? ALL_CLASSES[prevIdx] : '',
    lastRollNo: '',
    lastDivision: '',
    lastPercentage: '',
    penNo: '',
    apaarId: '',
    classToBeAdmitted: targetClass,
    section: 'A',
    rollNo: '',
    admNo: '',
    optionalSubject: '',
    hobby1: '',
    hobby2: '',
    reasonForSchool: '',
    photoDataUrl: '',
    documents: { ...EMPTY_DOCUMENTS },
    declarationAccepted: false,
    applicantSignature: '',
    guardianSignature: '',
    officeUse: {
      status: 'Pending',
      reasonForRejection: '',
      admittedInClass: '',
      admNo: '',
      receiptNo: '',
      dateOfAdm: '',
      admissionIncharge: settings?.defaultAdmissionIncharge ?? '',
      principal: settings?.defaultPrincipal ?? '',
    },
    createdAt: now,
    updatedAt: now,
  };
}

export function buildSampleAdmissions(ownerId: string, session: string): Omit<AdmissionRecord, 'id'>[] {
  const now = new Date().toISOString();
  return [
    {
      ownerId,
      session,
      formNo: 'MGE-26-001',
      formFeePaid: true,
      studentName: 'THONGAM SANATOMBA SINGH',
      fatherName: 'THONGAM IBOBI SINGH',
      motherName: 'THONGAM MEMCHA DEVI',
      fatherProfession: 'Government Teacher',
      motherProfession: 'Homemaker',
      dateOfBirth: '2010-03-14',
      age: 16,
      gender: 'Male',
      aadhaarNo: '4821 9034 7125',
      contactMobile1: '9862145302',
      contactMobile2: '8730921144',
      permanentAddress: 'Aimol Khullen Road, Ward No. 3',
      postOffice: 'Pallel',
      pinCode: '795135',
      policeStation: 'Pallel',
      district: 'Tengnoupal',
      state: 'Manipur',
      lastSchoolName: 'Kakching Public School',
      lastClass: 'Class X',
      lastRollNo: '2610421',
      lastDivision: '1st Division',
      lastPercentage: '84.5',
      penNo: 'PEN240981234',
      classToBeAdmitted: 'Class XI',
      section: 'A',
      rollNo: '1',
      admNo: 'ADM-26-101',
      optionalSubject: 'Mathematics',
      hobby1: 'Football',
      hobby2: 'Sketching',
      reasonForSchool: 'Strong discipline, experienced faculty, and excellent board results.',
      photoDataUrl: '',
      documents: {
        ...EMPTY_DOCUMENTS,
        xi_hslc_admit_card: true,
        xi_hslc_marksheet: true,
        xi_caste_certificate: true,
        xi_aadhaar_card: true,
        xi_passport_photo: true,
      },
      declarationAccepted: true,
      applicantSignature: 'Th. Sanatomba Singh',
      guardianSignature: 'Th. Ibobi Singh',
      officeUse: {
        status: 'Granted',
        reasonForRejection: '',
        admittedInClass: 'Class XI',
        admNo: 'ADM-26-101',
        receiptNo: 'RCP-26-001',
        dateOfAdm: '2026-06-04',
        admissionIncharge: 'L. Tomba Singh',
        principal: 'Dr. M.G. Singh',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      ownerId,
      session,
      formNo: 'MGE-26-002',
      formFeePaid: true,
      studentName: 'MARING LUNGLEILA',
      fatherName: 'MARING KOKTHANG',
      motherName: 'MARING NINGTHINGLA',
      fatherProfession: 'Farmer',
      motherProfession: 'Weaver',
      dateOfBirth: '2010-08-22',
      age: 16,
      gender: 'Female',
      aadhaarNo: '6312 4481 2093',
      contactMobile1: '9612803455',
      contactMobile2: '',
      permanentAddress: 'Tuishimi Village, Near Baptist Church',
      postOffice: 'Pallel',
      pinCode: '795135',
      policeStation: 'Pallel',
      district: 'Tengnoupal',
      state: 'Manipur',
      lastSchoolName: 'St. Peter High School, Pallel',
      lastClass: 'Class X',
      lastRollNo: '2610519',
      lastDivision: '1st Division',
      lastPercentage: '78.2',
      penNo: 'PEN240982019',
      classToBeAdmitted: 'Class XI',
      section: 'A',
      rollNo: '2',
      admNo: 'ADM-26-102',
      optionalSubject: 'Human Ecology & Family Science',
      hobby1: 'Reading',
      hobby2: 'Choir Singing',
      reasonForSchool: 'Close to home with supportive teachers and science labs.',
      photoDataUrl: '',
      documents: {
        ...EMPTY_DOCUMENTS,
        xi_hslc_admit_card: true,
        xi_hslc_marksheet: true,
        xi_caste_certificate: true,
        xi_aadhaar_card: true,
        xi_passport_photo: true,
        xi_sports_certificate: true,
      },
      declarationAccepted: true,
      applicantSignature: 'M. Lungleila',
      guardianSignature: 'M. Kokthang',
      officeUse: {
        status: 'Granted',
        reasonForRejection: '',
        admittedInClass: 'Class XI',
        admNo: 'ADM-26-102',
        receiptNo: 'RCP-26-002',
        dateOfAdm: '2026-06-05',
        admissionIncharge: 'L. Tomba Singh',
        principal: 'Dr. M.G. Singh',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      ownerId,
      session,
      formNo: 'MGE-26-003',
      formFeePaid: true,
      studentName: 'HAOKIP LETKHOMANG',
      fatherName: 'HAOKIP THANGKHOLEN',
      motherName: 'HAOKIP CHONGNEILHING',
      fatherProfession: 'Business',
      motherProfession: 'Teacher',
      dateOfBirth: '2009-01-11',
      age: 17,
      gender: 'Male',
      aadhaarNo: '7190 3312 8451',
      contactMobile1: '8415902311',
      contactMobile2: '9436201887',
      permanentAddress: 'Moreh Ward No. 7, Heinoumakhong',
      postOffice: 'Moreh',
      pinCode: '795131',
      policeStation: 'Moreh',
      district: 'Tengnoupal',
      state: 'Manipur',
      lastSchoolName: 'M.G. Evergreen Hr. Secondary School',
      lastClass: 'Class XI',
      lastRollNo: '2511089',
      lastDivision: '1st Division',
      lastPercentage: '81.0',
      penNo: 'PEN230711942',
      classToBeAdmitted: 'Class XII',
      section: 'A',
      rollNo: '1',
      admNo: 'ADM-26-103',
      optionalSubject: 'Mathematics',
      hobby1: 'Badminton',
      hobby2: 'Coding',
      reasonForSchool: 'Continuing higher secondary studies for strong board preparation.',
      photoDataUrl: '',
      documents: {
        ...EMPTY_DOCUMENTS,
        xii_class_xi_admit_card: true,
        xii_class_xi_marksheet: true,
        xii_registration_certificate: true,
        xii_passport_photo: true,
      },
      declarationAccepted: true,
      applicantSignature: 'H. Letkhomang',
      guardianSignature: 'H. Thangkholen',
      officeUse: {
        status: 'Granted',
        reasonForRejection: '',
        admittedInClass: 'Class XII',
        admNo: 'ADM-26-103',
        receiptNo: 'RCP-26-003',
        dateOfAdm: '2026-06-06',
        admissionIncharge: 'L. Tomba Singh',
        principal: 'Dr. M.G. Singh',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      ownerId,
      session,
      formNo: 'MGE-26-004',
      formFeePaid: true,
      studentName: 'LAISHRAM YAIPHABI DEVI',
      fatherName: 'LAISHRAM BIDYASAGAR',
      motherName: 'LAISHRAM RITA DEVI',
      fatherProfession: 'Driver',
      motherProfession: 'Self-employed',
      dateOfBirth: '2014-11-05',
      age: 12,
      gender: 'Female',
      aadhaarNo: '3905 7718 6620',
      contactMobile1: '9774123098',
      contactMobile2: '',
      permanentAddress: 'Pallel Bazar, Near Bridge',
      postOffice: 'Pallel',
      pinCode: '795135',
      policeStation: 'Pallel',
      district: 'Kakching',
      state: 'Manipur',
      lastSchoolName: 'Everest Academy, Kakching',
      lastClass: 'Class V',
      lastRollNo: '2610884',
      lastDivision: '1st Division',
      lastPercentage: '82.4',
      penNo: 'PEN240998412',
      classToBeAdmitted: 'Class VI',
      section: 'A',
      rollNo: '1',
      admNo: 'ADM-26-104',
      optionalSubject: '',
      hobby1: 'Classical Dance',
      hobby2: 'Gardening',
      reasonForSchool: 'Recommended by alumni for academic mentoring.',
      photoDataUrl: '',
      documents: {
        ...EMPTY_DOCUMENTS,
        gen_birth_certificate: true,
        xi_aadhaar_card: true,
        gen_prev_report_card: true,
        xi_passport_photo: true,
      },
      declarationAccepted: true,
      applicantSignature: 'L. Yaiphabi Devi',
      guardianSignature: 'L. Bidyasagar',
      officeUse: {
        status: 'Granted',
        reasonForRejection: '',
        admittedInClass: 'Class VI',
        admNo: 'ADM-26-104',
        receiptNo: 'RCP-26-004',
        dateOfAdm: '2026-06-08',
        admissionIncharge: 'L. Tomba Singh',
        principal: 'Dr. M.G. Singh',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      ownerId,
      session,
      formNo: 'MGE-26-005',
      formFeePaid: true,
      studentName: 'KHAMZACHIN NGUITE',
      fatherName: 'NGUITE THANGSUAN',
      motherName: 'NGUITE VUNGZACHIN',
      fatherProfession: 'Pastor',
      motherProfession: 'Nurse',
      dateOfBirth: '2021-02-19',
      age: 5,
      gender: 'Male',
      aadhaarNo: '5109 2284 9910',
      contactMobile1: '8974011223',
      contactMobile2: '',
      permanentAddress: 'Chandel Christian Road',
      postOffice: 'Chandel',
      pinCode: '795127',
      policeStation: 'Chandel',
      district: 'Chandel',
      state: 'Manipur',
      lastSchoolName: 'Little Blossom Playschool',
      lastClass: 'Nursery',
      lastRollNo: 'NB-12',
      lastDivision: 'Pass',
      lastPercentage: '',
      penNo: '',
      classToBeAdmitted: 'LKG',
      section: 'A',
      rollNo: '1',
      admNo: '',
      optionalSubject: '',
      hobby1: 'Drawing',
      hobby2: 'Singing',
      reasonForSchool: 'Caring teachers and strong foundation from early classes.',
      photoDataUrl: '',
      documents: {
        ...EMPTY_DOCUMENTS,
        gen_birth_certificate: true,
        xi_passport_photo: true,
      },
      declarationAccepted: true,
      applicantSignature: 'Parent signed',
      guardianSignature: 'N. Thangsuan',
      officeUse: {
        status: 'Pending',
        reasonForRejection: '',
        admittedInClass: '',
        admNo: '',
        receiptNo: '',
        dateOfAdm: '',
        admissionIncharge: '',
        principal: '',
      },
      createdAt: now,
      updatedAt: now,
    },
  ];
}
