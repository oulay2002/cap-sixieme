# Abonnement Cap Sixième avec GeniusPay (v289, mode test)

Tout est **éteint par défaut**. Tant que vous ne faites pas les étapes ci-dessous, l’appli se
comporte exactement comme avant : aucune épreuve n’est bloquée et aucun bouton « Payer » n’apparaît.

## Comment ça marche

1. Le parent, connecté à son compte (Sauvegarde cloud famille), ouvre l’Espace Parent et choisit
   une formule : **Trimestre 4 000 F** (92 jours) ou **Année scolaire 10 000 F** (365 jours).
2. La fonction serveur `geniuspay-paiement` crée le paiement chez GeniusPay (page hébergée :
   Wave, Orange Money, MTN, Moov). Seul l’e-mail du compte parent est envoyé, jamais le prénom
   d’un enfant ni ses réponses.
3. GeniusPay prévient la fonction `geniuspay-webhook` (signature HMAC vérifiée). Au retour du
   parent sur `https://www.capsixieme.app/?paiement=retour&demande=…`, l’appli appelle aussi
   `geniuspay-verifier`. Dans les deux cas, l’état est **relu chez GeniusPay** ; le navigateur ne
   peut rien valider.
4. La base (`cap6_confirmer_paiement`) ouvre l’abonnement si le montant et l’environnement
   correspondent. Un deuxième paiement s’ajoute à la fin du premier.

Avec des clés de test (`pk_sandbox_…`), seuls les comptes listés dans `cap6_admins` voient le
bouton et peuvent payer ; un paiement de test n’ouvre jamais l’abonnement à une famille.

## Ce que vous devez faire (dans l’ordre)

1. **GeniusPay** : dans votre tableau de bord marchand, vérifiez si vous pouvez déclarer une
   nouvelle application (ou un nouveau webhook) pour Cap Sixième, à côté de MathFlow. Récupérez les
   clés **de test** (`pk_sandbox_…` et la clé secrète) et le secret du webhook (`whsec_…`).
2. **Supabase → Edge Functions → Secrets** (projet de Cap Sixième), ajoutez :
   - `GENIUSPAY_API_KEY`
   - `GENIUSPAY_API_SECRET`
   - `GENIUSPAY_WEBHOOK_SECRET`

   Ne les mettez **ni dans Vercel, ni dans GitHub, ni dans le code**, et ne les envoyez à personne.
3. **Déployer les fonctions** (depuis votre copie locale, une fois la PR fusionnée) :
   ```
   npx supabase functions deploy geniuspay-paiement geniuspay-verifier geniuspay-webhook --project-ref ewhhvjrqrvzjxvwhqnrf
   ```
4. **GeniusPay → Webhook** : adresse
   `https://ewhhvjrqrvzjxvwhqnrf.supabase.co/functions/v1/geniuspay-webhook`
5. **Supabase → SQL Editor** : vous déclarer administrateur, puis ouvrir le paiement de test :
   ```sql
   insert into public.cap6_admins (user_id)
   select id from auth.users where email = 'VOTRE_EMAIL_DE_COMPTE_PARENT';

   update public.cap6_reglages set paiement_actif = true where id = 1;
   ```
6. Dans l’appli, Espace Parent → « ⭐ Abonnement Cap Sixième » (badge « Mode test ») → payez avec
   le simulateur GeniusPay, revenez sur l’appli, puis « Vérifier mon paiement ».

## Plus tard, pour passer en vrai (rien à faire maintenant)

- Remplacer les clés par celles de production (`pk_live_…`) dans les secrets Supabase.
- Allumer le blocage :
  `update public.cap6_reglages set paywall_actif = true where id = 1;`
  Après 7 jours d’essai, tout ce que l’enfant lance demande l’abonnement : séance du jour,
  leçons, jeux et dessins animés, mini-CEPE, CEPE blanc, annales et sujets.
  Restent gratuits : le choix de l’enfant, l’Espace Parent (bilan, diplômes déjà gagnés,
  sauvegarde, export, abonnement), les pages Progrès, Badges et Aide, et l’espace enseignant.
  Rien n’est jamais effacé.
- Pour tout couper d’un coup : `update public.cap6_reglages set paiement_actif = false, paywall_actif = false where id = 1;`
