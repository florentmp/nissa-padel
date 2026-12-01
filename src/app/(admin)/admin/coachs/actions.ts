"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb, back } from "@/lib/admin";

const P = "/admin/coachs";
const cents = z.string().transform((s) => Math.round(Number(s.replace(",", ".")) * 100)).pipe(z.number().int().min(0).max(1_000_000));

export async function createCoach(fd: FormData) {
  const db = await adminDb();
  const p = z.object({ display_name: z.string().trim().min(1).max(60), bio: z.string().trim().max(500).optional(), rate: cents }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", "Vérifiez le nom et le tarif horaire.");
  const { error } = await db.from("coaches").insert({ display_name: p.data.display_name, bio: p.data.bio || null, hourly_rate_cents: p.data.rate, active: true });
  if (error) back(P, "erreur", "Création impossible.");
  revalidatePath(P); revalidatePath("/coaching");
  back(P, "ok", "Coach ajouté.");
}

export async function updateCoach(fd: FormData) {
  const db = await adminDb();
  const p = z.object({ id: z.string().uuid(), display_name: z.string().trim().min(1).max(60), bio: z.string().trim().max(500).optional(), rate: cents, active: z.string().optional() }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", "Vérifiez le nom et le tarif horaire.");
  const { error } = await db.from("coaches").update({ display_name: p.data.display_name, bio: p.data.bio || null, hourly_rate_cents: p.data.rate, active: p.data.active === "on" }).eq("id", p.data.id);
  if (error) back(P, "erreur", "Mise à jour impossible.");
  revalidatePath(P); revalidatePath("/coaching");
  back(P, "ok", "Coach mis à jour.");
}
