import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { ScreenContainer } from '../components/ScreenContainer';
import { BrandMark } from '../components/BrandMark';
import { RingProgress } from '../components/RingProgress';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { SessionPhoto, ui } from '../components/Studio';
import { PROGRESS_DATA } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Dashboard'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function DashboardScreen() {
  const nav = useNavigation<Nav>();
  const {
    theme: t,
    profile: p,
    isDemoSession: demo,
    avatarUri,
    progressSeries,
    stepsToday,
    waterMl,
    sleepHours,
    activePlan,
    meals,
    exercises,
  } = useAppContext();
  const calories = meals.reduce((sum, m) => sum + (m.completed ? m.calories : 0), 0);
  const done = exercises.filter((e) => e.completed).length;
  const day = (new Date().getDay() + 6) % 7;
  const rest =
    activePlan?.plan_json.days[day]?.is_rest_day ??
    (demo &&
      !Array.from({ length: p.availableDays }, (_, i) =>
        Math.floor((7 * i) / p.availableDays),
      ).includes(day));
  const tracking = p.age < 18 || p.safetyFlags.length > 0;
  const ratio = demo
    ? stepsToday / Math.max(p.stepGoal, 1)
    : tracking
      ? 0
      : waterMl / Math.max(p.waterGoalMl, 1);
  const card = [ui.card, { backgroundColor: t.surface, borderColor: t.border }];
  const ink = { color: t.textPrimary },
    sub = { color: t.textSecondary };
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const date = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('-');
    return {
      label: 'SMTWTFS'[d.getDay()],
      value: demo
        ? PROGRESS_DATA.Weekly.steps[i]
        : i === 6
          ? waterMl
          : (progressSeries.find((v) => v.date === date)?.water_ml ?? 0),
    };
  });
  const max = Math.max(1, ...week.map((d) => d.value));
  const actions = [
    ['scan-outline', 'Scan food', '#FFE3CD', '#A04A25', () => nav.navigate('FoodScanner')],
    ['water-outline', 'Water & sleep', '#D7EDFA', '#286581', () => nav.navigate('WaterSleep')],
    ['body-outline', 'Posture check', '#E8E2FF', '#6A50A0', () => nav.navigate('PostureChecker')],
    ['pulse-outline', 'Body metrics', '#D4F5E6', '#096751', () => nav.navigate('HealthMetrics')],
  ] as const;
  const stats = [
    [
      'Workout',
      rest ? 'Rest day' : exercises.length ? done + ' / ' + exercises.length : '—',
      t.accent,
      () => nav.navigate('WorkoutPlan'),
    ],
    ['Calories', Math.round(calories) + ' kcal', '#EB8C61', () => nav.navigate('DietPlan')],
    ['Water', (waterMl / 1000).toFixed(2) + ' L', '#569AC9', () => nav.navigate('WaterSleep')],
    [
      'Sleep',
      sleepHours ? sleepHours.toFixed(1) + ' h' : '—',
      '#9E8FCE',
      () => nav.navigate('WaterSleep'),
    ],
  ] as const;
  return (
    <ScreenContainer hasFloatingDock contentStyle={{ paddingTop: 16, gap: 15 }}>
      <View style={[ui.row, { marginBottom: 3 }]}>
        <TouchableOpacity
          accessibilityLabel="Profile and settings"
          onPress={() => nav.navigate('MenuHub')}
          style={{
            backgroundColor: t.accent,
            width: 45,
            height: 45,
            borderRadius: 23,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {avatarUri ? (
            <Image
              source={{ uri: avatarUri }}
              style={{ width: 45, height: 45, borderRadius: 23 }}
            />
          ) : (
            <BrandMark color={t.onAccent} size={25} />
          )}
        </TouchableOpacity>
        <View style={{ flex: 1, gap: 3 }}>
          <Text
            numberOfLines={1}
            style={[ink, { fontSize: 23, fontWeight: '700', letterSpacing: -0.8 }]}
          >
            Hi, {p.name.trim().split(' ')[0] || 'there'}
          </Text>
          <Text style={[sub, ui.small]}>
            {demo ? 'Quick demo · ' : ''}
            {new Date().toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'short',
            })}
          </Text>
        </View>
        <ThemeToggleButton />
      </View>
      <View style={card}>
        <TouchableOpacity style={ui.row} onPress={() => nav.navigate('ProgressTracking')}>
          <Text style={[ui.title, ink]}>Today’s progress</Text>
          <Ionicons name="arrow-forward" color={t.accent} size={19} />
        </TouchableOpacity>
        <View style={[ui.row, { marginTop: 14, gap: 19 }]}>
          <TouchableOpacity
            onPress={() => (demo ? nav.navigate('ProgressTracking') : nav.navigate('WaterSleep'))}
          >
            <RingProgress size={108} strokeWidth={9} progress={ratio} trackColor={t.accentSoft}>
              <Text style={[ink, { fontSize: 24, fontWeight: '700', letterSpacing: -1 }]}>
                {tracking ? waterMl : Math.round(100 * ratio) + '%'}
              </Text>
              <Text style={[ui.small, sub]}>
                {demo ? stepsToday.toLocaleString() + ' steps' : tracking ? 'ml' : 'Water'}
              </Text>
            </RingProgress>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            {stats.map(([label, value, color, go]) => (
              <TouchableOpacity
                key={label}
                onPress={go}
                style={[ui.row, { gap: 5, minHeight: 29 }]}
              >
                <View style={{ backgroundColor: color, width: 7, height: 7, borderRadius: 4 }} />
                <Text style={[ui.small, sub, { flex: 1 }]}>{label}</Text>
                <Text style={[ink, { fontWeight: '600', fontSize: 13 }]}>{value}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
      <SessionPhoto
        kind={rest ? 2 : 1}
        title={rest ? 'Recovery day' : exercises.length ? 'Today’s workout' : 'Your training'}
        caption={
          rest
            ? 'Take it easy'
            : exercises.length
              ? exercises.length + ' exercises · ' + p.workoutLevel
              : p.goal
        }
        action={rest ? 'View routine' : 'View workout'}
        onPress={() => nav.navigate('WorkoutPlan')}
      />
      <TouchableOpacity style={card} onPress={() => nav.navigate('ProgressTracking')}>
        <View style={ui.row}>
          <Text style={[ui.title, ink]}>{demo ? 'Weekly steps' : 'Weekly hydration'}</Text>
          <Text style={[ui.small, sub]}>Last 7 days</Text>
        </View>
        <View style={[ui.row, { marginTop: 14 }]}>
          {week.map(({ label, value }, i) => (
            <View key={i} style={{ alignItems: 'center', flex: 1, gap: 7 }}>
              <View
                style={{
                  width: 13,
                  height: 55,
                  borderRadius: 8,
                  backgroundColor: t.surfaceAlt,
                  justifyContent: 'flex-end',
                }}
              >
                <View
                  style={{
                    height: (55 * value) / max,
                    backgroundColor: i === 6 ? t.accent : t.mode === 'dark' ? '#4E8B80' : '#98D1BF',
                    borderRadius: 8,
                  }}
                />
              </View>
              <Text
                style={{
                  fontWeight: '600',
                  fontSize: 11,
                  color: i === 6 ? t.accent : t.textSecondary,
                }}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
      </TouchableOpacity>
      <View style={ui.row}>
        <Text style={[ui.title, ink]}>Quick actions</Text>
        <TouchableOpacity onPress={() => nav.navigate('MenuHub')}>
          <Text style={{ color: t.accent, fontWeight: '600' }}>All tools</Text>
        </TouchableOpacity>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {actions.map(([icon, label, bg, color, go]) => (
          <TouchableOpacity
            key={label}
            onPress={go}
            style={{
              flexGrow: 1,
              flexBasis: '46%',
              backgroundColor: t.surface,
              borderRadius: 18,
              padding: 11,
              flexDirection: 'row',
              gap: 9,
              alignItems: 'center',
            }}
          >
            <View style={{ backgroundColor: bg, padding: 9, borderRadius: 13 }}>
              <Ionicons name={icon} size={20} color={color} />
            </View>
            <Text style={[ink, { fontSize: 13, fontWeight: '600', flex: 1 }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScreenContainer>
  );
}
