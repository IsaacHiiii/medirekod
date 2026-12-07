import { createBrowserClient } from "@supabase/ssr";

// Supabase in the browser: only for logging in and uploading page pictures
// straight to private storage. Never for the ILMU API.
export function browserDb() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

// Upload page pictures (data URLs) to the person's own folder in the private
// "pages" bucket; returns their storage paths, in order. A picture already
// uploaded in this visit is not sent twice.
const uploaded = new Map();
export async function uploadPages(dataUrls) {
  const supabase = browserDb();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) throw new Error("You're logged out. Log in again, then add the report.");
  return Promise.all(
    dataUrls.map(async (url) => {
      if (uploaded.has(url)) return uploaded.get(url);
      const path = `${uid}/uploads/${crypto.randomUUID()}.jpg`;
      const blob = await (await fetch(url)).blob();
      const { error } = await supabase.storage
        .from("pages")
        .upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw new Error(`A page couldn't be uploaded: ${error.message}`);
      uploaded.set(url, path);
      return path;
    })
  );
}
