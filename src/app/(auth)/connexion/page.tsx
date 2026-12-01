import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "../actions";

export const metadata: Metadata = { title: "Connexion" };

const MESSAGES: Record<string, string> = {
  config: "L'authentification n'est pas encore configurée (variables Supabase manquantes).",
  invalide: "Vérifiez votre e-mail et votre mot de passe (8 caractères minimum).",
  identifiants: "E-mail ou mot de passe incorrect.",
  "verifiez-email": "Compte créé. Confirmez votre adresse e-mail via le lien reçu, puis connectez-vous.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string; info?: string; redirect?: string }>;
}) {
  const sp = await searchParams;
  const message = MESSAGES[sp.erreur ?? sp.info ?? ""];
  return (
    <>
      <h1 className="font-display text-5xl font-semibold tracking-tightest">Connexion</h1>
      {message && (
        <p role="alert" className="mt-6 border border-ink p-4 text-sm">
          {message}
        </p>
      )}
      <form action={signIn} className="mt-10 space-y-6">
        <input type="hidden" name="redirect" value={sp.redirect ?? ""} />
        <div>
          <label htmlFor="email" className="label">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="field" />
        </div>
        <div>
          <label htmlFor="password" className="label">Mot de passe</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} className="field" />
        </div>
        <button type="submit" className="btn btn-dark w-full">Se connecter</button>
      </form>
      <p className="mt-8 text-sm text-mute">
        Pas encore de compte ? <Link href="/inscription" className="border-b border-ink text-ink">Créer un compte</Link>
      </p>
    </>
  );
}
