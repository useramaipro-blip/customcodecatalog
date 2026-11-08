import { neon } from '@neondatabase/serverless';

const databaseUrl = "postgresql://neondb_owner:npg_Flxwc1B8LAgZ@ep-steep-mountain-bd4tjvaw-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
const sql = neon(databaseUrl);

async function simplifyDatabase() {
  console.log("Setting up simplified, clean tables...");

  // Drop any legacy tables cleanly
  await sql`DROP TABLE IF EXISTS button_comments CASCADE;`;
  await sql`DROP TABLE IF EXISTS buttons CASCADE;`;
  await sql`DROP TABLE IF EXISTS subaccounts CASCADE;`;
  await sql`DROP TABLE IF EXISTS locations CASCADE;`;

  // Locations / Subaccounts table
  await sql`
    CREATE TABLE locations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL UNIQUE,
      ghl_location_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  // Buttons table
  await sql`
    CREATE TABLE buttons (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      functionality TEXT NOT NULL,
      placement TEXT,
      script_or_webhook TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`CREATE INDEX idx_buttons_location ON buttons(location_id);`;

  console.log("Clean simplified schema created successfully! No dummy data.");
}

simplifyDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

