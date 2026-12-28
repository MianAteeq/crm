export interface EcommerceCapabilities {
  oauth: boolean;
  token_refresh: boolean;
  customers_sync: boolean;
  orders_sync: boolean;
  payments_sync: boolean;
  abandoned_carts_sync: boolean;
  webhooks: boolean;
  available: boolean;
  status: 'active' | 'coming_soon';
}

export interface MarketplaceProvider {
  key: string;
  name: string;
  description: string;
  capabilities: EcommerceCapabilities;
}

export interface EcommerceIntegration {
  id: number;
  tenant_id: number;
  provider: string;
  store_id: string;
  store_name: string | null;
  store_domain: string | null;
  token_expires_at: string | null;
  scopes: string[] | null;
  connection_status: 'connected' | 'disconnected' | 'expired' | 'suspended';
  last_synced_at: string | null;
  settings: {
    currency?: string;
    auto_sync?: boolean;
    abandoned_cart_auto_recovery?: boolean;
    abandoned_cart_template_id?: number | null;
    webhook_url?: string;
    webhooks_registered_at?: string;
  } | null;
  created_at: string;
}

export interface EcommerceAddonStatus {
  addon_key: string;
  status: 'active' | 'inactive' | 'suspended';
  active?: boolean;
  store_limit: number;
  price: number;
  currency: string;
  billing_cycle: 'monthly' | 'yearly';
}

export interface EcommerceOverviewData {
  addon: EcommerceAddonStatus;
  metrics: {
    connected_stores: number;
    total_customers: number;
    total_orders: number;
    paid_orders: number;
    total_revenue: number;
    total_payments: number;
    abandoned_carts: number;
    recovered_carts: number;
    failed_syncs: number;
  };
  stores: EcommerceIntegration[];
  marketplace: MarketplaceProvider[];
}

export interface EcommerceCustomer {
  id: number;
  integration_id: number;
  contact_id: number | null;
  external_customer_id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  city: string | null;
  orders_count: number;
  total_spent: string | number;
  last_synced_at: string | null;
  integration?: { id: number; store_name: string | null; provider: string };
  contact?: { id: number; name: string; phone: string; email: string | null };
}

export interface EcommerceOrder {
  id: number;
  integration_id: number;
  ecommerce_customer_id: number | null;
  external_order_id: string;
  order_number: string | null;
  order_status: string;
  payment_status: string;
  fulfillment_status: string | null;
  subtotal: string | number;
  discount: string | number;
  shipping_amount: string | number;
  tax_amount: string | number;
  total_amount: string | number;
  currency: string;
  order_date: string | null;
  integration?: { id: number; store_name: string | null; provider: string };
  customer?: { id: number; name: string | null; email: string | null; phone: string | null };
  items?: Array<{
    id: number;
    product_name: string;
    sku: string | null;
    quantity: number;
    unit_price: string | number;
    total_price: string | number;
  }>;
}

export interface EcommercePayment {
  id: number;
  integration_id: number;
  order_id: number | null;
  external_payment_id: string;
  payment_method: string | null;
  payment_status: string;
  transaction_amount: string | number;
  currency: string;
  transaction_date: string | null;
  integration?: { id: number; store_name: string | null; provider: string };
  order?: { id: number; order_number: string | null; total_amount: string | number };
}

export interface EcommerceAbandonedCart {
  id: number;
  integration_id: number;
  ecommerce_customer_id: number | null;
  external_cart_id: string;
  customer_email: string | null;
  customer_phone: string | null;
  cart_total: string | number;
  currency: string;
  recovery_url: string | null;
  cart_status: 'abandoned' | 'recovered' | 'expired';
  recovery_message_sent_at: string | null;
  recovery_message_status: string | null;
  abandoned_at: string | null;
  recovered_at: string | null;
  integration?: { id: number; store_name: string | null; provider: string };
  customer?: { id: number; name: string | null; email: string | null; phone: string | null };
  items?: Array<{ id: number; product_name: string; quantity: number; unit_price: string | number }>;
}

export interface EcommerceSyncLog {
  id: number;
  integration_id: number;
  entity_type: string;
  sync_type: string;
  records_processed: number;
  records_created: number;
  records_updated: number;
  records_failed: number;
  status: 'running' | 'completed' | 'failed';
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  integration?: { id: number; store_name: string | null; provider: string };
}

export interface EcommerceWebhookLog {
  id: number;
  integration_id: number | null;
  provider: string;
  event_name: string;
  external_event_id: string | null;
  signature_valid: boolean;
  processing_status: 'pending' | 'processed' | 'failed' | 'ignored';
  error_message: string | null;
  received_at: string | null;
  processed_at: string | null;
  integration?: { id: number; store_name: string | null; provider: string };
}
