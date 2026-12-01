"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb, back } from "@/lib/admin";
import { BUCKET, MAX_BYTES } from "@/lib/media-constants";

type Db = Awaited<ReturnType<typeof adminDb>>;
export type Result = { ok: true } | { ok: false; error: string };

const P = "/admin/medias";
const CATS = ["terrains", "club", "evenements", "actualites", "coaching", "autres"] as const;
const PATH_RE = /^(terrains|club|evenements|actualites|coaching|autres)\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/;

const text = {
  alt_text: z.string().trim().min(1, "Le texte alternatif est obligatoire.").max(200),
  caption: z.string().trim().max(300).optional().transform((v) => v || null),
  category: z.enum(CATS),
  published: z.string().optional().transform((v) => v === "on" || v === "true"),
};
const dims = { width: z.coerce.number().int().min(1).max(20000), height: z.coerce.number().int().min(1).max(20000) };

const refresh = () => {
  revalidatePath("/admin/medias", "layout");
  revalidatePath("/", "layout");
};

/** Contrôle réel du fichier importé : taille et signature binaire (le type MIME envoyé par le navigateur n'est pas fiable). */
async function verifyObject(db: Db, path: string): Promise<{ ok: true; mime: string; size: number } | { ok: false; error: string }> {
  const { data, error } = await db.storage.from(BUCKET).download(path);
  if (error || !data) return { ok: false, error: "Fichier introuvable dans le stockage." };
  const reject = async (msg: string) => {
    await db.storage.from(BUCKET).remove([path]);
    return { ok: false as const, error: msg };
  };
  if (data.size > MAX_BYTES) return reject("Fichier trop lourd (10 Mo maximum).");
  const b = new Uint8Array(await data.slice(0, 16).arrayBuffer());
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  let mime: string | null = null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) mime = "image/jpeg";
  else if (b[0] === 0x89 && ascii(1, 4) === "PNG") mime = "image/png";
  else if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") mime = "image/webp";
  else if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) mime = "image/avif";
  if (!mime) return reject("Format refusé : JPEG, PNG, WebP ou AVIF uniquement.");
  return { ok: true, mime, size: data.size };
}

const pathSchema = z.string().regex(PATH_RE);

