import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader } from "@/components/ui/admin-ui";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { euros } from "@/lib/admin";
import { fmtDate, fmtTime, parseRange } from "@/lib/time";
import { cancelAsStaff } from "./actions";

export const metadata: Metadata = { title: "Réservations" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { pending: "En attente", confirmed: "Confirmée", cancelled: "Annulée", completed: "Terminée", no_show: "Absence" };

export default async function AdminBookings({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const { data } = await db.from("bookings").select("id,during,status,price_cents,payment_method,activity,court:courts(name),coach:coaches(display_name),user:profiles(full_name,email)").order("during", { ascending: false }).limit(200);
  const now = new Date();
  const rows = (data ?? []).flatMap((b: any) => {
    const r = parseRange(b.during);
    const one = (x: any) => (Array.isArray(x) ? x[0] : x);
    return r ? [{ ...b, a: r[0], z: r[1], court: one(b.court), coach: one(b.coach), user: one(b.user) }] : [];
  });

  return (
    <>
      <PageHeader title="Gestion des réservations" description="Les 200 dernières réservations. Une annulation rembourse automatiquement les réservations payées en crédits." />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      {!rows.length ? <p className="border border-line p-6 text-mute">Aucune réservation.</p> : (
        <ul className="border-t border-line">
          {rows.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4">
              <div>
                <p className="font-medium capitalize">{fmtDate(b.a)} · {fmtTime(b.a)} – {fmtTime(b.z)}</p>
                <p className="text-sm text-mute"><span className="capitalize">{b.activity}</span> · {b.court?.name}{b.coach ? ` · cours avec ${b.coach.display_name}` : ""} · {b.user?.full_name || b.user?.email || "—"} · {euros(b.price_cents)} · {STATUS[b.status]}</p>
              </div>
              {["pending", "confirmed"].includes(b.status) && b.z > now && (
                <form action={cancelAsStaff}><input type="hidden" name="id" value={b.id} /><ConfirmButton message="Annuler cette réservation ?" className="btn btn-outline !py-3">Annuler</ConfirmButton></form>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
