import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/admin-ui";
import { euros } from "@/lib/admin";
import { fmtDate, fmtTime, parseRange } from "@/lib/time";

export const metadata: Metadata = { title: "Tableau de bord" };
export const dynamic = "force-dynamic";

export default async function MemberDashboard() {
  const user = await requireUser();
  const db = await createClient();
  const [{ data: profile }, { data: bal }, { data: bookings }] = await Promise.all([
    db.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    db.from("credit_balances").select("balance_cents").eq("user_id", user.id).maybeSingle(),
    db.from("bookings").select("id,during,activity,court:courts(name)").eq("user_id", user.id).eq("status", "confirmed"),
  ]);
  const now = new Date();
  const next = (bookings ?? []).flatMap((b: any) => { const r = parseRange(b.during); return r && r[1] > now ? [{ ...b, a: r[0], z: r[1], court: Array.isArray(b.court) ? b.court[0] : b.court }] : []; }).sort((x: any, y: any) => +x.a - +y.a)[0];

  return (
    <>
      <PageHeader eyebrow="Espace membre" title={profile?.full_name ? `Bonjour ${profile.full_name.split(" ")[0]}` : "Tableau de bord"} />
      <div className="grid border-l border-t border-ink md:grid-cols-2">
        <div className="border-b border-r border-ink p-8">
          <p className="eyebrow text-mute">Solde de crédits</p>
          <p className="mt-6 font-display text-5xl font-semibold tracking-tightest">{euros(bal?.balance_cents ?? 0)}</p>
          <Link href="/compte/credits" className="mt-6 inline-block border-b border-ink text-sm uppercase tracking-[0.12em]">Historique</Link>
        </div>
        <div className="border-b border-r border-ink p-8">
          <p className="eyebrow text-mute">Prochaine réservation</p>
          {next ? (
            <>
              <p className="mt-6 font-display text-2xl font-semibold capitalize tracking-tighter">{fmtDate(next.a)}</p>
              <p className="mt-1">{fmtTime(next.a)} – {fmtTime(next.z)} · {next.court?.name}</p>
            </>
          ) : <p className="mt-6 text-mute">Aucune réservation à venir.</p>}
          <Link href="/reservation" className="btn btn-dark mt-6 !py-3">Réserver un terrain</Link>
        </div>
      </div>
    </>
  );
}
