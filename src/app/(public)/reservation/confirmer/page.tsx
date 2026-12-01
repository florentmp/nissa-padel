import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { euros } from "@/lib/admin";
import { fmtDate, fmtTime, parseRange } from "@/lib/time";
import { bookWithCredits, payBookingWithCard } from "../actions";
import { isStripeConfigured } from "@/lib/stripe";

export const metadata: Metadata = { title: "Confirmer la réservation", robots: { index: false } };
export const dynamic = "force-dynamic";

const schema = z.object({ terrain: z.string().uuid(), debut: z.string().datetime(), duree: z.coerce.number().int().min(15).max(480) });

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const p = schema.safeParse(sp);
  if (!p.success) redirect("/reservation");
  const self = `/reservation/confirmer?terrain=${p.data.terrain}&debut=${encodeURIComponent(p.data.debut)}&duree=${p.data.duree}`;

  const db = await createClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) redirect(`/connexion?redirect=${encodeURIComponent(self)}`);

  const [{ data: court }, { data: bal }] = await Promise.all([
    db.from("courts").select("id,name,activity,active").eq("id", p.data.terrain).maybeSingle(),
    db.from("credit_balances").select("balance_cents").eq("user_id", auth.user.id).maybeSingle(),
  ]);
  const { data: rule } = court
    ? await db.from("price_rules").select("price_cents").eq("activity", court.activity).eq("duration_minutes", p.data.duree).eq("active", true).maybeSingle()
    : { data: null };

  const start = new Date(p.data.debut);
  const end = new Date(+start + p.data.duree * 60000);
  const balance: number = bal?.balance_cents ?? 0;
  let problem: string | null = null;
  if (!court || !court.active || !rule) problem = "Ce créneau n'est plus proposé.";
  else if (start <= new Date()) problem = "Ce créneau est déjà passé.";
  else {
    const { data: busy } = await db.rpc("busy_slots", { p_from: start.toISOString(), p_to: end.toISOString() });
    const taken = (busy ?? []).some((b: any) => b.court_id === court.id && (() => { const r = parseRange(b.during); return r ? r[0] < end && r[1] > start : false; })());
    if (taken) problem = "Ce créneau vient d'être réservé par quelqu'un d'autre.";
  }
  const enough = rule ? balance >= rule.price_cents : false;
  const card = isStripeConfigured();

  return (
    <div className="container-x py-12 md:py-20">
      <p className="eyebrow text-mute">Étapes 5 à 7 — Joueurs, prix et paiement</p>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tightest md:text-6xl">Confirmer la réservation</h1>

      {sp.erreur && <p role="alert" className="mt-8 border border-ink bg-ink p-4 text-sm text-paper">{sp.erreur}</p>}
      {problem ? (
        <div className="mt-10"><p className="border border-ink p-6">{problem}</p><Link href={`/reservation?activite=${court?.activity ?? "padel"}`} className="btn btn-dark mt-6">Choisir un autre créneau</Link></div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-2">
          <dl className="border-t border-ink">
            {[["Activité", court!.activity === "padel" ? "Padel" : "Pickleball"], ["Terrain", court!.name], ["Date", fmtDate(start)], ["Horaire", `${fmtTime(start)} – ${fmtTime(end)} (${p.data.duree} min)`]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 border-b border-line py-4"><dt className="text-mute">{k}</dt><dd className="text-right font-medium capitalize">{v}</dd></div>
            ))}
            <div className="flex justify-between gap-6 border-b border-ink py-5"><dt className="eyebrow">Prix</dt><dd className="font-display text-3xl font-semibold tracking-tighter">{euros(rule!.price_cents)}</dd></div>
          </dl>

          <div className="space-y-6">
            <form id="resa" action={bookWithCredits} className="space-y-6">
              <input type="hidden" name="terrain" value={p.data.terrain} />
              <input type="hidden" name="debut" value={p.data.debut} />
              <input type="hidden" name="duree" value={p.data.duree} />
              <fieldset>
                <legend className="label">Autres joueurs (facultatif)</legend>
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => <input key={n} name="player" maxLength={100} placeholder={`Joueur ${n + 1}`} aria-label={`Joueur ${n + 1}`} className="field" />)}
                </div>
              </fieldset>
              <div className="border border-ink p-5">
                <p className="eyebrow">Paiement avec vos crédits</p>
                <p className="mt-2">Solde : <span className="font-semibold">{euros(balance)}</span></p>
                {enough ? (
                  <button className="btn btn-dark mt-5 w-full">Payer {euros(rule!.price_cents)} avec mes crédits</button>
                ) : (
                  <>
                    <p className="mt-3 text-sm">Crédits insuffisants pour cette réservation.</p>
                    <Link href="/abonnements" className="btn btn-outline mt-5 w-full">Voir les abonnements</Link>
                  </>
                )}
              </div>
              {card && (
                <div className="border border-ink p-5">
                  <p className="eyebrow">Paiement par carte bancaire</p>
                  <p className="mt-2 text-sm text-mute">Le créneau est réservé pour vous le temps du paiement. Les joueurs saisis ci-dessus sont conservés.</p>
                  <button formAction={payBookingWithCard} className="btn btn-outline mt-5 w-full">Payer {euros(rule!.price_cents)} par carte</button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
