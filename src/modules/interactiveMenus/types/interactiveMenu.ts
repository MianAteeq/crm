export type MenuType = 'list' | 'buttons' | 'text';
export type MenuStatus = 'draft' | 'active' | 'inactive';

export type MenuActionType =
  | 'send_text'
  | 'open_submenu'
  | 'send_interactive_list'
  | 'send_reply_buttons'
  | 'assign_agent'
  | 'transfer_to_human'
  | 'add_customer_tag'
  | 'update_customer_field'
  | 'create_lead'
  | 'trigger_workflow'
  | 'end_conversation';

export interface InteractiveMenuOption {
  id?: number;
  option_id: string;
  title: string;
  description?: string;
  action_type: MenuActionType;
  action_configuration: Record<string, any>;
  sort_order?: number;
}

export interface InteractiveMenuSection {
  id?: number;
  title: string;
  sort_order?: number;
  options: InteractiveMenuOption[];
}

export interface InteractiveMenuCategory {
  id: number;
  name: string;
  description?: string;
  sort_order: number;
  menus_count?: number;
}

export interface InteractiveMenu {
  id?: number;
  category_id?: number | null;
  category?: { id: number; name: string } | null;
  name: string;
  description?: string;
  menu_type: MenuType;
  welcome_message?: string;
  header_text?: string;
  body_text: string;
  footer_text?: string;
  button_label?: string;
  trigger_keywords: string[];
  is_default: boolean;
  status: MenuStatus;
  sections: InteractiveMenuSection[];
  buttons?: InteractiveMenuOption[];
  options?: InteractiveMenuOption[];
  logs_count?: number;
  updated_at?: string;
}

export interface MenuAnalyticsData {
  kpis: {
    total_interactions: number;
    unique_customers: number;
    submenu_navigations: number;
    completed_interactions: number;
    human_handovers: number;
    failed_deliveries: number;
  };
  top_options: Array<{ selected_option_id: string; total: number }>;
  recent_logs: Array<{
    id: number;
    selected_option_id?: string;
    action_type?: string;
    execution_status: string;
    error_message?: string;
    created_at: string;
    menu?: { id: number; name: string };
    contact?: { id: number; name?: string; phone?: string };
  }>;
}
