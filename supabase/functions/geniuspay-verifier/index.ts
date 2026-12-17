// Point d'entrée de la fonction geniuspay-verifier (logique et tests : traitement.ts).
import { creerHandler } from './traitement.ts';

Deno.serve(creerHandler());
