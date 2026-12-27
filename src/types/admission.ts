export type SchoolClass =
  | 'Nursery'
  | 'LKG'
  | 'UKG'
  | 'Class I'
  | 'Class II'
  | 'Class III'
  | 'Class IV'
  | 'Class V'
  | 'Class VI'
  | 'Class VII'
  | 'Class VIII'
  | 'Class IX'
  | 'Class X'
  | 'Class XI'
  | 'Class XII';

export type TargetClass = SchoolClass;
export type SectionName = 'A' | 'B' | 'C';
export type AdmissionStatus = 'Pending' | 'Granted' | 'Rejected';
export type Gender = 'Male' | 'Female' | 'Other' | '';
export type OptionalSubject =
  | 'Mathematics'
  | 'Human Ecology & Family Science'
  | 'Computer Science'
  | 'Alternative English'
  | '';

export type UserRole = 'Admin' | 'Developer' | 'Teacher' | 'Accountant' | '';

export interface StaffRoleRecord {
  id?: string;
  email: string;
  displayName: string;
  role: 'Teacher' | 'Accountant' | 'Developer';
  assignedClass: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentChecklist {
  xi_hslc_admit_card: boolean;
  xi_hslc_marksheet: boolean;
  xi_caste_certificate: boolean;
  xi_eligible_certificate: boolean;
  xi_study_break_certificate: boolean;
  xi_aadhaar_card: boolean;
  xi_passport_photo: boolean;
  xi_sports_certificate: boolean;
  xii_class_xi_admit_card: boolean;
  xii_class_xi_marksheet: boolean;
  xii_registration_certificate: boolean;
  xii_passport_photo: boolean;
  gen_birth_certificate?: boolean;
  gen_transfer_certificate?: boolean;
  gen_prev_report_card?: boolean;
}

export interface OfficeUseData {
  status: AdmissionStatus;
  reasonForRejection: string;
  admittedInClass: string;
  admNo: string;
  receiptNo: string;
  dateOfAdm: string;
  admissionIncharge: string;
  principal: string;
}

export interface AdmissionRecord {
  id?: string;
  ownerId: string;
  session: string;
  formNo: string;
  formFeePaid: boolean;
  studentName: string;
  fatherName: string;
  motherName: string;
  fatherProfession: string;
  motherProfession: string;
  dateOfBirth: string;
  age: number | null;
  gender: Gender;
  aadhaarNo: string;
  contactMobile1: string;
  contactMobile2: string;
  permanentAddress: string;
  postOffice: string;
  pinCode: string;
  policeStation: string;
  district: string;
  state: string;
  lastSchoolName: string;
  lastClass: string;
  lastRollNo: string;
  lastDivision: string;
  lastPercentage: string;
  penNo: string;
  apaarId?: string;
  classToBeAdmitted: SchoolClass;
  section?: SectionName;
  rollNo?: string;
  admNo: string;
  optionalSubject: OptionalSubject;
  hobby1: string;
  hobby2: string;
  reasonForSchool: string;
  photoDataUrl: string;
  documents: DocumentChecklist;
  declarationAccepted: boolean;
  applicantSignature: string;
  guardianSignature: string;
  officeUse: OfficeUseData;
  createdAt: string;
  updatedAt: string;
}

export interface SchoolSettings {
  ownerId: string;
  activeSession: string;
  formPrefix: string;
  nextFormNumber: number;
  admPrefix: string;
  nextAdmNumber: number;
  receiptPrefix?: string;
  nextReceiptNumber?: number;
  formFee: number;
  defaultAdmissionIncharge: string;
  defaultPrincipal: string;
  updatedAt: string;
}

export type AttendanceStatus = 'P' | 'A' | 'L' | 'E';

export interface AttendanceRecord {
  id?: string;
  date: string;
  className: SchoolClass;
  section: SectionName;
  session: string;
  records: Record<string, AttendanceStatus>;
  notes: string;
  markedBy: string;
  markedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomFeeItem {
  name: string;
  amount: number;
  frequency: 'One-time' | 'Monthly' | 'Annual';
}

export interface FeeStructure {
  id?: string;
  className: SchoolClass;
  admissionFee: number;
  monthlyTuition: number;
  examFee: number;
  annualCharges: number;
  transportFee: number;
  customItems?: CustomFeeItem[];
  updatedBy: string;
  updatedAt: string;
}

export type FeeCategory =
  | 'Admission Fee'
  | 'Tuition Fee'
  | 'Exam Fee'
  | 'Annual Charges'
  | 'Transport Fee'
  | 'Form Fee'
  | 'Miscellaneous';

export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';

export interface FeePayment {
  id?: string;
  receiptNo: string;
  bookReceiptNo?: string;
  studentId: string;
  studentName: string;
  admNo: string;
  className: SchoolClass;
  section: SectionName;
  session: string;
  category: FeeCategory;
  monthLabel: string;
  amount: number;
  discount: number;
  paymentMode: PaymentMode;
  paymentDate: string;
  remarks: string;
  recordedBy: string;
  recordedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamSubject {
  name: string;
  maxMarks: number;
  passMarks: number;
}

export interface ExamRecord {
  id?: string;
  name: string;
  term: string;
  className: SchoolClass;
  session: string;
  startDate: string;
  endDate: string;
  subjects: ExamSubject[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamMarkRecord {
  id?: string;
  examId: string;
  studentId: string;
  studentName: string;
  className: SchoolClass;
  section: SectionName;
  rollNo: string;
  admNo: string;
  marks: Record<string, number>;
  remarks: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export type StaffDepartment =
  | 'Pre-Primary'
  | 'Primary'
  | 'High School'
  | 'Higher Secondary'
  | 'Administration'
  | 'Support Staff';

export interface StaffMember {
  id?: string;
  employeeId: string;
  name: string;
  designation: string;
  department: StaffDepartment;
  subjects: string;
  classTeacherOf: string;
  qualification: string;
  joiningDate: string;
  status: 'Active' | 'On Leave' | 'Inactive';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface StaffPrivate {
  id?: string;
  staffId: string;
  phone: string;
  email: string;
  monthlySalary: number;
  updatedBy: string;
  updatedAt: string;
}

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface TimetableSlot {
  subject: string;
  teacher: string;
}

export interface TimetableRecord {
  id?: string;
  className: SchoolClass;
  section: SectionName;
  session: string;
  periods: string[];
  schedule: Record<DayOfWeek, Record<string, TimetableSlot>>;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export type NoticeCategory = 'General' | 'Academic' | 'Examination' | 'Holiday' | 'Fee Notice' | 'Event';
export type NoticePriority = 'Normal' | 'Important' | 'Urgent';

export interface NoticeRecord {
  id?: string;
  title: string;
  body: string;
  category: NoticeCategory;
  audience: string;
  priority: NoticePriority;
  pinned: boolean;
  publishDate: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export type AppView =
  | 'dashboard'
  | 'form'
  | 'register'
  | 'database'
  | 'idcards'
  | 'attendance'
  | 'fees'
  | 'exams'
  | 'staff'
  | 'timetable'
  | 'notices'
  | 'reports'
  | 'settings';
