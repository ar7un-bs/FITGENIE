import "react-native-url-polyfill/auto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
let remember = true;
let client: SupabaseClient | undefined;
const web = Platform.OS === "web";
const storage = {
  async getItem(k: string) {
    if (web) return localStorage.getItem(k);
    const n = Number(await SecureStore.getItemAsync(k));
    if (!n) return null;
    const parts = await Promise.all(
      Array.from({ length: n }, (_, i) =>
        SecureStore.getItemAsync(k + "." + i),
      ),
    );
    return parts.includes(null) ? null : parts.join("");
  },
  async removeItem(k: string) {
    if (web) {
      localStorage.removeItem(k);
      return;
    }
    const n = Number(await SecureStore.getItemAsync(k));
    await SecureStore.deleteItemAsync(k);
    for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(k + "." + i);
  },
  async setItem(k: string, v: string) {
    await storage.removeItem(k);
    if (web) {
      localStorage.setItem(k, v);
      return;
    }
    const chunks = v.match(/[\s\S]{1,450}/gu) ?? [];
    for (let i = 0; i < chunks.length; i++)
      await SecureStore.setItemAsync(k + "." + i, chunks[i]);
    await SecureStore.setItemAsync(k, String(chunks.length));
  },
};
function create(persist: boolean) {
  if (!url || !key)
    throw Error(
      "Add your Supabase URL and publishable key to mobile/.env, then restart Expo.",
    );
  return createClient(url, key, {
    auth: {
      persistSession: persist,
      storage: persist ? storage : undefined,
      detectSessionInUrl: false,
      autoRefreshToken: false,
      storageKey:
        "fit-" +
        url.split("/")[2].split(".")[0] +
        (persist ? "-session" : "-temporary"),
    },
  });
}
export function auth() {
  return (client ??= create(remember)).auth;
}
export async function beginSession(save: boolean) {
  await clearStoredToken();
  remember = save;
  client = create(save);
  return client.auth;
}
export async function clearStoredToken() {
  if (!url || !key) return;
  const current = auth();
  try {
    await current.signOut({ scope: "local" });
  } finally {
    client = undefined;
    if (remember)
      await storage.removeItem(
        "fit-" + url.split("/")[2].split(".")[0] + "-session",
      );
  }
}
export async function getStoredToken() {
  if (!url || !key) return null;
  const { data, error } = await auth().getSession();
  if (error) throw error;
  return data.session?.access_token ?? null;
}
export const apiLogout = clearStoredToken;
