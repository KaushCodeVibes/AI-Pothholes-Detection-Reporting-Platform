import { apiClient } from './client';
import type {
  Operator,
  OperatorCreateRequest,
  OperatorUpdateRequest,
  SeniorOperatorUpdateRequest,
} from './types';

export const operatorsApi = {
  listOperators: async (activeOnly?: boolean): Promise<Operator[]> => {
    const res = await apiClient.get<Operator[]>('/api/v1/operators', {
      params: activeOnly !== undefined ? { active_only: activeOnly } : {},
    });
    return res.data;
  },

  getOperator: async (operatorId: string): Promise<Operator> => {
    const res = await apiClient.get<Operator>(`/api/v1/operators/${operatorId}`);
    return res.data;
  },

  createOperator: async (data: OperatorCreateRequest): Promise<Operator> => {
    const res = await apiClient.post<Operator>('/api/v1/operators', data);
    return res.data;
  },

  updateOperator: async (operatorId: string, data: OperatorUpdateRequest): Promise<Operator> => {
    const res = await apiClient.put<Operator>(`/api/v1/operators/${operatorId}`, data);
    return res.data;
  },

  deleteOperator: async (operatorId: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/api/v1/operators/${operatorId}`);
    return res.data;
  },

  getSeniorOperator: async (): Promise<Operator> => {
    const res = await apiClient.get<Operator>('/api/v1/operators/senior');
    return res.data;
  },

  updateSeniorOperator: async (data: SeniorOperatorUpdateRequest): Promise<Operator> => {
    const res = await apiClient.put<Operator>('/api/v1/operators/senior', data);
    return res.data;
  },
};
