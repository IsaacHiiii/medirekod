// A one-time login code for someone's account, without emailing them: for a
// family member adding reports for the owner, with the owner's agreement.
// Laptop only (uses SUPABASE_SECRET_KEY from .env.local):
//   node --env-file=.env.local scripts/login-code.mjs their@email.com
// Makes the account if it doesn't exist yet. Type the code on the login page
// after entering the same email (don't tap "Send me a code": that emails a
// different code). The code works once and expires within the hour.
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email?.includes("@")) throw new Error("Give the account's email: node … login-code.mjs their@email.com");
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});

let { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
if (error?.status === 404 || /not found/i.test(error?.message || "")) {
  const made = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (made.error) throw made.error;
  console.log("Made a new account for that email.");
  ({ data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email }));
}
if (error) throw error;
console.log(`Login code: ${data.properties.email_otp}`);
