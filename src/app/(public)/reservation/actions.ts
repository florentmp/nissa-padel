"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { frError } from "@/lib/time";
import { getStripe, siteUrl } from "@/lib/stripe";
import { isServiceConfigured, serviceClient } from "@/lib/supabase/service";

const schema = z.object({ terrain: z.string().uuid(), debut: z.string().datetime(), duree: z.coerce.number().int().min(15).max(480) });

export async function bookWithCredits(fd: FormData) {
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect("/reservation");
  const url = `/reservation/confirmer?terrain=${p.data.terrain}&debut=${encodeURIComponent(p.data.debut)}&duree=${p.data.duree}`;
  const players = fd.getAll("player").map((v) => String(v).trim()).filter(Boolean).slice(0, 3).map((name) => ({ name }));
  const db = await createClient();
  const { error } = await db.rpc("book_with_credits", { p_court_id: p.data.terrain, p_start: p.data.debut, p_duration_min: p.data.duree, p_players: players });
  if (error) redirect(`${url}&erreur=${encodeURIComponent(frError(error.message, "Réservation impossible."))}`);
  revalidatePath("/compte", "layout");
  redirect(`/compte/reservations?ok=${encodeURIComponent("Réservation confirmée.")}`);
}

export async function payBookingWithCard(fd: FormData) {
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect("/reservation");
  const url = `/reservation/confirmer?terrain=${p.data.terrain}&debut=${encodeURIComponent(p.data.debut)}&duree=${p.data.duree}`;
  const fail = (m: string): never => redirect(`${url}&erreur=${encodeURIComponent(m)}`);
  const stripe = getStripe();
  if (!stripe || !isServiceConfigured()) return fail("Le paiement par carte n'est pas encore activé.");

  const players = fd.getAll("player").map((v) => String(v).trim()).filter(Boolean).slice(0, 3).map((name) => ({ name }));
  const db = await createClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) redirect(`/connexion?redirect=${encodeURIComponent(url)}`);

  const { data: bookingId, error } = await db.rpc("hold_booking_for_card", { p_court_id: p.data.terrain, p_start: p.data.debut, p_duration_min: p.data.duree, p_players: players });
  if (error || !bookingId) return fail(frError(error?.message, "Réservation impossible."));
  const { data: booking } = await db.from("bookings").select("price_cents,activity").eq("id", bookingId).maybeSingle();
  if (!booking) return fail("Réservation impossible.");

  const svc = serviceClient();
  const base = await siteUrl();
  const { data: pay } = await svc.from("payments").insert({ user_id: auth.user.id, amount_cents: booking.price_cents, purpose: "booking", booking_id: bookingId }).select("id").single();
  let checkoutUrl: string | null = null;
  if (pay) {
    try {
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        locale: "fr",
        customer_email: auth.user.email ?? undefined,
        client_reference_id: auth.user.id,
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        metadata: { payment_id: pay.id, purpose: "booking" },
        line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: booking.price_cents, product_data: { name: `Réservation ${booking.activity === "padel" ? "padel" : "pickleball"} — ${p.data.duree} min` } } }],
        success_url: `${base}/paiement/retour?statut=ok`,
        cancel_url: `${base}/paiement/retour?statut=annule`,
      });
      await svc.from("payments").update({ stripe_session_id: session.id }).eq("id", pay.id);
      checkoutUrl = session.url;
    } catch {
      await svc.from("payments").update({ status: "failed" }).eq("id", pay.id);
    }
  }
  if (!checkoutUrl) {
    await db.rpc("cancel_booking", { p_booking_id: bookingId });
    return fail("Paiement par carte impossible pour le moment.");
  }
  redirect(checkoutUrl);
}
