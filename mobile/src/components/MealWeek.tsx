import React, { useEffect, useState } from 'react';
import { AppState, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';
import { BackendPlan, BackendPlanDay, BackendPlanMeal } from '../types/health';
import { canLogDay, localDayIndex, MealSlot, mealSlots } from '../services/recipeWeek';
import { todayIsoDate } from '../services/backendApi';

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
  ].flatMap(({label, planned, target}) => {
    if (!planned || !target || Math.abs(planned - target) <= target * 0.1) return [];
    return [label + ' ' + Math.abs(Math.round(planned) - Math.round(target)) + ' g ' +
      (planned < target ? 'below' : 'above')];
  });
  const schedule = plan?.plan_json.sleep_schedule;
  return (
    <View style={{ gap: 12, marginBottom: 20 }}>
      <Text style={[ink, { fontSize: 19, fontWeight: '800' }]}>Recommended meals</Text>
      <Text style={muted}>
        {!plan
          ? 'Sample week based on your demo profile.'
          : plan.plan_json.engine === 'gemini'
            ? 'Gemini helped choose meals that fit your preferences.'
            : adapted
              ? 'Personalised using the meals you logged.'
              : 'Portions matched to your daily goal and food preferences.'}
      </Text>
      <Text style={[ink, { fontWeight: '600', fontSize: 13 }]}>
        {profile.goal} · {profile.dietPreference === 'any' ? 'Balanced' : profile.dietPreference.replace('_', '-')} · {Math.round(profile.calorieGoal)} kcal/day
      </Text>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {days.map((d) => {
          const selected = index === d.day_index;
          const isToday = canLogDay(d.day_index);
          return (
            <TouchableOpacity
              key={d.day_index}
              accessibilityRole="button"
              accessibilityLabel={d.day_name + (isToday ? ', today' : '')}
              accessibilityState={{ selected }}
              onPress={() => setIndex(d.day_index)}
              style={{
                flex: 1,
                minHeight: 44,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? theme.accent : theme.surface,
                borderRadius: 13,
                borderWidth: 1,
                borderColor: isToday ? theme.accent : 'transparent',
              }}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: selected ? theme.onAccent : theme.textPrimary,
                }}
              >
                {d.day_name.slice(0, 3)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={{ backgroundColor: theme.surfaceAlt, borderRadius: 16, padding: 14, gap: 5 }}>
        <Text style={[ink, { fontWeight: '800' }]}>
          {today ? 'Today · ' : ''}
          {day.day_name} · {Math.round(day.estimated_calories)} kcal
        </Text>
        <Text style={muted}>
          Protein {Math.round(day.daily_protein ?? 0)} g · Carbs {Math.round(day.daily_carbs ?? 0)} g ·
          Fat {Math.round(day.daily_fats ?? 0)} g
        </Text>
        {!!plan?.plan_json.rationale?.length && gaps.length > 0 && (
          <Text style={muted}>Compared with targets · {gaps.join(' · ')}</Text>
        )}
        {!!plan?.plan_json.rationale?.length && (
          <>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: details }}
              onPress={() => setDetails(value => !value)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}>
              <Ionicons name={details ? 'chevron-up' : 'chevron-down'} size={16} color={theme.textPrimary} />
              <Text style={[ink, { fontWeight: '700' }]}>Why these meals?</Text>
            </TouchableOpacity>
            {details && (
              <View style={{ gap: 8 }}>
                {plan.plan_json.rationale.map(line => <Text key={line} style={muted}>{line}</Text>)}
                <Text style={muted}>
                  {plan.plan_json.optimised_days === 7
                    ? 'Portions aim to reduce macro differences while keeping daily calories steady.'
                    : 'Some meals use standard portions based on your calorie target.'}
                </Text>
                <Text style={[ink, { fontWeight: '600' }]}>
                  Daily targets · Protein {profile.proteinGoalG} g · Carbs {profile.carbsGoalG} g · Fat {profile.fatGoalG} g
                </Text>
              </View>
            )}
          </>
        )}
        {!today && onLog && <Text style={muted}>Preview only. You can log meals for today.</Text>}
      </View>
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
              padding: 15,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={[muted, { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 }]}>
                {slot.toUpperCase()} · {Math.round(meal.amount_g)} g
              </Text>
              <Text style={[ink, { fontSize: 16, fontWeight: '700' }]}>{meal.name}</Text>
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
                  color={theme.accent}
                  size={26}
                />
              ) : (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={'Log ' + meal.name}
                  disabled={!!logging}
                  onPress={() => onLog(slot, meal, day.day_index)}
                  style={{
                    paddingHorizontal: 15,
                    paddingVertical: 12,
                    borderRadius: 22,
                    backgroundColor: theme.accent,
                  }}
                >
                  <Text style={{ color: theme.onAccent, fontWeight: '800' }}>
                    {logging === slot ? '…' : 'Log'}
                  </Text>
                </TouchableOpacity>
              ))}
          </View>
        );
      })}
      {showWorkout && (
        <View style={{ backgroundColor: theme.surfaceAlt, borderRadius: 16, padding: 14, gap: 6 }}>
          <Text style={[ink, { fontWeight: '800' }]}>{day.is_rest_day ? 'Rest day' : 'Workout'}</Text>
          {!day.is_rest_day && <Text style={muted}>{day.workout.map((ex) => ex.name).join(' · ')}</Text>}
          <Text style={muted}>
            Water {day.water_target_ml} ml · Sleep{' '}
            {schedule ? schedule.bed + ' – ' + schedule.wake : day.sleep_target_hours + ' h'}
          </Text>
        </View>
      )}
      <Text style={muted}>Portions are estimates. Check for allergens before eating.</Text>
    </View>
  );
}
