
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Activity, DailyStats, DayData, ActivityType, WeeklySchedule, SubTask, GalleryItem, DiaryEntry } from './types';
import { DEFAULT_SCHEDULE, INITIAL_STATS } from './constants';
import ActivityItem from './components/ActivityItem';
import StatsPanel from './components/StatsPanel';
import GalleryPanel from './components/GalleryPanel';
import DiaryPanel from './components/DiaryPanel';
import PatternLock from './components/PatternLock';
import { parseDailyReport, parseWeeklySchedule } from './services/geminiService';
import { Calendar, Plus, Bot, Loader2, Upload, FileText, Image as ImageIcon, MessageSquare, AlertCircle, Check, FileSpreadsheet, Link as LinkIcon, Bell, BellOff, X, BookHeart } from 'lucide-react';
import { read, utils } from 'xlsx';
import { compressImage } from './services/imageService';

const STORAGE_KEY_DATA = 'life_tracker_data_v2';
const STORAGE_KEY_SCHEDULE = 'life_tracker_schedule_v2';
const STORAGE_KEY_GALLERY = 'life_tracker_gallery';
const STORAGE_KEY_DIARY = 'life_tracker_diary';
const STORAGE_KEY_PATTERN = 'life_tracker_pattern';
const STORAGE_KEY_SIGNATURE = 'life_tracker_signature';

const AlarmOverlay = ({ title, onDismiss, onComplete }: { title: string, onDismiss: () => void, onComplete: () => void }) => (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 text-white p-6 animate-in fade-in zoom-in duration-300">
        <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center mb-6 animate-bounce">
            <Bell className="w-10 h-10 text-white fill-white" />
        </div>
        <h2 className="text-3xl font-bold text-center mb-2">Time's Up!</h2>
        <p className="text-xl text-slate-300 text-center mb-10">{title}</p>
        <div className="flex flex-col w-full gap-4 max-w-xs">
            <button 
                onClick={onComplete}
                className="w-full py-4 bg-green-500 text-white font-bold text-lg rounded-2xl hover:bg-green-600 transition shadow-lg shadow-green-900/50"
            >
                Mark Done
            </button>
            <button 
                onClick={onDismiss}
                className="w-full py-4 bg-slate-700 text-white font-bold text-lg rounded-2xl hover:bg-slate-600 transition"
            >
                Dismiss
            </button>
        </div>
    </div>
);

type LockState = 'UNLOCKED' | 'LOCKED' | 'SETUP_1' | 'SETUP_2';

