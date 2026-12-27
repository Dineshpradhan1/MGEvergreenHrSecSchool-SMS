import React, { useEffect, useState } from 'react';
import { CalendarClock, LogIn, Printer, Save } from 'lucide-react';
import {
  DayOfWeek,
  SchoolClass,
  SectionName,
  TimetableRecord,
  TimetableSlot,
  UserRole,
} from '../types/admission';
import {
  ALL_CLASSES,
  DAYS_OF_WEEK,
  DEFAULT_PERIODS,
  isAdminRole,
  SCHOOL_INFO,
  SECTIONS,
} from '../lib/constants';

interface TimetableViewProps {
  isSignedIn: boolean;
  role: UserRole;
  session: string;
  timetables: TimetableRecord[];
  onSignIn: () => void;
  onSaveTimetable: (
    tt: Omit<TimetableRecord, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
    existingCreatedAt?: string
  ) => Promise<void>;
}

function makeEmptySchedule(periods: string[]): Record<DayOfWeek, Record<string, TimetableSlot>> {
  const schedule = {} as Record<DayOfWeek, Record<string, TimetableSlot>>;
  for (const day of DAYS_OF_WEEK) {
    schedule[day] = {};
    for (const p of periods) {
      schedule[day][p] = { subject: '', teacher: '' };
    }
  }
  return schedule;
}

export const TimetableView: React.FC<TimetableViewProps> = ({
  isSignedIn,
  role,
  session,
  timetables,
  onSignIn,
  onSaveTimetable,
}) => {
  const [selectedClass, setSelectedClass] = useState<SchoolClass>('Class XI');
  const [selectedSection, setSelectedSection] = useState<SectionName>('A');
  const [schedule, setSchedule] = useState<Record<DayOfWeek, Record<string, TimetableSlot>>>(() =>
    makeEmptySchedule(DEFAULT_PERIODS)
  );
  const [saving, setSaving] = useState(false);

  const canEdit = isAdminRole(role) || role === 'Teacher';
  const existing = timetables.find(
    (t) => t.className === selectedClass && t.section === selectedSection
  );
  const periods = existing?.periods?.length ? existing.periods : DEFAULT_PERIODS;

  useEffect(() => {
    const base = makeEmptySchedule(periods);
    if (existing?.schedule) {
      for (const day of DAYS_OF_WEEK) {
        for (const p of periods) {
          if (existing.schedule[day]?.[p]) {
            base[day][p] = { ...existing.schedule[day][p] };
          }
        }
      }
    }
    setSchedule(base);
  }, [existing, selectedClass, selectedSection]);

  const updateSlot = (day: DayOfWeek, period: string, field: 'subject' | 'teacher', value: string) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [period]: {
          ...(prev[day]?.[period] || { subject: '', teacher: '' }),
          [field]: value,
        },
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveTimetable(
        {
          className: selectedClass,
          section: selectedSection,
          session,
          periods,
          schedule,
        },
        existing?.createdAt
      );
    } finally {
      setSaving(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <CalendarClock className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Class Timetable</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with your Google account to view and edit weekly class schedules.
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
    <div className="print-landscape-register mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="print-only mb-4 border-b-2 border-evergreen-900 pb-2 text-center">
        <h1 className="text-lg font-extrabold text-evergreen-950">{SCHOOL_INFO.name}</h1>
        <p className="text-xs font-bold uppercase tracking-wider text-evergreen-800">
          Weekly Timetable — {selectedClass} (Section {selectedSection}) • Session {session}
        </p>
      </div>

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">Class Timetable</h1>
          <p className="text-xs text-stone-600">
            Weekly Monday–Saturday period schedule for every class and section.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value as SchoolClass)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-evergreen-900"
          >
            {ALL_CLASSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value as SectionName)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold"
          >
            {SECTIONS.map((s) => (
              <option key={s} value={s}>Sec {s}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-evergreen-50 px-3 py-1.5 text-xs font-bold text-evergreen-900"
          >
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
          {canEdit && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-1.5 text-xs font-bold text-white hover:bg-evergreen-900 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Timetable'}
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-300 bg-white shadow-sm">
        <div className="register-scroll overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-xs">
            <thead>
              <tr className="bg-evergreen-900 text-white">
                <th className="w-20 border-r border-evergreen-800 px-2 py-2.5 text-center">Day</th>
                {periods.map((p) => (
                  <th key={p} className="border-r border-evergreen-800 px-2 py-2.5 text-center text-[11px]">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {DAYS_OF_WEEK.map((day) => (
                <tr key={day}>
                  <td className="border-r border-stone-200 bg-evergreen-50 px-2 py-3 text-center font-extrabold text-evergreen-900">
                    {day}
                  </td>
                  {periods.map((p) => {
                    const slot = schedule[day]?.[p] || { subject: '', teacher: '' };
                    return (
                      <td key={p} className="border-r border-stone-200 p-1.5 align-top">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={slot.subject}
                          onChange={(e) => updateSlot(day, p, 'subject', e.target.value)}
                          placeholder="Subject"
                          className="w-full rounded border border-transparent bg-stone-50 px-1.5 py-1 text-[11px] font-bold text-stone-900 focus:border-evergreen-700 focus:bg-white focus:outline-none disabled:bg-transparent"
                        />
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={slot.teacher}
                          onChange={(e) => updateSlot(day, p, 'teacher', e.target.value)}
                          placeholder="Teacher"
                          className="mt-0.5 w-full rounded border border-transparent px-1.5 py-0.5 text-[10px] text-stone-500 focus:border-evergreen-700 focus:bg-white focus:outline-none disabled:bg-transparent"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
