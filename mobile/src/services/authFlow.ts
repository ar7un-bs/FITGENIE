import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmailPurpose } from "./emailProof";

export function validEmail(address: string) {
  const email = address.trim().toLowerCase();
  const [local, domain, extra] = email.split("@");
  const labels = domain?.split(".") ?? [];
  if (!local || !domain || extra !== undefined || email.length > 254 ||
      local.length > 64 || !/^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+$/.test(local) ||
      local.startsWith(".") || local.endsWith(".") || local.includes("..") ||
      labels.length < 2 || !/^[a-z]{2,63}$/.test(labels[labels.length-1]) ||
      labels.some(part => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part)))
    throw Error("Check your email address, including the part after @.");
  return email;
}

export function deliveryAddress(address: string) {
  const email = validEmail(address);
  const host = email.split("@")[1];
  if (/(^|\.)(example\.(com|net|org)|example|invalid|localhost|test)$/.test(host))
    throw Error("Use an inbox you own. For testing, choose Quick Demo on the welcome screen.");
  const typos: Record<string,string> = { "gmial.com":"gmail.com", "gmai.com":"gmail.com", "gmail.con":"gmail.com", "gmal.com":"gmail.com", "yahoo.con":"yahoo.com", "outlok.com":"outlook.com" };
  if (typos[host]) throw Error("Check the domain. Did you mean " + typos[host] + "?");
  if (typeof __DEV__ !== "undefined" && __DEV__ && process.env.EXPO_PUBLIC_ALLOW_TEST_EMAIL !== "1")
    throw Error("Development email is off. Open Quick Demo on the welcome screen to test without sending mail.");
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
  email = deliveryAddress(email);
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
      return "Incorrect email or password. Try again or reset your password.";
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
