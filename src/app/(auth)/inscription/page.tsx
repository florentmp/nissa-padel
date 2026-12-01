import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "../actions";

export const metadata: Metadata = { title: "Inscription" };

const MESSAGES: Record<string, string> = {
  config: "L'inscription n'est pas encore configurée (variables Supabase manquantes).",
  invalide: "Vérifiez les champs (nom, e-mail valide, mot de passe de 8 caractères minimum).",
  echec: "Impossible de créer le compte. L'adresse est peut-être déjà utilisée.",
};

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const sp = await searchParams;
  const message = MESSAGES[sp.erreur ?? ""];
  return (
    <>
      <h1 className="font-display text-5xl font-semibold tracking-tightest">Inscription</h1>
      {message && (
        <p role="alert" className="mt-6 border border-ink p-4 text-sm">
          {message}
        </p>
      )}
      <form action={signUp} className="mt-10 space-y-6">
        <div>
          <label htmlFor="fullName" className="label">Nom complet</label>
          <input id="fullName" name="fullName" autoComplete="name" required minLength={2} className="field" />
        </div>
        <div>
          <label htmlFor="email" className="label">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="field" />
        </div>
        <div>
          <label htmlFor="password" className="label">Mot de passe</label>
          <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} className="field" />
        </div>
        <button type="submit" className="btn btn-dark w-full">Créer mon compte</button>
      </form>
      <p className="mt-8 text-sm text-mute">
        Déjà inscrit ? <Link href="/connexion" className="border-b border-ink text-ink">Se connecter</Link>
      </p>
    </>
  );
}
