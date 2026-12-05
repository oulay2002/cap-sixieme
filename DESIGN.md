---
name: Cap Sixième
description: Réviser le primaire ivoirien en jouant, hors-ligne, avec Zézé.
colors:
  vert-foret: "#0D7A4D"
  vert-foret-encre: "#FFFFFF"
  orange-soleil: "#E8800F"
  orange-soleil-doux: "#FDEBD3"
  bleu-lagune: "#1C76AE"
  bleu-lagune-doux: "#DCEEF8"
  fond-feuille: "#F4F7F2"
  surface: "#FFFFFF"
  surface-mousse: "#EAF1E8"
  encre: "#13251B"
  encre-douce: "#56685C"
  trait: "#D9E3D6"
  reussite: "#1A9356"
  reussite-doux: "#DDF3E6"
  erreur: "#C9413C"
  erreur-doux: "#FBE3E1"
  attention: "#B98300"
  attention-doux: "#FBF0CF"
  medaille-bronze: "#B5733A"
  medaille-argent: "#9AA6B2"
  medaille-or: "#D9A714"
  medaille-platine: "#3FB3A5"
  medaille-diamant: "#4C86E8"
  jaune-etoile: "#FFD166"
typography:
  display:
    fontFamily: "Baloo 2, Trebuchet MS, system-ui, sans-serif"
    fontSize: "1.9rem"
    fontWeight: 800
    lineHeight: 1.15
  headline:
    fontFamily: "Baloo 2, Trebuchet MS, system-ui, sans-serif"
    fontSize: "1.4rem"
    fontWeight: 700
    lineHeight: 1.15
  title:
    fontFamily: "Baloo 2, Trebuchet MS, system-ui, sans-serif"
    fontSize: "1.12rem"
    fontWeight: 700
    lineHeight: 1.15
  body:
    fontFamily: "Atkinson Hyperlegible, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Atkinson Hyperlegible, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.88rem"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  trait: "4px"
  petit: "11px"
  moyen: "14px"
  carte: "16px"
  onglets: "18px"
  hero: "24px"
  pilule: "999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "12px"
  lg: "18px"
  colonne: "760px (téléphone) · 780px (tablette) · 960px (ordinateur)"
components:
  button-primary:
    backgroundColor: "{colors.vert-foret}"
    textColor: "{colors.vert-foret-encre}"
    rounded: "{rounded.moyen}"
    padding: "13px 20px"
    height: "48px"
  button-orange:
    backgroundColor: "{colors.orange-soleil}"
    textColor: "#1E1306"
    rounded: "{rounded.moyen}"
    padding: "13px 20px"
    height: "48px"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    rounded: "{rounded.moyen}"
    padding: "13px 20px"
    height: "48px"
  button-small:
    backgroundColor: "{colors.vert-foret}"
    textColor: "{colors.vert-foret-encre}"
    rounded: "{rounded.petit}"
    padding: "8px 14px"
    height: "38px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    rounded: "{rounded.carte}"
    padding: "18px"
  card-soft:
    backgroundColor: "{colors.surface-mousse}"
    textColor: "{colors.encre}"
    rounded: "{rounded.carte}"
    padding: "18px"
  card-hero:
    backgroundColor: "{colors.vert-foret}"
    textColor: "#FFFFFF"
    rounded: "{rounded.hero}"
    padding: "18px"
  input-answer:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    rounded: "{rounded.moyen}"
    padding: "12px 14px"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    rounded: "{rounded.pilule}"
    padding: "5px 11px"
  subtab-active:
    backgroundColor: "{colors.vert-foret}"
    textColor: "{colors.vert-foret-encre}"
    rounded: "{rounded.moyen}"
    padding: "10px 11px"
  tab-active:
    backgroundColor: "{colors.surface-mousse}"
    textColor: "{colors.vert-foret}"
    rounded: "{rounded.moyen}"
    padding: "6px 2px"
---

# Design System: Cap Sixième

## Overview

**Creative North Star: "La cour de récré ensoleillée"**

Cap Sixième ressemble à une école ivoirienne en plein jour : un fond clair couleur feuille, du vert forêt pour avancer, de l'orange soleil pour jouer, et une fine bande de motif pagne qui signe l'identité. L'écran est une seule colonne centrée de 760 px, aérée, faite de cartes douces qu'un enfant de 7 ans parcourt du pouce sur un petit téléphone Android. La mascotte Zézé, un éléphanteau, accompagne et encourage, sans jamais voler la vedette à la leçon.

