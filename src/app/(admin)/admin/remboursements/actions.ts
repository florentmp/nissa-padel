"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb, back } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";
import { isServiceConfigured, serviceClient } from "@/lib/supabase/service";

const P = "/admin/remboursements";

export async function refundPayment(fd: FormData) {
  const db = await adminDb();
  const admin = await requireAdmin();
  if (admin.role !== "admin" && admin.role !== "super_admin") back(P, "erreur", "Seuls les administrateurs peuvent rembourser.");
  const p = z.object({ id: z.string().uuid(), amount: z.string().transform((s) => Math.round(Number(s.replace(",", ".")) * 100)).pipe(z.number().int().min(1)), reason: z.string().trim().max(200).optional() }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", "Montant invalide.");
  const stripe = getStripe();
  if (!stripe || !isServiceConfigured()) back(P, "erreur", "Stripe n'est pas configuré.");

  const { data: pay } = await db.from("payments").select("id,user_id,amount_cents,refunded_cents,status,purpose,stripe_payment_intent,plan:plans(credit_cents)").eq("id", p.data.id).maybeSingle();
  if (!pay || !pay.stripe_payment_intent || !["succeeded", "partially_refunded"].includes(pay.status)) back(P, "erreur", "Ce paiement ne peut pas être remboursé.");
  if (p.data.amount > pay.amount_cents - pay.refunded_cents) back(P, "erreur", "Le montant dépasse ce qui reste remboursable.");

  if (pay.purpose === "plan") {
    const plan: any = Array.isArray(pay.plan) ? pay.plan[0] : pay.plan;
    const deduct = Math.round(((plan?.credit_cents ?? 0) * p.data.amount) / pay.amount_cents);
    const { data: bal } = await db.from("credit_balances").select("balance_cents").eq("user_id", pay.user_id).maybeSingle();
    if ((bal?.balance_cents ?? 0) < deduct) back(P, "erreur", "Le client a déjà utilisé ces crédits : remboursement impossible sans solde suffisant.");
  }

  let refundId: string;
  try {
    const r = await stripe.refunds.create({ payment_intent: pay.stripe_payment_intent, amount: p.data.amount, reason: "requested_by_customer" });
    refundId = r.id;
  } catch {
    back(P, "erreur", "Stripe a refusé le remboursement.");
  }
  const { error } = await serviceClient().rpc("record_refund", { p_payment_id: pay.id, p_amount: p.data.amount, p_reason: p.data.reason ?? null, p_stripe_refund: refundId, p_admin: admin.user.id });
  if (error) back(P, "erreur", `Remboursement effectué chez Stripe (${refundId}) mais non enregistré : notez cet identifiant.`);
  revalidatePath(P); revalidatePath("/admin/paiements");
  back(P, "ok", "Remboursement effectué.");
}
