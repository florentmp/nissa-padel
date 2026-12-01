import { createClient } from "@/lib/supabase/server";
import { BUCKET } from "@/lib/media-constants";

export type SlotImage = {
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
  desktop: string; // ex. "50% 40%"
  mobile: string;
};

export function mediaUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
}

/** Image principale d'un emplacement, ou null (le site affiche alors son design par défaut). */
export async function getSlot(key: string): Promise<SlotImage | null> {
  try {
    const db = await createClient();
    const { data } = await db
      .from("media_slots")
      .select("focal_dx,focal_dy,focal_mx,focal_my,asset:media_assets(path,alt_text,width,height,published)")
      .eq("slot_key", key)
      .maybeSingle();
    const a = Array.isArray(data?.asset) ? data?.asset[0] : data?.asset;
    if (!data || !a || !a.published) return null;
    return {
      url: mediaUrl(a.path),
      alt: a.alt_text,
      width: a.width,
      height: a.height,
      desktop: `${data.focal_dx}% ${data.focal_dy}%`,
      mobile: `${data.focal_mx}% ${data.focal_my}%`,
    };
  } catch {
    return null;
  }
}

export type GalleryImage = { id: string; url: string; alt: string; caption: string | null; width: number; height: number };

export async function getGallery(name: string): Promise<GalleryImage[]> {
  try {
    const db = await createClient();
    const { data } = await db
      .from("gallery_items")
      .select("id,position,asset:media_assets(path,alt_text,caption,width,height,published)")
      .eq("gallery", name)
      .order("position");
    const curated = (data ?? []).flatMap((row: any) => {
      const a = Array.isArray(row.asset) ? row.asset[0] : row.asset;
      if (!a || !a.published) return [];
      return [{ id: row.id, url: mediaUrl(a.path), alt: a.alt_text, caption: a.caption, width: a.width ?? 1600, height: a.height ?? 1067 }];
    });
    if (curated.length) return curated;
    // Galerie non composée à la main : toutes les photos publiées de la catégorie s'affichent automatiquement.
    const { data: auto } = await db
      .from("media_assets")
      .select("id,path,alt_text,caption,width,height")
      .eq("category", name)
      .eq("published", true)
      .order("created_at");
    return (auto ?? []).map((a: any) => ({ id: a.id, url: mediaUrl(a.path), alt: a.alt_text, caption: a.caption, width: a.width ?? 1600, height: a.height ?? 1067 }));
  } catch {
    return [];
  }
}