L'énergie est joyeuse mais lisible : de gros titres ronds (Baloo 2), un texte très lisible (Atkinson Hyperlegible), des boutons épais qui s'enfoncent au toucher comme de vrais boutons, des médailles de stade (bronze → diamant) pour la progression. Les couleurs vives restent des accents ; la page elle-même est calme, pour que la consigne reste toujours le centre.

Trois mondes sont refusés : l'appli étrangère générique (violet, dégradés néon, personnages importés), le scolaire triste (gris, tableaux denses, fiches photocopiées) et le jeu agressif façon casino (clignotements, roues de la fortune, compteurs qui retiennent l'enfant).

**Key Characteristics:**
- Une colonne de 760 px max sur téléphone (780 px sur tablette, 960 px sur ordinateur), cartes empilées, barre d'onglets en bas sur téléphone.
- Vert forêt pour l'action principale, orange soleil pour le jeu et l'énergie, bleu lagune pour l'information et le focus.
- Boutons tactiles avec une « marche » d'ombre dessous qui s'écrase au toucher.
- Motif pagne en bande de 8 px comme signature.
- Thème sombre complet et « mondes » décoratifs (plage, savane, forêt, drapeau, étoiles, galaxie) qui ne changent que les variables.

## Colors

Un trio ivoirien (vert forêt, orange soleil, blanc) posé sur un fond vert très pâle, avec des couleurs de retour (réussite, erreur, attention) toujours accompagnées de leur version douce.

