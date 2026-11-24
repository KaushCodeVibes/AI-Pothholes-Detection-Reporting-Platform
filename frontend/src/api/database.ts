import { apiClient } from './client';
import type { DatabaseOverview } from './types';

export const databaseApi = {
  getOverview: async (): Promise<DatabaseOverview> => {
    const res = await apiClient.get<DatabaseOverview>('/api/v1/database/overview');
    return res.data;
  },
};
