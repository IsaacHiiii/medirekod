// One-time move of the laptop data (private/) into one person's account.
// Run on the laptop only:
//   node --env-file=.env.local scripts/move-to-supabase.mjs their@email.com
// Uses SUPABASE_SECRET_KEY, which bypasses Row Level Security: it lives in
// .env.local only, never in the app or on Vercel. Safe to run twice (it
// overwrites the same rows and files). Prints counts only, no health data.
import fs from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email?.includes("@")) throw new Error("Give the account's email: node … move-to-supabase.mjs their@email.com");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be in .env.local");

const admin = createClient(url, secret, { auth: { persistSession: false } });
const PRIVATE = path.join(process.cwd(), "private");
const readJson = async (f) => JSON.parse(await fs.readFile(f, "utf8"));

// The account: found by email, or made now (they log in later with a code)
async function findUser() {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
}
let user = await findUser();
if (!user) {
  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (error) throw error;
  user = data.user;
  console.log("Made a new account for that email.");
}
const uid = user.id;

const ids = (await fs.readdir(path.join(PRIVATE, "reports"), { withFileTypes: true }))
  .filter((e) => e.isDirectory())
  .map((e) => e.name);

let pageTotal = 0;
for (const id of ids) {
  const dir = path.join(PRIVATE, "reports", id);
  const data = await readJson(path.join(dir, "report.json"));
  const files = (await fs.readdir(dir))
    .filter((f) => /^page-\d+\.jpg$/.test(f))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  const pages = [];
  for (const f of files) {
    const p = `${uid}/${id}/${f}`;
    const { error } = await admin.storage
      .from("pages")
      .upload(p, await fs.readFile(path.join(dir, f)), { contentType: "image/jpeg", upsert: true });
    if (error) throw new Error(`Page upload failed (${id}/${f}): ${error.message}`);
    pages.push(p);
  }
  const { error } = await admin.from("reports").upsert({ id, user_id: uid, data, pages });
  if (error) throw new Error(`Report ${id} failed: ${error.message}`);
  pageTotal += pages.length;
  console.log(`Report ${id}: ${(data.results || []).length} results, ${pages.length} pages`);
}

const optional = async (f) => {
  try {
    return await readJson(path.join(PRIVATE, f));
  } catch {
    return null;
  }
};
const medical_id = await optional("my-id.json");
const pins = (await optional("show-doctor-pins.json")) || [];
const { error } = await admin.from("profiles").upsert({ user_id: uid, medical_id, pins });
if (error) throw new Error(`My ID failed: ${error.message}`);

// Check: what the account now holds online
const { count } = await admin.from("reports").select("id", { count: "exact", head: true }).eq("user_id", uid);
console.log(`Done: ${ids.length} reports and ${pageTotal} pages moved; the account now has ${count} reports online. My ID ${medical_id ? "moved" : "not found"}, ${pins.length} Show doctor pins.`);
