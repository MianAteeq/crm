import { apiClient } from '../../../services/apiClient';
import { InteractiveMenu, InteractiveMenuCategory, MenuAnalyticsData, MenuStatus } from '../types/interactiveMenu';

export const interactiveMenuApi = {
  list: (params?: Record<string, any>) =>
    apiClient.get<{ success: boolean; data: InteractiveMenu[] }>('/whatsapp/menus', { params }).then((r) => r.data),

  get: (id: number) =>
    apiClient.get<{ success: boolean; data: InteractiveMenu }>(`/whatsapp/menus/${id}`).then((r) => r.data),

  create: (payload: Partial<InteractiveMenu>) =>
    apiClient.post<{ success: boolean; data: InteractiveMenu }>('/whatsapp/menus', payload).then((r) => r.data),

  update: (id: number, payload: Partial<InteractiveMenu>) =>
    apiClient.put<{ success: boolean; data: InteractiveMenu }>(`/whatsapp/menus/${id}`, payload).then((r) => r.data),

  remove: (id: number) =>
    apiClient.delete<{ success: boolean }>(`/whatsapp/menus/${id}`).then((r) => r.data),

  duplicate: (id: number) =>
    apiClient.post<{ success: boolean; data: InteractiveMenu }>(`/whatsapp/menus/${id}/duplicate`).then((r) => r.data),

  toggleStatus: (id: number, status: MenuStatus) =>
    apiClient.patch<{ success: boolean; data: InteractiveMenu }>(`/whatsapp/menus/${id}/status`, { status }).then((r) => r.data),

  listCategories: () =>
    apiClient.get<{ success: boolean; data: InteractiveMenuCategory[] }>('/whatsapp/menus/categories').then((r) => r.data),

  createCategory: (payload: { name: string; description?: string }) =>
    apiClient.post<{ success: boolean; data: InteractiveMenuCategory }>('/whatsapp/menus/categories', payload).then((r) => r.data),

  deleteCategory: (id: number) =>
    apiClient.delete<{ success: boolean }>(`/whatsapp/menus/categories/${id}`).then((r) => r.data),

  getAnalytics: () =>
    apiClient.get<{ success: boolean; data: MenuAnalyticsData }>('/whatsapp/menus/analytics').then((r) => r.data),

  generateWithAi: (payload: { prompt: string; menu_type?: 'list' | 'buttons'; language?: 'auto' | 'en' | 'ar' }) =>
    apiClient.post<{ success: boolean; data: Partial<InteractiveMenu> }>('/whatsapp/menus/ai-generate', payload).then((r) => r.data),
};
