"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ACCEPTED, BUCKET, CATEGORIES, MAX_BYTES, MIN_WIDTH, RECOMMENDED_WIDTH } from "@/lib/media-constants";
import { registerAsset } from "./actions";

const mb = (n: number) => (n / 1024 / 1024).toFixed(1).replace(".", ",") + " Mo";

/** Lit les dimensions et contrôle le fichier avant tout envoi. */
export function useImagePick() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pick(f: File | undefined) {
    setFile(null); setPreview(null); setDims(null); setError(null); setWarning(null);
    if (!f) return;
    if (!ACCEPTED[f.type]) return setError("Format refusé : JPEG, PNG, WebP ou AVIF uniquement.");
    if (f.size > MAX_BYTES) return setError(`Fichier trop lourd (${mb(f.size)}) : 10 Mo maximum.`);
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth < MIN_WIDTH) { URL.revokeObjectURL(url); return setError(`Image trop petite (${img.naturalWidth} px de large) : ${MIN_WIDTH} px minimum.`); }
      if (img.naturalWidth < RECOMMENDED_WIDTH) setWarning(`Basse résolution (${img.naturalWidth} px de large) : convient à une galerie, mais sera floue en grande image principale (${RECOMMENDED_WIDTH} px recommandés).`);
      setFile(f); setPreview(url); setDims({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => { URL.revokeObjectURL(url); setError("Impossible de lire cette image."); };
    img.src = url;
  }
  return { file, preview, dims, error, warning, pick };
}

export function newPath(category: string, file: File) {
  return `${category}/${crypto.randomUUID()}.${ACCEPTED[file.type]}`;
}

export async function uploadToStorage(path: string, file: File) {
  const { error } = await createClient().storage.from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  return error ? "Envoi refusé (session expirée ou droits insuffisants)." : null;
}

export function UploadForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const { file, preview, dims, error, warning, pick } = useImagePick();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file || !dims) return;
    const form = new FormData(e.currentTarget);
    setBusy(true); setMsg(null);
    const path = newPath(String(form.get("category")), file);
    const upErr = await uploadToStorage(path, file);
    if (upErr) { setBusy(false); return setMsg({ ok: false, text: upErr }); }
    const fd = new FormData();
    fd.set("path", path);
    fd.set("category", String(form.get("category")));
    fd.set("alt_text", String(form.get("alt_text") ?? ""));
    fd.set("caption", String(form.get("caption") ?? ""));
    fd.set("width", String(dims.w)); fd.set("height", String(dims.h));
    if (form.get("published")) fd.set("published", "on");
    const r = await registerAsset(fd);
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setMsg({ ok: true, text: "Photo importée." });
    formRef.current?.reset();
    pick(undefined);
    router.refresh();
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <label className="label" htmlFor="file">Photo (JPEG, PNG, WebP, AVIF — 10 Mo max, {MIN_WIDTH} px min.)</label>
        <input id="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => pick(e.target.files?.[0])} className="field file:mr-4 file:border-0 file:bg-ink file:px-4 file:py-2 file:text-paper" />
        {error && <p role="alert" className="mt-3 border border-ink bg-ink p-3 text-sm text-paper">{error}</p>}
        <div className="mt-6 grid grid-cols-[2fr_1fr] gap-4">
          <div>
            <p className="label">Aperçu ordinateur</p>
            <div className="relative aspect-video overflow-hidden bg-smoke">
              {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <span className="absolute inset-0 grid place-items-center text-sm text-mute">Aucune image</span>}
            </div>
          </div>
          <div>
            <p className="label">Mobile</p>
            <div className="relative aspect-[9/16] overflow-hidden bg-smoke">{preview && <img src={preview} alt="" className="h-full w-full object-cover" />}</div>
          </div>
        </div>
        {file && dims && <p className="mt-3 text-sm text-mute">{file.name} — {dims.w} × {dims.h} px — {mb(file.size)}</p>}
        {warning && <p role="status" className="mt-3 border border-ink p-3 text-sm">{warning}</p>}
      </div>

      <div className="space-y-5">
        <div><label className="label" htmlFor="category">Catégorie</label>
          <select id="category" name="category" className="field">{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
        <div><label className="label" htmlFor="alt_text">Texte alternatif (obligatoire)</label>
          <input id="alt_text" name="alt_text" required maxLength={200} placeholder="Décrit l'image pour les personnes malvoyantes" className="field" /></div>
        <div><label className="label" htmlFor="caption">Légende (facultative)</label>
          <input id="caption" name="caption" maxLength={300} className="field" /></div>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="published" defaultChecked className="h-4 w-4 accent-black" /> Publier sur le site (sinon : brouillon)</label>
        <button disabled={!file || busy} className="btn btn-dark disabled:opacity-40">{busy ? "Envoi en cours…" : "Importer la photo"}</button>
        {msg && <p role={msg.ok ? "status" : "alert"} className={`border border-ink p-3 text-sm ${msg.ok ? "" : "bg-ink text-paper"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
