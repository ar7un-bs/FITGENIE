import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmailPurpose } from "./emailProof";

export function validEmail(address: string) {
  const email = address.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw Error("Enter a valid email address.");
  return email;
}

export function checkPassword(password: string, confirm: string) {
  if (password.length < 8) throw Error("Use at least 8 characters.");
  if (password !== confirm) throw Error("Passwords do not match.");
}

export async function sendCode(
  client: SupabaseClient["auth"],
  email: string,
  purpose: EmailPurpose,
) {
  const { error } =
    purpose === "login"
      ? await client.signInWithOtp({
          email,
          options: { shouldCreateUser: false },
        })
      : purpose === "signup"
        ? await client.resend({ type: "signup", email })
        : await client.resetPasswordForEmail(email);
  if (error) throw error;
}

export function authMessage(error: unknown) {
  const { status, code } = (error ?? {}) as { status?: number; code?: string };
  if (code === "over_email_send_rate_limit")
    return "The email sending limit has been reached. Try again later or use your password.";
  if (status === 429 || code === "over_request_rate_limit")
    return "Too many attempts. Please wait before trying again.";
  switch (code) {
    case "otp_expired":
      return "That code or link is invalid, expired or already used. Check the latest email or request a new code.";
    case "email_address_not_authorized":
      return "Email delivery is restricted for this app. Contact FitGenie support or use your password.";
    case "invalid_credentials":
      return "Incorrect email or password. Try again or use an email code.";
    case "user_already_exists":
    case "email_exists":
      return "Try signing in with this email or resetting your password.";
    case "otp_disabled":
    case "user_not_found":
      return "Could not send a sign-in code. Check your email address or create an account first.";
    case "same_password":
      return "Choose a password different from your current one.";
  }
  return error instanceof Error &&
    !/network request failed|failed to fetch/i.test(error.message)
    ? error.message
    : "Connection failed. Check your internet and try again.";
}
