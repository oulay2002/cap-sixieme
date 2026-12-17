// En-têtes CORS et réponses JSON communes à toutes les fonctions.

export const ENTETES_CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

// Réponse JSON avec les en-têtes CORS.
export function repondre(corps: unknown, statut = 200): Response {
  return new Response(JSON.stringify(corps), {
    status: statut,
    headers: { ...ENTETES_CORS, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

// Réponse à la requête de pré-vol OPTIONS, ou null pour toute autre méthode.
export function preflight(req: Request): Response | null {
  if (req.method !== 'OPTIONS') return null;
  return new Response('ok', { status: 200, headers: ENTETES_CORS });
}
