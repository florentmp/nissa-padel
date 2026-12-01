import "server-only";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Vérifie côté serveur que l'appelant est administrateur, puis renvoie un client soumis à la RLS. */
export async function adminDb() {
  await requireAdmin();
  return createClient();
}

/** Redirige vers la page avec un message (succès ou erreur). */
export function back(path: string, kind: "ok" | "erreur", message: string): never {
  redirect(`${path}?${kind}=${encodeURIComponent(message)}`);
}

export const euros = (cents: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
