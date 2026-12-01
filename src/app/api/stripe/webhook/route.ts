import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { isServiceConfigured, serviceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret || !isServiceConfigured()) return NextResponse.json({ error: "Stripe non configuré" }, { status: 503 });

  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Signature manquante" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  const db = serviceClient();
  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.payment_status === "paid") {
        const full = await stripe.checkout.sessions.retrieve(s.id, { expand: ["payment_intent.latest_charge"] });
        const pi = full.payment_intent as Stripe.PaymentIntent | null;
        const charge = pi && typeof pi.latest_charge === "object" ? (pi.latest_charge as Stripe.Charge) : null;
        const { error } = await db.rpc("confirm_payment", { p_session_id: s.id, p_intent: pi?.id ?? null, p_receipt: charge?.receipt_url ?? null });
        if (error) throw new Error(error.message);
      }
    } else if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
      const s = event.data.object as Stripe.Checkout.Session;
      const { error } = await db.rpc("expire_payment", { p_session_id: s.id });
      if (error) throw new Error(error.message);
    }
  } catch {
    // Une erreur renvoie 500 : Stripe réessaiera l'envoi (le traitement est idempotent).
    return NextResponse.json({ error: "Traitement impossible" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
