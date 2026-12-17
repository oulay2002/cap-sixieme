// Contexte d'appel : parent connecté, vérifié par son jeton (auth.getUser), et le client serveur
// (service role). Les fonctions sont déclarées verify_jwt = false dans config.toml : c'est cette
// vérification qui fait foi. Les droits d'administrateur (paiements de test) sont vérifiés par la
// base elle-même (table cap6_admins), jamais par le navigateur.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.118.0';
import { ErreurHttp } from './erreurs.ts';

export interface Contexte {
  user: { id: string; email: string | null };
  jwt: string;
  clientServeur: SupabaseClient;
}

// Fabrique injectable pour les tests ; par défaut, client créé depuis l'environnement.
export interface OptionsContexte {
  creerClientServeur?: () => SupabaseClient;
}

const SANS_SESSION = { auth: { persistSession: false, autoRefreshToken: false } };

function variable(nom: string): string {
  const valeur = Deno.env.get(nom);
  if (!valeur) throw new Error(`Variable d'environnement manquante : ${nom}`);
  return valeur;
}

export function creerClientServeur(): SupabaseClient {
  return createClient(variable('SUPABASE_URL'), variable('SUPABASE_SERVICE_ROLE_KEY'), SANS_SESSION);
}

const NON_CONNECTE = 'Connecte-toi à ton compte parent.';

export async function contexte(req: Request, options: OptionsContexte = {}): Promise<Contexte> {
  const entete = req.headers.get('Authorization') ?? '';
  const m = /^Bearer\s+(\S+)$/i.exec(entete.trim());
  if (!m) throw new ErreurHttp(401, NON_CONNECTE);
  const jwt = m[1];
  const clientServeur = (options.creerClientServeur ?? creerClientServeur)();
  const { data, error } = await clientServeur.auth.getUser(jwt);
  const id = data?.user?.id;
  if (error || !id) throw new ErreurHttp(401, NON_CONNECTE);
  return { user: { id, email: data.user?.email ?? null }, jwt, clientServeur };
}
