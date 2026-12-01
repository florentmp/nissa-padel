"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb, back } from "@/lib/admin";

const P = "/admin/abonnements";
const cents = z.string().transform((s) => Math.round(Number(s.replace(",", ".")) * 100)).pipe(z.number().int().min(1).max(10_000_000));

export async function updatePlan(fd: FormData) {
  const db = await adminDb();
  const p = z.object({ id: z.string().uuid(), pay: cents, credit: cents, perks: z.string().max(1000).optional(), active: z.string().optional() }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", "Vérifiez les montants.");
  if (p.data.credit < p.data.pay) back(P, "erreur", "Les crédits offerts ne peuvent pas être inférieurs au prix payé.");
  const perks = (p.data.perks ?? "").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 10);
  const { error } = await db.from("plans").update({ pay_cents: p.data.pay, credit_cents: p.data.credit, perks, active: p.data.active === "on" }).eq("id", p.data.id);
  if (error) back(P, "erreur", "Mise à jour impossible.");
  revalidatePath(P); revalidatePath("/abonnements");
  back(P, "ok", "Offre mise à jour. Les abonnements déjà payés ne changent pas.");
}
