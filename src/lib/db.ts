import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is missing.');
}

export const sql = neon(process.env.DATABASE_URL);

export interface LocationItem {
  id: string;
  name: string;
  ghl_location_id: string | null;
  created_at: string;
}

export interface ButtonItem {
  id: string;
  location_id: string;
  location_name?: string;
  name: string;
  functionality: string;
  target_url: string | null;
  status: 'active' | 'testing' | 'paused';
  created_at: string;
  updated_at: string;
}

export interface ButtonLogContact {
  id: string;
  name: string;
}

export interface ButtonLogMetadata {
  opportunity_name?: string;
  monetary_value?: number;
  product_interest?: string;
  pipeline?: string;
  stage?: string;
  [key: string]: unknown;
}

export interface ButtonLogItem {
  id: string;
  button_id: string;
  button_name?: string;
  location_id?: string;
  location_name?: string;
  user_email: string | null;
  user_name: string | null;
  applied_tags: string[];
  action_detail: string | null;
  metadata: ButtonLogMetadata | null;
  contacts: ButtonLogContact[];
  success_count: number;
  fail_count: number;
  source_page: string | null;
  created_at: string;
}
