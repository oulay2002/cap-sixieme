// Point d'entrée de la fonction geniuspay-paiement (logique et tests : traitement.ts).
import { creerHandler } from './traitement.ts';

Deno.serve(creerHandler());
