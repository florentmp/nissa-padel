import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader } from "@/components/ui/admin-ui";
import { MediaTabs } from "@/components/ui/media-tabs";
import { CATEGORIES } from "@/lib/media-constants";
import { mediaUrl } from "@/lib/media";
import { addToGallery, moveGalleryItem, removeFromGallery } from "../actions";

export const metadata: Metadata = { title: "Galeries" };

const WHERE: Record<string, string> = {
  club: "page Le club", terrains: "page Le club", evenements: "page Événements",
  actualites: "page Actualités", coaching: "page Coaching", autres: "aucune page (réserve)",
};

export default async function GalleriesPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const [{ data: items }, { data: assets }] = await Promise.all([
    db.from("gallery_items").select("id,gallery,position,asset_id,asset:media_assets(path,alt_text)").order("position"),
    db.from("media_assets").select("id,path,alt_text,category").eq("published", true).order("created_at", { ascending: false }),
  ]);

  return (
    <>
      <PageHeader title="Galeries" description="Chaque galerie s'affiche sur la page publique indiquée. Tant qu'elle est vide, toutes les photos publiées de la catégorie s'affichent automatiquement ; dès que vous y ajoutez des photos, seule votre sélection s'affiche, dans l'ordre choisi." />
      <MediaTabs current="/admin/medias/galeries" />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <div className="space-y-10">
        {CATEGORIES.map((g) => {
          const mine = (items ?? []).filter((i: any) => i.gallery === g.id);
          const inGallery = new Set(mine.map((i: any) => (i as any).asset_id));
          return (
            <section key={g.id} className="border border-line p-6">
              <h2 className="font-display text-2xl font-semibold tracking-tighter">{g.label}</h2>
              <p className="mt-1 text-sm text-mute">Affichée sur : {WHERE[g.id]}</p>

              {mine.length === 0 ? (
                <p className="mt-6 text-sm text-mute">Galerie vide.</p>
              ) : (
                <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {mine.map((i: any, idx: number) => {
                    const a = Array.isArray(i.asset) ? i.asset[0] : i.asset;
                    return (
                      <li key={i.id} className="border border-line">
                        {a ? <img src={mediaUrl(a.path)} alt={a.alt_text} loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] bg-smoke" />}
                        <div className="flex items-center justify-between gap-2 p-3">
                          <span className="text-sm text-mute">#{idx + 1}</span>
                          <div className="flex gap-1">
                            <form action={moveGalleryItem}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="dir" value="up" /><button aria-label="Monter" disabled={idx === 0} className="border border-ink px-3 py-1 disabled:opacity-30">↑</button></form>
                            <form action={moveGalleryItem}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="dir" value="down" /><button aria-label="Descendre" disabled={idx === mine.length - 1} className="border border-ink px-3 py-1 disabled:opacity-30">↓</button></form>
                            <form action={removeFromGallery}><input type="hidden" name="id" value={i.id} /><button className="border border-ink px-3 py-1 text-sm">Retirer</button></form>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}

              <details className="mt-6 border-t border-line pt-4">
                <summary className="cursor-pointer text-sm uppercase tracking-[0.12em]">Ajouter des photos</summary>
                <form action={addToGallery} className="mt-4">
                  <input type="hidden" name="gallery" value={g.id} />
                  <ul className="grid max-h-80 grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4 lg:grid-cols-6">
                    {(assets ?? []).filter((a) => !inGallery.has(a.id)).map((a) => (
                      <li key={a.id}>
                        <label className="relative block cursor-pointer">
                          <input type="checkbox" name="asset_id" value={a.id} className="peer absolute left-2 top-2 z-10 h-5 w-5 accent-black" />
                          <img src={mediaUrl(a.path)} alt={a.alt_text} loading="lazy" className="aspect-square w-full border-2 border-transparent object-cover peer-checked:border-ink" />
                        </label>
                      </li>
                    ))}
                  </ul>
                  <button className="btn btn-dark mt-4 !py-3">Ajouter la sélection</button>
                </form>
              </details>
            </section>
          );
        })}
      </div>
    </>
  );
}
