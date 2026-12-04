import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      button_id,
      button_name,
      location_name,
      user_email,
      user_name,
      applied_tags,
      action_detail,
      metadata,
      contacts,
      success_count,
      fail_count,
      source_page,
    } = body ?? {};

    let resolvedButtonId: string | null = null;

    if (typeof button_id === "string" && UUID_REGEX.test(button_id.trim())) {
      const [found] = await sql`
        SELECT id FROM buttons WHERE id = ${button_id.trim()} LIMIT 1;
      `;
      if (found) resolvedButtonId = found.id;
    }

    if (!resolvedButtonId && typeof button_name === "string" && button_name.trim()) {
      const trimmedBtnName = button_name.trim();
      if (typeof location_name === "string" && location_name.trim()) {
        const [found] = await sql`
          SELECT b.id
          FROM buttons b
          INNER JOIN locations l ON b.location_id = l.id
          WHERE LOWER(b.name) = LOWER(${trimmedBtnName})
            AND LOWER(l.name) = LOWER(${location_name.trim()})
          LIMIT 1;
        `;
        if (found) resolvedButtonId = found.id;
      }

      if (!resolvedButtonId) {
        const [found] = await sql`
          SELECT id FROM buttons WHERE LOWER(name) = LOWER(${trimmedBtnName}) LIMIT 1;
        `;
        if (found) resolvedButtonId = found.id;
      }
    }

    if (!resolvedButtonId) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Valid button_id or matching button_name is required.",
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const safeContacts = Array.isArray(contacts)
      ? contacts
          .filter((c) => c && (c.id || c.name))
          .map((c) => ({
            id: String(c.id ?? ""),
            name: String(c.name ?? c.id ?? "Unknown"),
          }))
      : [];

    const safeTags = Array.isArray(applied_tags)
      ? applied_tags.map((t) => String(t).trim()).filter(Boolean)
      : [];

    const safeSuccessCount =
      typeof success_count === "number" && success_count >= 0
        ? success_count
        : safeContacts.length;

    const safeFailCount =
      typeof fail_count === "number" && fail_count >= 0 ? fail_count : 0;

    const cleanEmail =
      typeof user_email === "string" && user_email.trim()
        ? user_email.trim().toLowerCase()
        : "unknown";

    const cleanName =
      typeof user_name === "string" && user_name.trim()
        ? user_name.trim()
        : null;

    const cleanDetail =
      typeof action_detail === "string" && action_detail.trim()
        ? action_detail.trim()
        : null;

    const cleanSource =
      typeof source_page === "string" && source_page.trim()
        ? source_page.trim()
        : null;

    const safeMetadata =
      metadata && typeof metadata === "object" && !Array.isArray(metadata)
        ? metadata
        : null;

    const [inserted] = await sql`
      INSERT INTO button_logs (
        button_id,
        user_email,
        user_name,
        applied_tags,
        action_detail,
        metadata,
        contacts,
        success_count,
        fail_count,
        source_page
      )
      VALUES (
        ${resolvedButtonId},
        ${cleanEmail},
        ${cleanName},
        ${JSON.stringify(safeTags)}::jsonb,
        ${cleanDetail},
        ${safeMetadata ? JSON.stringify(safeMetadata) : null}::jsonb,
        ${JSON.stringify(safeContacts)}::jsonb,
        ${safeSuccessCount},
        ${safeFailCount},
        ${cleanSource}
      )
      RETURNING id, button_id, created_at;
    `;

    return NextResponse.json(
      { success: true, log: inserted },
      { status: 201, headers: corsHeaders }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to record button log";
    console.error("POST /api/logs error:", error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function GET() {
  try {
    const logs = await sql`
      SELECT
        bl.id,
        bl.button_id,
        b.name AS button_name,
        l.id AS location_id,
        l.name AS location_name,
        bl.user_email,
        bl.user_name,
        bl.applied_tags,
        bl.action_detail,
        bl.metadata,
        bl.contacts,
        bl.success_count,
        bl.fail_count,
        bl.source_page,
        bl.created_at
      FROM button_logs bl
      INNER JOIN buttons b ON bl.button_id = b.id
      INNER JOIN locations l ON b.location_id = l.id
      ORDER BY bl.created_at DESC
      LIMIT 200;
    `;

    return NextResponse.json(
      { success: true, logs },
      { status: 200, headers: corsHeaders }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch logs";
    console.error("GET /api/logs error:", error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
