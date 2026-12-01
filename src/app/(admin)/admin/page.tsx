import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Section } from "@/components/ui/admin-ui";

export const metadata: Metadata = { title: "Dashboard" };

async function count(table: string, filter?: (q: any) => any) {
  const db = await createClient();
  let q = db.from(table).select("*", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count: n } = await q;
  return n ?? 0;
}

export default async function AdminDashboard() {
  const nowIso = new Date().toISOString();
  const [members, courts, prices, upcoming] = await Promise.all([
    count("profiles"),
    count("courts", (q) => q.eq("active", true)),
    count("price_rules", (q) => q.eq("active", true)),
    count("bookings", (q) => q.eq("status", "confirmed").gte("during", `[${nowIso},)`)),
  ]);

  const todo = [
    { done: courts > 0, label: "Créer au moins un terrain", href: "/admin/terrains" },
    { done: prices > 0, label: "Définir au moins un tarif actif", href: "/admin/tarifs" },
    { done: true, label: "Vérifier les horaires d'ouverture", href: "/admin/horaires" },
  ];

  return (
    <>
      <PageHeader title="Dashboard" description="Activité du club en un coup d'œil." />
      <div className="mb-12 grid border-l border-t border-ink sm:grid-cols-2 xl:grid-cols-4">
        {[["Comptes", members], ["Terrains actifs", courts], ["Tarifs actifs", prices], ["Réservations à venir", upcoming]].map(([l, v]) => (
          <div key={l as string} className="border-b border-r border-ink p-6">
            <p className="eyebrow text-mute">{l}</p>
            <p className="mt-6 font-display text-5xl font-semibold tracking-tightest">{v}</p>
          </div>
        ))}
      </div>
      <Section title="Mise en route">
        <ul className="max-w-xl border-t border-line">
          {todo.map((t) => (
            <li key={t.label} className="flex items-center justify-between border-b border-line py-4">
              <span className={t.done ? "text-mute line-through" : ""}>{t.label}</span>
              <Link href={t.href} className="border-b border-ink text-sm uppercase tracking-[0.12em]">Ouvrir</Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
