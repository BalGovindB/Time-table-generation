/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  Calendar, 
  User, 
  MapPin, 
  Clock, 
  Plus, 
  Edit2, 
  Trash2, 
  Download, 
  Search, 
  Sparkles, 
  BookOpen, 
  Filter, 
  Coffee, 
  FileSpreadsheet, 
  Grid, 
  List, 
  Info, 
  X,
  PlusCircle,
  Share2,
  Undo
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Timetable, Day, Period, HistoryItem } from './types';
import { mockTimetables } from './mockTimetables';

export default function App() {
  // Application State
  const [activeTimetable, setActiveTimetable] = useState<Timetable | null>(mockTimetables.highSchool);
  const [customRules, setCustomRules] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: string; type: string; dataUrl: string } | null>(null);
  
  // Filtering & Visualization States
  const [layoutMode, setLayoutMode] = useState<'board' | 'grid' | 'list'>('board');
  const [selectedDayTab, setSelectedDayTab] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterTeacher, setFilterTeacher] = useState<string>('All');
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [filterType, setFilterType] = useState<string>('All');

  // Parser & Loader State
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parsingPhase, setParsingPhase] = useState<number>(0);
  const [parsingError, setParsingError] = useState<string | null>(null);

  // History State (Persisted in localStorage)
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);

  // Period Edit Modal/State
  const [editingPeriod, setEditingPeriod] = useState<{ dayName: string; period: Period } | null>(null);
  const [isAddingPeriod, setIsAddingPeriod] = useState<{ dayName: string } | null>(null);
  
  // Form State for Adding / Editing Periods
  const [periodForm, setPeriodForm] = useState<Omit<Period, 'id'>>({
    subject: '',
    teacher: '',
    room: '',
    startTime: '09:00 AM',
    endTime: '10:00 AM',
    type: 'academic'
  });

  // Drag and Drop State
  const [isDragging, setIsDragging] = useState<boolean>(false);
  
  // Standard scheduling phases for the progress animation
  const parsingPhases = [
    { text: "Reading file boundaries and cell layout parameters...", duration: 2500 },
    { text: "Scanning text matrices and timestamp alignments...", duration: 2500 },
    { text: "Grouping school subjects, classrooms, and assigned teachers...", duration: 3000 },
    { text: "Structuring weekly chronological breaks and academic sessions...", duration: 1500 }
  ];

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('timetable_history');
      if (saved) {
        setHistoryList(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load search history", e);
    }
  }, []);

  // Save history helper
  const saveHistory = (updated: HistoryItem[]) => {
    setHistoryList(updated);
    try {
      localStorage.setItem('timetable_history', JSON.stringify(updated));
    } catch (e) {
      console.error("Failed to save history", e);
    }
  };

  // Drag handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      processFile(file);
    }
  };

  // Convert File to Base64 & metadata
  const processFile = (file: File) => {
    if (!file) return;

    const allowedTypes = [
      'application/pdf', 
      'image/png', 
      'image/jpeg', 
      'image/jpg', 
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      setParsingError(`Invalid file format (${file.type}). Please select a standard PDF or an image (PNG, JPEG, WebP).`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = reader.result as string;
      setUploadedFile({
        name: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        type: file.type,
        dataUrl: resultStr
      });
      setParsingError(null);
    };
    reader.onerror = () => {
      setParsingError("Error reading the selected file. Please try again.");
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  // Request analysis from backend
  const handleGenerateTimetable = async () => {
    if (!uploadedFile) {
      setParsingError("Please select or drop a timetable image or PDF first.");
      return;
    }

    setIsParsing(true);
    setParsingError(null);
    setParsingPhase(0);

    // Create a new history item for track
    const newHistoryId = Date.now().toString();
    const temporaryHistoryItem: HistoryItem = {
      id: newHistoryId,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString(),
      fileName: uploadedFile.name,
      fileType: uploadedFile.type.split('/')[1].toUpperCase(),
      status: 'parsing'
    };

    saveHistory([temporaryHistoryItem, ...historyList]);

    // Animate phase string progression helper
    let phaseIdx = 0;
    const interval = setInterval(() => {
      if (phaseIdx < parsingPhases.length - 1) {
        phaseIdx++;
        setParsingPhase(phaseIdx);
      }
    }, 2400);

    try {
      const response = await fetch('/api/generate-timetable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fileData: uploadedFile.dataUrl,
          mimeType: uploadedFile.type,
          customRules: customRules
        })
      });

      clearInterval(interval);

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || 'Server error occurred during timetable structure analysis.');
      }

      const generatedData: Timetable = await response.json();
      
      // Update parsed timetable state
      setActiveTimetable(generatedData);
      
      // Update history with parsed success
      const updatedHistory = historyList.map(item => {
        if (item.id === newHistoryId) {
          return {
            ...item,
            status: 'success' as const,
            timetable: generatedData
          };
        }
        return item;
      });
      saveHistory(updatedHistory);
      
    } catch (err: any) {
      console.error(err);
      clearInterval(interval);
      const msg = err.message || "An unexpected error occurred. Please verify your Gemini API Key configuration.";
      setParsingError(msg);

      const updatedHistory = historyList.map(item => {
        if (item.id === newHistoryId) {
          return {
            ...item,
            status: 'error' as const,
            error: msg
          };
        }
        return item;
      });
      saveHistory(updatedHistory);
    } finally {
      setIsParsing(false);
    }
  };

  // Selection/Filtering helper data
  const teachersDetected = activeTimetable?.metadata.teachersDetected || [];
  const subjectsDetected = activeTimetable?.metadata.subjectsDetected || [];
  const roomsDetected = activeTimetable?.metadata.roomsDetected || [];
  const allDays = activeTimetable?.days.map(d => d.dayName) || [];

  // Gather unique lists from edited/live state safely
  const liveTeachers = Array.from(new Set(
    activeTimetable?.days.flatMap(d => d.periods.map(p => p.teacher).filter(Boolean)) || []
  )) as string[];
  const liveSubjects = Array.from(new Set(
    activeTimetable?.days.flatMap(d => d.periods.map(p => p.subject).filter(Boolean)) || []
  )) as string[];
  const liveRooms = Array.from(new Set(
    activeTimetable?.days.flatMap(d => d.periods.map(p => p.room).filter(Boolean)) || []
  )) as string[];

  // Filter logic
  const getFilteredPeriods = (periods: Period[]): Period[] => {
    return periods.filter(period => {
      // Search text match
      const mText = searchQuery.toLowerCase();
      const stringMatches = 
        period.subject.toLowerCase().includes(mText) ||
        (period.teacher && period.teacher.toLowerCase().includes(mText)) ||
        (period.room && period.room.toLowerCase().includes(mText));
      
      if (searchQuery && !stringMatches) return false;

      // Teacher filter
      if (filterTeacher !== 'All' && period.teacher !== filterTeacher) return false;

      // Subject filter
      if (filterSubject !== 'All' && period.subject !== filterSubject) return false;

      // Slot type filter
      if (filterType !== 'All' && period.type !== filterType) return false;

      return true;
    });
  };

  // Timetable edits helpers
  const handleSavePeriodChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTimetable) return;

    if (editingPeriod) {
      // Modify existing period
      const updatedDays = activeTimetable.days.map((day) => {
        if (day.dayName === editingPeriod.dayName) {
          return {
            ...day,
            periods: day.periods.map(p => p.id === editingPeriod.period.id ? { ...p, ...periodForm } : p)
          };
        }
        return day;
      });

      // Maintain dynamic metadata labels automatically if key changes
      const updatedMetadata = { ...activeTimetable.metadata };
      if (periodForm.teacher && !updatedMetadata.teachersDetected.includes(periodForm.teacher)) {
        updatedMetadata.teachersDetected.push(periodForm.teacher);
      }
      if (periodForm.subject && !updatedMetadata.subjectsDetected.includes(periodForm.subject)) {
        updatedMetadata.subjectsDetected.push(periodForm.subject);
      }
      if (periodForm.room && !updatedMetadata.roomsDetected.includes(periodForm.room)) {
        updatedMetadata.roomsDetected.push(periodForm.room);
      }

      setActiveTimetable({
        ...activeTimetable,
        days: updatedDays,
        metadata: updatedMetadata
      });
      setEditingPeriod(null);
    } else if (isAddingPeriod) {
      // Add new period
      const newPeriodId = `p_added_${Date.now()}`;
      const newPeriod: Period = {
        id: newPeriodId,
        ...periodForm
      };

      const updatedDays = activeTimetable.days.map((day) => {
        if (day.dayName === isAddingPeriod.dayName) {
          return {
            ...day,
            periods: [...day.periods, newPeriod].sort((a, b) => {
              // Quick chronological sort helper by start hours
              return a.startTime.localeCompare(b.startTime);
            })
          };
        }
        return day;
      });

      const updatedMetadata = { ...activeTimetable.metadata };
      if (periodForm.teacher && !updatedMetadata.teachersDetected.includes(periodForm.teacher)) {
        updatedMetadata.teachersDetected.push(periodForm.teacher);
      }
      if (periodForm.subject && !updatedMetadata.subjectsDetected.includes(periodForm.subject)) {
        updatedMetadata.subjectsDetected.push(periodForm.subject);
      }
      if (periodForm.room && !updatedMetadata.roomsDetected.includes(periodForm.room)) {
        updatedMetadata.roomsDetected.push(periodForm.room);
      }

      setActiveTimetable({
        ...activeTimetable,
        days: updatedDays,
        metadata: updatedMetadata
      });
      setIsAddingPeriod(null);
    }
  };

  const handleDeletePeriod = (dayName: string, periodId: string) => {
    if (!activeTimetable || !confirm("Are you sure you want to delete this class period from the active schedule?")) return;

    const updatedDays = activeTimetable.days.map((day) => {
      if (day.dayName === dayName) {
        return {
          ...day,
          periods: day.periods.filter(p => p.id !== periodId)
        };
      }
      return day;
    });

    setActiveTimetable({
      ...activeTimetable,
      days: updatedDays
    });
  };

  // Trigger modal configuration
  const startEditingPeriod = (dayName: string, period: Period) => {
    setEditingPeriod({ dayName, period });
    setIsAddingPeriod(null);
    setPeriodForm({
      subject: period.subject || '',
      teacher: period.teacher || '',
      room: period.room || '',
      startTime: period.startTime || '09:00 AM',
      endTime: period.endTime || '10:00 AM',
      type: period.type || 'academic'
    });
  };

  const startAddingPeriod = (dayName: string) => {
    setIsAddingPeriod({ dayName });
    setEditingPeriod(null);
    setPeriodForm({
      subject: '',
      teacher: '',
      room: '',
      startTime: '09:00 AM',
      endTime: '10:00 AM',
      type: 'academic'
    });
  };

  // Export timetable as JSON file
  const exportAsJSON = () => {
    if (!activeTimetable) return;
    const blob = new Blob([JSON.stringify(activeTimetable, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTimetable.title.replace(/\s+/g, '_')}_timetable.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Export timetable as CSV spreadsheet
  const exportAsCSV = () => {
    if (!activeTimetable) return;

    let csvContent = "Day,Subject,Start Time,End Time,Type,Teacher,Location/Room\r\n";
    activeTimetable.days.forEach(day => {
      day.periods.forEach(p => {
        const row = [
          day.dayName,
          p.subject.replace(/"/g, '""'),
          p.startTime,
          p.endTime,
          p.type,
          (p.teacher || '').replace(/"/g, '""'),
          (p.room || '').replace(/"/g, '""')
        ].map(val => `"${val}"`).join(",");
        csvContent += row + "\r\n";
      });
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTimetable.title.replace(/\s+/g, '_')}_schedule.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Reset Filters helper
  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterTeacher('All');
    setFilterSubject('All');
    setFilterType('All');
  };

  return (
    <div id="app_root" className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-blue-600/10 antialiased">
      {/* Top Banner Navigation */}
      <header id="app_header" className="sticky top-0 z-40 bg-white border-b border-slate-200 px-6 py-3 shrink-0 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-800 flex items-center gap-2">
                SyllabusSync <span className="text-xs font-normal text-slate-400">v2.4</span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 uppercase tracking-wider">
                  AI-Powered
                </span>
              </h1>
              <p className="text-xs text-slate-500">Transform teacher sketches, schedules, and PDFs into interactive databases</p>
            </div>
          </div>
          
          {/* Mock Selector Widgets */}
          <div className="flex items-center gap-2 self-start md:self-auto bg-slate-100 p-1 rounded-md border border-slate-200/60">
            <span className="text-xs text-slate-500 flex items-center gap-1 shrink-0 px-1 font-medium">
              <BookOpen className="w-3.5 h-3.5 text-blue-600" />
              Samples:
            </span>
            <button 
              onClick={() => setActiveTimetable(mockTimetables.highSchool)}
              className={`text-xs px-3 py-1 rounded border font-medium transition-all ${activeTimetable === mockTimetables.highSchool ? 'bg-white text-slate-850 shadow-xs border-slate-200 font-bold' : 'text-slate-600 border-transparent hover:text-slate-850 hover:bg-white/50'}`}
            >
              Grade 10-A
            </button>
            <button 
              onClick={() => setActiveTimetable(mockTimetables.primarySchool)}
              className={`text-xs px-3 py-1 rounded border font-medium transition-all ${activeTimetable === mockTimetables.primarySchool ? 'bg-white text-slate-850 shadow-xs border-slate-200 font-bold' : 'text-slate-600 border-transparent hover:text-slate-850 hover:bg-white/50'}`}
            >
              Staff Duties
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        
        {/* Workspace Layout Grid: Left Sidebar (uploader), Right Pane (results & editor) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ================= LEFT SIDEBAR BLOCK (UPLOAD & HISTORY) ================= */}
          <div className="lg:col-span-4 space-y-5">
            
            {/* 1. UPLOAD BOX */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600" />
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-700 tracking-tight text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <UploadCloud className="w-4 h-4 text-blue-600" />
                  Source Document
                </h3>
                <span className="text-[10px] text-slate-400 font-mono font-bold bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">PDF / IMAGE</span>
              </div>

              {/* Drag and Drop Zone */}
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-lg p-5 text-center transition-all duration-200 cursor-pointer ${
                  isDragging 
                    ? 'border-blue-500 bg-blue-50/50' 
                    : uploadedFile 
                      ? 'border-emerald-500/30 bg-emerald-50/10' 
                      : 'border-slate-250 hover:border-slate-355 bg-slate-50/50'
                }`}
                onClick={() => document.getElementById('timetable_file_picker')?.click()}
              >
                <input 
                  id="timetable_file_picker"
                  type="file" 
                  className="hidden" 
                  accept="application/pdf, image/png, image/jpeg, image/jpg, image/webp"
                  onChange={handleFileInputChange}
                />

                {uploadedFile ? (
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-full bg-emerald-100/60 mx-auto flex items-center justify-center text-emerald-700 border border-emerald-200">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800 truncate max-w-[200px] mx-auto">{uploadedFile.name}</p>
                      <p className="text-[10px] text-slate-500">{uploadedFile.size} • {uploadedFile.type.split('/')[1].toUpperCase()}</p>
                    </div>
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setUploadedFile(null);
                      }}
                      className="text-[10px] text-rose-600 hover:text-rose-700 underline font-mono inline-block mt-1 font-semibold"
                    >
                      Clear File
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-full bg-blue-50 mx-auto flex items-center justify-center text-blue-600 border border-blue-150">
                      <UploadCloud className="w-4 h-4" />
                    </div>
                    <div className="text-xs">
                      <p className="font-semibold text-blue-600">Click to import schedule document</p>
                      <p className="text-[10px] text-slate-400 mt-1">or drag & drop PDF, PNG, or JPEG</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Prompt customization textbox */}
              <div className="mt-4 space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                  <span>Schedule Settings (Optional)</span>
                  <span className="text-[9px] text-slate-400 font-mono font-medium normal-case">e.g., Saturday class cutoff...</span>
                </label>
                <textarea
                  value={customRules}
                  onChange={(e) => setCustomRules(e.target.value)}
                  placeholder="Ask AI to filter lunch, rename teachers, customize subjects or ignore days (e.g., 'Ensure Friday is formatted with a 1:00 PM cutoff...')"
                  className="w-full h-16 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors resize-none"
                />
              </div>

              {/* Parse activation button */}
              <button
                type="button"
                onClick={handleGenerateTimetable}
                disabled={isParsing || !uploadedFile}
                className={`w-full mt-4 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  isParsing 
                    ? 'bg-blue-50 text-blue-600 border border-blue-200 cursor-wait' 
                    : !uploadedFile 
                      ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed' 
                      : 'bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs hover:shadow-sm'
                }`}
              >
                {isParsing ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-blue-600" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Extracting schedule...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-white" />
                    Generate Timetable
                  </>
                )}
              </button>

              {/* Status Indicator inside upload sidebar */}
              <AnimatePresence>
                {isParsing && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-3 p-3 border border-blue-205 bg-blue-50/50 rounded-lg space-y-2.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-blue-800">
                      <svg className="animate-spin h-3.5 w-3.5 text-blue-550" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Parsing Schedule Phase:
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-blue-700 font-medium">
                        <span className="truncate max-w-[200px]">{parsingPhases[parsingPhase].text}</span>
                        <span>{Math.round(((parsingPhase + 1) / parsingPhases.length) * 100)}%</span>
                      </div>
                      <div className="relative w-full h-1 bg-slate-200 rounded-full overflow-hidden">
                        <motion.div 
                          className="absolute top-0 left-0 h-full bg-blue-600 rounded-full"
                          layoutId="parsing_progress_bar"
                          style={{ width: `${((parsingPhase + 1) / parsingPhases.length) * 100}%` }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-normal italic">
                      "Gemini 3.5 is organizing text groupings and alignment constraints."
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {parsingError && (
                <div id="parse_error_msg" className="mt-3 p-3.5 border border-rose-250 bg-rose-50 rounded-lg text-xs text-rose-800 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-650 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-rose-900">Extraction Unsuccessful</p>
                    <p className="text-[11px] mt-1 text-rose-700/90 leading-relaxed">{parsingError}</p>
                    <div className="mt-2 text-[10px] text-slate-500">
                      Note: If the error persists, please click <strong className="text-slate-700 font-semibold">Settings &gt; Secrets</strong> to make sure your API key is configured.
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. PERSISTENCE HISTORY */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-700 tracking-tight text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  Your Calendar Vault
                </h3>
                <span className="text-[10px] text-blue-700 font-mono font-bold bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                  {historyList.length}
                </span>
              </div>

              {historyList.length === 0 ? (
                <div className="text-center py-6 border border-slate-100 bg-slate-50/50 rounded-lg">
                  <p className="text-xs text-slate-400 font-medium">Your extracted timetables will appear here for easy re-loading.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {historyList.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (item.status === 'success' && item.timetable) {
                          setActiveTimetable(item.timetable);
                        }
                      }}
                      className={`p-2.5 rounded-lg border text-left transition-all ${
                        item.status === 'parsing' 
                          ? 'border-blue-200 bg-blue-50/50 animate-pulse cursor-wait'
                          : item.status === 'error'
                            ? 'border-slate-200 bg-slate-50/30 opacity-70'
                            : activeTimetable?.title === item.timetable?.title
                              ? 'border-blue-500 bg-blue-50/40 cursor-pointer shadow-sm shadow-blue-50 font-semibold text-blue-900'
                              : 'border-slate-200 bg-white hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold text-slate-800 truncate max-w-[150px]">{item.fileName}</p>
                        <span className={`text-[8px] font-mono font-extrabold px-1.5 py-0.5 rounded uppercase ${
                          item.status === 'success'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : item.status === 'error'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-blue-50 text-blue-750 border border-blue-150'
                        }`}>
                          {item.fileType}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1 text-[9px] text-slate-400">
                        <span>{item.timestamp}</span>
                        {item.status === 'success' && (
                          <span className="text-emerald-600 font-mono text-[8px] flex items-center gap-0.5">
                            <span className="w-1 h-1 rounded-full bg-emerald-500 inline-block" />
                            Success
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("Clear local vault storage history?")) {
                        saveHistory([]);
                      }
                    }}
                    className="text-[10px] text-slate-400 hover:text-rose-600 underline font-semibold transition-colors block ml-auto"
                  >
                    Clear Vault
                  </button>
                </div>
              )}
            </div>

            {/* Instruction Warning block */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-blue-600" />
                How to get best results:
              </h4>
              <ul className="text-[11px] text-slate-500 space-y-1 list-disc pl-4 leading-relaxed">
                <li>Make sure the text or dates in PDFs are legible.</li>
                <li>Write clear instructions in "Custom Schedule Settings" if classes are non-standard.</li>
                <li>Edit or complement classrooms manually right in the grid if needed.</li>
              </ul>
            </div>

          </div>

          {/* ================= RIGHT TIMETABLE MAIN PANE ================= */}
          <div className="lg:col-span-8 space-y-5">
            
            {activeTimetable ? (
              <div className="space-y-5">
                
                {/* TIMETABLE HEADER CARD */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                    <Calendar className="w-24 h-24 text-slate-400" />
                  </div>
                  
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div>
                      {activeTimetable.metadata.schoolName && (
                        <span className="text-[9px] font-mono font-bold text-blue-700 uppercase tracking-widest bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                          {activeTimetable.metadata.schoolName}
                        </span>
                      )}
                      <h2 className="text-xl font-bold tracking-tight text-slate-800 mt-2 leading-tight">
                        {activeTimetable.title}
                      </h2>
                      {activeTimetable.description && (
                        <p className="text-xs text-slate-500 mt-2 max-w-2xl leading-relaxed italic border-l-2 border-slate-200 pl-3 bg-slate-50/55 py-1 pr-2 rounded-r">
                          "{activeTimetable.description}"
                        </p>
                      )}
                      
                      {/* Compact metadata labels */}
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-[11px] text-slate-500">
                        {activeTimetable.metadata.academicYear && (
                          <div className="flex items-center gap-1">
                            <span className="text-slate-400 font-medium">Academic Period:</span>
                            <span className="text-blue-700 font-bold">{activeTimetable.metadata.academicYear}</span>
                          </div>
                        )}
                        {activeTimetable.metadata.effectiveDate && (
                          <div className="flex items-center gap-1">
                            <span className="text-slate-400 font-medium">Effective Date:</span>
                            <span className="text-blue-750 font-bold">{activeTimetable.metadata.effectiveDate}</span>
                          </div>
                        )}
                      </div>
                    </div>
 
                    {/* Exporter triggers */}
                    <div className="flex flex-wrap md:flex-nowrap items-center gap-2 shrink-0 self-start">
                      <button
                        onClick={exportAsCSV}
                        className="text-xs px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 font-semibold text-white transition-all flex items-center gap-1.5 shadow-sm hover:shadow"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        Spreadsheet (CSV)
                      </button>
                      <button
                        onClick={exportAsJSON}
                        className="text-xs px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 font-semibold text-slate-700 transition-all flex items-center gap-1.5 border border-slate-200"
                      >
                        <Download className="w-3.5 h-3.5" />
                        JSON
                      </button>
                    </div>
                  </div>
 
                  {/* Detected details statistics */}
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 pt-3.5 mt-4 border-t border-slate-150">
                    <div className="bg-slate-50/70 p-2.5 rounded-lg border border-slate-200/60">
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">Assigned Instructors</p>
                      <p className="text-xs font-bold text-slate-800 mt-1 truncate">{activeTimetable.metadata.teachersDetected.length || liveTeachers.length} Identified</p>
                    </div>
                    <div className="bg-slate-50/70 p-2.5 rounded-lg border border-slate-200/60">
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">Recognized Subjects</p>
                      <p className="text-xs font-bold text-slate-800 mt-1 truncate">{activeTimetable.metadata.subjectsDetected.length || liveSubjects.length} Extracted</p>
                    </div>
                    <div className="bg-slate-50/70 col-span-2 lg:col-span-1 p-2.5 rounded-lg border border-slate-200/60">
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">Associated Classrooms</p>
                      <p className="text-xs font-bold text-slate-800 mt-1 truncate">{activeTimetable.metadata.roomsDetected.length || liveRooms.length} Outlined</p>
                    </div>
                  </div>
                </div>
 
                {/* VISUALIZATION FILTERS AND CONTROLS */}
                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
                  {/* Layout View Toggles */}
                  <div className="flex items-center gap-1 self-stretch md:self-auto bg-slate-100 p-1 rounded-lg border border-slate-200/50 w-full md:w-auto">
                    <button
                      onClick={() => setLayoutMode('board')}
                      className={`flex-1 md:flex-initial text-xs px-3 py-1.5 rounded font-semibold transition-all flex items-center justify-center gap-1.5 ${layoutMode === 'board' ? 'bg-white text-slate-800 shadow-xs border border-slate-250/50' : 'text-slate-650 hover:text-slate-800'}`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                      Day Boards
                    </button>
                    <button
                      onClick={() => setLayoutMode('grid')}
                      className={`flex-1 md:flex-initial text-xs px-3 py-1.5 rounded font-semibold transition-all flex items-center justify-center gap-1.5 ${layoutMode === 'grid' ? 'bg-white text-slate-800 shadow-xs border border-slate-250/50' : 'text-slate-655 hover:text-slate-800'}`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Time Matrix
                    </button>
                    <button
                      onClick={() => setLayoutMode('list')}
                      className={`flex-1 md:flex-initial text-xs px-3 py-1.5 rounded font-semibold transition-all flex items-center justify-center gap-1.5 ${layoutMode === 'list' ? 'bg-white text-slate-800 shadow-xs border border-slate-250/50' : 'text-slate-655 hover:text-slate-800'}`}
                    >
                      <List className="w-3.5 h-3.5" />
                      Deck List
                    </button>
                  </div>
 
                  {/* Instant query text */}
                  <div className="relative w-full md:max-w-xs">
                    <Search className="w-4 h-4 text-slate-450 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search subject, room, teacher..."
                      className="w-full pl-9 pr-8 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                    {searchQuery && (
                      <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
 
                {/* COMPACT FILTER BUTTON RAILS */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                  <div className="flex items-center gap-1.5 text-xs text-blue-700 font-bold uppercase tracking-wider mb-1">
                    <Filter className="w-3.5 h-3.5 text-blue-600" />
                    Interactive Filters:
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-3">
                    
                    {/* Teacher dropdown */}
                    <div className="flex flex-col gap-1 w-full sm:w-auto">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">BY TEACHER</span>
                      <select
                        value={filterTeacher}
                        onChange={(e) => setFilterTeacher(e.target.value)}
                        className="bg-white border border-slate-200 text-xs px-3 py-1.5 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500 font-medium"
                      >
                        <option value="All">All Instructors</option>
                        {liveTeachers.map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
 
                    {/* Subject dropdown */}
                    <div className="flex flex-col gap-1 w-full sm:w-auto">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">BY SUBJECT</span>
                      <select
                        value={filterSubject}
                        onChange={(e) => setFilterSubject(e.target.value)}
                        className="bg-white border border-slate-200 text-xs px-3 py-1.5 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500 font-medium"
                      >
                        <option value="All">All Subjects</option>
                        {liveSubjects.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
 
                    {/* Classification Type dropdown */}
                    <div className="flex flex-col gap-1 w-full sm:w-auto">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">BY CLASSIFICATION</span>
                      <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        className="bg-white border border-slate-200 text-xs px-3 py-1.5 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500 font-medium"
                      >
                        <option value="All">All Durations</option>
                        <option value="academic">Academic Classes</option>
                        <option value="break">Lunch & Recess</option>
                        <option value="assembly">Assemblies & Meet-ups</option>
                        <option value="other">Free Periods / Sports</option>
                      </select>
                    </div>
 
                    {/* Reset Button */}
                    {(filterTeacher !== 'All' || filterSubject !== 'All' || filterType !== 'All' || searchQuery) && (
                      <button
                        onClick={handleClearFilters}
                        className="sm:self-end px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100/70 text-rose-700 text-xs transition-colors flex items-center justify-center gap-1 font-semibold"
                      >
                        <Undo className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* DAY FILTER HEADER SELECTION BAR */}
                {layoutMode !== 'grid' && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-2 pr-1">
                    <button
                      onClick={() => setSelectedDayTab('All')}
                      className={`text-xs px-3.5 py-1.5 rounded border font-semibold shrink-0 transition-all ${
                        selectedDayTab === 'All'
                          ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-600/10'
                          : 'bg-white text-slate-650 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Entire Week
                    </button>
                    {allDays.map((day) => (
                      <button
                        key={day}
                        onClick={() => setSelectedDayTab(day)}
                        className={`text-xs px-3.5 py-1.5 rounded border font-semibold shrink-0 transition-all ${
                          selectedDayTab === day
                            ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-600/10'
                            : 'bg-white text-slate-650 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                )}


                {/* ================= VIEW 1: DAY BOARD LAYOUT ================= */}
                {layoutMode === 'board' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {activeTimetable.days
                      .filter(day => selectedDayTab === 'All' || day.dayName === selectedDayTab)
                      .map((day) => {
                        const LiveDayPeriods = getFilteredPeriods(day.periods);
                        return (
                          <div key={day.dayName} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col h-full">
                            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
                              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                                <span className="w-1.5 h-4 bg-blue-600 rounded-full inline-block" />
                                {day.dayName}
                                <span className="text-[10px] text-slate-400 font-normal ml-1">
                                  ({LiveDayPeriods.length} classes)
                                </span>
                              </h3>
                              <button
                                onClick={() => startAddingPeriod(day.dayName)}
                                className="text-[10px] px-2 py-1 bg-blue-50 hover:bg-blue-100/70 text-blue-700 rounded-md transition-all flex items-center gap-1 border border-blue-150 font-semibold shadow-xs"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Block
                              </button>
                            </div>

                            {LiveDayPeriods.length === 0 ? (
                              <div className="flex-1 flex flex-col items-center justify-center py-10 px-4 bg-slate-50/50 border border-dashed border-slate-200 rounded-lg">
                                <Coffee className="w-8 h-8 text-slate-350 mb-2" />
                                <p className="text-xs text-slate-405 text-center font-bold">No schedule periods match filters.</p>
                                <p className="text-[10px] text-slate-450 text-center mt-0.5 font-medium">Click "Add Block" to insert a lesson.</p>
                              </div>
                            ) : (
                              <div className="space-y-2.5 flex-1 overflow-y-auto">
                                {LiveDayPeriods.map((period) => {
                                  const classBorderColor = 
                                    period.type === 'break'
                                      ? 'border-l-rose-500 bg-rose-50/20'
                                      : period.type === 'assembly'
                                        ? 'border-l-amber-500 bg-amber-50/20'
                                        : period.type === 'other'
                                          ? 'border-l-emerald-500 bg-emerald-50/20'
                                          : 'border-l-blue-600 bg-blue-50/10';
                                  return (
                                    <div
                                      key={period.id}
                                      className={`p-3 rounded-lg border border-slate-180 border-l-4 pr-3.5 transition-all relative group shadow-xs ${classBorderColor}`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div>
                                          <div className="flex items-center gap-2 flex-wrap mb-1">
                                            <span className="text-xs font-bold text-slate-800 leading-normal hover:text-blue-750 transition-colors">{period.subject}</span>
                                            <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                              period.type === 'break'
                                                ? 'bg-rose-55 text-rose-700 border-rose-200'
                                                : period.type === 'assembly'
                                                  ? 'bg-amber-55 text-amber-700 border-amber-200'
                                                  : period.type === 'other'
                                                    ? 'bg-emerald-55 text-emerald-700 border-emerald-250'
                                                    : 'bg-blue-55 text-blue-700 border-blue-150'
                                            }`}>
                                              {period.type}
                                            </span>
                                          </div>
                                          
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1 gap-x-3 text-[10px] text-slate-500 mt-2 font-medium">
                                            <div className="flex items-center gap-1 text-slate-455">
                                              <Clock className="w-3.5 h-3.5 shrink-0" />
                                              <span>{period.startTime} - {period.endTime}</span>
                                            </div>
                                            {period.teacher && (
                                              <div className="flex items-center gap-1 text-slate-455">
                                                <User className="w-3.5 h-3.5 shrink-0" />
                                                <span className="truncate">{period.teacher}</span>
                                              </div>
                                            )}
                                            {period.room && (
                                              <div className="flex items-center gap-1 col-span-2 mt-0.5 text-blue-700 font-bold font-mono">
                                                <MapPin className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                                                <span>{period.room}</span>
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        {/* Row Action Edit / Deletes buttons */}
                                        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                          <button
                                            onClick={() => startEditingPeriod(day.dayName, period)}
                                            className="p-1 rounded bg-white hover:bg-slate-100 text-slate-500 border border-slate-200/60 shadow-xs transition-colors"
                                            title="Edit class block"
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </button>
                                          <button
                                            onClick={() => handleDeletePeriod(day.dayName, period.id)}
                                            className="p-1 rounded bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/60 shadow-xs transition-colors"
                                            title="Delete class block"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}


                {/* ================= VIEW 2: TIME MATRIX GRID LAYOUT ================= */}
                {layoutMode === 'grid' && (
                  <div className="bg-white border border-slate-200 shadow-xs rounded-xl overflow-hidden">
                    <div className="p-4 bg-slate-50 border-b border-slate-200">
                      <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider font-mono">
                        <Calendar className="w-4 h-4 text-blue-650" />
                        Weekly Timeblock Sheet Matrix
                      </h3>
                      <p className="text-[10px] text-slate-500 mt-1">Horizontal visualization of daily timeline allocations.</p>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="bg-slate-100/90 border-b border-slate-200">
                            <th className="p-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider font-mono border-r border-slate-200 w-28">Day</th>
                            <th className="p-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">Hourly Schedule Tracks & Blocks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150">
                          {activeTimetable.days.map((day) => {
                            const livePeriods = getFilteredPeriods(day.periods);
                            return (
                              <tr key={day.dayName} className="hover:bg-slate-50/40 transition-colors">
                                <td className="p-3 font-semibold text-slate-800 text-xs border-r border-slate-200 align-middle bg-slate-50/30">
                                  <div className="flex flex-col gap-1">
                                    <span className="font-bold">{day.dayName}</span>
                                    <span className="text-[9px] font-mono font-medium text-slate-450">{livePeriods.length} Blocks</span>
                                    <button
                                      type="button"
                                      onClick={() => startAddingPeriod(day.dayName)}
                                      className="text-[9px] mt-1 text-blue-600 hover:text-blue-700 font-bold text-left hover:underline"
                                    >
                                      + Add
                                    </button>
                                  </div>
                                </td>
                                <td className="p-3">
                                  {livePeriods.length === 0 ? (
                                    <span className="text-xs text-slate-400 italic font-medium">No schedules configured for this day.</span>
                                  ) : (
                                    <div className="flex flex-wrap lg:flex-nowrap gap-2">
                                      {livePeriods.map((period) => {
                                        const cardBgStyle = 
                                          period.type === 'break' 
                                            ? 'bg-rose-50/50 border-rose-200 border-l-rose-500' 
                                            : period.type === 'assembly' 
                                              ? 'bg-amber-50/50 border-amber-200 border-l-amber-500' 
                                              : period.type === 'other' 
                                                ? 'bg-emerald-50/50 border-emerald-250 border-l-emerald-500' 
                                                : 'bg-blue-50/30 border-slate-200 border-l-blue-600';
                                        return (
                                          <div
                                            key={period.id}
                                            onClick={() => startEditingPeriod(day.dayName, period)}
                                            className={`p-2.5 rounded border border-l-4 text-left cursor-pointer transition-all hover:shadow-xs overflow-hidden flex-1 min-w-[140px] max-w-[200px] ${cardBgStyle}`}
                                          >
                                            <div className="flex items-center justify-between text-[10px] text-blue-800 font-bold">
                                              <span className="truncate max-w-[110px] text-slate-800 font-semibold">{period.subject}</span>
                                              <span className="text-[8px] text-slate-500 font-mono font-bold shrink-0">{period.startTime}</span>
                                            </div>
                                            {period.teacher && (
                                              <p className="text-[9px] text-slate-500 mt-1 truncate font-medium">
                                                <span className="text-slate-400 font-normal">By</span> {period.teacher}
                                              </p>
                                            )}
                                            {period.room && (
                                              <p className="text-[9px] text-blue-700 font-bold mt-0.5 truncate flex items-center gap-0.5 font-mono">
                                                <MapPin className="w-2.5 h-2.5 shrink-0 text-blue-550" />
                                                {period.room}
                                              </p>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}


                {/* ================= VIEW 3: DECK DEEP LIST VIEW ================= */}
                {layoutMode === 'list' && (
                  <div className="space-y-4">
                    {activeTimetable.days
                      .filter(day => selectedDayTab === 'All' || day.dayName === selectedDayTab)
                      .map((day) => {
                        const dayPeriodsFiltered = getFilteredPeriods(day.periods);
                        if (dayPeriodsFiltered.length === 0) return null;

                        return (
                          <div key={day.dayName} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                            <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-1.5">
                              <span className="w-1 h-4 bg-blue-600 rounded-full inline-block" />
                              {day.dayName} Timeline
                            </h3>

                            <div className="space-y-2">
                              {dayPeriodsFiltered.map((period) => (
                                <div
                                  key={period.id}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50/80 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors"
                                >
                                  {/* Period details row */}
                                  <div className="flex items-start sm:items-center gap-3">
                                    <div className="px-2.5 py-1 bg-white text-blue-700 rounded border border-slate-200 text-xs font-mono font-bold shrink-0 select-none">
                                      {period.startTime}
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs font-bold text-slate-800">{period.subject}</span>
                                        <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded border uppercase ${
                                          period.type === 'break' ? 'bg-rose-50 text-rose-750 border-rose-200' : 'bg-blue-50 text-blue-700 border-blue-150'
                                        }`}>
                                          {period.type}
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-500 mt-1 font-medium">
                                        {period.teacher && <span className="flex items-center gap-1"><User className="w-3 h-3 text-slate-400" /> {period.teacher}</span>}
                                        {period.room && <span className="flex items-center gap-1 text-blue-700 font-bold"><MapPin className="w-3 h-3 text-blue-500" /> {period.room}</span>}
                                        <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-slate-400" /> Ends: {period.endTime}</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* List controls */}
                                  <div className="flex items-center gap-2 self-end sm:self-auto">
                                    <button
                                      type="button"
                                      onClick={() => startEditingPeriod(day.dayName, period)}
                                      className="text-[10px] px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-655 rounded border border-slate-200 transition-colors font-medium shadow-xs"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeletePeriod(day.dayName, period.id)}
                                      className="text-[10px] px-2.5 py-1 bg-rose-50 border border-rose-180 hover:bg-rose-100 text-rose-700 rounded transition-colors font-semibold"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}

              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl py-12 px-6 shadow-xs text-center">
                <Calendar className="w-12 h-12 text-slate-350 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-slate-800 mb-2">No Timetable Active</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto mb-6">
                  Select one of the pre-loaded teacher samples at the top right of the navigation bar, or upload an image/PDF file from your system.
                </p>
              </div>
            )}

            {/* Active Timetable Sync Footer Bar */}
            {activeTimetable && (
              <div className="h-9 bg-slate-800 rounded-xl text-white flex items-center px-4 justify-between text-[11px] font-semibold shadow-sm mt-6">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                    All events synchronized
                  </span>
                  <span className="text-slate-500">|</span>
                  <span className="text-slate-300">
                    {activeTimetable.days.reduce((total, day) => total + getFilteredPeriods(day.periods).length, 0)} Total Hours / Week
                  </span>
                </div>
                <div className="flex gap-4 uppercase tracking-wider text-[9px] font-bold text-slate-400">
                  <span className="cursor-pointer hover:text-blue-405">SyllabusSync v2.4</span>
                  <span>•</span>
                  <span className="text-slate-500">Server: West-01</span>
                </div>
              </div>
            )}

          </div>

        </div>
      </main>

      {/* ================= ADD / EDIT INTERACTIVE MODAL DIALOG ================= */}
      <AnimatePresence>
        {(editingPeriod || isAddingPeriod) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-xl max-w-md w-full relative animate-in fade-in"
            >
              {/* Modal exit X */}
              <button 
                onClick={() => {
                  setEditingPeriod(null);
                  setIsAddingPeriod(null);
                }} 
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-base font-bold text-slate-800 mb-4 pr-6">
                {editingPeriod 
                  ? `Edit Block: ${editingPeriod.period.subject} (${editingPeriod.dayName})` 
                  : `Add Timetable Block for ${isAddingPeriod?.dayName}`}
              </h3>

              <form onSubmit={handleSavePeriodChanges} className="space-y-4">
                
                {/* 1. Subject text */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-600">Class Subject / Activity Name</label>
                  <input
                    type="text"
                    required
                    value={periodForm.subject}
                    onChange={(e) => setPeriodForm({ ...periodForm, subject: e.target.value })}
                    placeholder="e.g. Advanced Calculus, Lunch Break"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>

                {/* Grid row: Teacher & Room */}
                <div className="grid grid-cols-2 gap-4">
                  {/* 2. Teacher name */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-605">Instructor Name (Optional)</label>
                    <input
                      type="text"
                      value={periodForm.teacher}
                      onChange={(e) => setPeriodForm({ ...periodForm, teacher: e.target.value })}
                      placeholder="e.g. Dr. Patel"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                  </div>

                  {/* 3. Room name */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-605">Class Room / Gym (Optional)</label>
                    <input
                      type="text"
                      value={periodForm.room}
                      onChange={(e) => setPeriodForm({ ...periodForm, room: e.target.value })}
                      placeholder="e.g. Room 102"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Grid row: Start & End timestamps */}
                <div className="grid grid-cols-2 gap-4">
                  {/* 4. Start Time */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-605">Start Time</label>
                    <input
                      type="text"
                      required
                      value={periodForm.startTime}
                      onChange={(e) => setPeriodForm({ ...periodForm, startTime: e.target.value })}
                      placeholder="e.g. 09:00 AM or 13:00"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                  </div>

                  {/* 5. End Time */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-605">End Time</label>
                    <input
                      type="text"
                      required
                      value={periodForm.endTime}
                      onChange={(e) => setPeriodForm({ ...periodForm, endTime: e.target.value })}
                      placeholder="e.g. 10:00 AM or 14:00"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                  </div>
                </div>

                {/* 6. Block classification type selector */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-605">Period Classification</label>
                  <select
                    value={periodForm.type}
                    onChange={(e) => setPeriodForm({ ...periodForm, type: e.target.value as any })}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-medium shadow-xs"
                  >
                    <option value="academic">Academic Subject Lesson</option>
                    <option value="break">Lunch, Recess, or Break</option>
                    <option value="assembly">devotions / Assemblies / homeroom</option>
                    <option value="other">Free periods / Sports / electives</option>
                  </select>
                </div>

                {/* Actions bottom row */}
                <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-150 mt-6 animate-in fade-in">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPeriod(null);
                      setIsAddingPeriod(null);
                    }}
                    className="text-xs px-4 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-semibold hover:bg-slate-200/50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="text-xs px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow"
                  >
                    Save Changes
                  </button>
                </div>

              </form>
            </motion.div>

          </div>
        )}
      </AnimatePresence>

      {/* Footer System Branding Credits */}
      <footer className="border-t border-slate-200 px-6 py-6 mt-16 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 SyllabusSync. Powered by standard Google GenAI and Gemini 3.5 Flash.</p>
          <p className="font-mono text-[10px] text-slate-500">SANDBOX EDITION • USER EMAIL: balgovindb2006@gmail.com</p>
        </div>
      </footer>
    </div>
  );
}
