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

export function normalizeObservation<T extends ObservationSummary>(obs: T): T {
  if (!obs) return obs;
  const vObs = obs.vehicle_observation;
  const lat = typeof obs.vehicle_observation_latitude === 'number'
    ? obs.vehicle_observation_latitude
    : (typeof vObs?.latitude === 'number' ? vObs.latitude : null);
  const lon = typeof obs.vehicle_observation_longitude === 'number'
    ? obs.vehicle_observation_longitude
    : (typeof vObs?.longitude === 'number' ? vObs.longitude : null);
  const radius = typeof obs.provisional_confidence_radius_m === 'number'
    ? obs.provisional_confidence_radius_m
    : (typeof vObs?.provisional_confidence_radius_m === 'number' ? vObs.provisional_confidence_radius_m : null);

  return {
    ...obs,
    vehicle_observation: vObs ?? (lat !== null && lon !== null ? { latitude: lat, longitude: lon, provisional_confidence_radius_m: radius } : null),
    vehicle_observation_latitude: lat,
    vehicle_observation_longitude: lon,
    provisional_confidence_radius_m: radius,
  };
}

export const observationsApi = {
  listObservations: async (params?: ObservationFilterParams): Promise<PaginatedResponse<ObservationSummary>> => {
    const res = await apiClient.get<PaginatedResponse<ObservationSummary>>('/api/v1/observations', {
      params,
    });
    return {
      ...res.data,
      items: (res.data.items || []).map(normalizeObservation),
    };
  },

  getObservation: async (observationId: string): Promise<ObservationDetail> => {
    const res = await apiClient.get<ObservationDetail>(`/api/v1/observations/${observationId}`);
    return normalizeObservation(res.data);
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
    return (res.data.items || []).map(normalizeObservation);
  },
  get: async (observationId: string) => {
    const res = await apiClient.get<ObservationDetail>(`/api/v1/observations/${observationId}`);
    return normalizeObservation(res.data);
  },
};
