import "server-only";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function requireUser() {
  if (!isSupabaseConfigured()) redirect("/connexion?erreur=config");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/connexion");
  return data.user;
}

/**
 * Vérification côté serveur du rôle administrateur.
 * Suppose une table `profiles(id uuid, role text)` — à créer avec la migration initiale.
 * Par défaut (table absente, rôle inconnu) : accès refusé.
 */
export async function requireAdmin() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["admin", "super_admin", "staff"].includes(profile.role)) redirect("/compte");
  return { user, role: profile.role as string };
}
