import { createBrowserClient } from "@supabase/ssr";

/** Client navigateur : clé anonyme uniquement. Jamais de clé service_role ici. */
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
