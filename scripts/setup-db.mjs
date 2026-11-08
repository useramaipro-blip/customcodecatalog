import { neon } from '@neondatabase/serverless';

const databaseUrl = "postgresql://neondb_owner:npg_Flxwc1B8LAgZ@ep-steep-mountain-bd4tjvaw-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";

const sql = neon(databaseUrl);

async function initDatabase() {
  console.log("Applying database schema to Neon...");

  await sql`
    CREATE TABLE IF NOT EXISTS subaccounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      ghl_location_id TEXT NOT NULL UNIQUE,
      environment TEXT NOT NULL DEFAULT 'production',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS buttons (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      subaccount_id UUID NOT NULL REFERENCES subaccounts(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      target_page TEXT NOT NULL,
      dom_selector TEXT NOT NULL,
      action_type TEXT NOT NULL DEFAULT 'Webhook',
      webhook_url TEXT,
      ghl_workflow_id TEXT,
      script_code TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS button_comments (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      button_id UUID NOT NULL REFERENCES buttons(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL DEFAULT 'developer',
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  // Indexes for high performance
  await sql`CREATE INDEX IF NOT EXISTS idx_buttons_subaccount ON buttons(subaccount_id);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_comments_button ON button_comments(button_id);`;

  console.log("Schema applied successfully!");

  // Check if we already have subaccounts, if not seed 2 realistic ones
  const existingSubaccounts = await sql`SELECT count(*) FROM subaccounts;`;
  const count = parseInt(existingSubaccounts[0].count, 10);

  if (count === 0) {
    console.log("Seeding initial subaccounts and sample buttons...");
    const [sub1] = await sql`
      INSERT INTO subaccounts (name, ghl_location_id, environment)
      VALUES ('Apex MedSpa Group', 'loc_medspa_8921', 'production')
      RETURNING id;
    `;

    const [sub2] = await sql`
      INSERT INTO subaccounts (name, ghl_location_id, environment)
      VALUES ('Premier Realty Co.', 'loc_realty_4412', 'production')
      RETURNING id;
    `;

    await sql`
      INSERT INTO buttons (subaccount_id, name, description, target_page, dom_selector, action_type, webhook_url, status)
      VALUES 
      (${sub1.id}, 'One-Click Instant SMS Blast', 'Triggers emergency broadcast workflow for scheduled clients', 'Contact Details > Action Bar', '#contact-detail-actions', 'GHL Automation', 'https://services.leadconnectorhq.com/hooks/blast-sms', 'active'),
      (${sub1.id}, 'Archive Inactive Client Record', 'Marks contact archived and tags as inactive in GHL', 'Conversations > Header Tools', '.conversation-top-toolbar', 'Webhook', 'https://services.leadconnectorhq.com/hooks/archive', 'paused'),
      (${sub2.id}, 'Send Deal to Zapier Dispatcher', 'Dispatches closed-won opportunity data to external ERP', 'Opportunity Board > Pipeline Card', '.pipeline-card-footer', 'Webhook', 'https://hooks.zapier.com/hooks/catch/deal-dispatch', 'active');
    `;
    console.log("Sample data seeded!");
  } else {
    console.log(`Database already has ${count} subaccount(s).`);
  }
}

initDatabase()
  .then(() => {
    console.log("Setup completed successfully.");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Setup failed:", err);
    process.exit(1);
  });

