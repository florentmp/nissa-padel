import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader, Section } from "@/components/ui/admin-ui";
import { MediaTabs } from "@/components/ui/media-tabs";
import { CATEGORIES, categoryLabel } from "@/lib/media-constants";
import { mediaUrl } from "@/lib/media";
import { deleteAsset, updateAsset } from "./actions";
import { UploadForm } from "./upload-form";
import { ReplaceForm } from "./replace-button";
import { ConfirmButton } from "./confirm-button";

export const metadata: Metadata = { title: "Médias" };

const mo = (n: number) => (n / 1024 / 1024).toFixed(1).replace(".", ",") + " Mo";

export default async function MediaLibrary({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string; categorie?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  let q = db.from("media_assets").select("id,path,category,alt_text,caption,width,height,size_bytes,published,created_at").order("created_at", { ascending: false });
  if (sp.categorie && CATEGORIES.some((c) => c.id === sp.categorie)) q = q.eq("category", sp.categorie);
  const { data: assets } = await q;

  return (
    <>
      <PageHeader title="Médias" description="Toutes les photos du site. Importez, classez, légendez, remplacez ou supprimez : aucune modification de code n'est nécessaire." />
      <MediaTabs current="/admin/medias" />
      <Flash ok={sp.ok} erreur={sp.erreur} />

      <Section title="Importer une photo"><UploadForm /></Section>

      <Section title={`Bibliothèque (${assets?.length ?? 0})`}>
        <nav aria-label="Catégories" className="mb-6 flex flex-wrap gap-2 text-sm">
          {[{ id: "", label: "Toutes" }, ...CATEGORIES].map((c) => (
            <Link key={c.id} href={c.id ? `/admin/medias?categorie=${c.id}` : "/admin/medias"}
              className={`border border-line px-4 py-2 ${(sp.categorie ?? "") === c.id ? "bg-ink text-paper" : "hover:border-ink"}`}>{c.label}</Link>
          ))}
        </nav>

        {!assets?.length ? (
          <p className="border border-line p-6 text-mute">Aucune photo dans cette catégorie.</p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {assets.map((a) => (
              <li key={a.id} className="border border-line">
                <div className="relative aspect-[4/3] bg-smoke">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(a.path)} alt={a.alt_text} loading="lazy" className="h-full w-full object-cover" />
                  <span className={`absolute left-3 top-3 px-2 py-1 text-xs uppercase tracking-[0.12em] ${a.published ? "bg-ink text-paper" : "border border-ink bg-paper"}`}>{a.published ? "Publiée" : "Brouillon"}</span>
                </div>
                <div className="p-4">
                  <p className="eyebrow text-mute">{categoryLabel(a.category)}</p>
                  <p className="mt-2 line-clamp-2 text-sm">{a.alt_text}</p>
                  <p className="mt-1 text-xs text-mute">{a.width} × {a.height} px · {mo(a.size_bytes)}</p>
                  <details className="mt-4 border-t border-line pt-4">
                    <summary className="cursor-pointer text-sm uppercase tracking-[0.12em]">Modifier</summary>
                    <form action={updateAsset} className="mt-4 space-y-4">
                      <input type="hidden" name="id" value={a.id} />
                      <div><label className="label" htmlFor={`c${a.id}`}>Catégorie</label>
                        <select id={`c${a.id}`} name="category" defaultValue={a.category} className="field">{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
                      <div><label className="label" htmlFor={`a${a.id}`}>Texte alternatif</label><input id={`a${a.id}`} name="alt_text" defaultValue={a.alt_text} required maxLength={200} className="field" /></div>
                      <div><label className="label" htmlFor={`l${a.id}`}>Légende</label><input id={`l${a.id}`} name="caption" defaultValue={a.caption ?? ""} maxLength={300} className="field" /></div>
                      <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="published" defaultChecked={a.published} className="h-4 w-4 accent-black" /> Publiée</label>
                      <button className="btn btn-dark !py-3">Enregistrer</button>
                    </form>
                    <div className="mt-6 border-t border-line pt-6"><ReplaceForm id={a.id} category={a.category} /></div>
                    <form action={deleteAsset} className="mt-6 border-t border-line pt-6">
                      <input type="hidden" name="id" value={a.id} />
                      <ConfirmButton message="Supprimer définitivement cette photo ? Elle sera retirée du site." className="btn btn-outline !py-3">Supprimer</ConfirmButton>
                    </form>
                  </details>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
