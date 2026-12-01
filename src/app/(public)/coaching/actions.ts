"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { frError } from "@/lib/time";

const schema = z.object({ coach: z.string().uuid(), terrain: z.string().uuid(), debut: z.string().datetime(), duree: z.coerce.number().int().min(15).max(480) });

export async function bookCoaching(fd: FormData) {
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect("/coaching");
  const url = `/coaching/confirmer?coach=${p.data.coach}&terrain=${p.data.terrain}&debut=${encodeURIComponent(p.data.debut)}&duree=${p.data.duree}`;
  const players = fd.getAll("player").map((v) => String(v).trim()).filter(Boolean).slice(0, 3).map((name) => ({ name }));
  const db = await createClient();
  const { error } = await db.rpc("book_coaching_with_credits", { p_court_id: p.data.terrain, p_coach_id: p.data.coach, p_start: p.data.debut, p_duration_min: p.data.duree, p_players: players });
  if (error) redirect(`${url}&erreur=${encodeURIComponent(frError(error.message, "Réservation impossible."))}`);
  revalidatePath("/compte", "layout");
  redirect(`/compte/reservations?ok=${encodeURIComponent("Cours réservé.")}`);
}
