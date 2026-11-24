import { apiClient } from './client';
import type { PaginatedResponse, VideoSummary, VideoDetail, JobResponse, JobProcessRequest, VideoStats } from './types';

export const videosApi = {
  listVideos: async (limit = 50, offset = 0): Promise<PaginatedResponse<VideoSummary>> => {
    const res = await apiClient.get<PaginatedResponse<VideoSummary>>('/api/v1/videos', {
      params: { limit, offset },
    });
    return res.data;
  },

  getVideo: async (videoId: string): Promise<VideoDetail> => {
    const res = await apiClient.get<VideoDetail>(`/api/v1/videos/${videoId}`);
    return res.data;
  },

  uploadVideo: async (
    file: File,
    videoId?: string,
    locationId?: string,
    onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void
  ): Promise<VideoDetail> => {
    const formData = new FormData();
    formData.append('file', file);
    if (videoId && videoId.trim()) {
      formData.append('video_id', videoId.trim());
    }
    if (locationId && locationId.trim()) {
      formData.append('location_id', locationId.trim());
    }

    const res = await apiClient.post<VideoDetail>('/api/v1/videos', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
    return res.data;
  },

  deleteVideo: async (videoId: string): Promise<void> => {
    await apiClient.delete(`/api/v1/videos/${videoId}`);
  },

  processVideo: async (videoId: string, params: JobProcessRequest, asyncExec = true): Promise<JobResponse> => {
    const res = await apiClient.post<JobResponse>(`/api/v1/videos/${videoId}/process`, params, {
      params: { async_exec: asyncExec },
    });
    return res.data;
  },

  getVideoStats: async (videoId: string): Promise<VideoStats> => {
    const res = await apiClient.get<VideoStats>(`/api/v1/videos/${videoId}/stats`);
    return res.data;
  },

  getAnnotatedVideoUrl: (videoId: string): string => {
    return `/api/v1/videos/${videoId}/annotated`;
  },

  getOriginalVideoUrl: (videoId: string): string => {
    return `/api/v1/videos/${videoId}/stream`;
  },

  // Aliases
  list: async (limit = 50, offset = 0) => {
    const res = await apiClient.get<PaginatedResponse<VideoSummary>>('/api/v1/videos', {
      params: { limit, offset },
    });
    return res.data.items;
  },
  get: async (videoId: string) => {
    const res = await apiClient.get<VideoDetail>(`/api/v1/videos/${videoId}`);
    return res.data;
  },
  delete: async (videoId: string) => {
    await apiClient.delete(`/api/v1/videos/${videoId}`);
  },
  process: async (videoId: string, params: JobProcessRequest) => {
    const res = await apiClient.post<JobResponse>(`/api/v1/videos/${videoId}/process`, params);
    return res.data;
  },
};
