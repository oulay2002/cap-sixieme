// Erreurs HTTP et enveloppe des handlers : toute erreur devient { error: "<message français>" },
// complétée des `details` éventuels de l'ErreurHttp (ex. refus de quota : { code: 'quota', quota }).
import { preflight, repondre } from './cors.ts';

export class ErreurHttp extends Error {
  constructor(
    public readonly statut: number,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ErreurHttp';
  }
}

export const MESSAGE_ERREUR_INATTENDUE = 'Une erreur est survenue';

export type Handler = (req: Request) => Response | Promise<Response>;

// Enveloppe un handler : répond à OPTIONS (CORS), transforme une ErreurHttp en
// repondre({ ...details, error }, statut) et toute autre erreur en 500 générique (détail en console seulement).
export function traiter(handler: Handler): (req: Request) => Promise<Response> {
  return async (req) => {
    const pre = preflight(req);
    if (pre) return pre;
    try {
      return await handler(req);
    } catch (e) {
      if (e instanceof ErreurHttp) return repondre({ ...e.details, error: e.message }, e.statut);
      console.error('Erreur inattendue :', e);
      return repondre({ error: MESSAGE_ERREUR_INATTENDUE }, 500);
    }
  };
}
