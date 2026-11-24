#!/usr/bin/env node
/**
 * Provision or revoke dashboard managers. Runs locally only — it needs the
 * Supabase service-role key, which must never be deployed with the web app.
 *
 *   npm run manager:create -- owner@example.com
 *   npm run manager:revoke -- owner@example.com
 *
 * The email may also come from MANAGER_EMAIL, and the password for `create` from
 * MANAGER_PASSWORD (both optional, local use only; otherwise you are prompted).
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local
 * (via `node --env-file`) or from the shell environment.
 */
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { stdin, stdout } from "node:process";

const [command, rawEmail] = process.argv.slice(2);
const email = (rawEmail || process.env.MANAGER_EMAIL || "").trim().toLowerCase();

if (!["create", "revoke"].includes(command) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: node scripts/manage-manager.mjs <create|revoke> <email>");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUserByEmail(target) {
  for (let page = 1; page < 100; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email?.toLowerCase() === target);
    if (user) return user;
    if (data.users.length < 200) return null;
  }
  return null;
}

function promptHidden(question) {
  return new Promise((resolve) => {
    if (!stdin.isTTY) {
      let data = "";
      stdin.on("data", (c) => (data += c));
      stdin.on("end", () => resolve(data.trim()));
      return;
    }
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (ch) => {
      if (ch === "\r" || ch === "\n" || ch === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off("data", onData);
        stdout.write("\n");
        resolve(value);
      } else if (ch === "\u0003") {
        process.exit(130);
      } else if (ch === "\u007f") {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function create() {
  let user = await findUserByEmail(email);
  let generated = null;

  if (user) {
    console.log(`Auth user already exists for ${email}; granting manager access.`);
  } else {
    let password = process.env.MANAGER_PASSWORD || (await promptHidden("Password for the new manager (leave blank to generate one): "));
    if (!password) {
      password = randomBytes(18).toString("base64url");
      generated = password;
    }
    if (password.length < 12) {
      console.error("Use a password of at least 12 characters.");
      process.exit(1);
    }
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    user = data.user;
    console.log(`Created auth user ${email}.`);
  }

  const { error } = await admin.from("managers").upsert({ user_id: user.id }, { onConflict: "user_id" });
  if (error) throw error;

  console.log(`✔ ${email} can now sign in at /admin/login`);
  if (generated) console.log(`  Generated password (shown once, store it safely): ${generated}`);
}

async function revoke() {
  const user = await findUserByEmail(email);
  if (!user) {
    console.log(`No auth user found for ${email}.`);
    return;
  }
  const { error } = await admin.from("managers").delete().eq("user_id", user.id);
  if (error) throw error;
  // Takes effect immediately: every dashboard request and RLS policy re-checks the managers table.
  console.log(`✔ Manager access revoked for ${email}. (The auth user still exists; delete it in the Supabase dashboard if required.)`);
}

try {
  await (command === "create" ? create() : revoke());
} catch (error) {
  console.error("Error:", error.message ?? error);
  process.exit(1);
}
