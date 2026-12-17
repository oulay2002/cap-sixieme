// Comparaison de secrets en temps constant : les deux valeurs sont d'abord ramenées à une empreinte
// SHA-256 (même longueur), puis comparées octet par octet sans sortie anticipée.
export async function secretsEgaux(recu: string, attendu: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(recu)),
    crypto.subtle.digest('SHA-256', enc.encode(attendu)),
  ]);
  return octetsEgaux(new Uint8Array(a), new Uint8Array(b));
}

// Octets égaux, sans sortie anticipée (longueurs différentes : faux).
export function octetsEgaux(x: Uint8Array, y: Uint8Array): boolean {
  if (x.length !== y.length) return false;
  let difference = 0;
  for (let i = 0; i < x.length; i++) difference |= x[i] ^ y[i];
  return difference === 0;
}
