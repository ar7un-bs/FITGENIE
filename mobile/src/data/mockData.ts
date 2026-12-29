import recipes from './recipes.json';
import {
  ExerciseItem,
  PostureAssessment,
  ScannedFoodPreset,
  UserProfile,
} from '../types/health';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Arjun Nair',
  availableDays: 4,
  aiConsent: false,
  safetyFlags: [],
  email: 'arjun@vitalpulse.app',
  gender: 'Male',
  age: 26,
  heightCm: 176,
  weightKg: 72,
  goal: 'Build Muscle',
  activityLevel: 'Active',
  dietPreference: 'any',
  workoutLevel: 'beginner',
  equipment: [],
  restrictions: [],
  stepGoal: 10000,
  calorieGoal: 2350,
  waterGoalMl: 2750,
  proteinGoalG: 150,
  carbsGoalG: 240,
  fatGoalG: 75,
  sleepGoalHours: 7.5,
};

export const INITIAL_EXERCISES: ExerciseItem[] = [
  {
    id: 'e1',
    name: 'Incline Dumbbell Press',
    category: 'Strength',
    targetMuscle: 'Upper Chest & Shoulders',
    setsReps: '4 sets × 10 reps',
    durationMin: 14,
    calories: 135,
    completed: true,
  },
  {
    id: 'e2',
    name: 'Weighted Pull-Ups',
    category: 'Strength',
    targetMuscle: 'Lats & Biceps',
    setsReps: '4 sets × 8 reps',
    durationMin: 12,
    calories: 120,
    completed: true,
  },
  {
    id: 'e3',
    name: 'Kettlebell Swings & Burpees',
    category: 'HIIT',
    targetMuscle: 'Full Body Conditioning',
    setsReps: '5 rounds × 45s',
    durationMin: 12,
    calories: 165,
    completed: false,
  },
  {
    id: 'e4',
    name: 'Zone 2 Treadmill Incline Walk',
    category: 'Cardio',
    targetMuscle: 'Aerobic Base',
    setsReps: '20 min steady',
    durationMin: 20,
    calories: 185,
    completed: false,
  },
  {
    id: 'e5',
    name: 'Thoracic Opener & Hip Flow',
    category: 'Mobility',
    targetMuscle: 'Spine & Hip Flexors',
    setsReps: '3 rounds × 60s',
    durationMin: 10,
    calories: 45,
    completed: false,
  },
];

export const HEALTH_METRICS_SERIES = {
  Today: {
    heartRate: [64, 68, 74, 88, 128, 92, 72],
    labels: ['6a', '9a', '12p', '3p', '5p', '7p', '9p'],
    restingHr: 61,
    hrvMs: 62,
    spo2: 98,
    bp: '118/76',
    bodyFatPct: 15.8,
    readiness: 89,
  },
  '7D': {
    heartRate: [65, 63, 62, 64, 60, 61, 61],
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    restingHr: 62,
    hrvMs: 59,
    spo2: 98,
    bp: '119/77',
    bodyFatPct: 16.0,
    readiness: 86,
  },
  '30D': {
    heartRate: [67, 66, 65, 64, 63, 62, 61],
    labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'Now'],
    restingHr: 64,
    hrvMs: 56,
    spo2: 97,
    bp: '120/78',
    bodyFatPct: 16.5,
    readiness: 84,
  },
} as const;

export const PROGRESS_DATA = {
  Daily: {
    labels: ['6a', '9a', '12p', '3p', '6p', '9p'],
    steps: [950, 2400, 4800, 6300, 8150, 8420],
    calories: [180, 490, 980, 1340, 1780, 1940],
    goalCompletion: 84,
    weightTrend: '72.0 kg',
    streakDays: 12,
  },
  Weekly: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    steps: [9200, 10450, 7800, 11200, 10100, 12400, 8420],
    calories: [2150, 2320, 1980, 2480, 2290, 2610, 1940],
    goalCompletion: 91,
    weightTrend: '-0.6 kg',
    streakDays: 12,
  },
  Monthly: {
    labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
    steps: [61400, 66800, 71200, 69570],
    calories: [14800, 15900, 16450, 15770],
    goalCompletion: 88,
    weightTrend: '-2.1 kg',
    streakDays: 26,
  },
} as const;

