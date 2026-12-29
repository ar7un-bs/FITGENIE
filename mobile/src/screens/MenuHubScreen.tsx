import { auth } from "../services/session";
import * as Picker from "expo-image-picker";
import { apiDeleteAccount, apiRequest, cloud } from "../services/backendApi";
import { saveLocalAvatar, removeLocalAvatar } from "../services/localAvatar";
import React, { useMemo, useState } from "react";
import {
  Alert,
  TextInput,
  Image,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  CompositeNavigationProp,
  useNavigation,
} from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { MainTabParamList, RootStackParamList } from "../types/navigation";
import { RADIUS, SPACING } from "../theme/colors";
import { ScreenContainer } from "../components/ScreenContainer";
import { useAppContext } from "../context/AppContext";

type MenuHubNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "MenuHub">,
  NativeStackNavigationProp<RootStackParamList>
>;

export function MenuHubScreen() {
  const navigation = useNavigation<MenuHubNavProp>();
  const {
    theme,
    themeMode,
    isDemoSession,
    updateProfile,
    toggleTheme,
    profile,
    signOut,
    avatarUri,
    setAvatarUri,
    metricsSummary,
  } = useAppContext();
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [note, setNote] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const [privacyOpen, setPrivacyOpen] = useState(false);
  const planAI = profile.dietaryPrefs?.plan_ai === true;
  async function savePrivacy(plan: boolean, media: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      await apiRequest("/users/ai-permissions", {
        method: "PATCH",
        body: JSON.stringify({ plan_ai: plan, ai_consent: media }),
      });
      updateProfile({
        aiConsent: media,
        dietaryPrefs: { ...profile.dietaryPrefs, plan_ai: plan },
      });
    } catch {
      Alert.alert("Could not save permissions", "Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function leave(remove = false) {
    setBusy(true);
    try {
      if (remove && profile.userId) {
        await apiDeleteAccount();
        try {
          removeLocalAvatar(profile.userId);
        } catch {
          /* Account already removed. */
        }
      }
      await signOut();
      navigation.replace("Auth", { initialMode: "login" });
    } catch {
      Alert.alert(
        "Request failed",
        "Please check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function pickPhoto(camera = false) {
    if (!profile.userId) return;
    try {
      const options: Picker.ImagePickerOptions = {
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      };
      const result = camera
        ? await Picker.launchCameraAsync(options)
        : await Picker.launchImageLibraryAsync(options);
      if (!result.canceled)
        setAvatarUri(
          await saveLocalAvatar(profile.userId, result.assets[0].uri),
        );
    } catch {
      Alert.alert("Photo unavailable", "Check camera or photo permissions.");
    }
  }

  const bmi = useMemo(() => {
    const h = profile.heightCm / 100;
    return (profile.weightKg / (h * h)).toFixed(1);
  }, [profile.heightCm, profile.weightKg]);

  return (
    <ScreenContainer
      title="Menu"
      subtitle="Monitors, AI tools & preferences"
      hasFloatingDock
    >
      {/* Profile Card */}
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => navigation.navigate("ProfileSetup", { isEditing: true })}
      >
        <LinearGradient
          colors={[theme.accent, theme.accentDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileCard}
        >
          <View style={styles.profileLeft}>
            <View style={[styles.avatar, { backgroundColor: theme.onAccent }]}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatar} />
              ) : (
                <Text style={[styles.avatarText, { color: theme.accent }]}>
                  {profile.name.slice(0, 1).toUpperCase()}
                </Text>
              )}
            </View>
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: theme.onAccent }]}>
                {profile.name}
              </Text>
              <Text
                style={[
                  styles.profileMeta,
                  { color: "rgba(18, 21, 16, 0.75)" },
                ]}
              >
                {profile.goal} • BMI{" "}
                {metricsSummary?.is_eligible === false ? "—" : bmi} •{" "}
                {profile.weightKg} kg
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.editPill,
              { backgroundColor: "rgba(18,21,16,0.12)" },
            ]}
          >
            <Text style={[styles.editPillText, { color: theme.onAccent }]}>
              Edit
            </Text>
            <Ionicons name="chevron-forward" size={14} color={theme.onAccent} />
          </View>
        </LinearGradient>
      </TouchableOpacity>

      <MenuSection
        title="AI tools"
        items={[
          {
            title: "Food Scanner",
            subtitle: "AI meal photo & curated food lookup",
            icon: "scan-outline",
            badge: "Camera",
            onPress: () => navigation.navigate("FoodScanner"),
          },
          {
            title: "Posture Checker",
            subtitle: "MediaPipe squat & push-up form check",
            icon: "body-outline",
            badge: "Video AI",
            onPress: () => navigation.navigate("PostureChecker"),
          },
        ]}
      />

      <MenuSection
        title="Vitals & Recovery"
        items={[
          {
            title: "Health Metrics",
            subtitle: "BMI, BMR, TDEE & macro targets",
            icon: "pulse-outline",
            badge:
              metricsSummary?.is_eligible === false ? "Tracking" : `BMI ${bmi}`,
            onPress: () => navigation.navigate("HealthMetrics"),
          },
          {
            title: "Water & Sleep",
            subtitle: "Hydration intake & sleep habit log",
            icon: "water-outline",
            badge: "Daily Log",
            onPress: () => navigation.navigate("WaterSleep"),
          },
        ]}
      />

      <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
        PREFERENCES & ACCOUNT
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View
          style={[
            styles.menuRow,
            { borderBottomWidth: 1, borderBottomColor: theme.border },
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: theme.surfaceAlt }]}>
            <Ionicons
              name={themeMode === "dark" ? "moon-outline" : "sunny-outline"}
              size={18}
              color={theme.textPrimary}
            />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              Dark Appearance
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {themeMode === "dark" ? "Dark mode" : "Light mode"}
            </Text>
          </View>
          <Switch
            value={themeMode === "dark"}
            onValueChange={toggleTheme}
            trackColor={{ false: theme.borderLight, true: theme.accent }}
            thumbColor={theme.contrastBg}
          />
        </View>

        {!isDemoSession && !cloud && (
          <>
            <TouchableOpacity
              style={[styles.menuRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}
              onPress={() => setPrivacyOpen(!privacyOpen)}
              accessibilityRole="button"
              accessibilityState={{ expanded: privacyOpen }}
            >
              <View style={[styles.iconBox, { backgroundColor: theme.surfaceAlt }]}>
                <Ionicons name="shield-checkmark-outline" size={18} color={theme.textPrimary} />
              </View>
              <Text style={[styles.rowText, styles.rowTitle, { color: theme.textPrimary }]}>
                AI privacy
              </Text>
              <Ionicons name={privacyOpen ? "chevron-up" : "chevron-down"} size={16} color={theme.textMuted} />
            </TouchableOpacity>
            {privacyOpen && <>
              <View style={styles.menuRow}>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Plan suggestions</Text>
                  <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                    Let Gemini use your goal, level, targets, food and exercise options and preference scores for your next plan.
                  </Text>
                </View>
                <Switch accessibilityLabel="Gemini plan suggestions" disabled={busy} value={planAI}
                  onValueChange={(value) => savePrivacy(value, profile.aiConsent)} />
              </View>
              <View style={styles.menuRow}>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Photo and video analysis</Text>
                  <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                    Allow AI processing of meal photos and workout clips you choose to upload.
                  </Text>
                </View>
                <Switch accessibilityLabel="Photo and video analysis" disabled={busy} value={profile.aiConsent}
                  onValueChange={(value) => savePrivacy(planAI, value)} />
              </View>
            </>}
          </>
        )}

        <TouchableOpacity
          style={styles.menuRow}
          disabled={busy}
          onPress={() => leave()}
          activeOpacity={0.78}
        >
          <View style={[styles.iconBox, { backgroundColor: theme.dangerSoft }]}>
            <Ionicons name="log-out-outline" size={18} color={theme.danger} />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.danger }]}>
              Sign Out
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {profile.email}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
        </TouchableOpacity>
        {profile.userId && (
          <View style={{ gap: 12, padding: 18 }}>
            <Text
              style={{
                fontSize: 17,
                fontWeight: "700",
                color: theme.textPrimary,
              }}
            >
              Account details
            </Text>
            <TextInput
              accessibilityLabel="Full name"
              value={name}
              onChangeText={setName}
              maxLength={120}
              style={{
                color: theme.textPrimary,
                padding: 12,
                backgroundColor: theme.bgElevated,
                borderRadius: 12,
              }}
            />
            <TextInput
              accessibilityLabel="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              style={{
                color: theme.textPrimary,
                padding: 12,
                backgroundColor: theme.bgElevated,
                borderRadius: 12,
              }}
            />
            <TouchableOpacity
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  if (name.trim().length < 2 || !email.trim().includes("@"))
                    throw Error("Check name and email.");
                  const changed = email.trim() !== profile.email;
                  const { error } = await auth().updateUser({
                    data: { full_name: name.trim() },
                    ...(changed ? { email: email.trim() } : {}),
                  });
                  if (error) throw error;
                  updateProfile({ name: name.trim() });
                  setNote(
                    changed
                      ? "Confirm the email change in your inboxes, then sign in again."
                      : "Account saved.",
                  );
                } catch (e) {
                  setNote(e instanceof Error ? e.message : "Could not save.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Text style={{ color: theme.textPrimary, fontWeight: "700" }}>
                Save account details
              </Text>
            </TouchableOpacity>
            {!!note && (
              <Text style={{ color: theme.textSecondary }}>{note}</Text>
            )}
          </View>
        )}
        {profile.userId && Platform.OS !== "web" && (
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() =>
              Alert.alert(
                "Profile photo",
                "Saved on this device only.",
                [
                  { text: "Camera", onPress: () => pickPhoto(true) },
                  { text: "Gallery", onPress: () => pickPhoto() },
                  {
                    text: "Remove",
                    onPress: () => {
                      removeLocalAvatar(profile.userId!);
                      setAvatarUri(null);
                    },
                  },
                ],
                { cancelable: true },
              )
            }
          >
            <Ionicons
              name="person-circle-outline"
              size={21}
              color={theme.textPrimary}
            />
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              Change profile photo
            </Text>
          </TouchableOpacity>
        )}
        {profile.userId && (
          <View style={{ padding: 16, gap: 12 }}>
            {confirmDelete && (
              <>
                <Text style={{ color: theme.textPrimary }}>
                  Permanently delete your account, logs and uploaded media?
                </Text>
                <TouchableOpacity
                  disabled={busy}
                  onPress={() => setConfirmDelete(false)}
                >
                  <Text style={{ color: theme.textPrimary }}>Cancel</Text>
                </TouchableOpacity>
              </>
            )}
            <TouchableOpacity
              disabled={busy}
              onPress={() =>
                confirmDelete ? leave(true) : setConfirmDelete(true)
              }
            >
              <Text style={[styles.rowTitle, { color: theme.danger }]}>
                {confirmDelete
                  ? "Permanently delete my account"
                  : "Delete account"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}

function MenuSection({
  title,
  items,
}: {
  title: string;
  items: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    badge: string;
    onPress: () => void;
  }[];
}) {
  const { theme } = useAppContext();
  return (
    <View style={styles.sectionBlock}>
      <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
        {title.toUpperCase()}
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {items.map((item, idx) => (
          <TouchableOpacity
            key={item.title}
            style={[
              styles.menuRow,
              idx < items.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              },
            ]}
            onPress={item.onPress}
            activeOpacity={0.78}
          >
            <View
              style={[styles.iconBox, { backgroundColor: theme.surfaceAlt }]}
            >
              <Ionicons name={item.icon} size={18} color={theme.textPrimary} />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                {item.title}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {item.subtitle}
              </Text>
            </View>
            <View
              style={[styles.badgePill, { backgroundColor: theme.surfaceAlt }]}
            >
              <Text style={[styles.badgeText, { color: theme.textPrimary }]}>
                {item.badge}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={theme.textMuted}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.xl,
  },
  profileLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    flex: 1,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "800",
  },
  profileInfo: { flex: 1 },
  profileName: {
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  profileMeta: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  editPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  editPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  sectionBlock: {
    marginBottom: SPACING.xl,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.9,
    marginBottom: SPACING.sm,
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: { flex: 1 },
  rowTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
  badgePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
});
