"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb, back } from "@/lib/admin";

const P = "/admin/clients";

export async function adjustCredits(fd: FormData) {
  const db = await adminDb();
  const p = z.object({
    user_id: z.string().uuid(),
    amount: z.string().transform((s) => Math.round(Number(s.replace(",", ".")) * 100)).pipe(z.number().int().refine((n) => n !== 0 && Math.abs(n) <= 1_000_000)),
    note: z.string().trim().min(3, "Le motif est obligatoire.").max(200),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", p.error.issues[0]?.message ?? "Montant ou motif invalide.");
  const { error } = await db.rpc("admin_adjust_credits", { p_user_id: p.data.user_id, p_delta_cents: p.data.amount, p_note: p.data.note });
  if (error) back(P, "erreur", "Ajustement refusé.");
  revalidatePath("/admin/clients");
  back(P, "ok", "Crédits ajustés et tracés dans l'historique.");
}