/** Appelé après l'envoi du fichier par le navigateur vers le Storage : vérifie puis enregistre. */
export async function registerAsset(fd: FormData): Promise<Result> {
  const db = await adminDb();
  const p = z.object({ path: pathSchema, ...text, ...dims }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Données invalides." };
  const v = await verifyObject(db, p.data.path);
  if (!v.ok) return v;
  const { data: u } = await db.auth.getUser();
  const { error } = await db.from("media_assets").insert({
    path: p.data.path, category: p.data.category, alt_text: p.data.alt_text, caption: p.data.caption,
    width: p.data.width, height: p.data.height, size_bytes: v.size, mime_type: v.mime,
    published: p.data.published, created_by: u.user?.id,
  });
  if (error) {
    await db.storage.from(BUCKET).remove([p.data.path]);
    return { ok: false, error: "Enregistrement impossible." };
  }
  refresh();
  return { ok: true };
}

/** Remplace le fichier d'une photo (nouvel envoi déjà effectué par le navigateur). */
export async function replaceAsset(fd: FormData): Promise<Result> {
  const db = await adminDb();
  const p = z.object({ id: z.string().uuid(), path: pathSchema, ...dims }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, error: "Données invalides." };
  const { data: old } = await db.from("media_assets").select("path").eq("id", p.data.id).maybeSingle();
  if (!old) {
    await db.storage.from(BUCKET).remove([p.data.path]);
    return { ok: false, error: "Photo introuvable." };
  }
  const v = await verifyObject(db, p.data.path);
  if (!v.ok) return v;
  const { error } = await db.from("media_assets").update({ path: p.data.path, width: p.data.width, height: p.data.height, size_bytes: v.size, mime_type: v.mime }).eq("id", p.data.id);
  if (error) {
    await db.storage.from(BUCKET).remove([p.data.path]);
    return { ok: false, error: "Remplacement impossible." };
  }
  await db.storage.from(BUCKET).remove([old.path]);
  refresh();
  return { ok: true };
}

export async function updateAsset(fd: FormData) {
  const db = await adminDb();
  const p = z.object({ id: z.string().uuid(), ...text }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(P, "erreur", p.error.issues[0]?.message ?? "Données invalides.");
  const { error } = await db.from("media_assets").update({ alt_text: p.data.alt_text, caption: p.data.caption, category: p.data.category, published: p.data.published }).eq("id", p.data.id);
  if (error) back(P, "erreur", "Mise à jour impossible.");
  refresh();
  back(P, "ok", "Photo mise à jour.");
}

export async function deleteAsset(fd: FormData) {
  const db = await adminDb();
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) back(P, "erreur", "Photo invalide.");
  const { data: a } = await db.from("media_assets").select("path").eq("id", id.data).maybeSingle();
  if (!a) back(P, "erreur", "Photo introuvable.");
  const { data: removed, error: e1 } = await db.storage.from(BUCKET).remove([a.path]);
  if (e1 || !removed?.length) back(P, "erreur", "Suppression du fichier refusée.");
  const { error } = await db.from("media_assets").delete().eq("id", id.data);
  if (error) back(P, "erreur", "Suppression impossible.");
  refresh();
  back(P, "ok", "Photo supprimée (elle est retirée des emplacements et galeries).");
}

/* ---------- Emplacements (image principale par page) ---------- */
const SLOT_KEYS = ["home.hero", "home.padel", "home.pickleball", "club.hero", "reservation.hero", "events.hero", "plans.hero", "coaching.hero", "news.hero", "contact.hero"] as const;
const pct = z.coerce.number().int().min(0).max(100);

export async function setSlot(fd: FormData) {
  const db = await adminDb();
  const Q = `${P}/emplacements`;
  const p = z.object({
    slot_key: z.enum(SLOT_KEYS), asset_id: z.string().optional(),
    dx: pct, dy: pct, mx: pct, my: pct,
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(Q, "erreur", "Données invalides.");
  const clear = fd.get("clear") === "1" || !p.data.asset_id;
  const assetId = clear ? null : z.string().uuid().safeParse(p.data.asset_id).data ?? null;
  const { error } = await db.from("media_slots").upsert({
    slot_key: p.data.slot_key, asset_id: assetId, focal_dx: p.data.dx, focal_dy: p.data.dy,
    focal_mx: p.data.mx, focal_my: p.data.my, updated_at: new Date().toISOString(),
  });
  if (error) back(Q, "erreur", "Enregistrement impossible.");
  refresh();
  back(Q, "ok", clear ? "Image retirée de l'emplacement." : "Emplacement mis à jour.");
}

/* ---------- Galeries ---------- */
export async function addToGallery(fd: FormData) {
  const db = await adminDb();
  const Q = `${P}/galeries`;
  const gallery = z.enum(CATS).safeParse(fd.get("gallery"));
  const ids = z.array(z.string().uuid()).min(1).safeParse(fd.getAll("asset_id"));
  if (!gallery.success || !ids.success) back(Q, "erreur", "Sélectionnez au moins une photo.");
  const { data: last } = await db.from("gallery_items").select("position").eq("gallery", gallery.data).order("position", { ascending: false }).limit(1);
  let pos = (last?.[0]?.position ?? -1) + 1;
  const rows = ids.data.map((asset_id) => ({ gallery: gallery.data, asset_id, position: pos++ }));
  const { error } = await db.from("gallery_items").upsert(rows, { onConflict: "gallery,asset_id", ignoreDuplicates: true });
  if (error) back(Q, "erreur", "Ajout impossible.");
  refresh();
  back(Q, "ok", "Photos ajoutées à la galerie.");
}

export async function removeFromGallery(fd: FormData) {
  const db = await adminDb();
  const Q = `${P}/galeries`;
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) back(Q, "erreur", "Élément invalide.");
  await db.from("gallery_items").delete().eq("id", id.data);
  refresh();
  back(Q, "ok", "Photo retirée de la galerie.");
}

export async function moveGalleryItem(fd: FormData) {
  const db = await adminDb();
  const Q = `${P}/galeries`;
  const p = z.object({ id: z.string().uuid(), dir: z.enum(["up", "down"]) }).safeParse(Object.fromEntries(fd));
  if (!p.success) back(Q, "erreur", "Déplacement invalide.");
  const { data: me } = await db.from("gallery_items").select("id,gallery,position").eq("id", p.data.id).maybeSingle();
  if (!me) back(Q, "erreur", "Élément introuvable.");
  const q = db.from("gallery_items").select("id,position").eq("gallery", me.gallery);
  const { data: other } = await (p.data.dir === "up"
    ? q.lt("position", me.position).order("position", { ascending: false })
    : q.gt("position", me.position).order("position", { ascending: true })
  ).limit(1);
  const o = other?.[0];
  if (o) {
    await db.from("gallery_items").update({ position: o.position }).eq("id", me.id);
    await db.from("gallery_items").update({ position: me.position }).eq("id", o.id);
  }
  refresh();
  back(Q, "ok", "Ordre mis à jour.");
}
