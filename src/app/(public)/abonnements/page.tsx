import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSlot } from "@/lib/media";
import { SlotImage } from "@/components/media/slot-image";
import { euros } from "@/lib/admin";
import { isStripeConfigured } from "@/lib/stripe";
import { buyPlan } from "./actions";

export const metadata: Metadata = { title: "Abonnements" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const [hero, { data: plans }, { data: auth }] = await Promise.all([
    getSlot("plans.hero"),
    db.from("plans").select("id,name,pay_cents,credit_cents,perks").eq("active", true).order("position"),
    db.auth.getUser(),
  ]);
  const online = isStripeConfigured();
  return (
    <>
      <section className="on-dark relative isolate overflow-hidden bg-ink text-paper">
        {hero && (<><SlotImage slot={hero} priority /><div aria-hidden className="absolute inset-0 bg-ink/50" /></>)}
        <div className="container-x relative pb-12 pt-16 md:pb-16 md:pt-24">
          <p className="eyebrow text-paper/70">Abonnements</p>
          <h1 className="mt-4 font-display text-5xl font-semibold leading-none tracking-tightest md:text-8xl">Abonnements</h1>
        </div>
      </section>
      <section className="container-x py-12 md:py-16">
        <p className="max-w-2xl text-lg text-mute">Rechargez votre compte avec un abonnement : vous payez un montant et recevez davantage en crédits, utilisables pour réserver des terrains et des cours.</p>
        {sp.erreur && <p role="alert" className="mt-8 border border-ink bg-ink p-4 text-sm text-paper">{sp.erreur}</p>}
        {!online && <p className="mt-8 border border-ink p-4 text-sm">Le paiement en ligne n'est pas encore activé : la souscription sera ouverte très bientôt.</p>}
        {!plans?.length ? (
          <p className="mt-10 border border-line p-6 text-mute">Aucune offre disponible pour le moment.</p>
        ) : (
          <ul className="mt-10 grid border-l border-t border-ink md:grid-cols-3">
            {plans.map((p: any) => (
              <li key={p.id} className="flex flex-col justify-between gap-8 border-b border-r border-ink p-8">
                <div>
                  <h2 className="font-display text-4xl font-semibold tracking-tightest">{p.name}</h2>
                  <p className="mt-6 font-display text-5xl font-semibold tracking-tightest">{euros(p.pay_cents)}</p>
                  <p className="mt-3">pour <strong>{euros(p.credit_cents)}</strong> de crédits</p>
                  <p className="mt-1 text-sm text-mute">soit {euros(p.credit_cents - p.pay_cents)} offerts</p>
                  {p.perks?.length > 0 && <ul className="mt-6 space-y-1 text-sm">{p.perks.map((x: string) => <li key={x}>— {x}</li>)}</ul>}
                </div>
                {online ? (
                  auth.user ? (
                    <form action={buyPlan}><input type="hidden" name="plan" value={p.id} /><button className="btn btn-dark w-full">Souscrire</button></form>
                  ) : (
                    <Link href="/connexion?redirect=/abonnements" className="btn btn-dark w-full">Se connecter pour souscrire</Link>
                  )
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
