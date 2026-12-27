import { apiClient } from './apiClient';

export type InboxChannel = 'whatsapp' | 'facebook' | 'instagram' | 'tiktok' | 'tiktok_business';
export type InboxView =
  | 'team'
  | 'mine'
  | 'unread'
  | 'starred'
  | 'following'
  | 'recent'
  | 'others'
  | 'unassigned'
  | 'sla_overdue';

export interface InboxConversation {
  channel: InboxChannel;
  source_id: number;
  contact_id?: number | null;
  display_name: string;
  external_id?: string;
  avatar_url?: string;
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
  is_unread: boolean;
  status: 'open' | 'pending' | 'resolved';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  assigned_to_user_id?: number | null;
  assigned_to_name?: string | null;
  is_starred: boolean;
  is_following: boolean;
  identity_status: 'linked' | 'unresolved';
  sla_status?: 'running' | 'warning' | 'overdue' | 'met' | 'paused' | 'inactive' | null;
  sla_due_at?: string | null;
  sla_started_at?: string | null;
  can_send_freeform?: boolean;
  send_restriction?: string | null;
  is_auto_reply_active?: boolean;
}

export interface InboxMessage {
  id: number;
  provider_id?: string;
  direction: 'inbound' | 'outbound';
  body?: string;
  type: string;
  status?: string;
  timestamp: string;
  attachment?: { url: string; mime_type?: string; file_name?: string } | null;
}

export interface InboxNote {
  id: number;
  content: string;
  created_at: string;
  user?: { id: number; name: string; avatar?: string };
}

const SKIP = { headers: { 'X-Skip-Loader': 'true', 'X-Skip-Toast': 'true' } };

export const unifiedInboxApi = {
  bootstrap: () =>
    apiClient.get('/inbox/bootstrap', { headers: { 'X-Skip-Loader': 'true' } }).then((r) => r.data),
  conversations: (params: any) =>
    apiClient.get('/inbox/conversations', { params, ...SKIP }).then((r) => r.data),
  startWhatsApp: (phone: string) =>
    apiClient.post('/inbox/whatsapp/start', { phone }).then((r) => r.data),
  whatsappTemplates: () =>
    apiClient.get('/whatsapp/templates', SKIP).then((r) => r.data),
  sendWhatsAppTemplate: (payload: {
    template_id: number;
    phone: string;
    conversation_id?: number;
    without_contact?: boolean;
    parameters?: string[];
  }) => apiClient.post('/whatsapp/templates/send', payload).then((r) => r.data),
  detail: (channel: InboxChannel, id: number) =>
    apiClient.get(`/inbox/conversations/${channel}/${id}`, SKIP).then((r) => r.data),
  updateState: (channel: InboxChannel, id: number, data: any) =>
    apiClient.patch(`/inbox/conversations/${channel}/${id}/state`, data, SKIP).then((r) => r.data),
  addNote: (channel: InboxChannel, id: number, content: string) =>
    apiClient.post(`/inbox/conversations/${channel}/${id}/notes`, { content }).then((r) => r.data),
  snippets: (search = '') =>
    apiClient.get('/inbox/snippets', { params: { search }, ...SKIP }).then((r) => r.data),
  saveSnippet: (data: any) => apiClient.post('/inbox/snippets', data).then((r) => r.data),
  deleteSnippet: (id: number) => apiClient.delete(`/inbox/snippets/${id}`).then((r) => r.data),
  renderSnippet: (channel: InboxChannel, id: number, snippet_id: number) =>
    apiClient
      .post(`/inbox/conversations/${channel}/${id}/render-snippet`, { snippet_id }, SKIP)
      .then((r) => r.data),
  saveSlaPolicy: (data: any) => apiClient.put('/inbox/sla-policies', data).then((r) => r.data),
  slaReport: (channel: InboxChannel = 'whatsapp') =>
    apiClient.get('/inbox/sla-report', { params: { channel }, ...SKIP }).then((r) => r.data),
  createTask: (channel: InboxChannel, id: number, data: any) =>
    apiClient.post(`/inbox/conversations/${channel}/${id}/tasks`, data).then((r) => r.data),
  sendText: (channel: InboxChannel, id: number, message: string) =>
    channel === 'whatsapp'
      ? apiClient.post('/messages/send', { conversation_id: id, message }, SKIP).then((r) => r.data)
      : apiClient
          .post(`/v1/social/inbox/conversations/${id}/messages`, { message }, SKIP)
          .then((r) => r.data),
  sendMedia: async (
    channel: InboxChannel,
    id: number,
    file: File,
    caption?: string,
    onProgress?: (percent: number) => void,
  ) => {
    const config = {
      ...SKIP,
      headers: { ...SKIP.headers, 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt: any) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    };
    if (channel === 'whatsapp') {
      const form = new FormData();
      form.append('conversation_id', String(id));
      form.append('file', file);
      return apiClient.post('/messages/send-media', form, config).then((r) => r.data);
    }
    const uploadForm = new FormData();
    uploadForm.append('file', file);
    const uploaded = await apiClient.post('/v1/social/media/upload', uploadForm, config).then((r) => r.data);
    const attachmentUrl = uploaded?.data?.url || uploaded?.url || uploaded?.data?.stream_url;
    if (!attachmentUrl) {
      throw new Error('Media upload did not return a valid URL.');
    }
    const attachmentType = file.type.startsWith('video/')
      ? 'video'
      : file.type.startsWith('audio/')
        ? 'audio'
        : file.type.startsWith('image/')
          ? 'image'
          : 'file';
    return apiClient
      .post(
        `/v1/social/inbox/conversations/${id}/messages`,
        {
          message: caption?.trim() || undefined,
          attachment_url: attachmentUrl,
          attachment_type: attachmentType,
        },
        SKIP,
      )
      .then((r) => r.data);
  },
  syncSocial: () =>
    apiClient.post('/v1/social/inbox/conversations/sync', {}, SKIP).then((r) => r.data),
  searchContacts: (search: string) =>
    apiClient.get('/contacts', { params: { search, per_page: 12 }, ...SKIP }).then((r) => r.data),
  linkSocialContact: (id: number, contactId: number) =>
    apiClient
      .post(`/v1/social/inbox/conversations/${id}/link-contact`, { contact_id: contactId })
      .then((r) => r.data),
  createSocialContact: (
    id: number,
    payload: { name?: string; email?: string; phone?: string; company?: string },
  ) =>
    apiClient.post(`/v1/social/inbox/conversations/${id}/create-contact`, payload).then((r) => r.data),
  suggestReply: (comment: string, postCaption = '', tone = 'friendly') =>
    apiClient
      .post('/v1/social/ai/suggest-reply', { comment, post_caption: postCaption, tone }, SKIP)
      .then((r) => r.data),
};
