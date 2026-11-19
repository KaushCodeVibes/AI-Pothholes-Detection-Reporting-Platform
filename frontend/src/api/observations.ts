import { apiClient } from './client';
import type {
  PaginatedResponse,
  ObservationSummary,
  ObservationDetail,
  ComplaintDetail,
  ComplaintCreateRequest,
  CandidateDuplicateGroup,
} from './types';

export interface ObservationFilterParams {
  video_id?: string;
  severity?: string;
  min_confidence?: number;
  has_gps?: boolean;
  limit?: number;
  offset?: number;
}

export const observationsApi = {
  listObservations: async (params?: ObservationFilterParams): Promise<PaginatedResponse<ObservationSummary>> => {
    const res = await apiClient.get<PaginatedResponse<ObservationSummary>>('/api/v1/observations', {
      params,
    });
    return res.data;
  },

  getObservation: async (observationId: string): Promise<ObservationDetail> => {
    const res = await apiClient.get<ObservationDetail>(`/api/v1/observations/${observationId}`);
    return res.data;
  },

  createComplaint: async (observationId: string, req: ComplaintCreateRequest): Promise<ComplaintDetail> => {
    const res = await apiClient.post<ComplaintDetail>(`/api/v1/observations/${observationId}/complaints`, req);
    return res.data;
  },

  listDuplicateGroups: async (limit = 50, offset = 0): Promise<PaginatedResponse<CandidateDuplicateGroup>> => {
    const res = await apiClient.get<PaginatedResponse<CandidateDuplicateGroup>>('/api/v1/duplicate-groups', {
      params: { limit, offset },
    });
    return res.data;
  },

  // Aliases
  list: async (params?: ObservationFilterParams) => {
    const res = await apiClient.get<PaginatedResponse<ObservationSummary>>('/api/v1/observations', {
      params,
    });
    return res.data.items;
  },
  get: async (observationId: string) => {
    const res = await apiClient.get<ObservationDetail>(`/api/v1/observations/${observationId}`);
    return res.data;
  },
};