### Primary
- **Vert forêt** (#0D7A4D) : bouton principal, onglet actif, liens d'action, fond du héros (dégradé jusqu'à #07472C). C'est la couleur du « j'avance ».

### Secondary
- **Orange soleil** (#E8800F) : boutons de jeu et d'entraînement (« S'entraîner », « Jouer »), sélection dans les choix, rayures du pagne. Toujours avec un texte brun très foncé (#1E1306), jamais blanc.
- **Orange soleil doux** (#FDEBD3) : fond de l'élément sélectionné ou en cours.

### Tertiary
- **Bleu lagune** (#1C76AE) : anneau de focus clavier, information.
- **Bleu lagune doux** (#DCEEF8) : encadré de la situation ou de la consigne dans les ateliers.
- **Jaune étoile** (#FFD166) : pastilles de compteur sur l'onglet actif, étoiles, reflet du héros.

### Neutral
- **Fond feuille** (#F4F7F2) : fond de page.
- **Surface** (#FFFFFF) : cartes, boutons fantômes, champs.
- **Surface mousse** (#EAF1E8) : cartes douces, onglet actif de la barre du bas, encadrés de méthode.
- **Encre** (#13251B) : texte principal, vert presque noir.
- **Encre douce** (#56685C) : texte secondaire, onglets inactifs.
- **Trait** (#D9E3D6) : bordures de cartes, de champs et de puces.

### Feedback
- **Réussite** (#1A9356) sur **réussite doux** (#DDF3E6) : réponse juste.
- **Erreur** (#C9413C) sur **erreur doux** (#FBE3E1) : réponse fausse.
- **Attention** (#B98300) sur **attention doux** (#FBF0CF) : indice, astuce.

### Médailles
Bronze (#B5733A), argent (#9AA6B2), or (#D9A714), platine (#3FB3A5), diamant (#4C86E8), légende (orange soleil) : réservées aux niveaux de progression et aux badges.

### Named Rules
**The Variables Only Rule.** Toute couleur passe par les variables CSS (`--green`, `--orange`, `--surface`…). Le thème sombre et les six mondes ne font que redéfinir ces variables ; une couleur écrite en dur casse les mondes.

**The Soft Pair Rule.** Chaque couleur de retour s'utilise en paire : bordure ou texte dans la couleur pleine, fond dans sa version douce. Jamais un fond rouge ou vert plein derrière du texte.

**The Sun Accent Rule.** L'orange soleil est un accent de jeu : boutons d'activité, sélection, pagne. Il ne devient jamais un fond de page ni la couleur du texte courant.

## Typography

**Display Font:** Baloo 2 (avec Trebuchet MS, system-ui)
**Body Font:** Atkinson Hyperlegible (avec system-ui, Segoe UI)

**Character:** Baloo 2 apporte des titres ronds, gras et amicaux, à la voix d'une cour d'école ; Atkinson Hyperlegible, conçue pour les lecteurs fragiles, garde chaque lettre distincte pour les CE1. Les deux polices sont hébergées localement (`fonts/`), jamais chargées depuis Internet.

### Hierarchy
- **Display** (800, 1.9rem, 1.15) : titre de page ; se réduit avec `clamp(1.38rem, 4.2vw, 1.95rem)` sur petit écran.
- **Headline** (700, 1.4rem, 1.15) : titres de section, titres d'ateliers.
- **Title** (700, 1.12rem, 1.15) : titres de cartes (avec un emoji en tête).
- **Body** (400, 17px, 1.5) : consignes, explications, leçons. 15,5 px sur les écrans les plus étroits.
- **Label** (700, 0.88rem) : petites mentions, puces, statistiques de carte ; les onglets du bas descendent à 0.78rem.

### Named Rules
**The Round Voice Rule.** Baloo 2 pour tout ce qui s'annonce (titres, onglets, boutons d'appel, chiffres du héros) ; Atkinson pour tout ce qui se lit. On ne compose jamais un paragraphe en Baloo 2.

**The Tabular Numbers Rule.** Les nombres à comparer (calculs, scores, champs de réponse) utilisent `font-variant-numeric: tabular-nums`.

## Layout

Une seule colonne centrée (`.wrap`) de 760 px maximum, élargie à 780 px sur tablette (768 à 1 023 px) et à 960 px sur ordinateur (1 024 px et plus) pour accueillir les grilles à 2 ou 4 colonnes, avec 18 px d'espace entre les cartes et 16 px de marge latérale, qui respecte les zones sûres du téléphone. Sur téléphone, la navigation principale est une barre fixe en bas à 5 onglets ; à partir de 820 px elle remonte en haut sous forme de boutons. Les sous-onglets (Ma journée, Révisions, S'entraîner, CEPE, Jeux, Aventure) défilent horizontalement sur téléphone et se répartissent en colonnes égales à partir de 700 px. Les grilles internes passent de 1 à 2 colonnes à 640 px. Les ateliers et jeux s'ouvrent en plein écran par-dessus la page, avec un contenu limité à 740 px.

La cible d'écran de référence est 360 px de large : aucun débordement horizontal n'est accepté (`overflow-x: clip` sur le corps de page).

## Elevation & Depth

Le système est presque plat, avec une profondeur douce et « physique ». Les cartes reposent à peine sur la page ; les boutons ont une marche d'ombre dure dessous, comme une touche qu'on enfonce. Le héros est la seule surface vraiment soulevée. Dans les mondes décoratifs, la profondeur passe par du verre dépoli (fond translucide et `backdrop-filter: blur`).

### Shadow Vocabulary
- **Repos de carte** (`box-shadow: 0 2px 10px rgba(19,37,27,.04)`) : toutes les cartes.
- **Ombre douce** (`--shadow: 0 1px 2px rgba(19,37,27,.06), 0 6px 20px rgba(19,37,27,.06)`) : panneaux flottants.
- **Marche de bouton** (`box-shadow: 0 3px 0 rgba(0,0,0,.18)`) : boutons pleins ; `0 4px 0 #A85704` pour l'orange sur le héros, `0 4px 0 #085233` pour le vert des ateliers.
- **Héros soulevé** (`box-shadow: 0 12px 30px rgba(10,95,59,.24)`) : la carte d'accueil seulement.

### Named Rules
**The Press Rule.** Un bouton plein a une marche d'ombre ; à l'appui il descend de 2 px et la marche s'écrase (`translateY(2px)`, ombre à 1 px). C'est la sensation « tactile et rebondissante » de l'app.

## Shapes

Tout est arrondi, rien n'est pointu : 11 px pour les petits boutons, 14 px pour les boutons, champs et tuiles, 16 px pour les cartes, 18 px pour la barre de sous-onglets et les tuiles de profil, 24 px pour le héros, et des pilules complètes (999 px) pour les puces et étiquettes. Les bordures sont fines (1 px) sur les cartes et épaisses (2 px) sur ce que l'enfant touche ou remplit. La signature géométrique est la bande pagne : 8 px de haut, rayures orange et vert croisées à 135° et 45°.

## Components

### Buttons
Tactiles et rebondissants : de vraies touches, faciles à viser.
- **Shape:** arrondi généreux (14 px), hauteur minimale 48 px.
- **Primary:** fond vert forêt, texte blanc, 700, padding 13 px 20 px, marche d'ombre de 3 px.
- **Orange:** fond orange soleil, texte brun très foncé ; pour lancer une activité ou un jeu.
- **Ghost:** fond blanc, bordure trait 1 px, texte encre, petite marche de 2 px ; pour les actions secondaires (« Explorer », « Annuler »).
- **Small:** 38 px de haut, padding 8 px 14 px, rayon 11 px, texte 0.92rem.
- **Hover / Focus:** légère hausse de luminosité (`brightness(1.06)`) ; focus clavier par anneau bleu lagune de 3 px décalé de 2 px.
- **Active:** descente de 2 px (The Press Rule).

### Chips
- **Style:** pilules blanches, bordure trait 1 px, texte gras 0.92rem, souvent avec un emoji.
- **State:** dans les ateliers, la puce sélectionnée passe en orange soleil doux avec bordure orange ; la juste en réussite doux, la fausse en erreur doux.

### Cards / Containers
- **Corner Style:** 16 px (24 px pour le héros).
- **Background:** surface blanche ; la carte douce prend la surface mousse sans bordure ni ombre.
- **Shadow Strategy:** repos de carte (voir Elevation & Depth).
- **Border:** 1 px trait.
- **Internal Padding:** 18 px, éléments espacés de 12 px.
- **Modèle de carte d'activité :** titre avec emoji à gauche, une ligne de description ou de statistiques (« 3 séances · meilleur : 88 % ») en petit texte doux, bouton orange « S'entraîner » à droite qui passe à la ligne sur petit écran.

### Inputs / Fields
- **Style:** grand texte (1.25rem), padding 12 px 14 px, bordure trait 2 px, rayon 14 px, chiffres tabulaires.
- **Focus:** anneau bleu lagune.
- **Juste / Faux:** bordure et fond passent en paire réussite ou erreur.

### Navigation
- **Barre du bas (téléphone) :** 5 onglets avec icône de 24 px et libellé de 0.78rem en encre douce ; l'onglet courant passe en vert forêt sur surface mousse. Au-delà de 820 px, elle devient une rangée de boutons en haut.
- **Sous-onglets :** barre blanche à bordure de 2 px et rayon 18 px ; l'onglet actif est un bouton vert forêt (dégradé jusqu'à #0B935C) avec marche d'ombre et une pastille jaune étoile pour les compteurs.

### Héros d'accueil
La carte signature : dégradé vert forêt profond avec deux halos (jaune étoile en haut à droite, orange en bas à gauche), texte blanc, bordure translucide, rayon 24 px, la mascotte Zézé animée et un grand bouton d'appel orange en Baloo 2.

### Atelier plein écran
Chaque activité s'ouvre par-dessus la page : en-tête avec titre et bouton fermer, phrase d'introduction, compteur « Question 3 sur 8 », encadré de situation en bleu lagune doux, choix en puces, et retour immédiat (juste / astuce / méthode) dans les paires de couleurs. Le bouton d'avance est vert, avec une marche de 4 px. Le bilan final dit « 6 sur 8 du premier coup ! » et propose « Recommencer » et « Terminer ».

## Do's and Don'ts

### Do:
- **Do** passer toutes les couleurs par les variables CSS pour que le thème sombre et les mondes fonctionnent (The Variables Only Rule).
- **Do** garder des cibles tactiles d'au moins 48 px pour les boutons principaux, et vérifier chaque écran à 360 px de large sans débordement.
- **Do** donner à chaque bouton plein sa marche d'ombre et sa descente à l'appui (The Press Rule).
- **Do** utiliser Baloo 2 pour annoncer et Atkinson Hyperlegible pour lire (The Round Voice Rule).
- **Do** afficher chaque retour (juste, erreur, astuce) dans sa paire couleur pleine + version douce.
- **Do** puiser les images, exemples et décors dans la Côte d'Ivoire (savane, lagune, marché, drapeau, Zézé).
- **Do** respecter `prefers-reduced-motion` : la mascotte et les halos s'arrêtent.

### Don't:
- **Don't** emprunter le look d'appli étrangère générique : pas de violet par défaut, pas de dégradés néon, pas de personnages importés à la place de Zézé.
- **Don't** tomber dans le scolaire triste : pas de pages grises, de tableaux denses ni de fiches sans couleur ni jeu.
- **Don't** imiter un casino ou un jeu agressif : pas de clignotement, pas de roue de la fortune, pas de compteur qui pousse à rester.
- **Don't** mettre du texte blanc sur l'orange soleil ; le texte sur orange est brun très foncé (#1E1306).
- **Don't** charger de police, d'image ou de bibliothèque depuis Internet : tout doit marcher hors-ligne.
- **Don't** écrire de longs paragraphes : des phrases courtes, avec la lecture à voix haute quand le texte s'allonge.
