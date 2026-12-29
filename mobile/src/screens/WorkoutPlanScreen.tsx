import { SessionPhoto, WeekStrip, ui } from '../components/Studio';
import { workoutGuide } from '../services/workoutGuide';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, TextInput, Text, TouchableOpacity, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { ExerciseItem, WorkoutCategory } from '../types/health';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { useAppContext } from '../context/AppContext';
import { apiLogWorkoutSession, makeRequestId, todayIsoDate } from '../services/backendApi';

type WorkoutNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'WorkoutPlan'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const CATEGORIES: ('All' | WorkoutCategory)[] = ['All', 'Strength', 'HIIT', 'Cardio', 'Mobility'];

export function WorkoutPlanScreen() {
  const navigation = useNavigation<WorkoutNavProp>();
  const {
    theme,
    profile,
    isDemoSession,
    activePlan,
    exercises,
    toggleExerciseCompleted,
    syncAllFromBackend,
  } = useAppContext();

  const todayIndex = useMemo(() => {
    const jsDay = new Date().getDay();
    return jsDay === 0 ? 6 : jsDay - 1;
  }, []);

  const [selectedDayIdx, setSelectedDayIdx] = useState(todayIndex);
  const [query, setQuery] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [category, setCategory] = useState<'All' | WorkoutCategory>('All');
  const [skipped, setSkipped] = useState<string[]>([]);
  useEffect(() => {
    setSkipped([]);
    setSavedBanner(false);
  }, [activePlan?.id]);
  const [timerActive, setTimerActive] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!timerActive) return;
    const id = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [timerActive]);

  const formattedTime = useMemo(() => {
    const mins = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  }, [seconds]);

  const selectedPlanDay = useMemo(() => {
    if (!activePlan?.plan_json?.days) return null;
    return activePlan.plan_json.days.find((d) => d.day_index === selectedDayIdx) || null;
  }, [activePlan, selectedDayIdx]);

  const demoTraining = Array.from({ length: profile.availableDays }, (_, i) =>
    Math.floor((7 * i) / profile.availableDays),
  ).includes(selectedDayIdx);
  const recovery = selectedPlanDay?.is_rest_day ?? (isDemoSession && !demoTraining);
  const dayExercises: ExerciseItem[] = useMemo(() => {
    if (recovery) return [];
    if (selectedDayIdx === todayIndex || !selectedPlanDay) {
      return exercises;
    }
    return (selectedPlanDay.workout || []).map((w, idx) => ({
      id: `${selectedDayIdx}-${w.exercise_id || idx}`,
      exerciseId: w.exercise_id,
      name: w.name,
      category: 'Strength',
      targetMuscle: 'Planned Exercise',
      setsReps: `${w.sets} sets × ${w.reps} reps`,
      sets: w.sets,
      reps: w.reps,
      restSec: w.rest_sec,
      instructions: w.instructions,
      poseRuleId: w.pose_rule_id ?? null,
      durationMin: 8,
      calories: 65,
      completed: false,
    }));
  }, [exercises, selectedDayIdx, selectedPlanDay, todayIndex, recovery]);

  const filtered = dayExercises.filter(
    (e) =>
      (category === 'All' || e.category === category) &&
      [e.name, e.targetMuscle, e.category]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const chooseDay = (i: number) => {
    setSelectedDayIdx(i);
    setCategory('All');
    setQuery('');
    setShowGuide(false);
  };

  const guide = workoutGuide(
    profile,
    selectedDayIdx,
    recovery,
    dayExercises.map((e) => e.name),
  );
  const completedCount = dayExercises.filter((e) => e.completed).length;
  const pct =
    dayExercises.length === 0 ? 0 : Math.round((completedCount / dayExercises.length) * 100);

  const handleSaveSession = async () => {
    if (savedBanner) return;
    const completedItems = exercises.filter((e) => e.completed);
    if (completedItems.length === 0) {
      Alert.alert(
        'Select Exercises',
        'Check at least one completed exercise before saving your workout session.',
      );
      return;
    }
    if (isDemoSession) {
      setSavedBanner(true);
      return;
    }
    setIsSavingSession(true);
    setSavedBanner(false);
    try {
      await apiLogWorkoutSession({
        plan_id: activePlan?.id ?? null,
        log_date: todayIsoDate(),
        status: completedItems.length === exercises.length ? 'completed' : 'partial',
        request_id: makeRequestId('workout'),
        notes: `Timer ${formattedTime}`,
        sets: exercises
          .filter((ex) => ex.completed || skipped.includes(ex.id))
          .flatMap((ex) =>
            Array.from({ length: ex.sets ?? 1 }, (_, i) => ({
              exercise_id: ex.exerciseId ?? null,
              exercise_name: ex.name,
              set_number: i + 1,
              reps: ex.completed ? (ex.reps ?? 10) : 0,
              duration_sec:
                ex.completed && seconds > 0
                  ? Math.round(seconds / completedItems.length / (ex.sets ?? 1))
                  : null,
              skipped: !ex.completed,
            })),
          ),
      });
      setSavedBanner(true);
      setTimerActive(false);
      if (completedItems.length === exercises.length) await syncAllFromBackend();
    } catch {
      Alert.alert('Save Failed', 'Could not save workout session to backend.');
    } finally {
      setIsSavingSession(false);
    }
  };

  return (
    <ScreenContainer title="Workouts" hasFloatingDock showThemeToggle>
      <View style={{ gap: 13, marginBottom: 14 }}>
        <WeekStrip index={selectedDayIdx} select={chooseDay} />
        {guide && (
          <SessionPhoto
            kind={
              recovery
                ? 2
                : category === 'Cardio' || category === 'HIIT'
                  ? 1
                  : category === 'Mobility'
                    ? 2
                    : 0
            }
            title={recovery ? 'Recovery day' : category === 'All' ? 'Daily training' : category}
            caption={recovery ? DAYS[selectedDayIdx] + ' · Rest' : guide.title}
            action={showGuide ? 'Hide guide' : 'Session guide'}
            onPress={() => setShowGuide((v) => !v)}
          />
        )}
        {guide && showGuide && (
          <View style={[ui.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={{ color: theme.textSecondary, lineHeight: 21 }}>{guide.body}</Text>
          </View>
        )}
        {activePlan?.plan_json.adaptation?.includes('exercise completion') && (
          <Text style={{ color: theme.textSecondary, lineHeight: 20 }}>
            Exercise selection reflects recent completions and skips.
          </Text>
        )}
      </View>
      {selectedDayIdx === todayIndex && dayExercises.length > 0 && (
        <View
          style={[
            styles.sessionBanner,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={ui.row}>
            <Text style={[ui.title, { color: theme.textPrimary }]}>Session progress</Text>
            <Text style={{ color: theme.accentInk, fontWeight: '600' }}>
              {completedCount} of {dayExercises.length}
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt }]}>
            <View
              style={[styles.progressFill, { width: `${pct}%`, backgroundColor: theme.accent }]}
            />
          </View>

          <View style={styles.timerRow}>
            <View style={styles.timerDisplay}>
              <Ionicons name="timer-outline" size={18} color={theme.textPrimary} />
              <Text style={[styles.timerValue, { color: theme.textPrimary }]}>{formattedTime}</Text>
            </View>
            <View style={styles.timerBtns}>
              <TouchableOpacity
                style={[styles.playBtn, { backgroundColor: theme.accent }]}
                onPress={() => setTimerActive((prev) => !prev)}
              >
                <Ionicons name={timerActive ? 'pause' : 'play'} size={15} color={theme.onAccent} />
                <Text style={[styles.playText, { color: theme.onAccent }]}>
                  {timerActive ? 'Pause' : 'Start Timer'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityLabel="Reset timer"
                style={[styles.resetBtn, { backgroundColor: theme.contrastBg }]}
                onPress={() => {
                  setTimerActive(false);
                  setSeconds(0);
                }}
              >
                <Ionicons name="refresh" size={16} color={theme.onContrast} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
      {!recovery && !!dayExercises.length && (
        <>
          <View style={[ui.row, { marginBottom: 12 }]}>
            <Text style={[ui.title, { color: theme.textPrimary }]}>Exercises</Text>
            <Text style={[ui.small, { color: theme.textSecondary }]}>
              {selectedDayIdx === todayIndex ? 'Tap to complete' : 'Preview only'}
            </Text>
          </View>
          <View
            style={[
              ui.row,
              {
                backgroundColor: theme.surface,
                paddingHorizontal: 14,
                borderRadius: 16,
                marginBottom: 10,
              },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={theme.textSecondary} />
            <TextInput
              accessibilityLabel="Search exercises"
              value={query}
              onChangeText={setQuery}
              placeholder="Search exercises"
              placeholderTextColor={theme.textMuted}
              style={{ flex: 1, height: 44, color: theme.textPrimary, fontSize: 14 }}
            />
            {!!query && (
              <TouchableOpacity accessibilityLabel="Clear search" onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
          {new Set(dayExercises.map((e) => e.category)).size > 1 && (
            <View style={styles.filterRow}>
              {CATEGORIES.filter(
                (cat) => cat === 'All' || dayExercises.some((e) => e.category === cat),
              ).map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: category === cat ? theme.accent : theme.surface,
                      borderColor: 'transparent',
                    },
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { color: category === cat ? theme.onAccent : theme.textSecondary },
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </>
      )}
      {!recovery && !filtered.length && (
        <Text style={{ color: theme.textSecondary, paddingVertical: 16 }}>
          {dayExercises.length
            ? 'No matching exercises. Try another search or category.'
            : 'No scheduled exercises. Check your profile in Menu.'}
        </Text>
      )}
      <View style={styles.list}>
        {recovery && filtered.length === 0 ? (
          <View
            style={[styles.restCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="leaf-outline" size={28} color={theme.accentInk} />
            <Text style={[styles.restTitle, { color: theme.textPrimary }]}>Scheduled Rest Day</Text>
            <Text style={[styles.restSub, { color: theme.textSecondary }]}>
              Check Water & Sleep for your current routine. Keep today light before your next
              training day.
            </Text>
          </View>
        ) : (
          filtered.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.exCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: item.completed ? theme.accent : theme.border,
                },
              ]}
              onPress={() => {
                if (selectedDayIdx === todayIndex) {
                  setSkipped((prev) => prev.filter((id) => id !== item.id));
                  toggleExerciseCompleted(item.id);
                  setSavedBanner(false);
                }
              }}
              activeOpacity={0.82}
            >
              <View
                style={[
                  styles.checkCircle,
                  { borderColor: theme.borderLight },
                  item.completed && {
                    backgroundColor: theme.accent,
                    borderColor: theme.accent,
                  },
                ]}
              >
                {item.completed ? (
                  <Ionicons name="checkmark" size={14} color={theme.onAccent} />
                ) : null}
              </View>
              <View style={styles.exBody}>
                <View style={styles.exTop}>
                  <Text style={[styles.exCategory, { color: theme.textSecondary }]}>
                    {item.category}
                  </Text>
                  <Text style={[styles.exMeta, { color: theme.textMuted }]}>
                    {item.restSec ? `Rest ${item.restSec}s` : `${item.durationMin}m`}
                  </Text>
                </View>
                <Text style={[styles.exName, { color: theme.textPrimary }]}>{item.name}</Text>
                <Text style={[styles.exTarget, { color: theme.textSecondary }]}>
                  {item.targetMuscle === 'Planned Exercise' ? '' : item.targetMuscle + ' · '}
                  {item.setsReps}
                </Text>
                {item.instructions ? (
                  <Text style={[styles.exInstructions, { color: theme.textMuted }]}>
                    {item.instructions}
                  </Text>
                ) : null}
                {selectedDayIdx === todayIndex && !item.completed && (
                  <TouchableOpacity
                    onPress={() => {
                      setSkipped((prev) =>
                        prev.includes(item.id)
                          ? prev.filter((id) => id !== item.id)
                          : [...prev, item.id],
                      );
                      setSavedBanner(false);
                    }}
                    style={{ paddingVertical: 8 }}
                  >
                    <Text style={{ color: theme.textSecondary, fontWeight: '600', fontSize: 12 }}>
                      {skipped.includes(item.id) ? 'Skipped · Undo' : 'Skip exercise'}
                    </Text>
                  </TouchableOpacity>
                )}
                {item.poseRuleId ? (
                  <TouchableOpacity
                    style={[styles.poseBtn, { backgroundColor: theme.accentSoft }]}
                    onPress={() =>
                      navigation.navigate('PostureChecker', {
                        exercise: item.poseRuleId ?? undefined,
                      })
                    }
                  >
                    <Ionicons name="videocam-outline" size={13} color={theme.textPrimary} />
                    <Text style={[styles.poseBtnText, { color: theme.textPrimary }]}>
                      Check {item.poseRuleId} form with AI
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {selectedDayIdx === todayIndex && dayExercises.length > 0 ? (
        <View style={styles.saveWrap}>
          <TouchableOpacity
            style={[
              styles.saveSessionBtn,
              {
                backgroundColor: theme.accent,
                opacity: isSavingSession ? 0.7 : 1,
              },
            ]}
            onPress={handleSaveSession}
            disabled={isSavingSession || savedBanner}
          >
            <Ionicons name="checkmark-done-circle" size={18} color={theme.onAccent} />
            <Text style={[styles.saveSessionText, { color: theme.onAccent }]}>
              {isSavingSession ? 'Saving Session...' : 'Save Workout Session'}
            </Text>
          </TouchableOpacity>

          {savedBanner ? (
            <Text style={[styles.savedNote, { color: theme.accentInk }]}>
              Workout session saved to your progress log!
            </Text>
          ) : null}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  sessionBanner: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerValue: {
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  timerBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  playText: {
    fontSize: 12,
    fontWeight: '800',
  },
  resetBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: SPACING.md,
  },
  filterChip: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  list: { gap: SPACING.sm },
  restCard: {
    borderWidth: 1,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  restTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  restSub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  exCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  exBody: { flex: 1 },
  exTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  exCategory: {
    fontSize: 11,
    fontWeight: '700',
  },
  exMeta: { fontSize: 11 },
  exName: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  exTarget: {
    fontSize: 12,
    marginTop: 2,
  },
  exInstructions: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },
  poseBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginTop: 8,
  },
  poseBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  saveWrap: {
    marginTop: SPACING.lg,
    gap: SPACING.sm,
    alignItems: 'center',
  },
  saveSessionBtn: {
    width: '100%',
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveSessionText: {
    fontSize: 14,
    fontWeight: '800',
  },
  savedNote: {
    fontSize: 12,
    fontWeight: '700',
  },
});
