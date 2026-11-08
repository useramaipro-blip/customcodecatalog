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
