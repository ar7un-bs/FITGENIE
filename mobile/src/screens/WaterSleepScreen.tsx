import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'WaterSleep'>;

const SLEEP_PRESETS = [6.0, 7.0, 7.5, 8.0, 9.0] as const;

export function WaterSleepScreen({ navigation }: Props) {
  const { theme, profile, activePlan, metricsSummary, waterMl, waterLog, sleepHours, addWater, logSleep } =
    useAppContext();

  const general = profile.safetyFlags.length>0 || profile.age<18;
  const schedule = metricsSummary?.sleep_schedule ?? activePlan?.plan_json.sleep_schedule;
  const forecast = metricsSummary?.sleep_forecast_hours;
  const nights = metricsSummary?.sleep_nights;
  const hot = profile.dietaryPrefs?.hot_environment === true;
  const [draftSleep, setDraftSleep] = useState<number>(sleepHours || profile.sleepGoalHours);
  const [savingSleep, setSavingSleep] = useState(false);
  const [sleepSaved, setSleepSaved] = useState(false);

  const waterProgress = Math.min(1, waterMl / Math.max(1, profile.waterGoalMl));
  const sleepProgress = Math.min(1, sleepHours / Math.max(1, profile.sleepGoalHours));

  const handleWater = async (delta: number) => {
    try {
      await addWater(delta);
    } catch {
      Alert.alert('Hydration Sync Failed', 'Could not update water log.');
    }
  };

  const handleSaveSleep = async () => {
    setSavingSleep(true);
    setSleepSaved(false);
    try {
      await logSleep(draftSleep);
      setSleepSaved(true);
    } catch {
      Alert.alert('Sleep Sync Failed', 'Could not log sleep hours.');
    } finally {
      setSavingSleep(false);
    }
  };

  return (
    <ScreenContainer
      title="Water & Sleep"
      subtitle="Daily hydration & sleep recovery logs"
      onBack={() => navigation.goBack()}
      showThemeToggle
    >
      <View
        style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <View style={styles.cardHeader}>
          <View>
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
              Hydration Tracker
            </Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              {general ? 'Tracking only' : `Goal ${(profile.waterGoalMl / 1000).toFixed(2)} L / day`}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
            <Ionicons name="water-outline" size={14} color={theme.textPrimary} />
            <Text style={[styles.badgeText, { color: theme.textPrimary }]}>
              {general ? 'Log' : Math.round(waterProgress * 100)+'%'}
            </Text>
          </View>
        </View>

        {!general && nights !== undefined && (
          <View style={{ backgroundColor: theme.surfaceAlt, padding: 14, borderRadius: 16, gap: 5 }}>
            <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>
              {profile.activityLevel} · {hot ? 'Regular heat exposure' : 'No extra heat adjustment'}
            </Text>
            <Text style={{ color: theme.textSecondary, lineHeight: 19 }}>
              Estimated from your weight, activity and heat setting. Your actual needs can vary.
            </Text>
          </View>
        )}
        <View style={styles.waterRow}>
          <RingProgress
            size={118}
            strokeWidth={11}
            progress={general ? 0 : waterProgress}
            color={theme.accent}
          >
            <Text style={[styles.waterVal, { color: theme.textPrimary }]}>
              {(waterMl / 1000).toFixed(2)}
            </Text>
            <Text style={[styles.waterUnit, { color: theme.textSecondary }]}>Liters</Text>
          </RingProgress>

          <View style={styles.waterActions}>
            <Text style={[styles.waterRemaining, { color: theme.textSecondary }]}>
              {general ? 'Log a drink' : `${Math.max(0,profile.waterGoalMl-waterMl)} ml remaining`}
            </Text>
            <View style={styles.btnGrid}>
              <TouchableOpacity
                style={[styles.addWaterBtn, { backgroundColor: theme.accent }]}
                onPress={() => handleWater(250)}
              >
                <Text style={[styles.addWaterText, { color: theme.onAccent }]}>+250 ml</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.addWaterBtn, { backgroundColor: theme.contrastBg }]}
                onPress={() => handleWater(500)}
              >
                <Text style={[styles.addWaterText, { color: theme.onContrast }]}>+500 ml</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.undoBtn, { backgroundColor: theme.surfaceAlt }]}
              onPress={() => handleWater(-250)}
            >
              <Text style={[styles.undoText, { color: theme.textSecondary }]}>
                Undo last entry
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.logStrip}>
          {waterLog.slice(0, 6).map((entry) => (
            <View
              key={entry.id}
              style={[
                styles.logChip,
                { backgroundColor: theme.bgElevated, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.logAmount, { color: theme.textPrimary }]}>
                +{entry.amountMl}ml
              </Text>
              <Text style={[styles.logTime, { color: theme.textMuted }]}>{entry.time}</Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <View style={styles.cardHeader}>
          <View>
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Sleep Log</Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              {general ? 'Tracking only' : `Target ${profile.sleepGoalHours} hrs / night`}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: theme.contrastBg }]}>
            <Ionicons name="moon" size={13} color={theme.onContrast} />
            <Text style={[styles.badgeText, { color: theme.onContrast }]}>
              {general ? 'Log' : Math.round(sleepProgress * 100)+'%'}
            </Text>
          </View>
        </View>

        {!general && nights !== undefined && (
          <View style={{ backgroundColor: theme.surfaceAlt, padding: 14, borderRadius: 16, gap: 5 }}>
            <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>
              {forecast == null ? 'Learn your sleep pattern' : 'Next night estimate · ' + forecast.toFixed(1) + ' h'}
            </Text>
            <Text style={{ color: theme.textSecondary, lineHeight: 19 }}>
              {forecast == null
                ? 'Log sleep on three separate days in two weeks to see a forecast. ' + nights + ' of 3 logged.'
                : 'Based on ' + nights + ' recent nights, with more weight on newer entries. Your goal also accounts for your age.'}
            </Text>
            {forecast != null && forecast < profile.sleepGoalHours && (
              <Text style={{ color: theme.textPrimary }}>Your usual sleep falls short of the goal. Try starting your wind-down earlier.</Text>
            )}
          </View>
        )}
        {!general && schedule && (
          <View style={{gap:5,marginBottom:12}}>
            <Text style={{color:theme.textPrimary,fontWeight:'700'}}>
              Bedtime {schedule.bed} · Wake up {schedule.wake}
            </Text>
            {!!activePlan?.plan_json.recommendations?.[0] && (
              <Text style={{color:theme.textSecondary}}>{activePlan.plan_json.recommendations[0]}</Text>
            )}
          </View>
        )}
        <View style={styles.sleepStepperRow}>
          <TouchableOpacity
            style={[styles.stepBtn, { backgroundColor: theme.surfaceAlt }]}
            onPress={() => {
              setDraftSleep((h) => Math.max(2, Number((h - 0.5).toFixed(1))));
              setSleepSaved(false);
            }}
          >
            <Ionicons name="remove" size={18} color={theme.textPrimary} />
          </TouchableOpacity>

          <View style={styles.sleepCenter}>
            <Text style={[styles.sleepBigVal, { color: theme.textPrimary }]}>
              {draftSleep.toFixed(1)} hrs
            </Text>
            <Text style={[styles.sleepLoggedSub, { color: theme.textSecondary }]}>
              {sleepHours ? `Logged today: ${sleepHours.toFixed(1)} hrs` : 'No entry today'}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.stepBtn, { backgroundColor: theme.surfaceAlt }]}
            onPress={() => {
              setDraftSleep((h) => Math.min(14, Number((h + 0.5).toFixed(1))));
              setSleepSaved(false);
            }}
          >
            <Ionicons name="add" size={18} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.presetRow}>
          {SLEEP_PRESETS.map((hr) => {
            const active = draftSleep === hr;
            return (
              <TouchableOpacity
                key={hr}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: active ? theme.contrastBg : theme.bgElevated,
                    borderColor: active ? theme.contrastBg : theme.border,
                  },
                ]}
                onPress={() => {
                  setDraftSleep(hr);
                  setSleepSaved(false);
                }}
              >
                <Text
                  style={[
                    styles.presetText,
                    { color: active ? theme.onContrast : theme.textSecondary },
                  ]}
                >
                  {hr}h
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[
            styles.saveSleepBtn,
            { backgroundColor: theme.accent, opacity: savingSleep ? 0.7 : 1 },
          ]}
          onPress={handleSaveSleep}
          disabled={savingSleep}
        >
          <Text style={[styles.saveSleepText, { color: theme.onAccent }]}>
            {savingSleep ? 'Saving Sleep...' : 'Log Sleep Duration'}
          </Text>
        </TouchableOpacity>

        {sleepSaved ? (
          <Text style={[styles.savedNote, { color: theme.accent }]}>
            Sleep duration synced to your habit log.
          </Text>
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  cardSub: {
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  waterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  waterVal: {
    fontSize: 22,
    fontWeight: '800',
  },
  waterUnit: { fontSize: 11 },
  waterActions: {
    flex: 1,
    gap: SPACING.sm,
  },
  waterRemaining: {
    fontSize: 12,
    fontWeight: '600',
  },
  btnGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  addWaterBtn: {
    flex: 1,
    borderRadius: RADIUS.pill,
    paddingVertical: 10,
    alignItems: 'center',
  },
  addWaterText: {
    fontSize: 13,
    fontWeight: '800',
  },
  undoBtn: {
    borderRadius: RADIUS.pill,
    paddingVertical: 8,
    alignItems: 'center',
  },
  undoText: {
    fontSize: 11,
    fontWeight: '600',
  },
  logStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  logChip: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  logAmount: {
    fontSize: 12,
    fontWeight: '700',
  },
  logTime: { fontSize: 10 },
  sleepStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.sm,
  },
  stepBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sleepCenter: {
    alignItems: 'center',
  },
  sleepBigVal: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  sleepLoggedSub: {
    fontSize: 12,
    marginTop: 2,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetChip: {
    flex: 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
  },
  saveSleepBtn: {
    borderRadius: RADIUS.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveSleepText: {
    fontSize: 14,
    fontWeight: '800',
  },
  savedNote: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
