"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { frError } from "@/lib/time";

const schema = z.object({ terrain: z.string().uuid(), debut: z.string().datetime(), duree: z.coerce.number().int().min(15).max(480) });

export async function bookWithCredits(fd: FormData) {
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect("/reservation");
  const url = `/reservation/confirmer?terrain=${p.data.terrain}&debut=${encodeURIComponent(p.data.debut)}&duree=${p.data.duree}`;
  const players = fd.getAll("player").map((v) => String(v).trim()).filter(Boolean).slice(0, 3).map((name) => ({ name }));
  const db = await createClient();
  const { error } = await db.rpc("book_with_credits", { p_court_id: p.data.terrain, p_start: p.data.debut, p_duration_min: p.data.duree, p_players: players });
  if (error) redirect(`${url}&erreur=${encodeURIComponent(frError(error.message, "Réservation impossible."))}`);
  revalidatePath("/compte", "layout");
  redirect(`/compte/reservations?ok=${encodeURIComponent("Réservation confirmée.")}`);
}
