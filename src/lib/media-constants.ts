export const BUCKET = "media";
export const MAX_BYTES = 10 * 1024 * 1024;
export const MIN_WIDTH = 300; // refus en dessous
export const RECOMMENDED_WIDTH = 1200; // avertissement en dessous (inadapté à une grande image principale)
export const ACCEPTED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

export const CATEGORIES = [
  { id: "terrains", label: "Terrains" },
  { id: "club", label: "Club" },
  { id: "evenements", label: "Événements" },
  { id: "actualites", label: "Actualités" },
  { id: "coaching", label: "Coaching" },
  { id: "autres", label: "Autres" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

/** Emplacements d'images principales du site public. */
export const SLOTS = [
  { key: "home.hero", label: "Accueil — image principale", hint: "Grande image plein écran, format paysage." },
  { key: "home.padel", label: "Accueil — bloc Padel", hint: "Format 4:3." },
  { key: "home.pickleball", label: "Accueil — bloc Pickleball", hint: "Format 4:3." },
  { key: "club.hero", label: "Le club — bandeau", hint: "Format paysage." },
  { key: "reservation.hero", label: "Réservation — bandeau", hint: "Format paysage." },
  { key: "events.hero", label: "Événements — bandeau", hint: "Format paysage." },
  { key: "plans.hero", label: "Abonnements — bandeau", hint: "Format paysage." },
  { key: "coaching.hero", label: "Coaching — bandeau", hint: "Format paysage." },
  { key: "news.hero", label: "Actualités — bandeau", hint: "Format paysage." },
  { key: "contact.hero", label: "Contact — bandeau", hint: "Format paysage." },
] as const;
