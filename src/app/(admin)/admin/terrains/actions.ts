"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb, back } from "@/lib/admin";

const P = "/admin/terrains";
const base = {
  name: z.string().trim().min(1).max(60),
  position: z.coerce.number().int().min(0).max(999),
};

export async function createCourt(fd: FormData) {
  const db = await adminDb();
  const p = z.object({ ...base, activity: z.enum(["padel", "pickleball"]) }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", "Vérifiez le nom, l'activité et la position.");
  const { error } = await db.from("courts").insert(p.data);
  if (error) back(P, "erreur", error.code === "23505" ? "Un terrain porte déjà ce nom." : "Création impossible.");
  revalidatePath(P);
  back(P, "ok", "Terrain créé.");
}

export async function updateCourt(fd: FormData) {
  const db = await adminDb();
  const p = z.object({ ...base, id: z.string().uuid(), active: z.string().optional() }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", "Données invalides.");
  const { error } = await db.from("courts").update({ name: p.data.name, position: p.data.position, active: p.data.active === "on" }).eq("id", p.data.id);
  if (error) back(P, "erreur", error.code === "23505" ? "Un terrain porte déjà ce nom." : "Mise à jour impossible.");
  revalidatePath(P);
  back(P, "ok", "Terrain mis à jour.");
}
