import { db, userId } from "./supabase";

// The Medical ID and the Show doctor pins live in table "profiles", one row
// per person (Row Level Security: only their own).
export async function loadProfileRow() {
  const { data } = await (await db()).from("profiles").select("medical_id, pins").maybeSingle();
  return data;
}

export async function saveProfileField(field, value) {
  const user_id = await userId();
  if (!user_id) throw new Error("You're logged out.");
  const { error } = await (await db())
    .from("profiles")
    .upsert({ user_id, [field]: value }, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
  return value;
}

export async function loadId() {
  return (await loadProfileRow())?.medical_id || null;
}

export async function saveId(profile) {
  return saveProfileField("medical_id", profile);
}
