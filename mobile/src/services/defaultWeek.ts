import { apiActivatePlan, apiGeneratePlan, apiRequest, ApiError, cloud } from './backendApi';
import { savedWeek } from './recipeWeek';
import type { BackendPlan } from '../types/health';

// The optional direct SQL installation still has separate generate/activate RPCs.
export async function ensureWeek() {
  const week = cloud
    ? await apiGeneratePlan()
    : await apiRequest<BackendPlan>('/plans/ensure', { method: 'POST' });
  if (!savedWeek(week).length) {
    throw new ApiError('The server menu needs an update. Manual logging is still available.', 409);
  }
  if (cloud) await apiActivatePlan(week.id);
}
