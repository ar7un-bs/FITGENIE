import React, { useEffect, useRef, useState } from "react";
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,

  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { ScreenContainer } from "../components/ScreenContainer";
import { PasswordField } from "../components/PasswordField";

import { useAppContext } from "../context/AppContext";
import { auth, beginSession, clearStoredToken } from "../services/session";
import { emailProof, type EmailPurpose } from "../services/emailProof";
import {
  authMessage,
  validEmail,
  deliveryAddress,
  checkPassword,
  sendCode,
} from "../services/authFlow";

const deadlines = new Map<string, number>();
const screens = {
  login: ["Welcome back", "Sign in"],
  register: ["Create account", "Create account"],
  verify: ["Verify your email", "Verify and continue"],
  forgot: ["Forgot password?", "Send reset code"],
  reset: ["Check your email", "Verify reset code"],
  newPassword: ["Reset password", "Save new password"],
  profile: ["You're signed in", "Retry loading profile"],
};
type Mode = keyof typeof screens;
const verificationScreen = {
  signup: "verify",
  recovery: "reset",
} as const;
const purposes: Partial<Record<Mode, Exclude<EmailPurpose, "login">>> = {
  verify: "signup",
  reset: "recovery",
};
const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";

export function AuthScreen({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, "Auth">) {
  const { theme: t, authenticate } = useAppContext();
  const [mode, setMode] = useState<Mode>(route.params?.initialMode ?? "login");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [pasteLink, setPasteLink] = useState(false);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const purpose = purposes[mode];
  const isLogin = mode === "login";
  const creatingPassword = mode === "register" || mode === "newPassword";
  const [title, action] = screens[mode];
  const email = address.trim().toLowerCase();
  const requestPurpose =
    purpose ??
    (mode === "forgot" ? "recovery" : "signup");
  const requestKey = requestPurpose + ":" + email;

  const [now, setNow] = useState(Date.now);
  const deadline = deadlines.get(requestKey) ?? 0;
  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    if (!deadline || deadline <= Date.now()) {
      if (deadline) setNow(Date.now());
      return;
    }
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= deadline) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  function startCooldown() {
    const start = Date.now();
    for (const [k,v] of deadlines) if(v <= start) deadlines.delete(k);
    deadlines.set(requestKey, start + 60000);
    setNow(start);
  }
  function go(next: Mode, msg = "") {
    Keyboard.dismiss();
    setReview(false);
    setMode(next);
    setMessage(msg);
    setError("");
    setPassword("");
    setConfirm("");
    setCode("");
    setPasteLink(false);
  }
  async function run(fn: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    Keyboard.dismiss();
    try {
      await fn();
    } catch (e) {
      if ((mode === "forgot" || mode === "register") && deadlines.has(requestKey)) {
        // A failed request must never imply that a usable code was sent.
        deadlines.delete(requestKey);
        setReview(false);
        setNow(Date.now());
      }
      setError(authMessage(e));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function requestCode(kind: Exclude<EmailPurpose, "login">) {
    validEmail(email);
    const next = verificationScreen[kind];
    if (remaining > 0)
      return go(next, "Use the latest email or wait to resend.");
    deliveryAddress(email);
    startCooldown();
    await sendCode(auth(), email, kind);
    go(next, "Can’t find the email? Check your spam folder.");
  }
  async function loadProfile() {
    try {
      const hasProfile = await authenticate();
      if (hasProfile) navigation.replace("MainTabs");
      else navigation.replace("ProfileSetup", { isEditing: false });
    } catch {
      go("profile");
      throw Error(
        "Your fitness profile couldn't load. Check your connection and try again.",
      );
    }
  }
  async function submit() {
    if (mode === "profile") return loadProfile();
    validEmail(email);
    if (mode === "register" && remaining > 0)
      return go(
        "verify",
        "Use the code from the signup email you requested earlier.",
      );
    if (creatingPassword) checkPassword(password, confirm);
    if (mode === "register") {
      if (name.trim().length < 2) throw Error("Enter your full name.");
      deliveryAddress(email);
      if (!review) return setReview(true);
      const client = await beginSession(true);
      startCooldown();
      const result = await client.signUp({
        email,
        password,
        options: { data: { full_name: name.trim() } },
      });
      if (result.error) throw result.error;
      if (result.data.session) {
        await clearStoredToken();
        throw Error(
          "Email confirmation is disabled. Enable Confirm email in Supabase before registration.",
        );
      }
      return go(
        "verify",
        "Check your inbox and spam folder. Already registered? Sign in instead.",
      );
    }
    if (mode === "forgot") {
      deliveryAddress(email);
      if (!review && !remaining) return setReview(true);
      return requestCode("recovery");
    }
    if (mode === "newPassword") {
      const { error } = await auth().updateUser({ password });
      if (error) throw error;
      await clearStoredToken();
      return go("login", "Password updated. Sign in again.");
    }
    if (purpose) {
      const proof = emailProof(code, email, purpose, projectUrl);
      const client = await beginSession(
        purpose !== "recovery",
      );
      const { data, error } = await client.verifyOtp(proof);
      if (error) throw error;
      if (!data.session || data.user?.email?.toLowerCase() !== email) {
        await clearStoredToken();
        throw Error(
          "Check that this email address matches the one that received the code.",
        );
      }
      if (purpose === "recovery") return go("newPassword");
    } else if (mode === "login") {
      if (!password) throw Error("Enter your password.");
      const client = await beginSession(true);
      const result = await client.signInWithPassword({ email, password });
      if (result.error?.code === "email_not_confirmed")
        return go(
          "verify",
          "Confirm your email first. Enter the code you received or request a new one.",
        );
      if (result.error) throw result.error;
      if (!result.data.session)
        throw Error("Sign-in failed. Please try again.");
    } else return;
    await loadProfile();
  }
  function link(label: string, fn: () => void, disabled = false) {
    return (
      <TouchableOpacity
        accessibilityRole="button"
        disabled={busy || disabled}
        onPress={fn}
        style={{ padding: 10, minHeight: 42, justifyContent: "center" }}
      >
        <Text
          style={{
            color: disabled ? t.textSecondary : t.textPrimary,
            textAlign: "center",
            fontWeight: "600",
          }}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  }
  function field(kind: "name" | "email" | "code") {
    const isCode = kind === "code";
    const numeric = isCode && !pasteLink;
    const label =
      kind === "name"
        ? "Full name"
        : kind === "email"
          ? "Email"
          : numeric
            ? "One-time code"
            : "Email link";
    return (
      <View key={label} style={{ gap: 7 }}>
        <Text style={{ color: t.textSecondary, fontWeight: "600" }}>
          {label}
        </Text>
        <TextInput
          accessibilityLabel={label}
          value={isCode ? code : kind === "name" ? name : address}
          onChangeText={(text) => {
            setError("");
            if (isCode) {
              setCode(text);
              if (/^https:\/\//i.test(text.trim())) setPasteLink(true);
            } else if (kind === "name") setName(text);
            else { setReview(false); setAddress(text); }
          }}
          editable={!busy}
          secureTextEntry={isCode && !numeric}
          autoCapitalize={kind === "name" ? "words" : "none"}
          autoComplete={numeric ? "one-time-code" : isCode ? "off" : kind}
          autoCorrect={false}
          keyboardType={
            numeric
              ? "number-pad"
              : kind === "email"
                ? "email-address"
                : "default"
          }
          maxLength={isCode ? 4096 : kind === "name" ? 120 : 320}
          style={{
            padding: 15,
            fontSize: numeric ? 22 : 16,
            color: t.textPrimary,
            borderWidth: 1,
            borderColor: t.border,
            borderRadius: 14,
            backgroundColor: t.bgElevated,
            ...(numeric && {
              textAlign: "center",
              letterSpacing: 4,
              fontWeight: "600",
            }),
          }}
        />
      </View>
    );
  }
  const hint = { color: t.textSecondary, lineHeight: 21 };
  return (
    <ScreenContainer
      title={title}
      subtitle="FitGenie  /  Your account"
      showThemeToggle
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ width: "100%", maxWidth: 480, alignSelf: "center", gap: 8 }}
      >
        <View
          style={{
            backgroundColor: t.surface,
            borderWidth: 1,
            borderColor: t.border,
            borderRadius: 24,
            padding: 20,
            gap: 16,
          }}
        >
          {mode === "register" && field("name")}
          {!purpose &&
            mode !== "newPassword" &&
            mode !== "profile" &&
            field("email")}
          {purpose && (
            <>
              <Text style={hint}>
                {pasteLink
                  ? "Paste the unopened link sent to "
                  : "Enter the latest code for "}
                <Text style={{ color: t.textPrimary, fontWeight: "700" }}>
                  {email}
                </Text>
              </Text>
              {field("code")}
            </>
          )}
          {(mode === "login" || creatingPassword) && (
            <PasswordField
              key={mode}
              label={mode === "newPassword" ? "New password" : "Password"}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setError("");
              }}
              disabled={busy}
              current={mode === "login"}
            />
          )}
          {creatingPassword && (
            <>
              <Text style={hint}>Use at least 8 characters.</Text>
              <PasswordField
                key={mode + "-confirm"}
                label="Confirm password"
                value={confirm}
                onChangeText={(text) => {
                  setConfirm(text);
                  setError("");
                }}
                disabled={busy}
              />
            </>
          )}
          {review && <View style={{padding:12,borderRadius:12,backgroundColor:t.surfaceAlt,gap:4}}>
            <Text style={{color:t.textPrimary,fontWeight:"700"}}>Send a code to {email}?</Text>
            <Text style={hint}>Check the spelling and make sure you can open this inbox. Edit the address above to correct it.</Text>
          </View>}
          {!!message && (
            <Text accessibilityLiveRegion="polite" style={hint}>
              {message}
            </Text>
          )}
          {!!error && (
            <Text accessibilityRole="alert" style={{ color: t.danger }}>
              {error}
            </Text>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            disabled={busy}
            onPress={() => run(submit)}
            style={{
              padding: 17,
              backgroundColor: t.accent,
              borderRadius: 16,
              opacity: busy ? 0.6 : 1,
            }}
          >
            <Text
              style={{
                color: t.onAccent,
                fontWeight: "800",
                textAlign: "center",
              }}
            >
              {busy
                ? "Please wait…"
                : (
                      mode === "forgot" ||
                      mode === "register") &&
                    remaining
                  ? "Enter existing code"
                  : review ? "Send verification code" : mode === "register" || mode === "forgot" ? "Check email address" : action}
            </Text>
          </TouchableOpacity>
          {purpose && (
            <View>
              {link(
                remaining ? "Resend code in " + remaining + "s" : "Resend code",
                () => run(() => requestCode(purpose)),
                remaining > 0,
              )}
              {link(
                pasteLink ? "Enter a numeric code" : "Got a link instead?",
                () => {
                  setPasteLink(!pasteLink);
                  setCode("");
                  setError("");
                },
              )}
              {mode === "verify" && pasteLink && (
                <Text style={hint}>
                  Already opened the confirmation link? Go back and sign in with
                  your password.
                </Text>
              )}
            </View>
          )}
        </View>
        {mode === "login" && link("Forgot password?", () => go("forgot"))}
        {mode === "forgot" &&
          !remaining &&
          link("I already have a code", () =>
            run(async () => {
              validEmail(email);
              go(verificationScreen[requestPurpose]);
            }),
          )}
        {mode === "verify" && link("Change email", () => go("register"))}
        {mode === "reset" && link("Change email", () => go("forgot"))}
        {isLogin
          ? link("Create account", () => go("register"))
          : link(mode === "profile" ? "Sign out" : "Back to sign in", () =>
              run(async () => {
                if (mode === "newPassword" || mode === "profile")
                  await clearStoredToken();
                go("login");
              }),
            )}
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
