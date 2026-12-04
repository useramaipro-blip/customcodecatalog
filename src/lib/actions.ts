"use server";

import { sql, LocationItem, ButtonItem, ButtonLogItem } from "./db";
import { revalidatePath } from "next/cache";

export async function fetchCatalogData() {
  try {
    const locations = (await sql`
      SELECT id, name, ghl_location_id, created_at
      FROM locations
      ORDER BY name ASC;
    `) as LocationItem[];

    const buttons = (await sql`
      SELECT 
        b.id,
        b.location_id,
        l.name AS location_name,
        b.name,
        b.functionality,
        b.target_url,
        b.status,
        b.created_at,
        b.updated_at
      FROM buttons b
      INNER JOIN locations l ON b.location_id = l.id
      ORDER BY b.created_at DESC;
    `) as ButtonItem[];

    return {
      success: true,
      locations,
      buttons,
    };
  } catch (error: any) {
    console.error("fetchCatalogData error:", error);
    return {
      success: false,
      locations: [],
      buttons: [],
      error: error.message || "Failed to load catalog data",
    };
  }
}

export async function createButtonAction(data: {
  location_id?: string;
  new_location_name?: string;
  name: string;
  functionality: string;
  target_url?: string;
  status?: string;
}) {
  try {
    let resolvedLocationId = data.location_id;

    // If adding a new location by name
    if (data.new_location_name && data.new_location_name.trim().length > 0) {
      const trimmedName = data.new_location_name.trim();

      const [existing] = await sql`
        SELECT id FROM locations WHERE LOWER(name) = LOWER(${trimmedName}) LIMIT 1;
      `;

      if (existing) {
        resolvedLocationId = existing.id;
      } else {
        const [inserted] = await sql`
          INSERT INTO locations (name)
          VALUES (${trimmedName})
          RETURNING id;
        `;
        resolvedLocationId = inserted.id;
      }
    }

    if (!resolvedLocationId) {
      return { success: false, error: "Please choose or enter a subaccount name." };
    }

    const [created] = await sql`
      INSERT INTO buttons (
        location_id,
        name,
        functionality,
        target_url,
        status
      )
      VALUES (
        ${resolvedLocationId},
        ${data.name.trim()},
        ${data.functionality.trim()},
        ${data.target_url?.trim() || null},
        ${data.status || 'active'}
      )
      RETURNING id, name;
    `;

    revalidatePath("/");
    return { success: true, button: created };
  } catch (error: any) {
    console.error("createButtonAction error:", error);
    return { success: false, error: error.message || "Failed to save button" };
  }
}

export async function updateButtonAction(
  id: string,
  data: {
    location_id: string;
    name: string;
    functionality: string;
    target_url?: string;
    status: string;
  }
) {
  try {
    await sql`
      UPDATE buttons
      SET 
        location_id = ${data.location_id},
        name = ${data.name.trim()},
        functionality = ${data.functionality.trim()},
        target_url = ${data.target_url?.trim() || null},
        status = ${data.status || 'active'},
        updated_at = NOW()
      WHERE id = ${id};
    `;
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    console.error("updateButtonAction error:", error);
    return { success: false, error: error.message || "Failed to update button" };
  }
}

export async function updateButtonStatusAction(id: string, newStatus: string) {
  try {
    await sql`
      UPDATE buttons
      SET status = ${newStatus}, updated_at = NOW()
      WHERE id = ${id};
    `;
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    console.error("updateButtonStatusAction error:", error);
    return { success: false, error: error.message };
  }
}

export async function deleteButtonAction(id: string) {
  try {
    await sql`DELETE FROM buttons WHERE id = ${id};`;
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    console.error("deleteButtonAction error:", error);
    return { success: false, error: error.message };
  }
}

export async function fetchButtonLogsAction() {
  try {
    const logs = (await sql`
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
      LIMIT 500;
    `) as ButtonLogItem[];

    return {
      success: true,
      logs,
    };
  } catch (error: any) {
    console.error("fetchButtonLogsAction error:", error);
    return {
      success: false,
      logs: [],
      error: error.message || "Failed to load activity logs",
    };
  }
}
