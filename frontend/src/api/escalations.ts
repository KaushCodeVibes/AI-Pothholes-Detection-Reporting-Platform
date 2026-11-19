import { apiClient } from './client';
import type { PaginatedResponse, EscalationEvent, EscalationCheckResult } from './types';

export const escalationsApi = {
  listEscalations: async (limit = 50, offset = 0): Promise<PaginatedResponse<EscalationEvent>> => {
    const res = await apiClient.get<PaginatedResponse<EscalationEvent>>('/api/v1/escalations', {
      params: { limit, offset },
    });
    return res.data;
  },

  getEscalation: async (eventId: string): Promise<EscalationEvent> => {
    const res = await apiClient.get<EscalationEvent>(`/api/v1/escalations/${eventId}`);
    return res.data;
  },

  triggerCheck: async (): Promise<EscalationCheckResult> => {
    const res = await apiClient.post<EscalationCheckResult>('/api/v1/escalations/check');
    return res.data;
  },

  // Aliases
  list: async (limit = 50, offset = 0) => {
    const res = await apiClient.get<PaginatedResponse<EscalationEvent>>('/api/v1/escalations', {
      params: { limit, offset },
    });
    return res.data.items;
  },
  get: async (eventId: string) => {
    const res = await apiClient.get<EscalationEvent>(`/api/v1/escalations/${eventId}`);
    return res.data;
  },
};
