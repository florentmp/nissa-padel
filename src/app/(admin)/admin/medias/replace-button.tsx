"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { newPath, uploadToStorage, useImagePick } from "./upload-form";
import { replaceAsset } from "./actions";

export function ReplaceForm({ id, category }: { id: string; category: string }) {
  const router = useRouter();
  const { file, preview, dims, error, pick } = useImagePick();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function go() {
    if (!file || !dims) return;
    setBusy(true); setErr(null);
    const path = newPath(category, file);
    const upErr = await uploadToStorage(path, file);
    if (upErr) { setBusy(false); return setErr(upErr); }
    const fd = new FormData();
    fd.set("id", id); fd.set("path", path); fd.set("width", String(dims.w)); fd.set("height", String(dims.h));
    const r = await replaceAsset(fd);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    pick(undefined);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <label className="label" htmlFor={`r${id}`}>Remplacer le fichier</label>
      <input id={`r${id}`} type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => pick(e.target.files?.[0])} className="field text-sm" />
      {(error || err) && <p role="alert" className="border border-ink bg-ink p-3 text-sm text-paper">{error ?? err}</p>}
      {preview && <img src={preview} alt="Aperçu du nouveau fichier" className="aspect-video w-full object-cover" />}
      {file && <button type="button" onClick={go} disabled={busy} className="btn btn-outline !py-3 disabled:opacity-40">{busy ? "Remplacement…" : "Confirmer le remplacement"}</button>}
    </div>
  );
}
