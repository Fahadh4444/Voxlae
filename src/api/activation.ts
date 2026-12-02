import api from './api';
import type { ActivationReport } from '@/domains/activation/types';
/** Copy is an intent signal, not proof that a link was posted or visited. */
export async function recordClientMilestone(event: 'store_link_copied'): Promise<void> {
  try { await api.post('/activation',{event}); } catch { /* Optional measurement must not interrupt copying. */ }
}
export const getActivationReport = (days: number) => api.get<ActivationReport>(`/admin/activation?days=${days}`);
export const getActivationProgress = () => api.get<string[]>('/activation');
