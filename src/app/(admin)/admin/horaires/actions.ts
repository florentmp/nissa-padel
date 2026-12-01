"use server";

import { revalidatePath } from "next/cache";
import { adminDb, back } from "@/lib/admin";

const P = "/admin/horaires";
const LABELS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const HM = /^\d{2}:\d{2}$/;

export async function saveHours(fd: FormData) {
  const db = await adminDb();
  const rows: { weekday: number; opens: string; closes: string; closed: boolean }[] = [];
  for (let d = 0; d < 7; d++) {
    const opens = String(fd.get(`opens_${d}`) ?? "");
    const closes = String(fd.get(`closes_${d}`) ?? "");
    if (!HM.test(opens) || !HM.test(closes) || closes <= opens) back(P, "erreur", `Horaires invalides pour ${LABELS[d]} (la fermeture doit suivre l'ouverture).`);
    rows.push({ weekday: d, opens, closes, closed: fd.get(`closed_${d}`) === "on" });
  }
  const { error } = await db.from("opening_hours").upsert(rows, { onConflict: "weekday" });
  if (error) back(P, "erreur", "Enregistrement impossible.");
  revalidatePath(P);
  back(P, "ok", "Horaires enregistrés.");
}
