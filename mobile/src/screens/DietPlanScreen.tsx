import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { BackendFoodItem, MealCategory } from '../types/health';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { useAppContext } from '../context/AppContext';
import { RecipeDetails } from '../components/RecipeDetails';
import { SegmentedControl } from '../components/SegmentedControl';
import { previewWeek, localNames } from '../services/recipeWeek';
import { apiSearchFoods } from '../services/backendApi';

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
    curatedFoods,
    meals,
    toggleMealCompleted,
    deleteMealEntry,
    addCustomMeal,
  } = useAppContext();

  const today = (new Date().getDay() + 6) % 7;
  const [day, setDay] = useState(today);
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

  const [menu,setMenu] = useState<'Kerala'|'My plan'>('Kerala');
  const regional = menu === 'Kerala';
  const preview = regional || isDemoSession || (!!activePlan && !activePlan.plan_json.engine);
  const planDays = useMemo(() => preview ? previewWeek(profile, regional) : activePlan?.plan_json.days ?? [],
    [preview, profile, activePlan, regional]);
  const selected = planDays.find(d=>d.day_index===day);
  const plannedTodayMeals = (['breakfast', 'lunch', 'snack', 'dinner'] as const)
    .flatMap(key => selected?.meals[key] ? [{
      key, category: (key.charAt(0).toUpperCase()+key.slice(1)) as MealCategory,
      ...selected.meals[key],
    }] : []);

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

  const handleLogPlannedMeal = async (pm: (typeof plannedTodayMeals)[number]) => {
    setLoggingId(pm.key);
    try {
      await addCustomMeal({
        foodId: preview && !regional ? null : pm.food_id,
        name: pm.name,
        category: pm.category,
        amountG: pm.amount_g,
        calories: Math.round(pm.calories),
        proteinG: Math.round(pm.protein_g),
        carbsG: Math.round(pm.carbs_g),
        fatG: Math.round(pm.fats_g),
        source: preview && !regional ? 'user-provided' : 'curated',
      });
    } catch {
      Alert.alert('Meal Log Failed', 'Could not log planned meal.');
    } finally {
      setLoggingId(null);
    }
  };

  return (
    <ScreenContainer
      title="Diet Plan"
      subtitle="Daily calorie budget & macro balance"
      hasFloatingDock
      showThemeToggle
      rightElement={
        <TouchableOpacity
          style={[styles.scanChip, { backgroundColor: theme.accent }]}
          onPress={() => navigation.navigate('FoodScanner')}
        >
          <Ionicons name="scan-outline" size={15} color={theme.onAccent} />
          <Text style={[styles.scanChipText, { color: theme.onAccent }]}>Scan</Text>
        </TouchableOpacity>
      }
    >
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <RingProgress
          size={112}
          strokeWidth={10}
          progress={calorieProgress}
          color={theme.accent}
        >
          <Text style={[styles.calVal, { color: theme.textPrimary }]}>{totals.calories}</Text>
          <Text style={[styles.calSub, { color: theme.textSecondary }]}>kcal</Text>
        </RingProgress>

        <View style={styles.macrosCol}>
          <Text style={[styles.budgetText, { color: theme.textSecondary }]}>
            {profile.calorieGoal ? `Target ${profile.calorieGoal} • ` : 'Intake today'}
            <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>
              {profile.calorieGoal
                ? `${Math.max(0, profile.calorieGoal - totals.calories)} left`
                : ''}
            </Text>
          </Text>

          <MacroBar
            label="Protein"
            value={totals.protein}
            target={profile.proteinGoalG}
            color={theme.accent}
          />
          <MacroBar
            label="Carbs"
            value={totals.carbs}
            target={profile.carbsGoalG}
            color={theme.barMuted}
          />
          <MacroBar
            label="Fats"
            value={totals.fat}
            target={profile.fatGoalG}
            color={theme.textSecondary}
          />
        </View>
      </View>

      <View style={{gap:10,marginBottom:18}}>
        <SegmentedControl options={['Kerala','My plan'] as const} value={menu} onChange={setMenu}/>
        {regional && <Text style={{color:theme.textSecondary,lineHeight:19}}>
          {isDemoSession ? 'Sample Kerala week.' : 'Kerala suggestions use your calorie goal. Logging saves a meal for today without replacing your saved plan.'}
        </Text>}
      </View>
      {preview && !plannedTodayMeals.length && <Text style={{color:theme.textSecondary,marginBottom:18}}>
        No matching week for these settings. Check your profile or use manual tracking. Keep your food exclusions.
      </Text>}
      {plannedTodayMeals.length > 0 ? (
        <View style={styles.planSection}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            {day === today ? 'Recommended Today' : 'Weekly meal plan'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 4, marginVertical: 10 }}>
            {planDays.map((d) => (
              <TouchableOpacity
                key={d.day_index}
                onPress={() => setDay(d.day_index)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 14,
                  backgroundColor: day === d.day_index ? theme.accent : theme.surface,
                }}
              >
                <Text
                  style={{
                    textAlign: 'center',
                    fontWeight: '700',
                    fontSize: 12,
                    color: day === d.day_index ? theme.onAccent : theme.textPrimary,
                  }}
                >
                  {d.day_name.slice(0, 3)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {preview && !regional && <Text style={{color:theme.textSecondary,lineHeight:19}}>
            {isDemoSession ? 'Sample menu using the demo calorie goal.' : 'Local meal preview. Your saved plan uses the earlier catalogue.'}
          </Text>}
          {selected && selected.daily_protein != null && (
            <View style={{backgroundColor:theme.surfaceAlt,borderRadius:16,padding:14,gap:5}}>
              <Text style={{fontWeight:'800',color:theme.textPrimary}}>
                {selected.day_name} · {Math.round(selected.estimated_calories)} kcal
              </Text>
              <Text style={{color:theme.textSecondary,fontSize:13,lineHeight:19}}>
                Protein {Math.round(selected.daily_protein)} g · Carbs {Math.round(selected.daily_carbs ?? 0)} g · Fat {Math.round(selected.daily_fats ?? 0)} g
              </Text>
              <Text style={{color:theme.textSecondary,fontSize:12}}>Recipe estimates from IFCT 2017 and USDA</Text>
            </View>
          )}
          {regional && <Text style={{color:theme.textSecondary,fontSize:12,lineHeight:18}}>
            Adapted from <Text accessibilityRole="link" style={{textDecorationLine:'underline'}} onPress={()=>Linking.openURL('https://huggingface.co/datasets/Fathi7ma/kerala-recipes')}>Fathi7ma / Kerala Recipes</Text> (<Text accessibilityRole="link" style={{textDecorationLine:'underline'}} onPress={()=>Linking.openURL('https://creativecommons.org/licenses/by/4.0/')}>CC BY 4.0</Text>). Portions and ingredients vary. Check all ingredients, oils and seasonings for allergies.
          </Text>}
          {day !== today && (
            <Text style={{ color: theme.textSecondary }}>
              Logging a meal adds it to today’s intake.
            </Text>
          )}
          <View style={styles.mealsList}>
            {plannedTodayMeals.map((pm) => (
              <View
                key={pm.key}
                style={[
                  styles.planCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.mealInfo}>
                  <Text style={[styles.mealCat, { color: theme.textSecondary }]}>
                    {pm.category} • {Math.round(pm.amount_g)}g
                  </Text>
                  <Text style={[styles.mealName, { color: theme.textPrimary }]}>
                    {pm.name}
                  </Text>
                  {localNames.has(pm.food_id) && <Text style={{color:theme.textSecondary,fontSize:13,lineHeight:21}}>{localNames.get(pm.food_id)}</Text>}
                  <Text style={[styles.mealMacros, { color: theme.textSecondary }]}>
                    {Math.round(pm.calories)} kcal • P {Math.round(pm.protein_g)}g • C{' '}
                    {Math.round(pm.carbs_g)}g • F {Math.round(pm.fats_g)}g
                  </Text>
                  <RecipeDetails key={pm.food_id} meal={pm} />
                </View>
                <TouchableOpacity
                  style={[styles.logPlanBtn, { backgroundColor: theme.accent }]}
                  onPress={() => handleLogPlannedMeal(pm)}
                  disabled={loggingId === pm.key}
                >
                  <Text style={[styles.logPlanText, { color: theme.onAccent }]}>
                    {loggingId === pm.key ? '...' : 'Log'}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Logged Meals</Text>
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
                placeholder="Search meals (idli, paneer, chicken…)"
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
              <Text style={{ color: theme.textMuted }}>
                Tap a food to log {grams || '…'} g
              </Text>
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
                      {f.protein_g}g · {f.source === 'IFCT17+USDA-SR' ? 'IFCT + USDA' : f.source}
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
            placeholder="Meal name (e.g. Tuna Wrap)"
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
                      deleteMealEntry(meal.id).catch(() =>
                        Alert.alert('Could not remove meal')
                      )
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
    </ScreenContainer>
  );
}

function MacroBar({
  label,
  value,
  target,
  color,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
}) {
  const { theme } = useAppContext();
  const pct = !target ? 0 : Math.min(100, Math.round((value / Math.max(1, target)) * 100));
  return (
    <View style={styles.macroRow}>
      <View style={styles.macroLabels}>
        <Text style={[styles.macroName, { color: theme.textSecondary }]}>{label}</Text>
        <Text style={[styles.macroNums, { color: theme.textPrimary }]}>
          {value}g{target ? ` / ${target}g` : ''}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: theme.surfaceAlt }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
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
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  calVal: {
    fontSize: 20,
    fontWeight: '800',
  },
  calSub: { fontSize: 11 },
  macrosCol: {
    flex: 1,
    gap: 8,
  },
  budgetText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  macroRow: { gap: 4 },
  macroLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroName: {
    fontSize: 11,
    fontWeight: '600',
  },
  macroNums: {
    fontSize: 11,
    fontWeight: '700',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  planSection: {
    marginBottom: SPACING.xl,
    gap: SPACING.sm,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  logPlanBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  logPlanText: {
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
