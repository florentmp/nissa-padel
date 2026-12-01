"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb, back } from "@/lib/admin";
import { frError } from "@/lib/time";

const P = "/admin/reservations";

export async function cancelAsStaff(fd: FormData) {
  const db = await adminDb();
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) back(P, "erreur", "Réservation invalide.");
  const { error } = await db.rpc("cancel_booking", { p_booking_id: id.data });
  if (error) back(P, "erreur", frError(error.message, "Annulation impossible."));
  revalidatePath(P);
  back(P, "ok", "Réservation annulée (crédits remboursés si payée en crédits).");
}