export default function App() {
  const [currentDate, setCurrentDate] = useState<string>('');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [stats, setStats] = useState<DailyStats>(INITIAL_STATS);
  const [activeTab, setActiveTab] = useState<'today' | 'report' | 'add' | 'gallery' | 'diary'>('today');
  const [schedule, setSchedule] = useState<WeeklySchedule>(DEFAULT_SCHEDULE);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  
  // Diary State
  const [diaryEntries, setDiaryEntries] = useState<Record<string, DiaryEntry>>({});
  const [userSignature, setUserSignature] = useState<string | null>(null);

  // Security State (Shared for Gallery & Diary)
  const [lockState, setLockState] = useState<LockState>('LOCKED');
  const [tempPattern, setTempPattern] = useState<number[]>([]);
  const [lockError, setLockError] = useState(false);
  const [lockSuccess, setLockSuccess] = useState(false);

  // Report State
  const [reportText, setReportText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);

  // New Activity State
  const [newActivity, setNewActivity] = useState({ title: '', time: '', type: ActivityType.OTHER });

  // Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importText, setImportText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{type: 'error' | 'success', text: string} | null>(null);

  // Alarm State
  const [alarmsEnabled, setAlarmsEnabled] = useState(true);
  const [activeAlarm, setActiveAlarm] = useState<string | null>(null); 
  const [alertedActivityIds, setAlertedActivityIds] = useState<Set<string>>(new Set());
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize
  useEffect(() => {
    // 1. Handle URL Params (Shortcuts)
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'diary') {
        setActiveTab('diary');
        const storedPattern = localStorage.getItem(STORAGE_KEY_PATTERN);
        if (!storedPattern) setLockState('SETUP_1');
        // If pattern exists, it stays LOCKED until user unlocks
    }

    // 2. Load Master Schedule
    const storedSchedule = localStorage.getItem(STORAGE_KEY_SCHEDULE);
    let loadedSchedule = DEFAULT_SCHEDULE;
    if (storedSchedule) {
      try {
        loadedSchedule = JSON.parse(storedSchedule);
        setSchedule(loadedSchedule);
      } catch (e) {
        console.error("Failed to parse stored schedule");
      }
    }

    // 3. Load Gallery
    const storedGallery = localStorage.getItem(STORAGE_KEY_GALLERY);
    if (storedGallery) {
      try { setGalleryItems(JSON.parse(storedGallery)); } catch (e) {}
    }

    // 4. Load Diary
    const storedDiary = localStorage.getItem(STORAGE_KEY_DIARY);
    if (storedDiary) {
        try { setDiaryEntries(JSON.parse(storedDiary)); } catch (e) {}
    }
    const storedSig = localStorage.getItem(STORAGE_KEY_SIGNATURE);
    if (storedSig) setUserSignature(storedSig);

    // 5. Set Date & Load Today's Data
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    setCurrentDate(dateStr);
    loadDayData(dateStr, loadedSchedule);
  }, []);

  // Alarm Timer
  useEffect(() => {
    if (!alarmsEnabled) return;
    const checkAlarms = () => {
        const now = new Date();
        const currentTimeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        activities.forEach(activity => {
            if (!activity.completed && activity.time === currentTimeStr && !alertedActivityIds.has(activity.id)) {
                triggerAlarm(activity);
            }
        });
    };
    const interval = setInterval(checkAlarms, 10000); 
    return () => clearInterval(interval);
  }, [activities, alarmsEnabled, alertedActivityIds]);

  const triggerAlarm = (activity: Activity) => {
      setActiveAlarm(activity.title);
      setAlertedActivityIds(prev => new Set(prev).add(activity.id));
      playAlarmSound();
  };

  const playAlarmSound = () => {
      if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(880, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
      let count = 0;
      const loop = setInterval(() => {
          count++;
          if (count > 5 || !activeAlarm) { clearInterval(loop); return; }
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'square';
          o.frequency.setValueAtTime(440, ctx.currentTime); 
          g.gain.setValueAtTime(0.1, ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
          o.connect(g);
          g.connect(ctx.destination);
          o.start();
          o.stop(ctx.currentTime + 0.5);
      }, 1000);
  };

  const dismissAlarm = () => setActiveAlarm(null);
  const completeFromAlarm = () => {
      if (activeAlarm) {
          const activity = activities.find(a => a.title === activeAlarm);
          if (activity) toggleActivity(activity.id);
      }
      setActiveAlarm(null);
  };

  const loadDayData = (dateStr: string, currentSchedule: WeeklySchedule) => {
    const storedData = localStorage.getItem(STORAGE_KEY_DATA);
    const allData: Record<string, DayData> = storedData ? JSON.parse(storedData) : {};
    if (allData[dateStr]) {
      setActivities(allData[dateStr].activities);
      setStats(allData[dateStr].stats);
    } else {
      const dayOfWeek = new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' });
      const daySchedule = currentSchedule[dayOfWeek];
      const initialActivities: Activity[] = daySchedule ? daySchedule.activities.map((a, i) => ({
        ...a,
        id: `${dateStr}-${i}`,
        completed: false,
        subTasks: a.subTasks ? a.subTasks.map((st, j) => ({ ...st, id: `sub-${dateStr}-${i}-${j}`, completed: false })) : []
      })) : [];
      initialActivities.sort((a, b) => a.time.localeCompare(b.time));
      setActivities(initialActivities);
      setStats(INITIAL_STATS);
    }
  };

  const saveData = useCallback((newActivities: Activity[], newStats: DailyStats) => {
    const stored = localStorage.getItem(STORAGE_KEY_DATA);
    const allData: Record<string, DayData> = stored ? JSON.parse(stored) : {};
    allData[currentDate] = { date: currentDate, activities: newActivities, stats: newStats };
    localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(allData));
  }, [currentDate]);

  const saveSchedule = (newSchedule: WeeklySchedule) => {
    localStorage.setItem(STORAGE_KEY_SCHEDULE, JSON.stringify(newSchedule));
    setSchedule(newSchedule);
  };

  const updateGallery = (newItems: GalleryItem[]) => {
    setGalleryItems(newItems);
    try { localStorage.setItem(STORAGE_KEY_GALLERY, JSON.stringify(newItems)); } catch (e) { alert("Gallery full!"); }
  };

  // Lock Logic
  const handleTabChange = (tab: typeof activeTab) => {
      // If moving away from protected tabs, reset lock for next time
      if ((activeTab === 'gallery' || activeTab === 'diary') && tab !== activeTab) {
           setLockState('LOCKED');
      }

      // If moving INTO protected tabs, check setup
      if (tab === 'gallery' || tab === 'diary') {
          const storedPattern = localStorage.getItem(STORAGE_KEY_PATTERN);
          if (!storedPattern) {
              setLockState('SETUP_1');
          } else if (lockState !== 'UNLOCKED') {
              setLockState('LOCKED');
          }
      }

      setActiveTab(tab);
      setLockError(false);
      setLockSuccess(false);
  };

  const handlePatternComplete = (pattern: number[]) => {
    const patternStr = JSON.stringify(pattern);
    
    if (lockState === 'SETUP_1') {
        setTempPattern(pattern);
        setLockState('SETUP_2');
        setLockError(false);
    } 
    else if (lockState === 'SETUP_2') {
        if (JSON.stringify(tempPattern) === patternStr) {
            localStorage.setItem(STORAGE_KEY_PATTERN, patternStr);
            setLockSuccess(true);
            setTimeout(() => {
                setLockState('UNLOCKED');
                setLockSuccess(false);
            }, 500);
        } else {
            setLockError(true);
            setTimeout(() => { setLockError(false); setLockState('SETUP_1'); }, 1000);
        }
    }
    else if (lockState === 'LOCKED') {
        const stored = localStorage.getItem(STORAGE_KEY_PATTERN);
        if (stored === patternStr) {
            setLockSuccess(true);
            setTimeout(() => {
                setLockState('UNLOCKED');
                setLockSuccess(false);
            }, 500);
        } else {
            setLockError(true);
            setTimeout(() => setLockError(false), 500);
        }
    }
  };

  // Diary Handlers
  const handleSaveDiaryEntry = (entry: DiaryEntry) => {
      const updatedEntries = { ...diaryEntries, [entry.date]: entry };
      setDiaryEntries(updatedEntries);
      localStorage.setItem(STORAGE_KEY_DIARY, JSON.stringify(updatedEntries));
  };

  const handleSaveSignature = (base64: string | null) => {
      setUserSignature(base64);
      if (base64) localStorage.setItem(STORAGE_KEY_SIGNATURE, base64);
      else localStorage.removeItem(STORAGE_KEY_SIGNATURE);
  };

  // Activity Handlers
  const toggleActivity = (id: string) => {
    const updated = activities.map(a => {
        if (a.id === id) {
            const newCompleted = !a.completed;
            // Sync subtasks if they exist
            let newSubTasks = a.subTasks;
            if (a.subTasks && a.subTasks.length > 0) {
                 newSubTasks = a.subTasks.map(st => ({ ...st, completed: newCompleted }));
            }
            return { ...a, completed: newCompleted, subTasks: newSubTasks };
        }
        return a;
    });
    setActivities(updated);
    saveData(updated, stats);
  };

  const toggleSubTask = (activityId: string, subTaskId: string) => {
    const updated = activities.map(a => {
        if (a.id === activityId && a.subTasks) {
            const updatedSubTasks = a.subTasks.map(st => 
                st.id === subTaskId ? { ...st, completed: !st.completed } : st
            );
            // Check if all subtasks are completed to auto-complete parent
            const allCompleted = updatedSubTasks.every(st => st.completed);
            return { ...a, subTasks: updatedSubTasks, completed: allCompleted };
        }
        return a;
    });
    setActivities(updated);
    saveData(updated, stats);
  };

  const deleteActivity = (id: string) => {
    const updated = activities.filter(a => a.id !== id);
    setActivities(updated);
    saveData(updated, stats);
  };

  const updateStats = (newStats: DailyStats) => {
    setStats(newStats);
    saveData(activities, newStats);
  };

  const handleAddActivity = () => {
    if (!newActivity.title || !newActivity.time) return;
    const activity: Activity = {
      id: `${currentDate}-custom-${Date.now()}`,
      title: newActivity.title,
      time: newActivity.time,
      type: newActivity.type,
      durationMinutes: 0,
      completed: false,
      isCustom: true
    };
    const updated = [...activities, activity].sort((a, b) => a.time.localeCompare(b.time));
    setActivities(updated);
    saveData(updated, stats);
    setNewActivity({ title: '', time: '', type: ActivityType.OTHER });
    setActiveTab('today');
  };

  const handleWeeklyScheduleUpdate = async (content: string, mimeType: string) => {
    try {
        const newWeeklySchedule = await parseWeeklySchedule(content, mimeType);
        if (newWeeklySchedule) {
            const updatedSchedule = { ...schedule };
            Object.keys(newWeeklySchedule).forEach(day => {
                if (newWeeklySchedule[day] && newWeeklySchedule[day].activities.length > 0) {
                    updatedSchedule[day] = newWeeklySchedule[day];
                }
            });
            saveSchedule(updatedSchedule);
            setImportMessage({ type: 'success', text: "Schedule synced! Refresh to see tasks." });
            loadDayData(currentDate, updatedSchedule);
        } else {
            setImportMessage({ type: 'error', text: "Could not identify a valid schedule." });
        }
    } catch (error) {
        setImportMessage({ type: 'error', text: "Processing failed." });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    setImportMessage(null);
    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    const isText = file.type === 'text/plain' || file.type === 'application/json' || file.name.endsWith('.md');
    try {
      let content: string;
      let mimeType: string = file.type;
      if (isExcel) {
         const arrayBuffer = await file.arrayBuffer();
         const workbook = read(arrayBuffer, { type: 'array' });
         content = utils.sheet_to_csv(workbook.Sheets[workbook.SheetNames[0]]);
         mimeType = 'text/csv';
      } else if (isText) {
         content = await file.text();
         mimeType = 'text/plain';
      } else {
         // Compress image if it is an image file
         if (file.type.startsWith('image/')) {
             content = await compressImage(file);
             // compressImage returns base64 string without prefix, defaulting to jpeg usually in implementation
             mimeType = 'image/jpeg'; 
         } else {
             const base64 = await new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve((reader.result as string).split(',')[1]);
                reader.readAsDataURL(file);
             });
             content = base64;
         }
      }
      await handleWeeklyScheduleUpdate(content, mimeType);
    } catch (error) {
      console.error(error);
      setImportMessage({ type: 'error', text: "Failed to read file." });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleTextImport = async () => {
    if (!importText.trim()) return;
    setIsImporting(true);
    setImportMessage(null);
    try {
        await handleWeeklyScheduleUpdate(importText, 'text/plain');
        setImportText('');
    } finally {
        setIsImporting(false);
    }
  };

  const handleAiReport = async () => {
    if (!reportText.trim()) return;
    setIsProcessing(true);
    setAiResponse(null);
    try {
      const result = await parseDailyReport(reportText, activities);
      if (result) {
        let updatedActivities = [...activities];
        let updatedStats = { ...stats };
        if (result.wakeUpTime) updatedStats.wakeUpTime = result.wakeUpTime;
        if (result.sleepTime) updatedStats.sleepTime = result.sleepTime;
        if (result.waterIntakeMl) updatedStats.waterIntakeMl = (updatedStats.waterIntakeMl || 0) + result.waterIntakeMl;
        if (result.completedIndices) result.completedIndices.forEach((idx: number) => { if (updatedActivities[idx-1]) updatedActivities[idx-1].completed = true; });
        if (result.completedKeywords) updatedActivities = updatedActivities.map(a => result.completedKeywords.some((k: string) => a.title.toLowerCase().includes(k.toLowerCase())) ? { ...a, completed: true } : a);
        setActivities(updatedActivities);
        setStats(updatedStats);
        saveData(updatedActivities, updatedStats);
        setAiResponse(`Success! Logged water: ${result.waterIntakeMl || 0}ml. Tasks updated.`);
        setReportText('');
      }
    } catch (e) {
      setAiResponse("Failed to process report.");
    } finally {
      setIsProcessing(false);
    }
  };

  const getDayLabel = () => currentDate ? new Date(currentDate).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }) : '';
  const progress = activities.length > 0 ? (activities.filter(a => a.completed).length / activities.length) * 100 : 0;

  return (
    <div className="min-h-screen bg-background w-full md:max-w-md mx-auto shadow-2xl overflow-hidden relative font-sans flex flex-col border-x border-slate-200">
      
      {activeAlarm && <AlarmOverlay title={activeAlarm} onDismiss={dismissAlarm} onComplete={completeFromAlarm} />}

      {/* Header */}
      <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur border-b border-slate-200 px-6 py-4">
        <div className="flex justify-between items-center mb-1">
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center border border-blue-100">
                     <span className="text-primary font-serif text-xl italic font-bold pb-1">α</span>
                </div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">LifeTracker</h1>
            </div>
            <div className="flex items-center gap-2">
                <button onClick={() => setAlarmsEnabled(!alarmsEnabled)} className="text-slate-400 hover:text-primary">
                    {alarmsEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5 text-slate-300" />}
                </button>
                <div className="text-xs text-slate-400 font-mono border-l border-slate-200 pl-2">{currentDate}</div>
            </div>
        </div>
        <div className="flex justify-between items-end mt-2">
            <h2 className="text-sm text-slate-600 font-medium">{getDayLabel()}</h2>
            <div className="text-xs text-slate-400">{activities.filter(a => a.completed).length}/{activities.length} Completed</div>
        </div>
        <div className="h-1 w-full bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-4 pb-24 overflow-y-auto">
        {activeTab === 'today' && (
          <div className="space-y-1">
             <StatsPanel stats={stats} onChange={updateStats} />
             <div className="flex justify-between items-center mb-2 mt-4 ml-1">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Checklist</h3>
             </div>
             {activities.length === 0 ? (
                 <div className="text-center py-10 text-slate-400">
                    <p>No activities scheduled.</p>
                    <button onClick={() => setActiveTab('add')} className="mt-2 text-primary text-xs font-medium hover:underline">Import Schedule?</button>
                 </div>
             ) : (
                 activities.map(activity => (
                    <ActivityItem key={activity.id} activity={activity} onToggle={toggleActivity} onToggleSubTask={toggleSubTask} onDelete={deleteActivity} />
                 ))
             )}
          </div>
        )}

        {(activeTab === 'gallery' || activeTab === 'diary') && (
            <div className="h-full">
                {lockState === 'UNLOCKED' ? (
                    activeTab === 'gallery' ? (
                        <GalleryPanel 
                            items={galleryItems}
                            onAdd={(item) => updateGallery([item, ...galleryItems])}
                            onUpdate={(item) => updateGallery(galleryItems.map(i => i.id === item.id ? item : i))}
                            onDelete={(id) => updateGallery(galleryItems.filter(i => i.id !== id))}
                        />
                    ) : (
                        <DiaryPanel 
                            currentDate={currentDate}
                            entries={diaryEntries}
                            userSignature={userSignature}
                            onSaveEntry={handleSaveDiaryEntry}
                            onSaveSignature={handleSaveSignature}
                            onDateChange={(date) => {
                                setCurrentDate(date);
                                loadDayData(date, schedule);
                            }}
                        />
                    )
                ) : (
                    <PatternLock 
                        onComplete={handlePatternComplete}
                        isError={lockError}
                        isSuccess={lockSuccess}
                        title={
                            lockState === 'SETUP_1' ? "Set Protection Pattern" :
                            lockState === 'SETUP_2' ? "Confirm Pattern" :
                            "Locked"
                        }
                        subTitle={
                            lockState === 'SETUP_1' ? "Draw a pattern to secure your private data" :
                            lockState === 'SETUP_2' ? "Draw it again to confirm" :
                            "Draw pattern to unlock"
                        }
                        onReset={lockState.startsWith('SETUP') ? () => setLockState('SETUP_1') : undefined}
                    />
                )}
            </div>
        )}

        {activeTab === 'add' && (
          <div className="space-y-4 mt-4">
            <div className="bg-surface p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
                <h2 className="text-lg font-bold text-slate-900 mb-2 relative z-10">Sync Schedule</h2>
                <p className="text-xs text-slate-500 mb-4 relative z-10 leading-relaxed">Import Timetable, Menu, or Workout plan (Images, PDF, Excel, Text).</p>
                <input type="file" accept="image/*,application/pdf,text/plain,application/json,.md,.xlsx,.xls" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} disabled={isImporting} className="w-full border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-white hover:border-primary transition-all rounded-xl p-3 flex flex-col items-center justify-center gap-2 group mb-4">
                    {isImporting ? <Loader2 className="w-5 h-5 text-primary animate-spin" /> : <div className="flex items-center gap-2 text-slate-500 group-hover:text-primary"><Upload className="w-4 h-4" /><span className="text-xs font-bold">Upload File</span></div>}
                </button>
                <div className="relative">
                    <div className="absolute top-3 left-3 pointer-events-none"><LinkIcon className="w-4 h-4 text-slate-400" /></div>
                    <textarea value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="Or paste ChatGPT Link or Text here..." className="w-full bg-slate-50 pl-9 p-3 rounded-xl text-xs border border-slate-200 outline-none h-20 resize-none" />
                </div>
                 <button onClick={handleTextImport} disabled={isImporting || !importText} className="w-full mt-2 bg-slate-900 text-white text-xs font-bold py-3 rounded-xl hover:bg-slate-800 transition disabled:opacity-50">
                    {isImporting ? 'Analyzing...' : 'Analyze Text / Link'}
                </button>
                {importMessage && <div className={`flex items-center gap-2 mt-3 p-2 rounded-lg text-xs ${importMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{importMessage.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}{importMessage.text}</div>}
            </div>

            <div className="bg-surface p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 mb-4">Add Single Task</h2>
                <div className="space-y-4">
                    <input type="text" value={newActivity.title} onChange={(e) => setNewActivity({...newActivity, title: e.target.value})} className="w-full bg-slate-50 text-slate-900 rounded p-3 outline-none border border-slate-200" placeholder="e.g., Extra Gym Session" />
                    <div className="grid grid-cols-2 gap-4">
                        <input type="time" value={newActivity.time} onChange={(e) => setNewActivity({...newActivity, time: e.target.value})} className="w-full bg-slate-50 text-slate-900 rounded p-3 outline-none border border-slate-200" />
                        <select value={newActivity.type} onChange={(e) => setNewActivity({...newActivity, type: e.target.value as ActivityType})} className="w-full bg-slate-50 text-slate-900 rounded p-3 outline-none border border-slate-200">
                            <option value={ActivityType.OTHER}>Other</option>
                            <option value={ActivityType.WORKOUT}>Workout</option>
                            <option value={ActivityType.STUDY}>Study</option>
                            <option value={ActivityType.AI}>Play with AI</option>
                            <option value={ActivityType.MEAL}>Meal</option>
                        </select>
                    </div>
                    <button onClick={handleAddActivity} className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl mt-4 hover:bg-slate-800 transition shadow-lg shadow-slate-200">Add to Today</button>
                </div>
            </div>
          </div>
        )}

        {activeTab === 'report' && (
          <div className="bg-surface p-6 rounded-2xl border border-slate-200 shadow-sm mt-4">
            <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-purple-50 rounded-lg"><Bot className="w-6 h-6 text-purple-600" /></div>
                <div><h2 className="text-lg font-bold text-slate-900">Daily Report</h2><p className="text-xs text-slate-500">Update via AI</p></div>
            </div>
            <textarea value={reportText} onChange={(e) => setReportText(e.target.value)} className="w-full h-32 bg-slate-50 text-slate-900 rounded-xl p-4 text-sm outline-none border border-slate-200 resize-none" placeholder="Type report..." />
            <button onClick={handleAiReport} disabled={isProcessing || !reportText} className="w-full bg-purple-600 disabled:opacity-50 text-white font-bold py-3 rounded-xl hover:bg-purple-700 transition flex justify-center items-center gap-2 shadow-lg shadow-purple-200">
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Submit Report'}
            </button>
            {aiResponse && <div className={`mt-4 p-3 rounded-lg text-sm border ${aiResponse.includes('Success') ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>{aiResponse}</div>}
          </div>
        )}
      </div>

      {/* Navigation Bar */}
      <div className="fixed bottom-0 w-full md:max-w-md bg-white/90 backdrop-blur border-t border-slate-200 flex justify-around py-3 pb-6 z-20">
        <button onClick={() => handleTabChange('today')} className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'today' ? 'text-primary' : 'text-slate-400 hover:text-slate-600'}`}>
            <Calendar className="w-6 h-6" /><span className="text-[10px] font-medium">Tracker</span>
        </button>
        <button onClick={() => handleTabChange('add')} className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'add' ? 'text-primary' : 'text-slate-400 hover:text-slate-600'}`}>
            <Plus className="w-6 h-6" /><span className="text-[10px] font-medium">Add/Sync</span>
        </button>
         <button onClick={() => handleTabChange('gallery')} className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'gallery' ? 'text-red-500' : 'text-slate-400 hover:text-slate-600'}`}>
            <ImageIcon className="w-6 h-6" /><span className="text-[10px] font-medium">Gallery</span>
        </button>
        <button onClick={() => handleTabChange('diary')} className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'diary' ? 'text-amber-600' : 'text-slate-400 hover:text-slate-600'}`}>
            <BookHeart className="w-6 h-6" /><span className="text-[10px] font-medium">Diary</span>
        </button>
        <button onClick={() => handleTabChange('report')} className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'report' ? 'text-purple-600' : 'text-slate-400 hover:text-slate-600'}`}>
            <Bot className="w-6 h-6" /><span className="text-[10px] font-medium">AI Report</span>
        </button>
      </div>
    </div>
  );
}