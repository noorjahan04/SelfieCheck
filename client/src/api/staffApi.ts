import { http } from './http';
import type {
  ApprovalPayload,
  AuditEntry,
  CreatedLink,
  DashboardSummary,
  NewLinkPayload,
  Page,
  QueueQuery,
  ReviewPayload,
  StaffUser,
  SubmissionDetail,
  SubmissionListItem,
} from './types';

export const staffApi = {
  async me() {
    return (await http.get<{ user: StaffUser }>('/auth/me')).data.user;
  },
  async login(credentials: { email: string; password: string }) {
    return (await http.post<{ user: StaffUser }>('/auth/login', credentials)).data.user;
  },
  async logout() {
    await http.post('/auth/logout');
  },
  async listSubmissions({ queue, search, risk, page, pageSize }: QueueQuery) {
    const params = { queue, page, pageSize, search: search || undefined, risk: risk || undefined };
    return (await http.get<Page<SubmissionListItem>>('/submissions', { params })).data;
  },
  async getSummary() {
    return (await http.get<DashboardSummary>('/submissions/summary')).data;
  },
  async getSubmission(id: string) {
    return (await http.get<SubmissionDetail>(`/submissions/${id}`)).data;
  },
  async getHistory(id: string) {
    return (await http.get<{ entries: AuditEntry[] }>(`/submissions/${id}/history`)).data.entries;
  },
  async recordDecision({ id, ...payload }: ReviewPayload & { id: string }) {
    return (await http.post<SubmissionDetail>(`/submissions/${id}/review`, payload)).data;
  },
  async respondToDecision({ id, ...payload }: ApprovalPayload & { id: string }) {
    return (await http.post<SubmissionDetail>(`/submissions/${id}/approval`, payload)).data;
  },
  async createLink(payload: NewLinkPayload) {
    return (await http.post<CreatedLink>('/staff/links', payload)).data;
  },
};
