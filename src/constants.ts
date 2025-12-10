
import { ActivityType, WeeklySchedule } from './types';

// Helper to create class objects
const createClass = (title: string, time: string, duration: number, description: string = '') => ({
  title,
  time,
  durationMinutes: duration,
  type: ActivityType.CLASS,
  description,
});

// Helper to create workout objects (Default 1 hr)
const createWorkout = (title: string, time: string = '06:00', duration: number = 60) => ({
  title,
  time,
  durationMinutes: duration,
  type: ActivityType.WORKOUT,
  description: 'Fitness Routine',
});

// Helper for Study (2 hrs)
const createStudy = (time: string = '19:00') => ({
  title: 'Deep Work / Study',
  time,
  durationMinutes: 120, // 2 hrs
  type: ActivityType.STUDY,
  description: 'Academic focus'
});

// Helper for AI (3 hrs)
const createAI = (time: string = '21:00') => ({
  title: 'Play with AI',
  time,
  durationMinutes: 180, // 3 hrs
  type: ActivityType.AI,
  description: 'Creative exploration'
});

// Helper for Meals (Checklist)
const createMeals = (time: string = '07:00') => ({
  title: 'Daily Nutrition',
  time,
  durationMinutes: 0, // No representation needed
  type: ActivityType.MEAL,
  description: 'Fuel your body',
  subTasks: [
    { id: 'meal-1', title: 'Breakfast', completed: false },
    { id: 'meal-2', title: 'Post-Workout', completed: false },
    { id: 'meal-3', title: 'Lunch', completed: false },
    { id: 'meal-4', title: 'Snacks', completed: false },
    { id: 'meal-5', title: 'Dinner', completed: false },
  ]
});

export const DEFAULT_SCHEDULE: WeeklySchedule = {
  'Sun': {
    activities: [
      {
        ...createWorkout('Chest, Triceps, Light Shoulders', '10:00', 60), // 1 hr
        subTasks: [
          { id: 'sun-chest-1', title: 'Bench Press', details: '3x10', completed: false },
          { id: 'sun-chest-2', title: 'Incline Dumbbell Press', details: '3x10', completed: false },
          { id: 'sun-tri-1', title: 'Triceps Pushdowns', details: '3x12', completed: false },
          { id: 'sun-tri-2', title: 'Skull Crushers', details: '3x10', completed: false },
          { id: 'sun-shldr-1', title: 'Lateral Raises', details: '3x15', completed: false }
        ]
      },
      createMeals('08:00'),
      createStudy('14:00'),
      createAI('17:00')
    ]
  },
  'Mon': {
    activities: [
      createWorkout('Abs Routine', '06:00', 45),
      createMeals('07:00'),
      createStudy('19:00'),
      createAI('21:00')
    ]
  },
  'Tue': {
    activities: [
      createWorkout('Sprinting', '05:45', 60), // 1 hr
      createMeals('07:00'),
      createClass('Lab: MAT1011/ELA-105 (L2/L3)', '09:00', 110),
      createClass('Theory: MAT1011 (D1)', '12:00', 50),
      createClass('Theory: STS2009 (F2)', '14:00', 50),
      createClass('Theory: ECE2002 (B2)', '16:00', 50),
      createClass('Theory: CSE2007 (TDD2)', '18:00', 50),
      createStudy('19:00'),
      createAI('21:30')
    ]
  },
  'Wed': {
    activities: [
      createWorkout('Sprinting', '05:45', 60), // Swapped from Fri
      createMeals('07:00'),
      createClass('Theory: MAT1011 (D1)', '09:00', 50),
      createClass('Lab: CSE2007/ELA-301 (L10/L11)', '11:00', 100),
      createClass('Theory: CSE2007 (D2)', '14:00', 50),
      createClass('Theory: CSE3008 (E2)', '16:00', 50),
      createClass('Theory: ECE2002 (B2)', '17:00', 50),
      createClass('Theory: CSE1005 (TCC2)', '18:00', 50),
      createStudy('19:30'),
      createAI('21:30')
    ]
  },
  'Thu': {
    activities: [
      createWorkout('Legs & Abs', '06:00', 60), // 1 hr
      createMeals('07:00'),
      createClass('Theory: MAT1011 (TD1)', '09:00', 50),
      createClass('Theory: CSE3008 (TE2)', '14:00', 50),
      createClass('Theory: CSE1005 (C2)', '15:00', 50),
      createStudy('17:00'),
      createAI('20:00')
    ]
  },
  'Fri': {
    activities: [
      { title: 'Rest Day', time: '08:00', durationMinutes: 0, type: ActivityType.OTHER, description: 'Active Recovery' }, // Swapped from Wed
      createMeals('07:00'),
      createClass('Lab: CSE3008/ELA-409 (L20/L21)', '09:00', 110),
      createClass('Theory: CSE1005 (C2)', '14:00', 50),
      createClass('Theory: ECE2002 (TB2)', '15:00', 50),
      createClass('Theory: STS2009 (F2)', '17:00', 50),
      createStudy('19:00'),
      createAI('21:30')
    ]
  },
  'Sat': {
    activities: [
      createWorkout('Biceps & Triceps', '06:00', 60), // 1 hr
      createMeals('07:00'),
      createClass('Lab: MGT1001 (L26/L27)', '09:00', 100),
      createClass('Lab: CSE1005 (L28/L29)', '11:00', 100),
      createClass('Theory: CSE2007 (D2)', '14:00', 50),
      createClass('Theory: CSE3008 (E2)', '15:00', 50),
      createClass('Theory: ECE2002 (TBB2)', '17:00', 50),
      createClass('Theory: STS2009 (TFF2)', '18:00', 50),
      createStudy('19:30'),
      createAI('21:30')
    ]
  }
};

export const INITIAL_STATS: any = {
  bedTime: '',
  wakeUpTime: '',
  phoneUsageDurationMinutes: 0,
  sleepTime: '',
  waterIntakeMl: 0,
  mood: 'Neutral',
  notes: ''
};
