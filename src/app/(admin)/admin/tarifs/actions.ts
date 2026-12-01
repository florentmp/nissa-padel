"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb, back } from "@/lib/admin";

const P = "/admin/tarifs";
const cents = z
  .string()
  .transform((s) => Math.round(Number(s.replace(",", ".")) * 100))
  .pipe(z.number().int().min(0).max(1_000_000));

export async function createPrice(fd: FormData) {
  const db = await adminDb();
  const p = z.object({
    activity: z.enum(["padel", "pickleball"]),
    duration_minutes: z.coerce.number().int().min(15).max(480),
    price: cents,
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", "Vérifiez l'activité, la durée (15 à 480 min) et le prix.");
  const { error } = await db.from("price_rules").insert({ activity: p.data.activity, duration_minutes: p.data.duration_minutes, price_cents: p.data.price });
  if (error) back(P, "erreur", error.code === "23505" ? "Ce tarif existe déjà pour cette activité et cette durée." : "Création impossible.");
  revalidatePath(P);
  back(P, "ok", "Tarif créé.");
}

export async function updatePrice(fd: FormData) {
  const db = await adminDb();
  const p = z.object({ id: z.string().uuid(), price: cents, active: z.string().optional() }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", "Prix invalide.");
  const { error } = await db.from("price_rules").update({ price_cents: p.data.price, active: p.data.active === "on" }).eq("id", p.data.id);
  if (error) back(P, "erreur", "Mise à jour impossible.");
  revalidatePath(P);
  back(P, "ok", "Tarif mis à jour.");
}