export const SLEEP_STAGES = [
  { label: 'Deep', duration: '1h 52m', pct: 24, shade: 'accent' },
  { label: 'REM', duration: '1h 45m', pct: 23, shade: 'contrast' },
  { label: 'Light', duration: '3h 48m', pct: 49, shade: 'secondary' },
  { label: 'Awake', duration: '17m', pct: 4, shade: 'muted' },
] as const;

export const SCANNED_FOOD_PRESETS: ScannedFoodPreset[] = recipes
  .filter(food => ['puttu', 'idli', 'banana', 'mango'].includes(food.id.replace('kerala-v2-', '')))
  .map(food => ({
    id: food.id,
    name: food.name,
    serving: `${food.reference_grams} g`,
    calories: Math.round(food.calories_per_ref),
    proteinG: Math.round(food.protein_g),
    carbsG: Math.round(food.carbs_g),
    fatG: Math.round(food.fats_g),
    confidence: 'Sample meal',
  }));

export const POSTURE_ASSESSMENTS: Record<
  'Standing' | 'Desk Sitting' | 'Squat Form',
  PostureAssessment
> = {
  Standing: {
    mode: 'Standing',
    score: 87,
    neckTiltDeg: 4.2,
    shoulderDeltaDeg: 1.4,
    spineStatus: 'Neutral Alignment',
    pelvisStatus: 'Balanced',
    cues: [
      'Keep chin tucked slightly back over your collarbone.',
      'Left shoulder is 1.4° elevated — relax your upper trapezius.',
      'Weight distribution is balanced evenly across both heels.',
    ],
    stretches: [
      { name: 'Chin Tucks', duration: '2 min', target: 'Cervical Spine' },
      { name: 'Doorway Pec Stretch', duration: '90 sec', target: 'Anterior Shoulders' },
      { name: 'Thoracic Wall Angels', duration: '3 × 10', target: 'Upper Back' },
    ],
  },
  'Desk Sitting': {
    mode: 'Desk Sitting',
    score: 74,
    neckTiltDeg: 12.6,
    shoulderDeltaDeg: 2.8,
    spineStatus: 'Mild Thoracic Rounding',
    pelvisStatus: 'Slight Posterior Tilt',
    cues: [
      'Forward head posture detected (+12.6°); raise monitor to eye level.',
      'Engage lower core and place a lumbar cushion behind L3–L5.',
      'Unclench shoulders and keep elbows at a 90° angle.',
    ],
    stretches: [
      { name: 'Seated Cat-Cow', duration: '90 sec', target: 'Lumbar & Thoracic' },
      { name: 'Levator Scapulae Stretch', duration: '60 sec/side', target: 'Neck & Traps' },
      { name: 'Wrist Flexor Extension', duration: '45 sec', target: 'Forearms' },
    ],
  },
  'Squat Form': {
    mode: 'Squat Form',
    score: 92,
    neckTiltDeg: 2.1,
    shoulderDeltaDeg: 0.9,
    spineStatus: 'Strong Braced Neutral',
    pelvisStatus: 'Full Depth Symmetrical',
    cues: [
      'Great knee tracking over the second and third toes.',
      'Torso angle matches shin angle cleanly at bottom depth.',
      'Maintain mid-foot pressure as you drive upward.',
    ],
    stretches: [
      { name: '90/90 Hip Switch', duration: '2 min', target: 'Hip Capsule' },
      { name: 'Ankle Dorsiflexion Pulse', duration: '60 sec/side', target: 'Calves & Ankles' },
      { name: 'Deep Squat Pry', duration: '90 sec', target: 'Adductors' },
    ],
  },
};

export const MILESTONE_BADGES = [
  { id: 'b1', title: '10K Step Club', subtitle: '7 days in a row', unlocked: true, featured: true },
  { id: 'b2', title: 'Hydration Pro', subtitle: '2.7L daily goal', unlocked: true, featured: false },
  { id: 'b3', title: 'Iron Consistency', subtitle: '12-day workout streak', unlocked: true, featured: false },
  { id: 'b4', title: 'Posture Guardian', subtitle: 'Score 85+ 5 times', unlocked: false, featured: false },
] as const;
