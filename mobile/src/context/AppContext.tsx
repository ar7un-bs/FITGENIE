import { canLogDay } from "../services/recipeWeek";
import { getLocalAvatarUri } from "../services/localAvatar";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, AppState, Easing, useColorScheme } from "react-native";
import {
  DEFAULT_USER_PROFILE,
  INITIAL_EXERCISES,
} from "../data/mockData";
import {
  DARK_THEME,
  LIGHT_THEME,
  ThemeMode,
  ThemePalette,
} from "../theme/colors";
import {
  ActivityLevel,
  BackendFoodItem,
  BackendMetricsSummary,
  BackendPlan,
  BackendProgressDay,
  DietPreference,
  ExerciseItem,
  FitnessGoal,
  MealCategory,
  MealItem,
  ScannedFoodPreset,
  UserProfile,
  WorkoutCategory,
  WorkoutLevel,
} from "../types/health";
import {
  apiDeleteHabit,
  apiDeleteMeal,
  apiFetchActivePlan,
  apiFetchHabits,
  apiFetchMeals,
  apiFetchMetrics,
  apiFetchProfile,
  apiFetchProgressSummary,
  getStoredToken,
  ApiError,
  apiLogHabit,
  apiLogMeal,
  apiLogout,
  apiSearchFoods,
  clearStoredToken,
  makeRequestId,
  todayIsoDate,
} from "../services/backendApi";

