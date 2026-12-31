#!/usr/bin/env node
/**
 * One-time server script to create/promote the first Vbala super_admin.
 * Usage:
 *   node scripts/create-super-admin.mjs owner@vbala.in
 *   node scripts/create-super-admin.mjs owner@vbala.in --password "StrongPassword123!"
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const rawVal = trimmed.slice(eqIdx + 1).trim();
    const val = rawVal.replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), ".env.local"));
loadEnvFile(path.resolve(process.cwd(), ".env"));

const args = process.argv.slice(2);
const email = args.find((a) => !a.startsWith("--"));
const pwIdx = args.indexOf("--password");
const password = pwIdx !== -1 ? args[pwIdx + 1] : undefined;

if (!email) {
  console.error(
    "Usage: node scripts/create-super-admin.mjs <email> [--password <password>]"
  );
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env / .env.local"
  );
  process.exit(1);
}

const admin = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const normalizedEmail = email.toLowerCase();
  const { data: usersData, error: listErr } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (listErr) {
    console.error("Failed to list users:", listErr.message);
    process.exit(1);
  }

  let user = (usersData?.users ?? []).find(
    (u) => u.email?.toLowerCase() === normalizedEmail
  );

  if (!user) {
    if (!password) {
      console.error(
        `No user found with email ${normalizedEmail}. Either register at /register first or pass --password "<pw>".`
      );
      process.exit(1);
    }

    const { data: created, error: createErr } =
      await admin.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        user_metadata: { full_name: "Vbala Owner" },
      });

    if (createErr || !created.user) {
      console.error("Failed to create user:", createErr?.message);
      process.exit(1);
    }
    user = created.user;
    console.log(`Created auth user ${normalizedEmail} (${user.id})`);
  }

  const { error: upsertErr } = await admin.from("profiles").upsert({
    id: user.id,
    role: "super_admin",
    is_blocked: false,
  });

  if (upsertErr) {
    console.error("Failed to promote profile to super_admin:", upsertErr.message);
    process.exit(1);
  }

  await admin.from("admin_audit_logs").insert({
    actor_id: user.id,
    actor_email: normalizedEmail,
    actor_role: "super_admin",
    action: "bootstrap.super_admin",
    target_type: "profile",
    target_id: user.id,
    details: { method: "scripts/create-super-admin.mjs" },
  });

  console.log(
    `Success: ${normalizedEmail} (${user.id}) is now super_admin. Sign in and complete 2FA setup at /admin-2fa.`
  );
}

main();
