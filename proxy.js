import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Runs before every page: refreshes the login cookie, and sends anyone not
// logged in to /login. This is only the first gate; Row Level Security in
// Supabase is what keeps each person's data their own.
export async function proxy(request) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );
  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  if (!data?.claims && path !== "/login") {
    if (path.startsWith("/api/")) {
      return Response.json({ error: "You're logged out. Log in again." }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (data?.claims && path === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return response;
}

export const config = {
  // Everything except Next's own files and the app's icons and fonts
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico|woff2?)$).*)"],
};
