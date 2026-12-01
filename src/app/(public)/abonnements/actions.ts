"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getStripe, siteUrl } from "@/lib/stripe";
import { isServiceConfigured, serviceClient } from "@/lib/supabase/service";

export async function buyPlan(fd: FormData) {
  const p = z.object({ plan: z.string().uuid() }).safeParse(Object.fromEntries(fd));
  if (!p.success) redirect("/abonnements");
  const db = await createClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) redirect(`/connexion?redirect=${encodeURIComponent("/abonnements")}`);

  const stripe = getStripe();
  if (!stripe || !isServiceConfigured()) redirect(`/abonnements?erreur=${encodeURIComponent("Le paiement en ligne n'est pas encore activé.")}`);

  const { data: plan } = await db.from("plans").select("id,name,pay_cents,credit_cents").eq("id", p.data.plan).eq("active", true).maybeSingle();
  if (!plan) redirect(`/abonnements?erreur=${encodeURIComponent("Cette offre n'est plus disponible.")}`);

  const svc = serviceClient();
  const base = await siteUrl();
  const { data: pay } = await svc.from("payments").insert({ user_id: auth.user.id, amount_cents: plan.pay_cents, purpose: "plan", plan_id: plan.id }).select("id").single();
  if (!pay) redirect(`/abonnements?erreur=${encodeURIComponent("Paiement impossible pour le moment.")}`);

  let url: string | null = null;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "fr",
      customer_email: auth.user.email ?? undefined,
      client_reference_id: auth.user.id,
      metadata: { payment_id: pay.id, purpose: "plan" },
      line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: plan.pay_cents, product_data: { name: `Abonnement ${plan.name}`, description: `${(plan.credit_cents / 100).toFixed(0)} € de crédits NISSA PADEL` } } }],
      success_url: `${base}/paiement/retour?statut=ok`,
      cancel_url: `${base}/paiement/retour?statut=annule`,
    });
    await svc.from("payments").update({ stripe_session_id: session.id }).eq("id", pay.id);
    url = session.url;
  } catch {
    await svc.from("payments").update({ status: "failed" }).eq("id", pay.id);
  }
  if (!url) redirect(`/abonnements?erreur=${encodeURIComponent("Paiement impossible pour le moment.")}`);
  redirect(url);
}
