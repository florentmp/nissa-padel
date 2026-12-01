import Link from "next/link";

const TABS = [
  { href: "/admin/medias", label: "Bibliothèque" },
  { href: "/admin/medias/emplacements", label: "Images des pages" },
  { href: "/admin/medias/galeries", label: "Galeries" },
];

export function MediaTabs({ current }: { current: string }) {
  return (
    <nav aria-label="Médias" className="mb-8 flex flex-wrap gap-2">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === current ? "page" : undefined}
          className={`border border-ink px-5 py-3 text-sm uppercase tracking-[0.12em] ${t.href === current ? "bg-ink text-paper" : "hover:bg-ink hover:text-paper"}`}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
