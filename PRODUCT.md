# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Utilisateur principal : l'enfant, seul, à la maison.** Élève ivoirien du CE1 au CM2 (et en passerelle vers la 6e). Il révise sans adulte à côté, le plus souvent sur le téléphone Android d'un parent, par séances courtes (« Ma journée », « J'ai 10 minutes »). Son travail : comprendre et retenir les leçons du programme, s'entraîner, et pour les CM2, préparer le CEPE et l'entrée en 6e.

Audiences secondaires, déjà servies par l'app mais jamais au détriment de l'enfant :
- **Le parent** : suit les progrès, reçoit des bilans, peut laisser un message vocal ou partager un résultat.
- **Le maître** : outils de classe (suivi de classe, devoirs, fiches imprimables, tableau du maître).

## Product Purpose

Cap Sixième permet à un enfant de réviser seul tout le programme officiel du primaire ivoirien, gratuitement et sans connexion, en apprenant par le jeu. Le succès : l'enfant revient de lui-même chaque jour, progresse leçon après leçon, et un élève de CM2 aborde le CEPE et la 6e en confiance.

## Positioning

Ce qu'une appli voisine ne peut pas revendiquer honnêtement, c'est la combinaison des quatre :
1. **Programme ivoirien et CEPE** : contenu aligné sur le programme officiel MENA / progression PNAPAS, préparation ciblée du CEPE et de l'entrée en 6e.
2. **100 % hors-ligne et gratuit** : aucune connexion, aucun abonnement, pensé pour le coût des données mobiles.
3. **Contexte local** : prénoms, marchés, villes, monnaie (FCFA), culture et paysages de Côte d'Ivoire, avec la mascotte Zézé.
4. **Apprendre en jouant** : ateliers interactifs, jeux, médailles, aventure, plutôt que des fiches à remplir.

## Operating Context

- Révision à la maison, sans aide d'un adulte : chaque consigne doit se comprendre seule, chaque erreur doit être expliquée.
- Téléphone partagé par la famille, souvent prêté pour un temps court ; plusieurs enfants peuvent avoir chacun leur profil sur le même appareil.
- Rythme quotidien : page « Ma journée » (leçons du jour, problème du jour, défis), onglets Révisions, S'entraîner, CEPE (CM2/6e), Jeux, Aventure.
- Classes CE1, CE2, CM1, CM2, plus des passerelles (classe précédente, 6e).
- Calendrier scolaire ivoirien : rentrée en septembre, CEPE en fin d'année de CM2.

## Capabilities and Constraints

- **Application web progressive** en un seul fichier (`cap-sixieme.html`, JavaScript sans framework), service worker pour le hors-ligne, publiée sur GitHub Pages et sur le **Play Store** via une enveloppe Android (TWA, `twa-manifest.json`, `PLAY_STORE_GUIDE.md`).
- **Téléphones Android modestes** : écrans d'environ 360 px de large, peu de mémoire, connexion lente ou absente. Tout doit fonctionner hors-ligne, y compris les polices et les images (hébergées localement).
- **Règles du Play Store pour les applis destinées aux enfants** : pas de publicité, pas de collecte de données, contenu adapté à l'âge.
- **Le moins de données possible** : compte facultatif (parent seulement, pour la sauvegarde en ligne), pas de publicité, pas de suivi publicitaire ; les progrès restent sur l'appareil (localStorage / IndexedDB). Ce qui peut partir en ligne (voix de Zézé, comptage et rapports de plantage acceptés par le parent, sauvegarde, avis) est décrit dans `privacy.html`.
- **Jeunes lecteurs** : des CE1 lisent encore difficilement ; peu de texte par écran, lecture à voix haute (synthèse vocale), icônes et images en appui.
- Terminologie : leçons, ateliers, séances, médailles, défis, CEPE, PNAPAS, MENA, « Ma journée », « Révisions ».

## Brand Commitments

- Nom : **Cap Sixième** (nom court « Cap Sixième », « Zézé Cap 6e » pour le logo).
- Mascotte : **Zézé**, un éléphanteau, symbole de la Côte d'Ivoire ; logo et icône actuels dans `icons/`.
- Voix : on tutoie l'enfant, ton chaleureux et encourageant, explications concrètes ; l'erreur est une étape, jamais une faute.
- Ne jamais deviner le genre de l'enfant : formulations neutres, ou accord choisi dans le profil (garçon/fille).
- Langue : français, avec les réalités et le vocabulaire de Côte d'Ivoire.

## Evidence on Hand

- Contenu réel : environ 143 leçons et plus de 3 500 questions générées, une centaine d'ateliers et jeux, images par matière (`images_*`), audio (`audio/`), mondes de l'aventure (`worlds/`).
- Poésies : 3 textes originaux et 2 fables de La Fontaine (domaine public).
- Vidéos promotionnelles TikTok (`promo_tiktok_*.mp4`) et propositions de logos (`logos/`, non suivies par git).
- À vérifier avant toute communication : les numéros d'urgence affichés (SAMU 185, sapeurs-pompiers 180, police secours 170).
- **Absences à ne pas inventer** : aucun témoignage, aucun chiffre d'utilisateurs, aucun partenariat ou agrément officiel du ministère, aucun résultat au CEPE mesuré.

## Product Principles

1. **L'enfant seul doit réussir sans aide** : consigne claire, indice gradué, correction expliquée à chaque erreur.
2. **Hors-ligne, léger et gratuit d'abord** : aucune fonctionnalité ne doit exiger une connexion, un compte ou un téléphone récent.
3. **Le programme ivoirien est la référence** : chaque activité se rattache à une leçon, une classe ou au CEPE.
4. **Ici, pas ailleurs** : exemples, noms et situations de Côte d'Ivoire plutôt que des contenus importés.
5. **Le jeu sert l'apprentissage** : récompenses et défis motivent la révision régulière, sans pièges à attention ni pression.

## Accessibility & Inclusion

- Jeunes lecteurs (dès 6-7 ans) : textes courts, lecture à voix haute, police très lisible, cibles tactiles larges.
- Petits écrans (360 px) sans débordement horizontal ; usage tactile d'abord.
- Contrastes suffisants et éléments interactifs nommés pour les lecteurs d'écran (contrôle automatique déjà présent dans l'app).
- Enfants de tous genres et de toutes régions du pays ; aucune présupposition de genre.
