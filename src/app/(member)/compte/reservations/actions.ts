"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { frError } from "@/lib/time";

export async function cancelBooking(fd: FormData) {
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) redirect("/compte/reservations");
  const db = await createClient();
  const { error } = await db.rpc("cancel_booking", { p_booking_id: id.data });
  revalidatePath("/compte", "layout");
  if (error) redirect(`/compte/reservations?erreur=${encodeURIComponent(frError(error.message, "Annulation impossible."))}`);
  redirect(`/compte/reservations?ok=${encodeURIComponent("Réservation annulée. Les crédits ont été remboursés.")}`);
}
