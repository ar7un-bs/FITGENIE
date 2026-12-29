import { ui } from '../components/Studio';
import { ensureWeek } from '../services/defaultWeek';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { CompositeNavigationProp, useIsFocused, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { BackendFoodItem, BackendPlanMeal, MealCategory } from '../types/health';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { useAppContext } from '../context/AppContext';
import { MealWeek } from '../components/MealWeek';
import { canLogDay, MealSlot, previewWeek, savedWeek } from '../services/recipeWeek';
import { ApiError, apiSearchFoods } from '../services/backendApi';

type DietNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'DietPlan'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function DietPlanScreen() {
  const navigation = useNavigation<DietNavProp>();
  const {
    theme,
    isDemoSession,
    profile,
    activePlan,
    metricsSummary,
    syncAllFromBackend,
    curatedFoods,
    meals,
    toggleMealCompleted,
    deleteMealEntry,
    addCustomMeal,
  } = useAppContext();

  const [viewingToday, setViewingToday] = useState(true);
  const focused = useIsFocused();
  const [planError, setPlanError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const pending = React.useRef<Promise<void> | null>(null);
  const [grams, setGrams] = useState('150');
  const [showAddForm, setShowAddForm] = useState(false);
  const [mealName, setMealName] = useState('');
  const [mealCalories, setMealCalories] = useState('');
  const [macros, setMacros] = useState(['', '', '']);
  const [mealCategory, setMealCategory] = useState<MealCategory>('Snack');
  const [foodQuery, setFoodQuery] = useState('');
  const [foodResults, setFoodResults] = useState<BackendFoodItem[]>([]);
  const [loggingId, setLoggingId] = useState<string | null>(null);

  useEffect(() => {
    setFoodResults(curatedFoods);
  }, [curatedFoods]);

  useEffect(() => {
    if (isDemoSession || !showAddForm) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const list = await apiSearchFoods(foodQuery);
        if (active) setFoodResults(list);
      } catch {
        // keep cached curatedFoods
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [foodQuery, isDemoSession, showAddForm]);

  const totals = useMemo(() => {
    const logged = meals.filter((m) => m.completed);
    return {
      calories: logged.reduce((s, m) => s + m.calories, 0),
      protein: logged.reduce((s, m) => s + m.proteinG, 0),
      carbs: logged.reduce((s, m) => s + m.carbsG, 0),
      fat: logged.reduce((s, m) => s + m.fatG, 0),
    };
  }, [meals]);

  const plan = activePlan;
  const upgrade = metricsSummary?.sleep_nights != null && plan?.plan_json.optimised_days == null;
  const planDays = useMemo(
    () => (isDemoSession ? previewWeek(profile) : upgrade ? [] : savedWeek(plan)),
    [isDemoSession, profile, plan, upgrade],
  );
  const eligible =
    !!profile.calorieGoal &&
    profile.age >= 18 &&
    !profile.safetyFlags.length &&
    profile.gender !== 'Other';
  const canEnter = viewingToday;
  useEffect(() => {
    if (!canEnter) setShowAddForm(false);
  }, [canEnter]);

  // Only request a replacement while Diet is visible, never during profile edits.
  useEffect(() => {
    if (!focused || isDemoSession || !eligible || planDays.length) return;
    let current = true;
    setPlanError('');
    const request = (pending.current ??= ensureWeek().finally(() => {
      pending.current = null;
    }));
    request
      .then(async () => {
        if (current) await syncAllFromBackend();
      })
      .catch((error) => {
        if (current)
          setPlanError(
            error instanceof ApiError
              ? error.message
              : 'Could not load your meals. Check your connection.',
          );
      });
    return () => {
      current = false;
    };
  }, [focused, isDemoSession, eligible, planDays.length, attempt, syncAllFromBackend]);

  const calorieProgress = !profile.calorieGoal
    ? 0
    : Math.min(1, totals.calories / Math.max(1, profile.calorieGoal));

  const handleQuickAdd = async () => {
    if (!mealName.trim()) return;
    const cal = Number(mealCalories);
    if (
      !mealCalories.trim() ||
      ![cal, ...macros.map(Number)].every((n) => Number.isFinite(n) && n >= 0)
    ) {
      return Alert.alert('Check calories and nutrient amounts.');
    }
    try {
      await addCustomMeal({
        name: mealName.trim(),
        category: mealCategory,
        calories: cal,
        proteinG: Number(macros[0]),
        carbsG: Number(macros[1]),
        fatG: Number(macros[2]),
      });
      setMealName('');
      setMealCalories('');
      setMacros(['', '', '']);
      setShowAddForm(false);
    } catch {
      Alert.alert('Meal Log Failed', 'Could not save meal to backend.');
    }
  };

  const handleLogFoodFromDataset = async (food: BackendFoodItem) => {
    setLoggingId(food.id);
    try {
      const amountG = Number(grams);
      if (!Number.isFinite(amountG) || amountG <= 0)
        return Alert.alert('Enter a portion in grams.');
      const factor = amountG / Math.max(1, food.reference_grams || 100);
      await addCustomMeal({
        foodId: food.id,
        name: food.name,
        category: mealCategory,
        amountG,
        calories: Math.round(food.calories_per_ref * factor),
        proteinG: Math.round(food.protein_g * factor),
        carbsG: Math.round(food.carbs_g * factor),
        fatG: Math.round(food.fats_g * factor),
        source: 'curated',
      });
      setShowAddForm(false);
    } catch {
      Alert.alert('Meal Log Failed', 'Could not save food item to backend.');
    } finally {
      setLoggingId(null);
    }
  };

  const handleLogPlannedMeal = async (slot: MealSlot, meal: BackendPlanMeal, day: number) => {
    if (!canLogDay(day) || !canEnter || loggingId) return;
    setLoggingId(slot);
    try {
      await addCustomMeal({
        planId: activePlan?.id,
        plannedDay: day,
        foodId: meal.food_id,
        name: meal.name,
        category: (slot.charAt(0).toUpperCase() + slot.slice(1)) as MealCategory,
        amountG: meal.amount_g,
        calories: Math.round(meal.calories),
        proteinG: Math.round(meal.protein_g),
        carbsG: Math.round(meal.carbs_g),
        fatG: Math.round(meal.fats_g),
        source: 'curated',
      });
    } catch (error) {
      Alert.alert(
        'Could not log meal',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setLoggingId(null);
    }
  };

  return (
    <ScreenContainer
      title="Nutrition"
      hasFloatingDock
      showThemeToggle
      rightElement={
        canEnter ? (
          <TouchableOpacity
            style={[styles.scanChip, { backgroundColor: theme.accent }]}
            onPress={() => navigation.navigate('FoodScanner')}
          >
            <Ionicons name="scan-outline" size={15} color={theme.onAccent} />
            <Text style={[styles.scanChipText, { color: theme.onAccent }]}>Scan</Text>
          </TouchableOpacity>
        ) : undefined
      }
    >
      <View
        style={[ui.card, { backgroundColor: theme.surface, borderColor: theme.border, gap: 10 }]}
      >
        <View style={ui.row}>
          <Text style={{ color: theme.textSecondary, fontSize: 14, fontWeight: '600' }}>
            Calories today
          </Text>
          <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
            {profile.calorieGoal
              ? Math.abs(profile.calorieGoal - totals.calories) +
                (totals.calories > profile.calorieGoal ? ' over' : ' left')
              : 'Logged'}
          </Text>
        </View>
        <Text
          style={{ fontSize: 28, fontWeight: '700', letterSpacing: -1, color: theme.textPrimary }}
        >
          {totals.calories.toLocaleString()}
          <Text
            style={{
              fontSize: 15,
              color: theme.textSecondary,
              fontWeight: '500',
              letterSpacing: 0,
            }}
          >
            {profile.calorieGoal ? ' / ' + profile.calorieGoal.toLocaleString() : ''} kcal
          </Text>
        </Text>
        {!!profile.calorieGoal && (
          <View
            style={{
              height: 8,
              borderRadius: 5,
              backgroundColor: theme.mode === 'light' ? '#F7E3D7' : theme.surfaceAlt,
            }}
          >
            <View
              style={{
                height: 8,
                borderRadius: 5,
                backgroundColor: '#E98460',
                width: `${100 * calorieProgress}%`,
              }}
            />
          </View>
        )}
      </View>
      <View style={[ui.row, { marginTop: 10, marginBottom: 20 }]}>
        {(
          [
            ['Carbs', totals.carbs, profile.carbsGoalG, '#E58C53'],
            ['Protein', totals.protein, profile.proteinGoalG, theme.accent],
            ['Fat', totals.fat, profile.fatGoalG, '#A189CB'],
          ] as const
        ).map(([label, value, target, color]) => (
          <View
            key={label}
            style={{
              backgroundColor: theme.surface,
              flex: 1,
              borderRadius: 18,
              paddingVertical: 12,
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Text style={{ color: theme.textSecondary, fontWeight: '600', fontSize: 13 }}>
              {label}
            </Text>
            <RingProgress
              size={60}
              strokeWidth={5}
              color={color}
              trackColor={color + '2A'}
              progress={target ? value / target : 0}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ fontWeight: '700', color: theme.textPrimary, fontSize: 14, maxWidth: 46 }}
              >
                {Math.round(value)}g
              </Text>
            </RingProgress>
            <Text style={[ui.small, { color: theme.textSecondary }]}>
              {target ? 'of ' + target + ' g' : 'Logged'}
            </Text>
          </View>
        ))}
      </View>

      {planDays.length > 0 ? (
        <MealWeek
          key={plan?.id ?? 'demo'}
          days={planDays}
          plan={plan}
          logging={loggingId}
          onChangeDay={setViewingToday}
          onLog={handleLogPlannedMeal}
        />
      ) : (
        <Text style={{ color: theme.textSecondary, lineHeight: 20, marginBottom: 16 }}>
          {!eligible
            ? 'General tracking is on. You can record today’s meals below.'
            : isDemoSession
              ? 'No matching week for these exclusions. Keep your restrictions and use manual tracking.'
              : planError || 'Personalising your meals…'}
        </Text>
      )}
      {!!planError && eligible && !isDemoSession && !planDays.length && (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setAttempt((n) => n + 1)}
          style={{ paddingVertical: 12, marginBottom: 12 }}
        >
          <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>Retry loading meals</Text>
        </TouchableOpacity>
      )}

      {canEnter && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Logged today</Text>
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: theme.contrastBg }]}
              onPress={() => setShowAddForm((prev) => !prev)}
            >
              <Ionicons name={showAddForm ? 'close' : 'add'} size={15} color={theme.onContrast} />
              <Text style={[styles.addBtnText, { color: theme.onContrast }]}>
                {showAddForm ? 'Cancel' : 'Log Meal'}
              </Text>
            </TouchableOpacity>
          </View>

          {showAddForm ? (
            <View
              style={[
                styles.formCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.catRow}>
                {(['Breakfast', 'Lunch', 'Snack', 'Dinner'] as const).map((cat) => {
                  const active = mealCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: active ? theme.contrastBg : theme.bgElevated,
                        },
                      ]}
                      onPress={() => setMealCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.catChipText,
                          {
                            color: active ? theme.onContrast : theme.textSecondary,
                          },
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {!isDemoSession ? (
                <View style={styles.datasetSearchBlock}>
                  <TextInput
                    value={foodQuery}
                    onChangeText={setFoodQuery}
                    placeholder="Search idli, banana, chicken…"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.bgElevated,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                  <TextInput
                    value={grams}
                    onChangeText={setGrams}
                    placeholder="Portion in grams"
                    accessibilityLabel="Portion in grams"
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.bgElevated,
                        color: theme.textPrimary,
                        borderColor: theme.border,
                      },
                    ]}
                  />
                  <Text style={{ color: theme.textMuted }}>Tap a food to log {grams || '…'} g</Text>
                  {foodResults.slice(0, 4).map((f) => (
                    <TouchableOpacity
                      key={f.id}
                      style={[
                        styles.foodResultRow,
                        {
                          backgroundColor: theme.bgElevated,
                          borderColor: theme.border,
                        },
                      ]}
                      onPress={() => handleLogFoodFromDataset(f)}
                      disabled={loggingId === f.id}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.foodResultName, { color: theme.textPrimary }]}>
                          {f.name}
                        </Text>
                        <Text style={[styles.foodResultMeta, { color: theme.textSecondary }]}>
                          {Math.round(f.calories_per_ref)} kcal / {f.reference_grams}g • P{' '}
                          {f.protein_g}g
                        </Text>
                      </View>
                      <Text style={[styles.addFoodTag, { color: theme.accent }]}>
                        {loggingId === f.id ? '...' : '+ Add'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}

              <Text style={[styles.customDivider, { color: theme.textMuted }]}>
                OR ENTER CUSTOM MEAL
              </Text>

              <TextInput
                value={mealName}
                onChangeText={setMealName}
                placeholder="Meal name (e.g. Puttu)"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.bgElevated,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  },
                ]}
              />
              <Text style={{ color: theme.textSecondary }}>Optional nutrients in grams</Text>
              <View style={styles.formRow}>
                {['Protein', 'Carbs', 'Fat'].map((label, index) => (
                  <TextInput
                    key={label}
                    placeholder={label}
                    accessibilityLabel={label}
                    placeholderTextColor={theme.textMuted}
                    keyboardType="decimal-pad"
                    value={macros[index]}
                    onChangeText={(v) =>
                      setMacros((prev) => prev.map((s, i) => (i === index ? v : s)))
                    }
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        color: theme.textPrimary,
                        borderColor: theme.border,
                        backgroundColor: theme.bgElevated,
                      },
                    ]}
                  />
                ))}
              </View>
              <View style={styles.formRow}>
                <TextInput
                  value={mealCalories}
                  onChangeText={setMealCalories}
                  keyboardType="numeric"
                  placeholder="Calories"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.input,
                    {
                      flex: 1,
                      backgroundColor: theme.bgElevated,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                    },
                  ]}
                />
                <TouchableOpacity
                  style={[styles.saveMealBtn, { backgroundColor: theme.accent }]}
                  onPress={handleQuickAdd}
                >
                  <Text style={[styles.saveMealText, { color: theme.onAccent }]}>Add Meal</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          <View style={styles.mealsList}>
            {meals.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  No meals logged yet today. Tap Log above or use Food Scanner.
                </Text>
              </View>
            ) : (
              meals.map((meal) => (
                <TouchableOpacity
                  key={meal.id}
                  style={[
                    styles.mealCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: meal.completed ? theme.accent : theme.border,
                    },
                  ]}
                  onPress={isDemoSession ? () => toggleMealCompleted(meal.id) : undefined}
                  activeOpacity={0.82}
                >
                  <View style={styles.mealLeft}>
                    <View
                      style={[
                        styles.checkBox,
                        { borderColor: theme.borderLight },
                        meal.completed && {
                          backgroundColor: theme.accent,
                          borderColor: theme.accent,
                        },
                      ]}
                    >
                      {meal.completed ? (
                        <Ionicons name="checkmark" size={14} color={theme.onAccent} />
                      ) : null}
                    </View>
                    <View style={styles.mealInfo}>
                      <View style={styles.mealTop}>
                        <Text style={[styles.mealCat, { color: theme.textSecondary }]}>
                          {meal.category}
                        </Text>
                        <Text style={[styles.mealTime, { color: theme.textMuted }]}>
                          {meal.time}
                        </Text>
                      </View>
                      <Text style={[styles.mealName, { color: theme.textPrimary }]}>
                        {meal.name}
                      </Text>
                      <Text style={[styles.mealMacros, { color: theme.textSecondary }]}>
                        P {meal.proteinG}g • C {meal.carbsG}g • F {meal.fatG}g
                      </Text>
                    </View>
                  </View>
                  <View style={styles.mealRightCol}>
                    <Text style={[styles.mealCal, { color: theme.textPrimary }]}>
                      {meal.calories} kcal
                    </Text>
                    {!isDemoSession ? (
                      <TouchableOpacity
                        onPress={() =>
                          deleteMealEntry(meal.id).catch(() => Alert.alert('Could not remove meal'))
                        }
                        hitSlop={8}
                      >
                        <Ionicons name="trash-outline" size={15} color={theme.textMuted} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scanChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  scanChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  formCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  datasetSearchBlock: {
    gap: 6,
  },
  foodResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    gap: SPACING.sm,
  },
  foodResultName: {
    fontSize: 13,
    fontWeight: '700',
  },
  foodResultMeta: {
    fontSize: 11,
    marginTop: 1,
  },
  addFoodTag: {
    fontSize: 12,
    fontWeight: '800',
  },
  customDivider: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    textAlign: 'center',
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    height: 44,
    fontSize: 14,
  },
  formRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  saveMealBtn: {
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
  },
  saveMealText: {
    fontSize: 13,
    fontWeight: '800',
  },
  catRow: {
    flexDirection: 'row',
    gap: 6,
  },
  catChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  catChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  mealsList: { gap: SPACING.sm },
  emptyCard: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  mealCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  mealLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealInfo: { flex: 1 },
  mealTop: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  mealCat: {
    fontSize: 11,
    fontWeight: '700',
  },
  mealTime: { fontSize: 11 },
  mealName: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  mealMacros: {
    fontSize: 11,
    marginTop: 2,
  },
  mealRightCol: {
    alignItems: 'flex-end',
    gap: 6,
    marginLeft: SPACING.sm,
  },
  mealCal: {
    fontSize: 13,
    fontWeight: '800',
  },
});
