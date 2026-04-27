import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser (client-side) Supabase client.
 * Use this in Client Components ('use client') to interact with Supabase.
 *
 * For Server Components / Route Handlers / Server Actions, use
 * `createServerClient` from @supabase/ssr with cookie helpers instead.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
