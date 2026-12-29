import { getStoredToken, clearStoredToken } from "./session";
export { getStoredToken, clearStoredToken, apiLogout } from "./session";
import {
  BackendAnalysisJob,
  BackendFoodItem,
  BackendMetricsSummary,
  BackendPlan,
  BackendProgressDay,
  BackendWeeklyReview,
} from "../types/health";

// project-one config includes /api/v1. FitGenie's config normally contains just the origin.
export const cloud = process.env.EXPO_PUBLIC_FITGENIE_CLOUD === "1";
const configured =
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
  process.env.EXPO_PUBLIC_API_URL?.trim() ||
  "http://localhost:8000";
export const API_ORIGIN = configured
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "");
const API_BASE = `${API_ORIGIN}/api/v1`;
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function makeRequestId(prefix = "req"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (cloud) {
    if (!token) throw new ApiError("Please sign in again.", 401);
    const [resource, query = ""] = path.split("?");
    const body: Record<string, unknown> = {
      date: todayIsoDate(),
      ...JSON.parse(String(options.body ?? "{}")),
    };
    new URLSearchParams(query).forEach((value, key) => {
      if (["date", "search", "days"].includes(key)) body[key] = value;
    });
    let route = resource;
    const parts = resource.split("/");
    if (parts[1] === "plans" && parts[3] === "activate") {
      route = "/plans/activate";
      body.id = parts[2];
    }
    if (options.method === "DELETE" && ["meals", "habits"].includes(parts[1])) {
      route = "/" + parts[1];
      body.id = parts[2];
    }
    const response = await fetch(
      process.env.EXPO_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/fitgenie_mobile",
      {
        method: "POST",
        headers: {
          ...headers,
          apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        },
        body: JSON.stringify({
          route: (options.method ?? "GET") + " " + route,
          b: body,
        }),
      },
    );
    const result = await response.json().catch(() => undefined);
    if (!response.ok)
      throw new ApiError(
        result?.message ?? "Could not reach the fitness database.",
        response.status,
      );
    if (
      result == null &&
      (route === "/metrics/summary" || route === "/plans/active")
    )
      throw new ApiError("No saved plan or metrics yet.", 404);
    if (result == null)
      throw new ApiError("Empty response from the fitness database.", 502);
    return result as T;
  }
  const resp = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (resp.status === 204) {
    return undefined as T;
  }
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const detail = data.detail;
    const message =
      typeof detail === "string"
        ? detail
        : detail
          ? JSON.stringify(detail)
          : `Request failed (${resp.status})`;
    throw new ApiError(message, resp.status);
  }
  return data as T;
}

// ----------------- Auth & Profile -----------------

export async function apiFetchProfile() {
  return apiRequest<{
    user_id: string;
    email: string;
    full_name: string;
    has_profile: boolean;
    profile: Record<string, any> | null;
  }>("/users/me", { method: "GET" });
}

