import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader } from "@/components/ui/admin-ui";
import { euros } from "@/lib/admin";
import { adjustCredits } from "./actions";

export const metadata: Metadata = { title: "Clients" };
export const dynamic = "force-dynamic";

const ROLE: Record<string, string> = { member: "Membre", coach: "Coach", staff: "Staff", admin: "Admin", super_admin: "Super admin" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const [{ data: profiles }, { data: bals }] = await Promise.all([
    db.from("profiles").select("id,full_name,email,phone,role,created_at").order("created_at", { ascending: false }),
    db.from("credit_balances").select("user_id,balance_cents"),
  ]);
  const balance = new Map((bals ?? []).map((b: any) => [b.user_id, b.balance_cents as number]));

  return (
    <>
      <PageHeader title="Gestion des clients" description="Comptes inscrits, soldes de crédits et ajustements. Chaque ajustement est enregistré dans l'historique et le journal d'audit." />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      {!profiles?.length ? <p className="border border-line p-6 text-mute">Aucun client.</p> : (
        <ul className="border-t border-line">
          {profiles.map((c: any) => (
            <li key={c.id} className="border-b border-line py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <p className="font-medium">{c.full_name || "Sans nom"} <span className="ml-2 border border-line px-2 py-0.5 text-xs uppercase tracking-[0.1em] text-mute">{ROLE[c.role] ?? c.role}</span></p>
                  <p className="text-sm text-mute">{c.email ?? "e-mail non renseigné"}{c.phone ? ` · ${c.phone}` : ""}</p>
                </div>
                <p className="font-display text-2xl font-semibold tracking-tighter">{euros(balance.get(c.id) ?? 0)}</p>
              </div>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm uppercase tracking-[0.12em]">Ajuster les crédits</summary>
                <form action={adjustCredits} className="mt-4 grid gap-4 md:grid-cols-[1fr_2fr_auto] md:items-end">
                  <input type="hidden" name="user_id" value={c.id} />
                  <div><label className="label" htmlFor={`m${c.id}`}>Montant (€, négatif pour retirer)</label><input id={`m${c.id}`} name="amount" inputMode="decimal" required placeholder="50" className="field" /></div>
                  <div><label className="label" htmlFor={`n${c.id}`}>Motif</label><input id={`n${c.id}`} name="note" required minLength={3} maxLength={200} className="field" /></div>
                  <button className="btn btn-dark !py-3">Appliquer</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
