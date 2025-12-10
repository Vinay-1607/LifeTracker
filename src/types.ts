
export enum ActivityType {
  CLASS = 'CLASS',
  WORKOUT = 'WORKOUT',
  MEAL = 'MEAL',
  OTHER = 'OTHER',
  HABIT = 'HABIT',
  STUDY = 'STUDY',
  AI = 'AI'
}

export interface SubTask {
  id: string;
  title: string;   // e.g. "Bench Press"
  details?: string; // e.g. "3 sets x 12 reps"
  completed: boolean;
}

export interface Activity {
  id: string;
  title: string;
  description?: string;
  location?: string; // e.g. "CB ALL - 526"
  code?: string;     // e.g. "CSE2001"
  time: string; // HH:mm format
  durationMinutes: number;
  type: ActivityType;
  completed: boolean;
  isCustom?: boolean;
  subTasks?: SubTask[];
}

export interface DailyStats {
  bedTime: string; // Last night's bed time
  wakeUpTime: string;
  phoneUsageDurationMinutes: number; // Interruptions
  sleepTime: string; // Target sleep time for tonight
  waterIntakeMl: number;
  mood: string;
  notes: string;
}

export interface DayData {
  date: string; // YYYY-MM-DD
  activities: Activity[];
  stats: DailyStats;
}

export interface WeeklySchedule {
  [key: string]: { // 'Sun', 'Mon', etc.
    activities: Omit<Activity, 'id' | 'completed' | 'isCustom'>[];
  };
}

export interface GalleryItem {
  id: string;
  date: string;
  imageBase64: string; // Compressed base64
  userQuestion?: string;
  judgeVerdict?: string;
}

export interface DiaryImage {
  id: string;
  imageBase64: string;
  rotation: number; // degrees
  createdAt: number;
}

export interface DiaryEntry {
  date: string; // YYYY-MM-DD
  content: string;
  images: DiaryImage[];
}
