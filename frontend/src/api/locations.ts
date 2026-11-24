import { apiClient } from './client';
import type {
  PaginatedResponse,
  MonitoringLocation,
  LocationDetail,
  LocationCreateRequest,
  LocationUpdateRequest,
  LocationStats,
  ComplaintSummary,
} from './types';

export const locationsApi = {
  listLocations: async (limit = 100, offset = 0): Promise<PaginatedResponse<MonitoringLocation>> => {
    const res = await apiClient.get<PaginatedResponse<MonitoringLocation>>('/api/v1/locations', {
      params: { limit, offset },
    });
    return res.data;
  },

  getLocation: async (locationId: string): Promise<LocationDetail> => {
    const res = await apiClient.get<LocationDetail>(`/api/v1/locations/${encodeURIComponent(locationId)}`);
    return res.data;
  },

  createLocation: async (data: LocationCreateRequest): Promise<MonitoringLocation> => {
    const res = await apiClient.post<MonitoringLocation>('/api/v1/locations', data);
    return res.data;
  },

  updateLocation: async (locationId: string, data: LocationUpdateRequest): Promise<MonitoringLocation> => {
    const res = await apiClient.put<MonitoringLocation>(
      `/api/v1/locations/${encodeURIComponent(locationId)}`,
      data
    );
    return res.data;
  },

  deleteLocation: async (locationId: string): Promise<void> => {
    await apiClient.delete(`/api/v1/locations/${encodeURIComponent(locationId)}`);
  },

  getLocationStats: async (locationId: string): Promise<LocationStats> => {
    const res = await apiClient.get<LocationStats>(
      `/api/v1/locations/${encodeURIComponent(locationId)}/stats`
    );
    return res.data;
  },

  getLocationComplaints: async (locationId: string): Promise<ComplaintSummary[]> => {
    const res = await apiClient.get<ComplaintSummary[]>(
      `/api/v1/locations/${encodeURIComponent(locationId)}/complaints`
    );
    return res.data;
  },
};

export default locationsApi;
