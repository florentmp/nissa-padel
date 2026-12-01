import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { euros } from "@/lib/admin";
import { fmtDate, fmtTime, parseRange } from "@/lib/time";
import { bookCoaching } from "../actions";

export const metadata: Metadata = { title: "Confirmer le cours", robots: { index: false } };
export const dynamic = "force-dynamic";

const schema = z.object({ coach: z.string().uuid(), terrain: z.string().uuid(), debut: z.string().datetime(), duree: z.coerce.number().int().min(15).max(480) });

export default async function ConfirmCoaching({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const p = schema.safeParse(sp);
  if (!p.success) redirect("/coaching");
  const self = `/coaching/confirmer?coach=${p.data.coach}&terrain=${p.data.terrain}&debut=${encodeURIComponent(p.data.debut)}&duree=${p.data.duree}`;
  const db = await createClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) redirect(`/connexion?redirect=${encodeURIComponent(self)}`);

  const [{ data: court }, { data: coach }, { data: bal }] = await Promise.all([
    db.from("courts").select("id,name,activity,active").eq("id", p.data.terrain).maybeSingle(),
    db.from("coaches").select("id,display_name,hourly_rate_cents,active").eq("id", p.data.coach).maybeSingle(),
    db.from("credit_balances").select("balance_cents").eq("user_id", auth.user.id).maybeSingle(),
  ]);
  const { data: rule } = court
    ? await db.from("price_rules").select("price_cents").eq("activity", court.activity).eq("duration_minutes", p.data.duree).eq("active", true).maybeSingle()
    : { data: null };

  const start = new Date(p.data.debut), end = new Date(+start + p.data.duree * 60000);
  const courtPrice = rule?.price_cents ?? 0;
  const coachPrice = Math.round((coach?.hourly_rate_cents ?? 0) * p.data.duree / 60);
  const total = courtPrice + coachPrice;
  const balance: number = bal?.balance_cents ?? 0;
  let problem: string | null = null;
  if (!court || !court.active || !rule || !coach || !coach.active || coach.hourly_rate_cents == null) problem = "Ce créneau n'est plus proposé.";
  else if (start <= new Date()) problem = "Ce créneau est déjà passé.";
  else {
    const [{ data: busy }, { data: cbusy }] = await Promise.all([
      db.rpc("busy_slots", { p_from: start.toISOString(), p_to: end.toISOString() }),
      db.rpc("busy_coach_slots", { p_from: start.toISOString(), p_to: end.toISOString() }),
    ]);
    const hit = (rows: any[], key: string, id: string) => (rows ?? []).some((b: any) => { const r = parseRange(b.during); return b[key] === id && r ? r[0] < end && r[1] > start : false; });
    if (hit(busy ?? [], "court_id", court.id) || hit(cbusy ?? [], "coach_id", coach.id)) problem = "Ce créneau vient d'être réservé par quelqu'un d'autre.";
  }

  return (
    <div className="container-x py-12 md:py-20">
      <p className="eyebrow text-mute">Coaching — confirmation</p>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tightest md:text-6xl">Confirmer le cours</h1>
      {sp.erreur && <p role="alert" className="mt-8 border border-ink bg-ink p-4 text-sm text-paper">{sp.erreur}</p>}
      {problem ? (
        <div className="mt-10"><p className="border border-ink p-6">{problem}</p><Link href={coach ? `/coaching/reserver?coach=${coach.id}` : "/coaching"} className="btn btn-dark mt-6">Choisir un autre créneau</Link></div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-2">
          <dl className="border-t border-ink">
            {[["Coach", coach!.display_name], ["Activité", court!.activity === "padel" ? "Padel" : "Pickleball"], ["Terrain", court!.name], ["Date", fmtDate(start)], ["Horaire", `${fmtTime(start)} – ${fmtTime(end)} (${p.data.duree} min)`], ["Terrain", euros(courtPrice)], ["Coach", euros(coachPrice)]].map(([k, v], i) => (
              <div key={i} className="flex justify-between gap-6 border-b border-line py-4"><dt className="text-mute">{k}</dt><dd className="text-right font-medium capitalize">{v}</dd></div>
            ))}
            <div className="flex justify-between gap-6 border-b border-ink py-5"><dt className="eyebrow">Total</dt><dd className="font-display text-3xl font-semibold tracking-tighter">{euros(total)}</dd></div>
          </dl>
          <form action={bookCoaching} className="space-y-6">
            <input type="hidden" name="coach" value={p.data.coach} /><input type="hidden" name="terrain" value={p.data.terrain} />
            <input type="hidden" name="debut" value={p.data.debut} /><input type="hidden" name="duree" value={p.data.duree} />
            <fieldset>
              <legend className="label">Autres participants (facultatif)</legend>
              <div className="space-y-3">{[1, 2, 3].map((n) => <input key={n} name="player" maxLength={100} placeholder={`Participant ${n + 1}`} aria-label={`Participant ${n + 1}`} className="field" />)}</div>
            </fieldset>
            <div className="border border-ink p-5">
              <p className="eyebrow">Paiement avec vos crédits</p>
              <p className="mt-2">Solde : <span className="font-semibold">{euros(balance)}</span></p>
              {balance >= total ? <button className="btn btn-dark mt-5 w-full">Payer {euros(total)} et confirmer</button> : (<><p className="mt-3 text-sm">Crédits insuffisants.</p><Link href="/abonnements" className="btn btn-outline mt-5 w-full">Voir les abonnements</Link></>)}
              <p className="mt-4 text-xs text-mute">Le paiement par carte bancaire n'est pas encore disponible.</p>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
