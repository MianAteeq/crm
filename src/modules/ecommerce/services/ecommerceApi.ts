import { apiClient } from '../../../services/apiClient';
import { EcommerceOverviewData } from '../types/ecommerce';

export const ecommerceApi = {
  getOverview: () =>
    apiClient.get<{ success: boolean; data: EcommerceOverviewData }>('/ecommerce/overview').then((r) => r.data),

  getMarketplace: () =>
    apiClient.get('/ecommerce/marketplace').then((r) => r.data),

  getIntegrations: () =>
    apiClient.get('/ecommerce/integrations').then((r) => r.data),

  getAddonStatus: () =>
    apiClient.get('/ecommerce/addon').then((r) => r.data),

  activateAddon: (payload?: { store_limit?: number; billing_cycle?: 'monthly' | 'yearly' }) =>
    apiClient.post('/ecommerce/addon/activate', payload || {}).then((r) => r.data),

  deactivateAddon: () =>
    apiClient.post('/ecommerce/addon/deactivate').then((r) => r.data),

  connectProvider: (provider: string, payload?: { shop?: string }) =>
    apiClient.post<{ success: boolean; authorization_url: string }>(`/ecommerce/oauth/${provider}/connect`, payload || {}).then((r) => r.data),

  updateSettings: (id: number, payload: Record<string, any>) =>
    apiClient.put(`/ecommerce/integrations/${id}/settings`, payload).then((r) => r.data),

  registerWebhooks: (id: number) =>
    apiClient.post(`/ecommerce/integrations/${id}/webhooks/register`).then((r) => r.data),

  getWebhookHealth: (id: number) =>
    apiClient.get(`/ecommerce/integrations/${id}/webhooks/health`).then((r) => r.data),

  recoverWebhooks: (id: number) =>
    apiClient.post(`/ecommerce/integrations/${id}/webhooks/recover`).then((r) => r.data),

  disconnect: (id: number) =>
    apiClient.delete(`/ecommerce/integrations/${id}`).then((r) => r.data),

  triggerSync: (integrationId: number, entityType = 'all') =>
    apiClient.post(`/ecommerce/integrations/${integrationId}/sync`, { entity_type: entityType }).then((r) => r.data),

  getCustomers: (params?: Record<string, any>) =>
    apiClient.get('/ecommerce/customers', { params }).then((r) => r.data),

  getCustomer: (id: number) =>
    apiClient.get(`/ecommerce/customers/${id}`).then((r) => r.data),

  getOrders: (params?: Record<string, any>) =>
    apiClient.get('/ecommerce/orders', { params }).then((r) => r.data),

  getOrder: (id: number) =>
    apiClient.get(`/ecommerce/orders/${id}`).then((r) => r.data),

  getPayments: (params?: Record<string, any>) =>
    apiClient.get('/ecommerce/payments', { params }).then((r) => r.data),

  getProducts: (params?: Record<string, any>) =>
    apiClient.get('/ecommerce/products', { params }).then((r) => r.data),

  getFulfillments: (params?: Record<string, any>) =>
    apiClient.get('/ecommerce/fulfillments', { params }).then((r) => r.data),

  getAbandonedCarts: (params?: Record<string, any>) =>
    apiClient.get('/ecommerce/abandoned-carts', { params }).then((r) => r.data),

  recoverCart: (id: number) =>
    apiClient.post(`/ecommerce/abandoned-carts/${id}/recover`).then((r) => r.data),

  getSyncLogs: (params?: Record<string, any>) =>
    apiClient.get('/ecommerce/sync-logs', { params }).then((r) => r.data),

  getWebhookLogs: (params?: Record<string, any>) =>
    apiClient.get('/ecommerce/webhook-logs', { params }).then((r) => r.data),

  retryWebhook: (id: number) =>
    apiClient.post(`/ecommerce/webhook-logs/${id}/retry`).then((r) => r.data),

  // Superadmin
  adminOverview: () => apiClient.get('/admin/ecommerce/overview').then((r) => r.data),
  adminIntegrations: (params?: Record<string, any>) => apiClient.get('/admin/ecommerce/integrations', { params }).then((r) => r.data),
  adminSyncLogs: (params?: Record<string, any>) => apiClient.get('/admin/ecommerce/sync-logs', { params }).then((r) => r.data),
  adminWebhookLogs: (params?: Record<string, any>) => apiClient.get('/admin/ecommerce/webhook-logs', { params }).then((r) => r.data),
  adminRetrySync: (integrationId: number) => apiClient.post(`/admin/ecommerce/integrations/${integrationId}/retry-sync`).then((r) => r.data),
  adminSuspend: (integrationId: number) => apiClient.post(`/admin/ecommerce/integrations/${integrationId}/suspend`).then((r) => r.data),
  adminSubscriptions: (params?: Record<string, any>) => apiClient.get('/admin/ecommerce/subscriptions', { params }).then((r) => r.data),
  adminUpdateSubscription: (tenantId: number, payload: Record<string, any>) =>
    apiClient.put(`/admin/ecommerce/subscriptions/${tenantId}`, payload).then((r) => r.data),
};
