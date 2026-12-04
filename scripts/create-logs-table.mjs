import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL || "postgresql://neondb_owner:npg_Flxwc1B8LAgZ@ep-steep-mountain-bd4tjvaw-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
const sql = neon(databaseUrl);

async function createLogsTable() {
  console.log("Creating button_logs table in Neon...");

  await sql`
    CREATE TABLE IF NOT EXISTS button_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      button_id UUID NOT NULL REFERENCES buttons(id) ON DELETE CASCADE,
      user_email TEXT,
      user_name TEXT,
      applied_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      action_detail TEXT,
      metadata JSONB,
      contacts JSONB NOT NULL DEFAULT '[]'::jsonb,
      success_count INTEGER NOT NULL DEFAULT 0,
      fail_count INTEGER NOT NULL DEFAULT 0,
      source_page TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_button_logs_button_id ON button_logs(button_id);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_button_logs_created_at ON button_logs(created_at DESC);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_button_logs_user_email ON button_logs(user_email);`;

  console.log("button_logs table and indexes created successfully!");
}

createLogsTable()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Failed to create button_logs table:", err);
    process.exit(1);
  });
