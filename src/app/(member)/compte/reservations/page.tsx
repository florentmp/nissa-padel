import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { Flash, PageHeader } from "@/components/ui/admin-ui";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { euros } from "@/lib/admin";
import { fmtDate, fmtTime, parseRange } from "@/lib/time";
import { cancelBooking } from "./actions";

export const metadata: Metadata = { title: "Mes réservations" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { pending: "En attente", confirmed: "Confirmée", cancelled: "Annulée", completed: "Terminée", no_show: "Absence" };

export default async function MyBookings({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const db = await createClient();
  const { data } = await db.from("bookings").select("id,during,status,price_cents,payment_method,activity,court:courts(name)").eq("user_id", user.id).order("during", { ascending: false });
  const now = new Date();
  const rows = (data ?? []).flatMap((b: any) => { const r = parseRange(b.during); return r ? [{ ...b, a: r[0], z: r[1], court: Array.isArray(b.court) ? b.court[0] : b.court }] : []; });
  const upcoming = rows.filter((b) => b.z > now && ["pending", "confirmed"].includes(b.status)).sort((x, y) => +x.a - +y.a);
  const past = rows.filter((b) => !upcoming.includes(b));

  const list = (items: typeof rows, canCancel: boolean) => (
    <ul className="border-t border-line">
      {items.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5">
          <div>
            <p className="font-medium capitalize">{fmtDate(b.a)} · {fmtTime(b.a)} – {fmtTime(b.z)}</p>
            <p className="mt-1 text-sm text-mute"><span className="capitalize">{b.activity}</span> · {b.court?.name} · {euros(b.price_cents)} · {STATUS[b.status]}</p>
          </div>
          {canCancel && (
            <form action={cancelBooking}>
              <input type="hidden" name="id" value={b.id} />
              <ConfirmButton message="Annuler cette réservation ?" className="btn btn-outline !py-3">Annuler</ConfirmButton>
            </form>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <PageHeader eyebrow="Espace membre" title="Mes réservations" />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <Link href="/reservation" className="btn btn-dark mb-12">Nouvelle réservation</Link>
      <h2 className="eyebrow mb-4">À venir</h2>
      {upcoming.length ? list(upcoming, true) : <p className="border border-line p-6 text-mute">Aucune réservation à venir.</p>}
      {past.length > 0 && (<><h2 className="eyebrow mb-4 mt-12">Passées et annulées</h2>{list(past, false)}</>)}
    </>
  );
}
