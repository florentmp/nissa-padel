import "server-only";
import Stripe from "stripe";
import { headers } from "next/headers";

export const isStripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY);

/** Client Stripe serveur, ou null si la clé secrète n'est pas renseignée. */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? new Stripe(key) : null;
}

/** Adresse publique du site, déduite de la requête (fonctionne en local et sur Vercel). */
export async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
