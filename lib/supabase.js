import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Supabase as the logged-in person: every query runs under their login, so
// Row Level Security only ever returns their own rows and files.
export async function db() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Server Components can't set cookies; proxy.js refreshes the login
          }
        },
      },
    }
  );
}

// The logged-in person's id, or null
export async function userId() {
  const { data } = await (await db()).auth.getClaims();
  return data?.claims?.sub || null;
}
