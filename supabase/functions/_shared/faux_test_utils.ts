// Doublures pour les tests des fonctions GeniusPay : client Supabase minimal (auth, rpc, from) et
// faux serveur GeniusPay. Aucun appel réseau, aucune clé réelle.
// deno-lint-ignore-file no-explicit-any
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.118.0';
import type { ConfigGeniusPay } from './geniuspay.ts';

export const PARENT = { id: '22222222-2222-4222-8222-222222222222', email: 'parent@example.com' };
export const AUTRE = '33333333-3333-4333-8333-333333333333';
export const CONFIG_TEST: ConfigGeniusPay = { cleApi: 'pk_sandbox_test', secretApi: 'sk_sandbox_test', urlApi: 'https://pay.genius.ci/api/v1/merchant' };
export const CONFIG_LIVE: ConfigGeniusPay = { ...CONFIG_TEST, cleApi: 'pk_live_test' };

export interface Faux {
  client: SupabaseClient;
  appels: { nom: string; args: any }[];
  tables: Record<string, any[]>;
  rpc: Record<string, (args: any) => { data?: any; error?: any }>;
}

export function fauxSupabase(): Faux {
  const appels: { nom: string; args: any }[] = [];
  const tables: Record<string, any[]> = { cap6_paiements: [], cap6_abonnements: [] };
  const rpc: Faux['rpc'] = {};
  const constructeur = (table: string) => {
    const filtres: [string, unknown][] = [];
    let tri: string | null = null;
    let limite = Infinity;
    const q: any = {
      select: () => q,
      eq: (c: string, v: unknown) => (filtres.push([c, v]), q),
      order: (c: string) => ((tri = c), q),
      limit: (n: number) => ((limite = n), q),
      maybeSingle: () => {
        let lignes = (tables[table] ?? []).filter((l) => filtres.every(([c, v]) => l[c] === v));
        if (tri) lignes = [...lignes].sort((a, b) => String(b[tri!]).localeCompare(String(a[tri!])));
        lignes = lignes.slice(0, limite);
        if (lignes.length > 1) return Promise.resolve({ data: null, error: { message: 'plusieurs lignes' } });
        return Promise.resolve({ data: lignes[0] ?? null, error: null });
      },
    };
    return q;
  };
  const client: any = {
    auth: {
      getUser: (jwt: string) =>
        Promise.resolve(jwt === 'jeton-parent' ? { data: { user: PARENT }, error: null } : { data: { user: null }, error: { message: 'jwt' } }),
    },
    rpc: (nom: string, args: any) => {
      appels.push({ nom, args });
      const f = rpc[nom];
      const r = f ? f(args) : { data: null };
      return Promise.resolve({ data: r.data ?? null, error: r.error ?? null });
    },
    from: constructeur,
  };
  return { client, appels, tables, rpc };
}

export interface PaiementFaux {
  reference: string;
  status: string;
  amount: number;
  currency?: string;
  fees?: number;
  net_amount?: number;
  environment?: string;
}

// Faux GeniusPay : POST /payments crée REF_1, REF_2… ; GET /payments/{ref} lit `paiements`.
export function fauxGeniusPay(opts: { enPanne?: boolean } = {}) {
  const requetes: { methode: string; chemin: string; corps: any; entetes: Record<string, string> }[] = [];
  const paiements = new Map<string, PaiementFaux>();
  let n = 0;
  // deno-lint-ignore require-await
  const f = (async (url: string | URL, init?: RequestInit) => {
    if (opts.enPanne) throw new TypeError('réseau coupé');
    const chemin = String(url).replace(CONFIG_TEST.urlApi, '');
    const corps = init?.body ? JSON.parse(String(init.body)) : null;
    requetes.push({ methode: init?.method ?? 'GET', chemin, corps, entetes: init?.headers as Record<string, string> });
    if (init?.method === 'POST' && chemin === '/payments') {
      const reference = `REF_${++n}`;
      paiements.set(reference, { reference, status: 'pending', amount: corps.amount, currency: 'XOF', environment: 'sandbox' });
      return Response.json({ success: true, data: { reference, status: 'pending', amount: corps.amount, currency: 'XOF', environment: 'sandbox', checkout_url: `https://pay.genius.ci/checkout/${reference}` } });
    }
    const m = /^\/payments\/([^/]+)$/.exec(chemin);
    if (m) {
      const p = paiements.get(decodeURIComponent(m[1]));
      if (!p) return Response.json({ error: 'introuvable' }, { status: 404 });
      return Response.json({ success: true, data: p });
    }
    return Response.json({ error: 'route' }, { status: 400 });
  }) as typeof fetch;
  return { fetch: f, requetes, paiements };
}

export const requete = (corps: unknown, jeton: string | null = 'jeton-parent', entetes: Record<string, string> = {}) =>
  new Request('https://exemple.supabase.co/functions/v1/x', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}), ...entetes },
    body: typeof corps === 'string' ? corps : JSON.stringify(corps),
  });
