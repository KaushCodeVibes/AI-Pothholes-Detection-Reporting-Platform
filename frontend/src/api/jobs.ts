import { apiClient } from './client';
import type { PaginatedResponse, JobResponse, JobStatus } from './types';

export const jobsApi = {
  listJobs: async (status?: JobStatus, limit = 50, offset = 0): Promise<PaginatedResponse<JobResponse>> => {
    const res = await apiClient.get<PaginatedResponse<JobResponse>>('/api/v1/jobs', {
      params: { status, limit, offset },
    });
    return res.data;
  },

  getJob: async (jobId: string): Promise<JobResponse> => {
    const res = await apiClient.get<JobResponse>(`/api/v1/jobs/${jobId}`);
    return res.data;
  },

  getPreviewUrl: (jobId: string): string => {
    return `/api/v1/jobs/${jobId}/preview?t=${Date.now()}`;
  },

  // Aliases
  list: async (status?: JobStatus, limit = 50, offset = 0) => {
    const res = await apiClient.get<PaginatedResponse<JobResponse>>('/api/v1/jobs', {
      params: { status, limit, offset },
    });
    return res.data.items;
  },
  get: async (jobId: string) => {
    const res = await apiClient.get<JobResponse>(`/api/v1/jobs/${jobId}`);
    return res.data;
  },
};