export async function apiUpdateProfile(
  profileData: Record<string, any>,
): Promise<BackendMetricsSummary> {
  return apiRequest<BackendMetricsSummary>("/users/profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
}

export async function apiFetchMetrics(): Promise<BackendMetricsSummary> {
  return apiRequest<BackendMetricsSummary>("/metrics/summary", {
    method: "GET",
  });
}

// ----------------- Plans & Workouts -----------------

export async function apiGeneratePlan(): Promise<BackendPlan> {
  return apiRequest<BackendPlan>("/plans/generate", { method: "POST" });
}

export async function apiActivatePlan(planId: string): Promise<BackendPlan> {
  return apiRequest<BackendPlan>(`/plans/${planId}/activate`, {
    method: "POST",
  });
}

export async function apiFetchActivePlan(): Promise<BackendPlan> {
  return apiRequest<BackendPlan>("/plans/active", { method: "GET" });
}

export async function apiDeleteAccount() {
  await apiRequest<void>("/users/me", { method: "DELETE" });
  await clearStoredToken();
}

export async function apiDeleteMedia(assetId: string) {
  return apiRequest<void>(`/media/${assetId}`, { method: "DELETE" });
}

export async function apiLogWorkoutSession(payload: {
  plan_id?: string | null;
  log_date: string;
  status: "in_progress" | "completed" | "partial" | "discarded";
  request_id: string;
  notes?: string;
  sets: {
    exercise_id?: string | null;
    exercise_name: string;
    set_number: number;
    reps?: number | null;
    duration_sec?: number | null;
    effort?: number | null;
    skipped?: boolean;
  }[];
}) {
  return apiRequest<{ id: string; status: string; sets_count: number }>(
    "/workout-sessions",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

// ----------------- Foods & Meals -----------------

export async function apiSearchFoods(search = ""): Promise<BackendFoodItem[]> {
  const q = encodeURIComponent(search.trim());
  const rows = await apiRequest<BackendFoodItem[]>(`/foods?search=${q}`, {
    method: "GET",
  });
  // Older direct-database installations can also return archived dishes.
  return rows.filter((food) => food.id.startsWith("kerala-v2-"));
}

export async function apiFetchMeals(dateStr = todayIsoDate()) {
  return apiRequest<{
    date: string;
    daily_calories: number;
    meals: any[];
  }>(`/meals?date=${dateStr}`, { method: "GET" });
}

export async function apiLogMeal(mealData: {
  plan_id?: string;
  utc_offset_minutes?: number;
  log_date: string;
  meal_type: "breakfast" | "lunch" | "dinner" | "snack";
  request_id: string;
  items: {
    food_id?: string | null;
    name: string;
    amount: number;
    unit: string;
    calories?: number | null;
    protein_g?: number | null;
    carbs_g?: number | null;
    fats_g?: number | null;
    source?:
      "curated" | "openfoodfacts" | "user-provided" | "ai-confirmed";
  }[];
}) {
  return apiRequest<any>("/meals", {
    method: "POST",
    body: JSON.stringify(mealData),
  });
}

export async function apiDeleteMeal(mealId: string): Promise<void> {
  return apiRequest<void>(`/meals/${mealId}`, { method: "DELETE" });
}

// ----------------- Habits (Water, Sleep, Weight) -----------------

export async function apiFetchHabits(dateStr = todayIsoDate()) {
  return apiRequest<{
    date: string;
    water_total_ml: number;
    sleep_hours: number | null;
    weight_kg: number | null;
    entries: {
      id: string;
      kind: "water" | "sleep" | "weight";
      value: number;
      unit: string;
      occurred_at: string;
    }[];
  }>(`/habits?date=${dateStr}`, { method: "GET" });
}

export async function apiLogHabit(payload: {
  kind: "water" | "sleep" | "weight";
  value: number;
  unit: string;
  local_date: string;
  request_id: string;
}) {
  return apiRequest<{
    id: string;
    kind: string;
    value: number;
    unit: string;
    occurred_at: string;
  }>("/habits", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function apiDeleteHabit(habitId: string): Promise<void> {
  return apiRequest<void>(`/habits/${habitId}`, { method: "DELETE" });
}

// ----------------- Progress & Weekly Reviews -----------------

export async function apiFetchProgressSummary(days = 7) {
  return apiRequest<{
    days: number;
    start_date: string;
    end_date: string;
    series: BackendProgressDay[];
  }>(`/progress/summary?days=${days}`, { method: "GET" });
}

export async function apiGenerateWeeklyReview(): Promise<BackendWeeklyReview> {
  return apiRequest<BackendWeeklyReview>("/reviews/generate", {
    method: "POST",
  });
}

export async function apiDecideWeeklyReview(
  reviewId: string,
  decision: "accepted" | "rejected",
): Promise<BackendWeeklyReview> {
  return apiRequest<BackendWeeklyReview>(`/reviews/${reviewId}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision }),
  });
}

// ----------------- Media Upload & AI Jobs -----------------

export async function apiRequestUploadUrl(
  kind: "meal_photo" | "workout_video",
  contentType: string,
) {
  return apiRequest<{
    asset_id: string;
    object_key: string;
    upload_url: string;
    method: string;
    backend: "local" | "r2" | "supabase";
  }>("/media/upload-url", {
    method: "POST",
    body: JSON.stringify({ kind, content_type: contentType }),
  });
}

export async function apiUploadMediaBytes(
  uploadUrl: string,
  fileUri: string,
  contentType: string,
  backend: "local" | "r2" | "supabase",
): Promise<void> {
  const fileResp = await fetch(fileUri);
  const blob = await fileResp.blob();
  const targetUrl =
    backend === "local" ? `${API_ORIGIN}${uploadUrl}` : uploadUrl;
  const headers: Record<string, string> = { "Content-Type": contentType };
  if (backend === "local") {
    const token = await getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  const putResp = await fetch(targetUrl, {
    method: "PUT",
    headers,
    body: blob,
  });
  if (!putResp.ok) {
    throw new ApiError(
      `Media upload failed (${putResp.status})`,
      putResp.status,
    );
  }
}

export async function apiCreateAnalysisJob(payload: {
  asset_id: string;
  kind: "food" | "posture";
  exercise_name?: "squat" | "pushup" | null;
}) {
  return apiRequest<{ job_id: string; status: string }>("/analysis/jobs", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function apiGetAnalysisJob(
  jobId: string,
): Promise<BackendAnalysisJob> {
  return apiRequest<BackendAnalysisJob>(`/analysis/jobs/${jobId}`, {
    method: "GET",
  });
}
