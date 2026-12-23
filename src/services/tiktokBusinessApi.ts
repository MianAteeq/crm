import { apiClient } from './apiClient';

const BASE = '/v1/social/tiktok-business';

export const tiktokBusinessApi = {
  getStatus: () => apiClient.get(BASE).then((r) => r.data),
  verify: () => apiClient.post(`${BASE}/verify`).then((r) => r.data),
  startAccountsOAuth: (connectionId?: number) =>
    apiClient.post(`${BASE}/accounts/connect`, { connection_id: connectionId }).then((r) => r.data),
  confirmAccountsOAuth: (receipt: string) =>
    apiClient.post(`${BASE}/accounts/confirm`, { receipt }).then((r) => r.data),
  startAdvertiserOAuth: (connectionId?: number) =>
    apiClient.post(`${BASE}/advertiser/connect`, { connection_id: connectionId }).then((r) => r.data),
  confirmAdvertiserOAuth: (receipt: string) =>
    apiClient.post(`${BASE}/advertiser/confirm`, { receipt }).then((r) => r.data),
  selectAdvertiserAccount: (id: number, advertiserId: string) =>
    apiClient.post(`${BASE}/advertiser/${id}/select`, { advertiser_id: advertiserId }).then((r) => r.data),
  refreshConnection: (id: number) => apiClient.post(`${BASE}/${id}/refresh`).then((r) => r.data),
  disconnect: (id: number) => apiClient.delete(`${BASE}/${id}`).then((r) => r.data),

  // Account Management & Media
  getInsights: (id: number, startDate?: string, endDate?: string) =>
    apiClient
      .get(`${BASE}/accounts/${id}/insights`, { params: { start_date: startDate, end_date: endDate } })
      .then((r) => r.data),
  listVideos: (id: number, cursor?: string, maxCount = 20) =>
    apiClient
      .get(`${BASE}/accounts/${id}/videos`, { params: { cursor, max_count: maxCount } })
      .then((r) => r.data),
  syncAnalytics: (id: number, days = 30) =>
    apiClient.post(`${BASE}/accounts/${id}/analytics/sync`, { days }).then((r) => r.data),

  // Content Publishing
  publishVideo: (
    id: number,
    payload: {
      video_url: string;
      caption?: string;
      disable_comment?: boolean;
      disable_duet?: boolean;
      disable_stitch?: boolean;
    },
  ) => apiClient.post(`${BASE}/accounts/${id}/publish/video`, payload).then((r) => r.data),
  publishPhoto: (
    id: number,
    payload: {
      photo_urls: string[];
      caption?: string;
      cover_index?: number;
      disable_comment?: boolean;
      auto_add_music?: boolean;
      privacy_level?: string;
    },
  ) => apiClient.post(`${BASE}/accounts/${id}/publish/photo`, payload).then((r) => r.data),
  getPublishStatus: (id: number, publishId: string) =>
    apiClient.get(`${BASE}/accounts/${id}/publish/status`, { params: { publish_id: publishId } }).then((r) => r.data),
  listUrlProperties: (id: number, sync = false) =>
    apiClient.get(`${BASE}/accounts/${id}/url-properties`, { params: { sync: sync ? 1 : 0 } }).then((r) => r.data),
  addUrlProperty: (id: number, host?: string) =>
    apiClient.post(`${BASE}/accounts/${id}/url-properties/add`, { host }).then((r) => r.data),
  verifyUrlProperty: (id: number, host?: string) =>
    apiClient.post(`${BASE}/accounts/${id}/url-properties/verify`, { host }).then((r) => r.data),
  getVideoSettings: (id: number) =>
    apiClient.get(`${BASE}/accounts/${id}/video/settings`).then((r) => r.data),
  searchLocations: (id: number, keyword: string) =>
    apiClient.get(`${BASE}/accounts/${id}/publish/locations`, { params: { keyword } }).then((r) => r.data),
  suggestHashtags: (id: number, keyword: string) =>
    apiClient.get(`${BASE}/accounts/${id}/hashtags`, { params: { keyword } }).then((r) => r.data),
  authorizePost: (id: number, itemId: string) =>
    apiClient.post(`${BASE}/accounts/${id}/post/authorize`, { item_id: itemId }).then((r) => r.data),
  getPostAuthStatus: (id: number, itemId: string) =>
    apiClient.get(`${BASE}/accounts/${id}/post/authorize/status`, { params: { item_id: itemId } }).then((r) => r.data),
  deletePostAuth: (id: number, itemId: string) =>
    apiClient.post(`${BASE}/accounts/${id}/post/authorize/delete`, { item_id: itemId }).then((r) => r.data),

  // Comment Management
  syncComments: (id: number, videoId: string, cursor?: string) =>
    apiClient.post(`${BASE}/accounts/${id}/comments/sync`, { video_id: videoId, cursor }).then((r) => r.data),
  listComments: (params?: { status?: string; search?: string; video_id?: string }) =>
    apiClient.get(`${BASE}/accounts/comments`, { params }).then((r) => r.data),
  listCommentReplies: (commentId: number, cursor?: string) =>
    apiClient.get(`${BASE}/accounts/comments/${commentId}/replies`, { params: { cursor } }).then((r) => r.data),
  createComment: (id: number, videoId: string, text: string) =>
    apiClient.post(`${BASE}/accounts/${id}/comments`, { video_id: videoId, text }).then((r) => r.data),
  replyComment: (commentId: number, message: string) =>
    apiClient.post(`${BASE}/accounts/comments/${commentId}/reply`, { message }).then((r) => r.data),
  moderateComment: (commentId: number, action: 'hide' | 'unhide' | 'delete') =>
    apiClient.post(`${BASE}/accounts/comments/${commentId}/moderate`, { action }).then((r) => r.data),
  likeComment: (commentId: number, action: 'LIKE' | 'UNLIKE' = 'LIKE') =>
    apiClient.post(`${BASE}/accounts/comments/${commentId}/like`, { action }).then((r) => r.data),
  pinComment: (commentId: number, action: 'PIN' | 'UNPIN' = 'PIN') =>
    apiClient.post(`${BASE}/accounts/comments/${commentId}/pin`, { action }).then((r) => r.data),
  promoteCommentToLead: (commentId: number) =>
    apiClient.post(`${BASE}/accounts/comments/${commentId}/promote-lead`).then((r) => r.data),

  // Lead Generation
  syncForms: (connectionId: number, advertiserId?: string) =>
    apiClient
      .post(`${BASE}/leads/${connectionId}/forms/sync`, advertiserId ? { advertiser_id: advertiserId } : {})
      .then((r) => r.data),
  addLeadForm: (connectionId: number, pageId: string, name?: string) =>
    apiClient.post(`${BASE}/leads/${connectionId}/forms/add`, { page_id: pageId, name }).then((r) => r.data),
  syncLeads: (formId: number) =>
    apiClient.post(`${BASE}/leads/forms/${formId}/sync`).then((r) => r.data),
  createTestLead: (formId: number) =>
    apiClient.post(`${BASE}/leads/forms/${formId}/test-lead`).then((r) => r.data),
  getLeadFields: (connectionId: number, advertiserId: string, pageId?: string) =>
    apiClient
      .get(`${BASE}/leads/${connectionId}/fields`, { params: { advertiser_id: advertiserId, page_id: pageId } })
      .then((r) => r.data),
  listLeadTasks: (connectionId: number, advertiserId: string, pageId?: string) =>
    apiClient
      .get(`${BASE}/leads/${connectionId}/tasks`, { params: { advertiser_id: advertiserId, page_id: pageId } })
      .then((r) => r.data),
  createLeadTask: (
    connectionId: number,
    payload: { advertiser_id: string; page_id: string; start_time?: string; end_time?: string },
  ) => apiClient.post(`${BASE}/leads/${connectionId}/tasks`, payload).then((r) => r.data),
  getLeadTaskStatus: (connectionId: number, advertiserId: string, taskId: string) =>
    apiClient
      .get(`${BASE}/leads/${connectionId}/tasks/status`, { params: { advertiser_id: advertiserId, task_id: taskId } })
      .then((r) => r.data),
  downloadLeadTask: (formId: number, taskId: string) =>
    apiClient.post(`${BASE}/leads/forms/${formId}/tasks/download`, { task_id: taskId }).then((r) => r.data),
  importLeadCsv: (formId: number, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient
      .post(`${BASE}/leads/forms/${formId}/import-csv`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  getLeadsDashboard: (live = false, accountIds?: string[]) =>
    apiClient
      .get(`${BASE}/leads/dashboard`, {
        params: {
          live: live ? 1 : 0,
          account_ids: accountIds && accountIds.length > 0 ? accountIds.join(',') : undefined,
        },
      })
      .then((r) => r.data),
  diagnoseLeads: (connectionId?: number) =>
    apiClient
      .get(`${BASE}/leads/diagnose`, { params: connectionId ? { connection_id: connectionId } : undefined })
      .then((r) => r.data),
  syncAllLeads: (advertiserIds?: string[]) =>
    apiClient
      .post(`${BASE}/leads/sync-all`, advertiserIds && advertiserIds.length > 0 ? { advertiser_ids: advertiserIds } : {})
      .then((r) => r.data),
  listLeadSubmissions: (params?: {
    search?: string;
    form_id?: number;
    source_type?: string;
    lead_status?: string;
    account_id?: string;
    account_ids?: string;
    campaign?: string;
    assigned_user_id?: number;
    qualified?: 'yes' | 'no';
    date_from?: string;
    date_to?: string;
    page?: number;
    per_page?: number;
  }) => apiClient.get(`${BASE}/leads/submissions`, { params }).then((r) => r.data),
  updateLeadSubmission: (id: number, payload: { lead_status?: string; assigned_user_id?: number | null }) =>
    apiClient.patch(`${BASE}/leads/submissions/${id}`, payload).then((r) => r.data),
  qualifyLeadSubmission: (id: number) =>
    apiClient.post(`${BASE}/leads/submissions/${id}/qualify`).then((r) => r.data),
  deleteLeadSubmission: (id: number) =>
    apiClient.delete(`${BASE}/leads/submissions/${id}`).then((r) => r.data),
};
