import { ui, WeekStrip } from './Studio';
import React, { useEffect, useState } from 'react';
import { Image, AppState, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';
import { BackendPlan, BackendPlanDay, BackendPlanMeal } from '../types/health';
import { canLogDay, localDayIndex, MealSlot, mealSlots } from '../services/recipeWeek';
import { todayIsoDate } from '../services/backendApi';

// Illustrative photos are grouped by the main dish. Recipe data supplies all values.
const dishes = [
  require('../../assets/studio/dish-0.jpg'),
  require('../../assets/studio/dish-1.jpg'),
  require('../../assets/studio/dish-2.jpg'),
  require('../../assets/studio/dish-3.jpg'),
  require('../../assets/studio/dish-4.jpg'),
  require('../../assets/studio/dish-5.jpg'),
  require('../../assets/studio/dish-6.jpg'),
  require('../../assets/studio/dish-7.jpg'),
  require('../../assets/studio/dish-8.jpg'),
  require('../../assets/studio/dish-9.jpg'),
  require('../../assets/studio/dish-10.jpg'),
  require('../../assets/studio/dish-11.jpg'),
  require('../../assets/studio/dish-12.jpg'),
  require('../../assets/studio/dish-13.jpg'),
  require('../../assets/studio/dish-14.jpg'),
  require('../../assets/studio/dish-15.jpg'),
];
function dishFor(name: string) {
  const names = [
    /puttu/i,
    /idli/i,
    /dosa/i,
    /appam/i,
    /idiyappam/i,
    /chap/i,
    /sardine|fish|ayala/i,
    /chicken/i,
    /choru|rice with/i,
    /kanji/i,
    /upma/i,
    /pathiri/i,
    /papaya|mango|sapota|pineapple/i,
    /banana|aval/i,
    /jackfruit/i,
    /guava/i,
  ];
  const i = names.findIndex((re) => re.test(name));
  return dishes[i < 0 ? 12 : i];
}

interface Props {
  days: BackendPlanDay[];
  plan?: BackendPlan | null;
  showWorkout?: boolean;
  logging?: string | null;
  onLog?: (slot: MealSlot, meal: BackendPlanMeal, day: number) => void;
  onChangeDay?: (today: boolean) => void;
}

export function MealWeek({ days, plan, showWorkout, logging, onLog, onChangeDay }: Props) {
  const { theme, meals, profile } = useAppContext();
  const [details, setDetails] = useState(false);
  const [index, setIndex] = useState(() => localDayIndex());
  const [date, setDate] = useState(() => todayIsoDate());
  const today = canLogDay(index);
  useEffect(() => {
    function checkDate() {
      const next = todayIsoDate();
      if (next !== date) {
        setDate(next);
        setIndex(localDayIndex());
      }
    }
    const subscription = AppState.addEventListener('change', checkDate);
    const timer = setInterval(checkDate, 15000);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [date]);
  useEffect(() => {
    onChangeDay?.(today);
  }, [today, onChangeDay]);

  const day = days.find((item) => item.day_index === index);
  if (!day) return null;
  const ink = { color: theme.textPrimary };
  const muted = { color: theme.textSecondary, fontSize: 13, lineHeight: 19 };
  const adapted = plan?.plan_json.adaptation?.includes('meal similarity');
  const gaps = [
    { label: 'Protein', planned: day.daily_protein, target: profile.proteinGoalG },
    { label: 'Carbs', planned: day.daily_carbs, target: profile.carbsGoalG },
    { label: 'Fat', planned: day.daily_fats, target: profile.fatGoalG },
  ].flatMap(({ label, planned, target }) => {
    if (!planned || !target || Math.abs(planned - target) <= target * 0.1) return [];
    return [
      label +
        ' ' +
        Math.abs(Math.round(planned) - Math.round(target)) +
        ' g ' +
        (planned < target ? 'below' : 'above'),
    ];
  });
  const schedule = plan?.plan_json.sleep_schedule;
  return (
    <View style={{ gap: 12, marginBottom: 20 }}>
      <View style={ui.row}>
        <Text style={[ui.title, ink]}>{today ? 'Today’s meals' : day.day_name + ' meals'}</Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ expanded: details }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
          hitSlop={8}
          onPress={() => setDetails(!details)}
        >
          <Text style={{ color: theme.accentInk, fontSize: 13, fontWeight: '600' }}>Plan details</Text>
          <Ionicons name={details ? 'chevron-up' : 'chevron-down'} size={14} color={theme.accentInk} />
        </TouchableOpacity>
      </View>
      <WeekStrip index={index} select={setIndex} />
      {details && (
        <View style={{ backgroundColor: theme.surface, padding: 15, borderRadius: 18, gap: 7 }}>
          <Text style={[ink, { fontWeight: '700' }]}>
            {profile.goal} ·{' '}
            {profile.dietPreference === 'any'
              ? 'Balanced'
              : profile.dietPreference.replace('_', '-')}
          </Text>
          <Text style={muted}>
            {!plan
              ? 'Quick demo · Sample week'
              : plan.plan_json.engine === 'gemini'
                ? 'Gemini helped select these meals.'
                : adapted
                  ? 'Based on meals you logged.'
                  : 'Based on your profile and food preferences.'}
          </Text>
          <Text style={[ink, { fontWeight: '600' }]}>
            Planned · {Math.round(day.estimated_calories)} kcal
          </Text>
          <Text style={muted}>
            Protein {Math.round(day.daily_protein ?? 0)} g · Carbs{' '}
            {Math.round(day.daily_carbs ?? 0)} g · Fat {Math.round(day.daily_fats ?? 0)} g
          </Text>
          {!!profile.calorieGoal && (
            <Text style={muted}>
              Target · {profile.calorieGoal} kcal · P {profile.proteinGoalG} g · C{' '}
              {profile.carbsGoalG} g · F {profile.fatGoalG} g
            </Text>
          )}
          {!!gaps.length && <Text style={muted}>{gaps.join(' · ')}</Text>}
          {!!plan?.plan_json.rationale?.length && (
            <>
              <Text style={[ink, { fontWeight: '700' }]}>Why these meals?</Text>
              {plan.plan_json.rationale.map((line) => (
                <Text key={line} style={muted}>
                  {line}
                </Text>
              ))}
              <Text style={muted}>
                {plan.plan_json.optimised_days === 7
                  ? 'Portions aim to match your macros while keeping daily calories steady.'
                  : 'Some meals use standard portions based on your calorie target.'}
              </Text>
            </>
          )}
        </View>
      )}
      {!today && <Text style={muted}>Preview only. You can log meals for today.</Text>}
      {mealSlots.map((slot) => {
        const meal = day.meals[slot];
        const logged =
          today &&
          meals.some(
            (m) => m.completed && m.foodId === meal.food_id && m.category.toLowerCase() === slot,
          );
        return (
          <View
            key={slot}
            style={{
              flexDirection: 'row',
              gap: 10,
              alignItems: 'center',
              borderRadius: 18,
              padding: 12,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <Image
              source={dishFor(meal.name)}
              style={{ width: 58, height: 58, borderRadius: 29 }}
              accessible={false}
            />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[muted, { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 }]}>
                {slot.toUpperCase()} · {Math.round(meal.amount_g)} g
              </Text>
              <Text style={[ink, { fontSize: 15, fontWeight: '600' }]}>{meal.name}</Text>
              <Text style={muted}>
                {Math.round(meal.calories)} kcal · P {Math.round(meal.protein_g)}g · C{' '}
                {Math.round(meal.carbs_g)}g · F {Math.round(meal.fats_g)}g
              </Text>
            </View>
            {onLog &&
              today &&
              (logged ? (
                <Ionicons
                  accessibilityLabel="Logged"
                  name="checkmark-circle"
                  color={theme.accentInk}
                  size={26}
                />
              ) : (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={'Log ' + meal.name}
                  disabled={!!logging}
                  onPress={() => onLog(slot, meal, day.day_index)}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.accentSoft,
                  }}
                >
                  <Ionicons
                    name={logging === slot ? 'hourglass-outline' : 'add'}
                    size={22}
                    color={theme.accentInk}
                  />
                </TouchableOpacity>
              ))}
          </View>
        );
      })}
      {showWorkout && (
        <View style={{ backgroundColor: theme.surfaceAlt, borderRadius: 16, padding: 14, gap: 6 }}>
          <Text style={[ink, { fontWeight: '800' }]}>
            {day.is_rest_day ? 'Rest day' : 'Workout'}
          </Text>
          {!day.is_rest_day && (
            <Text style={muted}>{day.workout.map((ex) => ex.name).join(' · ')}</Text>
          )}
          <Text style={muted}>
            Water {day.water_target_ml} ml · Sleep{' '}
            {schedule ? schedule.bed + ' – ' + schedule.wake : day.sleep_target_hours + ' h'}
          </Text>
        </View>
      )}
      <Text style={muted}>
        Photos are illustrative. Portions are estimates. Check for allergens before eating.
      </Text>
    </View>
  );
}