interface AppContextValue {
  themeMode: ThemeMode;
  theme: ThemePalette;
  themeAnim: Animated.Value;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  isAuthenticated: boolean;
  isDemoSession: boolean;
  isSyncing: boolean;
  profile: UserProfile;
  metricsSummary: BackendMetricsSummary | null;
  activePlan: BackendPlan | null;
  curatedFoods: BackendFoodItem[];
  progressSeries: BackendProgressDay[];
  stepsToday: number;
  activeCaloriesBurned: number;
  waterMl: number;
  waterLog: { id: string; amountMl: number; time: string }[];
  sleepHours: number;
  meals: MealItem[];
  exercises: ExerciseItem[];
  authenticate: () => Promise<boolean>;
  startDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  restoreSession: () => Promise<"Splash" | "ProfileSetup" | "MainTabs">;
  avatarUri: string | null;
  setAvatarUri: (uri: string | null) => void;
  syncAllFromBackend: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  addWater: (deltaMl: number) => Promise<void>;
  logSleep: (hours: number) => Promise<void>;
  toggleMealCompleted: (id: string) => void;
  deleteMealEntry: (id: string) => Promise<void>;
  addCustomMeal: (meal: {
    planId?: string;
    plannedDay?: number;
    foodId?: string | null;
    name: string;
    category: MealCategory;
    amountG?: number;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    source?: "curated" | "user-provided" | "ai-confirmed";
  }) => Promise<void>;
  addScannedFood: (
    preset: ScannedFoodPreset,
    category?: MealCategory,
  ) => Promise<void>;
  toggleExerciseCompleted: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function formatTime(isoOrDate?: string): string {
  const dt = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(dt.getTime())) {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function mapCategory(raw: string): MealCategory {
  const lower = raw.toLowerCase();
  if (lower === "breakfast") return "Breakfast";
  if (lower === "lunch") return "Lunch";
  if (lower === "dinner") return "Dinner";
  return "Snack";
}

function missingProfileOrPlan(error: unknown): null {
  if (error instanceof ApiError && error.status === 404) return null;
  throw error;
}

const emptyProfile: UserProfile = {
  ...DEFAULT_USER_PROFILE,
  name: "",
  email: "",
  goal: "General Fitness",
  calorieGoal: 0,
  proteinGoalG: 0,
  carbsGoalG: 0,
  fatGoalG: 0,
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const initialMode: ThemeMode = systemScheme === "light" ? "light" : "dark";
  const [themeMode, setThemeModeState] = useState<ThemeMode>(initialMode);
  const themeAnim = useRef(
    new Animated.Value(initialMode === "dark" ? 1 : 0),
  ).current;

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(emptyProfile);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [metricsSummary, setMetricsSummary] =
    useState<BackendMetricsSummary | null>(null);
  const [activePlan, setActivePlan] = useState<BackendPlan | null>(null);
  const [curatedFoods, setCuratedFoods] = useState<BackendFoodItem[]>([]);
  const [progressSeries, setProgressSeries] = useState<BackendProgressDay[]>(
    [],
  );

  const stepsToday = isDemoSession ? 8420 : 0;
  const [waterMl, setWaterMl] = useState(0);
  const [waterLog, setWaterLog] = useState<AppContextValue["waterLog"]>([]);
  const [sleepHours, setSleepHours] = useState(0);
  const [meals, setMeals] = useState<MealItem[]>([]);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);

  const theme = themeMode === "dark" ? DARK_THEME : LIGHT_THEME;

  const setThemeMode = useCallback(
    (nextMode: ThemeMode) => {
      if (nextMode === themeMode) return;
      setThemeModeState(nextMode);
      Animated.timing(themeAnim, {
        toValue: nextMode === "dark" ? 1 : 0,
        duration: 360,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [themeAnim, themeMode],
  );

  const toggleTheme = useCallback(() => {
    setThemeMode(themeMode === "dark" ? "light" : "dark");
  }, [setThemeMode, themeMode]);

  const activeCaloriesBurned = useMemo(() => {
    const workoutCalories = exercises
      .filter((item) => item.completed)
      .reduce((sum, item) => sum + item.calories, 0);
    return 285 + workoutCalories;
  }, [exercises]);

  const loadAccount = useCallback(async () => {
    setIsSyncing(true);
    const today = todayIsoDate();
    try {
      const account = await apiFetchProfile();
      if (!account.has_profile) {
        setProfile({
          ...emptyProfile,
          userId: account.user_id,
          name: account.full_name,
          email: account.email,
        });
        setAvatarUri(null);
        setActivePlan(null);
        setMetricsSummary(null);
        setProgressSeries([]);
        setMeals([]);
        setExercises([]);
        setWaterLog([]);
        setWaterMl(0);
        setSleepHours(0);
        setCuratedFoods([]);
        return false;
      }
      const [metricsRes, planRes, mealsRes, foodsRes, habitsRes, progressRes] =
        await Promise.all([
          apiFetchMetrics().catch(missingProfileOrPlan),
          apiFetchActivePlan().catch(missingProfileOrPlan),
          apiFetchMeals(today),
          apiSearchFoods(""),
          apiFetchHabits(today),
          apiFetchProgressSummary(7),
        ]);
      const metrics = metricsRes;
      setMetricsSummary(metrics);
      setProfile((prev) => ({
        ...prev,
        name: account.full_name,
        email: account.email,
        userId: account.user_id,
      }));
      setAvatarUri(await getLocalAvatarUri(account.user_id));
      if (account?.profile) {
        const sp = account.profile;
        const gender: UserProfile["gender"] =
          sp.gender === "male"
            ? "Male"
            : sp.gender === "female"
              ? "Female"
              : "Other";
        const goal: FitnessGoal =
          sp.goal_type === "fat_loss"
            ? "Lose Weight"
            : sp.goal_type === "muscle_gain"
              ? "Build Muscle"
              : sp.goal_type === "maintenance"
                ? "Maintenance"
                : "General Fitness";
        const activityLevel: ActivityLevel =
          sp.activity_level === "very_active"
            ? "Athlete"
            : sp.activity_level === "active"
              ? "Active"
              : sp.activity_level === "sedentary"
                ? "Sedentary"
                : sp.activity_level === "light"
                  ? "Light"
                  : "Moderate";
        const dietPref = (sp.dietary_prefs?.diet_type ||
          "any") as DietPreference;
        const workoutLvl = (sp.workout_level || "beginner") as WorkoutLevel;

        setProfile((prev) => ({
          ...prev,
          name: account.full_name,
          email: account.email,
          gender,
          age: sp.age,
          availableDays: sp.available_days,
          safetyFlags: sp.safety_flags ?? [],
          aiConsent: Boolean(sp.ai_consent),
          timezone: sp.timezone,
          unitPreference: sp.unit_preference,
          dietaryPrefs: sp.dietary_prefs,
          heightCm: sp.height_cm,
          weightKg: sp.weight_kg,
          goal,
          activityLevel,
          dietPreference: dietPref,
          workoutLevel: workoutLvl,
          equipment: Array.isArray(sp.equipment) ? sp.equipment : [],
          restrictions: Array.isArray(sp.restrictions) ? sp.restrictions : [],
          calorieGoal: metrics?.daily_calorie_target ?? 0,
          waterGoalMl: metrics?.water_target_ml ?? prev.waterGoalMl,
          proteinGoalG: metrics?.macro_targets?.protein_g ?? 0,
          carbsGoalG: metrics?.macro_targets?.carbs_g ?? 0,
          fatGoalG: metrics?.macro_targets?.fats_g ?? 0,
          sleepGoalHours: metrics?.sleep_target_hours ?? prev.sleepGoalHours,
        }));
      }

      const plan = metrics?.is_eligible ? planRes : null;
      setActivePlan(plan);
      setCuratedFoods(foodsRes);

      const mappedMeals: MealItem[] = (mealsRes.meals || []).map((m: any) => {
        const firstItem = (m.items && m.items[0]) || {};
        const names = (m.items || []).map((it: any) => it.name).join(", ");
        return {
          id: m.id,
          foodId: firstItem.food_id ?? null,
          name: names || "Logged Meal",
          category: mapCategory(m.meal_type || "snack"),
          amountG: firstItem.amount,
          calories: Math.round(m.total_calories || 0),
          proteinG: Math.round(m.macros?.protein_g || 0),
          carbsG: Math.round(m.macros?.carbs_g || 0),
          fatG: Math.round(m.macros?.fats_g || 0),
          time: m.log_date,
          completed: true,
        };
      });
      setMeals(mappedMeals);

      setWaterMl(Math.round(habitsRes.water_total_ml || 0));
      const waterEntries = (habitsRes.entries || [])
        .filter((e) => e.kind === "water")
        .reverse()
        .map((e) => ({
          id: e.id,
          amountMl: Math.round(e.value),
          time: formatTime(e.occurred_at),
        }));
      setWaterLog(waterEntries);
      setSleepHours(habitsRes.sleep_hours ?? 0);
      const todayDay = plan?.plan_json.days.find(
        (d) => d.day_index === (new Date().getDay() + 6) % 7,
      );
      const logged = progressRes.series.some(
        (d) => d.date === today && d.workouts_completed > 0,
      );
      setExercises(
        (todayDay?.workout ?? []).map((ex) => ({
          id: ex.exercise_id,
          exerciseId: ex.exercise_id,
          name: ex.name,
          category: "Strength",
          targetMuscle: "Planned Exercise",
          setsReps: `${ex.sets} sets × ${ex.reps} reps`,
          sets: ex.sets,
          reps: ex.reps,
          restSec: ex.rest_sec,
          instructions: ex.instructions,
          poseRuleId: ex.pose_rule_id,
          durationMin: 8,
          calories: 65,
          completed: logged,
        })),
      );
      setProgressSeries(progressRes.series);
      return account.has_profile;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Drop yesterday's totals when the app stays open or resumes after midnight.
  useEffect(() => {
    if (!isAuthenticated) return;
    let date = todayIsoDate();
    let needsRefresh = false;
    function rollover() {
      const next = todayIsoDate();
      if (date === next) {
        if (needsRefresh) {
          needsRefresh = false;
          loadAccount().catch(() => { needsRefresh = true; });
        }
        return;
      }
      date = next;
      setMeals([]);
      setWaterLog([]);
      setWaterMl(0);
      setSleepHours(0);
      if (!isDemoSession) loadAccount().catch(() => { needsRefresh = true; });
    }
    const timer = setInterval(rollover, 15000);
    const sub = AppState.addEventListener("change", state => {
      if (state === "active") rollover();
    });
    return () => { clearInterval(timer); sub.remove(); };
  }, [isAuthenticated, isDemoSession, loadAccount]);

  const syncAllFromBackend = useCallback(async () => {
    await loadAccount();
  }, [loadAccount]);

  const restoreSession = useCallback(async (): Promise<
    "Splash" | "ProfileSetup" | "MainTabs"
  > => {
    try {
      if (!(await getStoredToken())) return "Splash";
      const hasProfile = await loadAccount();
      setIsAuthenticated(true);
      return hasProfile ? "MainTabs" : "ProfileSetup";
    } catch (error) {
      if (error instanceof ApiError && error.status === 401)
        await clearStoredToken();
      return "Splash";
    }
  }, [loadAccount]);

  const authenticate = useCallback(async () => {
    const hasProfile = await loadAccount();
    setIsAuthenticated(true);
    setIsDemoSession(false);
    return hasProfile;
  }, [loadAccount]);

  const startDemo = useCallback(async () => {
    await clearStoredToken();
    setIsAuthenticated(true);
    setIsDemoSession(true);
    setMetricsSummary(null);
    setActivePlan(null);
    setProfile(DEFAULT_USER_PROFILE);
    setAvatarUri(null);
    setCuratedFoods([]);
    setProgressSeries([]);
    setWaterLog([]);
    setMeals([]);
    setExercises(INITIAL_EXERCISES);
    setWaterMl(2000);
    setSleepHours(7.7);
  }, []);

  const signOut = useCallback(async () => {
    await apiLogout().catch(() => {});
    setIsAuthenticated(false);
    setIsDemoSession(false);
    setAvatarUri(null);
    setProfile(emptyProfile);
    setMetricsSummary(null);
    setActivePlan(null);
    setProgressSeries([]);
    setMeals([]);
    setExercises([]);
    setWaterLog([]);
    setWaterMl(0);
    setSleepHours(0);
    setCuratedFoods([]);
  }, []);

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    if (isDemoSession && updates.age !== undefined) {
      const tracking = updates.age < 18 || !!updates.safetyFlags?.length || updates.gender === "Other";
      setExercises(tracking ? [] : INITIAL_EXERCISES);
      setProfile((prev) => ({
        ...prev, ...updates,
        calorieGoal: tracking ? 0 : DEFAULT_USER_PROFILE.calorieGoal,
        proteinGoalG: tracking ? 0 : DEFAULT_USER_PROFILE.proteinGoalG,
        carbsGoalG: tracking ? 0 : DEFAULT_USER_PROFILE.carbsGoalG,
        fatGoalG: tracking ? 0 : DEFAULT_USER_PROFILE.fatGoalG,
      }));
      return;
    }
    setProfile((prev) => ({ ...prev, ...updates }));
  }, [isDemoSession]);

  const addWater = useCallback(
    async (deltaMl: number) => {
      if (isDemoSession) {
        setWaterMl((prev) => Math.max(0, Math.min(5000, prev + deltaMl)));
        if (deltaMl > 0) {
          setWaterLog((prev) => [
            { id: `w-${Date.now()}`, amountMl: deltaMl, time: formatTime() },
            ...prev,
          ]);
        }
        return;
      }

      if (deltaMl > 0) {
        const created = await apiLogHabit({
          kind: "water",
          value: deltaMl,
          unit: "ml",
          local_date: todayIsoDate(),
          request_id: makeRequestId("water"),
        });
        setWaterMl((prev) => prev + Math.round(created.value));
        setWaterLog((prev) => [
          {
            id: created.id,
            amountMl: Math.round(created.value),
            time: formatTime(created.occurred_at),
          },
          ...prev,
        ]);
      } else if (deltaMl < 0 && waterLog.length > 0) {
        const latest = waterLog[0];
        await apiDeleteHabit(latest.id);
        setWaterLog((prev) => prev.slice(1));
        setWaterMl((prev) => Math.max(0, prev - latest.amountMl));
      }
    },
    [isDemoSession, waterLog],
  );

  const logSleep = useCallback(
    async (hours: number) => {
      const clamped = Math.max(1, Math.min(16, Number(hours.toFixed(1))));
      if (!isDemoSession) {
        await apiLogHabit({
          kind: "sleep",
          value: clamped,
          unit: "hours",
          local_date: todayIsoDate(),
          request_id: makeRequestId("sleep"),
        });
        // A failed metrics refresh must not prompt a duplicate sleep log.
        const latest = await apiFetchMetrics().catch(() => null);
        if (latest) {
          setMetricsSummary(latest);
          setProfile(prev => ({ ...prev, sleepGoalHours: latest.sleep_target_hours }));
        }
      }
      setSleepHours(clamped);
    },
    [isDemoSession],
  );

  const toggleMealCompleted = useCallback((id: string) => {
    setMeals((prev) =>
      prev.map((meal) =>
        meal.id === id ? { ...meal, completed: !meal.completed } : meal,
      ),
    );
  }, []);

  const deleteMealEntry = useCallback(
    async (id: string) => {
      if (!isDemoSession) await apiDeleteMeal(id);
      setMeals((prev) => prev.filter((m) => m.id !== id));
    },
    [isDemoSession],
  );

  const addCustomMeal = useCallback(
    async (meal: Parameters<AppContextValue["addCustomMeal"]>[0]) => {
      if (meal.plannedDay !== undefined && !canLogDay(meal.plannedDay)) {
        throw new Error("Only today’s plan can be logged.");
      }
      if (isDemoSession) {
        const next: MealItem = {
          id: `m-${Date.now()}`,
          foodId: meal.foodId ?? null,
          name: meal.name,
          category: meal.category,
          amountG: meal.amountG,
          calories: meal.calories,
          proteinG: meal.proteinG,
          carbsG: meal.carbsG,
          fatG: meal.fatG,
          time: formatTime(),
          completed: true,
        };
        setMeals((prev) => [next, ...prev]);
        return;
      }

      const saved = await apiLogMeal({
        plan_id: meal.planId,
        utc_offset_minutes: -new Date().getTimezoneOffset(),
        log_date: todayIsoDate(),
        meal_type: meal.category.toLowerCase() as
          "breakfast" | "lunch" | "dinner" | "snack",
        request_id: makeRequestId("meal"),
        items: [
          meal.foodId
            ? {
                food_id: meal.foodId,
                name: meal.name,
                amount: meal.amountG || 150,
                unit: "g",
                source: meal.source || "curated",
              }
            : {
                name: meal.name,
                amount: meal.amountG || 100,
                unit: "g",
                calories: meal.calories,
                protein_g: meal.proteinG,
                carbs_g: meal.carbsG,
                fats_g: meal.fatG,
                source: meal.source || "user-provided",
              },
        ],
      });

      const next: MealItem = {
        id: saved.id,
        foodId: meal.foodId ?? null,
        name: meal.name,
        category: meal.category,
        amountG: meal.amountG,
        calories: Math.round(saved.total_calories || meal.calories),
        proteinG: Math.round(saved.macros?.protein_g || meal.proteinG),
        carbsG: Math.round(saved.macros?.carbs_g || meal.carbsG),
        fatG: Math.round(saved.macros?.fats_g || meal.fatG),
        time: formatTime(),
        completed: true,
      };
      setMeals((prev) => [next, ...prev]);
    },
    [isDemoSession],
  );

  const addScannedFood = useCallback(
    async (preset: ScannedFoodPreset, category: MealCategory = "Snack") => {
      await addCustomMeal({
        name: preset.name,
        category,
        calories: preset.calories,
        proteinG: preset.proteinG,
        carbsG: preset.carbsG,
        fatG: preset.fatG,
        source: "ai-confirmed",
      });
    },
    [addCustomMeal],
  );

  const toggleExerciseCompleted = useCallback((id: string) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === id ? { ...ex, completed: !ex.completed } : ex,
      ),
    );
  }, []);

  const value = useMemo(
    () => ({
      themeMode,
      theme,
      themeAnim,
      toggleTheme,
      setThemeMode,
      isAuthenticated,
      isDemoSession,
      isSyncing,
      profile,
      metricsSummary,
      activePlan,
      curatedFoods,
      progressSeries,
      stepsToday,
      activeCaloriesBurned,
      waterMl,
      waterLog,
      sleepHours,
      meals,
      exercises,
      authenticate,
      startDemo,
      signOut,
      restoreSession,
      avatarUri,
      setAvatarUri,
      syncAllFromBackend,
      updateProfile,
      addWater,
      logSleep,
      toggleMealCompleted,
      deleteMealEntry,
      addCustomMeal,
      addScannedFood,
      toggleExerciseCompleted,
    }),
    [
      themeMode,
      theme,
      themeAnim,
      toggleTheme,
      setThemeMode,
      isAuthenticated,
      isDemoSession,
      isSyncing,
      profile,
      metricsSummary,
      activePlan,
      curatedFoods,
      progressSeries,
      stepsToday,
      activeCaloriesBurned,
      waterMl,
      waterLog,
      sleepHours,
      meals,
      exercises,
      authenticate,
      startDemo,
      signOut,
      restoreSession,
      avatarUri,
      setAvatarUri,
      syncAllFromBackend,
      updateProfile,
      addWater,
      logSleep,
      toggleMealCompleted,
      deleteMealEntry,
      addCustomMeal,
      addScannedFood,
      toggleExerciseCompleted,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppContext must be used inside AppProvider");
  }
  return ctx;
}
