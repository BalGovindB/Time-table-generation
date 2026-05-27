/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Period {
  id: string;
  subject: string;
  teacher?: string;
  room?: string;
  startTime: string; // e.g. "08:30 AM"
  endTime: string;   // e.g. "09:30 AM"
  type: 'academic' | 'break' | 'assembly' | 'other';
}

export interface Day {
  dayName: string; // e.g. "Monday"
  periods: Period[];
}

export interface TimetableMetadata {
  schoolName?: string;
  academicYear?: string;
  effectiveDate?: string;
  teachersDetected: string[];
  subjectsDetected: string[];
  roomsDetected: string[];
}

export interface Timetable {
  title: string;
  description?: string;
  days: Day[];
  metadata: TimetableMetadata;
}

export interface HistoryItem {
  id: string;
  timestamp: string;
  fileName: string;
  fileType: string;
  status: 'parsing' | 'success' | 'error';
  timetable?: Timetable;
  error?: string;
}
