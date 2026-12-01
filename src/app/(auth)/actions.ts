"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const signInSchema = z.object({ email: z.string().email(), password: z.string().min(8) });
const signUpSchema = signInSchema.extend({
  fullName: z.string().trim().min(2).max(100),
});

/** N'autorise que des chemins internes (évite les redirections ouvertes). */
function safePath(p: FormDataEntryValue | null) {
  const s = typeof p === "string" ? p : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/compte";
}

export async function signIn(formData: FormData) {
  if (!isSupabaseConfigured()) redirect("/connexion?erreur=config");
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) redirect("/connexion?erreur=invalide");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) redirect("/connexion?erreur=identifiants");
  redirect(safePath(formData.get("redirect")));
}

export async function signUp(formData: FormData) {
  if (!isSupabaseConfigured()) redirect("/inscription?erreur=config");
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    fullName: formData.get("fullName"),
  });
  if (!parsed.success) redirect("/inscription?erreur=invalide");
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName } },
  });
  if (error) redirect("/inscription?erreur=echec");
  redirect("/connexion?info=verifiez-email");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
