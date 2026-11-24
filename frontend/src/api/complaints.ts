import { apiClient } from './client';
import type {
  PaginatedResponse,
  ComplaintSummary,
  ComplaintDetail,
  ComplaintApproveRequest,
  ComplaintRejectRequest,
  ComplaintAcknowledgeRequest,
  ComplaintAuditLog,
  ComplaintStatus,
  ComplaintSeverity,
} from './types';

export const complaintsApi = {
  listComplaints: async (
    status?: ComplaintStatus,
    severity?: ComplaintSeverity,
    limit = 50,
    offset = 0
  ): Promise<PaginatedResponse<ComplaintSummary>> => {
    const res = await apiClient.get<PaginatedResponse<ComplaintSummary>>('/api/v1/complaints', {
      params: { status, severity, limit, offset },
    });
    return res.data;
  },

  getComplaint: async (complaintId: string): Promise<ComplaintDetail> => {
    const res = await apiClient.get<ComplaintDetail>(`/api/v1/complaints/${complaintId}`);
    return res.data;
  },

  approveComplaint: async (complaintId: string, req: ComplaintApproveRequest): Promise<ComplaintDetail> => {
    const res = await apiClient.post<ComplaintDetail>(`/api/v1/complaints/${complaintId}/approve`, req);
    return res.data;
  },

  rejectComplaint: async (complaintId: string, req: ComplaintRejectRequest): Promise<ComplaintDetail> => {
    const res = await apiClient.post<ComplaintDetail>(`/api/v1/complaints/${complaintId}/reject`, req);
    return res.data;
  },

  submitComplaint: async (complaintId: string, timeoutMinutes?: number): Promise<ComplaintDetail> => {
    const res = await apiClient.post<ComplaintDetail>(
      `/api/v1/complaints/${complaintId}/submit`,
      null,
      {
        params: timeoutMinutes ? { timeout_minutes: timeoutMinutes } : undefined,
      }
    );
    return res.data;
  },

  acknowledgeComplaint: async (complaintId: string, req: ComplaintAcknowledgeRequest): Promise<ComplaintDetail> => {
    const res = await apiClient.post<ComplaintDetail>(`/api/v1/complaints/${complaintId}/acknowledge`, req);
    return res.data;
  },

  getComplaintHistory: async (complaintId: string): Promise<ComplaintAuditLog[]> => {
    const res = await apiClient.get<ComplaintAuditLog[]>(`/api/v1/complaints/${complaintId}/history`);
    return res.data;
  },

  // Aliases
  list: async (params?: { status?: ComplaintStatus; severity?: ComplaintSeverity; limit?: number; offset?: number }) => {
    const res = await apiClient.get<PaginatedResponse<ComplaintSummary>>('/api/v1/complaints', {
      params,
    });
    return res.data.items;
  },
  get: async (complaintId: string) => {
    const res = await apiClient.get<ComplaintDetail>(`/api/v1/complaints/${complaintId}`);
    return res.data;
  },
  approve: async (complaintId: string, req: ComplaintApproveRequest) => {
    const res = await apiClient.post<ComplaintDetail>(`/api/v1/complaints/${complaintId}/approve`, req);
    return res.data;
  },
  reject: async (complaintId: string, reason: string) => {
    const res = await apiClient.post<ComplaintDetail>(`/api/v1/complaints/${complaintId}/reject`, {
      rejected_by: 'Reviewing Officer',
      reason,
    });
    return res.data;
  },
  submit: async (complaintId: string) => {
    const res = await apiClient.post<ComplaintDetail>(`/api/v1/complaints/${complaintId}/submit`);
    return res.data;
  },
  acknowledge: async (complaintId: string, source = 'PORTAL') => {
    const res = await apiClient.post<ComplaintDetail>(`/api/v1/complaints/${complaintId}/acknowledge`, {
      acknowledged_by: 'Ward Junior Engineer',
      source,
    });
    return res.data;
  },
};
