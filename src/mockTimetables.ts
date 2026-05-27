/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Timetable } from './types';

export const mockTimetables: Record<string, Timetable> = {
  highSchool: {
    title: "Grade 10-A Standard Weekly Term 2",
    description: "Please note: Friday ends early at 01:20 PM for professional development. Sport elective registration is required by the end of Week 1. Laboratory classes take place in Science wing block C.",
    days: [
      {
        dayName: "Monday",
        periods: [
          { id: "m1", subject: "Homeroom / Assembly", startTime: "08:15 AM", endTime: "08:30 AM", type: "assembly", teacher: "Mr. Alistair", room: "Room 102" },
          { id: "m2", subject: "Mathematics", startTime: "08:30 AM", endTime: "09:30 AM", type: "academic", teacher: "Mr. Harrison", room: "Room 102" },
          { id: "m3", subject: "English Literature", startTime: "09:30 AM", endTime: "10:30 AM", type: "academic", teacher: "Mrs. Vance", room: "Room 102" },
          { id: "m4", subject: "Morning Recess Break", startTime: "10:30 AM", endTime: "11:00 AM", type: "break" },
          { id: "m5", subject: "Physics Laboratory", startTime: "11:00 AM", endTime: "12:30 PM", type: "academic", teacher: "Dr. K. Patel", room: "Lab C-3" },
          { id: "m6", subject: "Lunch Refreshment Break", startTime: "12:30 PM", endTime: "01:30 PM", type: "break" },
          { id: "m7", subject: "Modern History", startTime: "01:30 PM", endTime: "02:30 PM", type: "academic", teacher: "Ms. O'Connor", room: "Room 102" },
          { id: "m8", subject: "Physical Education", startTime: "02:30 PM", endTime: "03:30 PM", type: "academic", teacher: "Coach Miller", room: "Gymnasium" }
        ]
      },
      {
        dayName: "Tuesday",
        periods: [
          { id: "t1", subject: "Homeroom Check-in", startTime: "08:15 AM", endTime: "08:30 AM", type: "assembly", teacher: "Mr. Alistair", room: "Room 102" },
          { id: "t2", subject: "Chemistry Lecture", startTime: "08:30 AM", endTime: "09:30 AM", type: "academic", teacher: "Mrs. Sterling", room: "Room 102" },
          { id: "t3", subject: "Mathematics Practicum", startTime: "09:30 AM", endTime: "10:30 AM", type: "academic", teacher: "Mr. Harrison", room: "Room 102" },
          { id: "t4", subject: "Morning Recess Break", startTime: "10:30 AM", endTime: "11:00 AM", type: "break" },
          { id: "t5", subject: "Spanish / German Elective", startTime: "11:00 AM", endTime: "12:00 PM", type: "academic", teacher: "Mr. Alvarez / Frau Schmidt", room: "Room 104 / 105" },
          { id: "t6", subject: "Computer Science Intro", startTime: "12:00 PM", endTime: "01:00 PM", type: "academic", teacher: "Mrs. Ada Lovace", room: "IT Server Lab" },
          { id: "t7", subject: "Lunch Refreshment Break", startTime: "01:00 PM", endTime: "02:00 PM", type: "break" },
          { id: "t8", subject: "Biology Seminar", startTime: "02:00 PM", endTime: "03:30 PM", type: "academic", teacher: "Dr. Evans", room: "Room 102" }
        ]
      },
      {
        dayName: "Wednesday",
        periods: [
          { id: "w1", subject: "Weekly Chapel & Devotion", startTime: "08:15 AM", endTime: "08:50 AM", type: "assembly", teacher: "Rev. Charles", room: "Main Auditorium" },
          { id: "w2", subject: "General English Class", startTime: "08:50 AM", endTime: "09:45 AM", type: "academic", teacher: "Mrs. Vance", room: "Room 102" },
          { id: "w3", subject: "Geography and Cartography", startTime: "09:45 AM", endTime: "10:45 AM", type: "academic", teacher: "Mr. Hudson", room: "Room 102" },
          { id: "w4", subject: "Morning Recess Break", startTime: "10:45 AM", endTime: "11:15 AM", type: "break" },
          { id: "w5", subject: "Mathematics (Geometry)", startTime: "11:15 AM", endTime: "12:15 PM", type: "academic", teacher: "Mr. Harrison", room: "Room 102" },
          { id: "w6", subject: "Creative Arts Block", startTime: "12:15 PM", endTime: "01:15 PM", type: "academic", teacher: "Ms. Bell", room: "Art Studio 1" },
          { id: "w7", subject: "Lunch Refreshment Break", startTime: "01:15 PM", endTime: "02:15 PM", type: "break" },
          { id: "w8", subject: "Physics (Statics)", startTime: "02:15 PM", endTime: "03:30 PM", type: "academic", teacher: "Dr. K. Patel", room: "Room 102" }
        ]
      },
      {
        dayName: "Thursday",
        periods: [
          { id: "th1", subject: "Homeroom Check-in", startTime: "08:15 AM", endTime: "08:30 AM", type: "assembly", teacher: "Mr. Alistair", room: "Room 102" },
          { id: "th2", subject: "Biology Wet Lab", startTime: "08:30 AM", endTime: "10:00 AM", type: "academic", teacher: "Dr. Evans", room: "Biology Lab 2" },
          { id: "th3", subject: "Chemistry Practicum", startTime: "10:00 AM", endTime: "10:45 AM", type: "academic", teacher: "Mrs. Sterling", room: "Room 102" },
          { id: "th4", subject: "Morning Recess Break", startTime: "10:45 AM", endTime: "11:15 AM", type: "break" },
          { id: "th5", subject: "Creative Writing Workshop", startTime: "11:15 AM", endTime: "12:15 PM", type: "academic", teacher: "Mrs. Vance", room: "Room 102" },
          { id: "th6", subject: "Global History", startTime: "12:15 PM", endTime: "01:15 PM", type: "academic", teacher: "Ms. O'Connor", room: "Room 102" },
          { id: "th7", subject: "Lunch Refreshment Break", startTime: "01:15 PM", endTime: "02:15 PM", type: "break" },
          { id: "th8", subject: "Free Electives / Library Hour", startTime: "02:15 PM", endTime: "03:30 PM", type: "other", teacher: "Librarian Higgins", room: "Central Library" }
        ]
      },
      {
        dayName: "Friday",
        periods: [
          { id: "f1", subject: "Principal's Assembly", startTime: "08:15 AM", endTime: "08:45 AM", type: "assembly", teacher: "Principal Higgins", room: "Main Gym" },
          { id: "f2", subject: "Computer Science Lab", startTime: "08:45 AM", endTime: "10:15 AM", type: "academic", teacher: "Mrs. Ada Lovace", room: "IT Server Lab" },
          { id: "f3", subject: "Weekly Mathematics Quiz", startTime: "10:15 AM", endTime: "11:15 AM", type: "academic", teacher: "Mr. Harrison", room: "Room 102" },
          { id: "f4", subject: "Fruit & Snack Recess", startTime: "11:15 AM", endTime: "11:45 AM", type: "break" },
          { id: "f5", subject: "Career Counseling Hour", startTime: "11:45 AM", endTime: "12:45 PM", type: "other", teacher: "Dr. Sterling", room: "Room 102" },
          { id: "f6", subject: "School Choir / Music", startTime: "12:45 PM", endTime: "01:45 PM", type: "assembly", teacher: "Ms. Bell", room: "Music Room A" }
        ]
      }
    ],
    metadata: {
      schoolName: "Oakridge International High Academy",
      academicYear: "2026 Semester A",
      effectiveDate: "May 1st, 2026",
      teachersDetected: ["Mr. Alistair", "Mr. Harrison", "Mrs. Vance", "Dr. K. Patel", "Ms. O'Connor", "Coach Miller", "Mrs. Sterling", "Mr. Alvarez", "Frau Schmidt", "Mrs. Ada Lovace", "Dr. Evans", "Rev. Charles", "Mr. Hudson", "Ms. Bell", "Librarian Higgins", "Principal Higgins"],
      subjectsDetected: ["Homeroom", "Mathematics", "English Literature", "Physics Laboratory", "Modern History", "Physical Education", "Chemistry Lecture", "Vocal Music", "German", "Spanish", "Computer Science Intro", "Biology Seminar", "Chapel Devotion", "Geography", "Creative Arts", "Creative Writing", "Global History", "Free Electives", "Choir"],
      roomsDetected: ["Room 102", "Room 104", "Room 105", "Lab C-3", "Gymnasium", "IT Server Lab", "Main Auditorium", "Art Studio 1", "Biology Lab 2", "Central Library", "Main Gym", "Music Room A"]
    }
  },
  primarySchool: {
    title: "Primary Key Stage 2 Staff Duties",
    description: "Duty rosters must be signed off weekly. Cover adjustments must be cleared with Deputy Head.",
    days: [
      {
        dayName: "Monday",
        periods: [
          { id: "psm1", subject: "Class 4 English", startTime: "09:00 AM", endTime: "10:00 AM", type: "academic", teacher: "Mrs. Davis", room: "Year 4 Classroom" },
          { id: "psm2", subject: "Class 5 Mathematics", startTime: "10:00 AM", endTime: "11:00 AM", type: "academic", teacher: "Mr. Collins", room: "Year 5 Classroom" },
          { id: "psm3", subject: "Playground Supervision", startTime: "11:00 AM", endTime: "11:15 AM", type: "other", teacher: "Mrs. Davis", room: "South Playground" },
          { id: "psm4", subject: "Class 4/5 General Science", startTime: "11:15 AM", endTime: "12:30 PM", type: "academic", teacher: "Ms. Jenkins", room: "Primary Lab" },
          { id: "psm5", subject: "Lunch Supervisory Duty", startTime: "12:30 PM", endTime: "01:30 PM", type: "break", teacher: "Mr. Collins", room: "Dining Hall" }
        ]
      },
      {
        dayName: "Tuesday",
        periods: [
          { id: "pst1", subject: "Reading Circle", startTime: "09:00 AM", endTime: "09:45 AM", type: "academic", teacher: "Miss Edwards", room: "Library Corner" },
          { id: "pst2", subject: "Class 4 Creative Arts", startTime: "09:45 AM", endTime: "11:00 AM", type: "academic", teacher: "Mrs. Davis", room: "Art Shed" },
          { id: "pst3", subject: "Midmorning Break", startTime: "11:00 AM", endTime: "11:15 AM", type: "break" },
          { id: "pst4", subject: "Year 5 Geography Quiz", startTime: "11:15 AM", endTime: "12:30 PM", type: "academic", teacher: "Mr. Collins", room: "Year 5 Classroom" },
          { id: "pst5", subject: "Lunch Hall Cover", startTime: "12:30 PM", endTime: "01:30 PM", type: "break", teacher: "Ms. Jenkins", room: "Dining Hall" }
        ]
      }
    ],
    metadata: {
      schoolName: "Meadowlands County Primary School",
      academicYear: "2026 Year 4 & 5",
      effectiveDate: "April 15, 2026",
      teachersDetected: ["Mrs. Davis", "Mr. Collins", "Ms. Jenkins", "Miss Edwards"],
      subjectsDetected: ["English", "Mathematics", "Science", "Creative Arts", "Geography", "Reading Circle", "Playground Supervision", "Lunch Duty"],
      roomsDetected: ["Year 4 Classroom", "Year 5 Classroom", "South Playground", "Primary Lab", "Dining Hall", "Library Corner", "Art Shed"]
    }
  }
};
