# Prompts Correctifs Courts — Veo 3 (Ciné Zézé)

Ces prompts ciblent **uniquement les scènes qui avaient un mot avalé ou une fin coupée** dans les épisodes `ep01` à `ep04`.
Les dialogues sont volontairement **raccourcis (12–18 mots max)** et les chiffres/lettres écrits **en toutes lettres** pour que Veo 3 garde une **synchro labiale parfaite**, la **vraie voix originale de Merveille et Zézé**, et **aucune coupure**.

> **Mode d'emploi après génération dans Veo 3** :
> 1. Remplace le clip correspondant dans `cine_zeze/clips/<epId>_<scId>.mp4`.
> 2. Lance `node scripts/build_cine_mp4.js <epId> --keep-clip-audio` pour réassembler l'épisode avec 100 % de synchro labiale.

---

## Priorité 1 — Épisode 2 (`ep02_eveil` · Le cycle de l'eau) — *Terminé ✅*
*(Toutes les scènes `s1` à `s6` sont assemblées dans `videos/cine/ep02_eveil.mp4` !)*

### `ep02_eveil_s1.mp4` — Merveille *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep02_eveil_s1.jpg`
- **Dialogue corrigé** :
  > « Salut les amis ! Ce matin il y avait de grandes flaques dans la cour. À midi, le soleil a brillé et toute l'eau a disparu ! Où est-elle passée ? »
- **Prompt Veo 3** :
  `Pixar 3D cartoon style, sunny Ivorian primary school courtyard after rain with puddles. Young Ivorian girl Merveille in blue uniform talking cheerfully to the camera beside baby elephant Zézé wearing an orange-white-green scarf. Clear slow French speech, Merveille says: "Salut les amis ! Ce matin il y avait de grandes flaques dans la cour. À midi, le soleil a brillé et toute l'eau a disparu ! Où est-elle passée ?"`

### `ep02_eveil_s2.mp4` — Zézé *(même sol dallé que l'intro — déjà fait ✅)*
- **Image de référence** : `images_cine/ep02_eveil_s1.jpg` *(très important : utilise bien `s1.jpg` pour garder exactement le même sol dallé qu'à l'intro !)*
- **Dialogue** :
  > « Hein ? Quelqu'un a bu toute la flaque de la cour ?! Ou bien la terre a une énorme paille cachée dessous ? Aide-moi Merveille ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian primary school paved stone courtyard as the reference image, now at noon with bright sun and light steam rising from the shrinking puddle on the paved floor. Playful baby elephant Zézé wearing an orange-white-green scarf looks comically surprised at the evaporating puddle while Merveille in blue uniform smiles beside him. Clear French speech, Zézé says: "Hein ? Quelqu'un a bu toute la flaque de la cour ?! Ou bien la terre a une énorme paille cachée dessous ? Aide-moi Merveille !"`

### `ep02_eveil_s3.mp4` — Merveille *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep02_eveil.jpg`
- **Dialogue corrigé** :
  > « Chauffée par le soleil, l'eau monte en vapeur : c'est l'évaporation. En haut, elle forme des nuages : c'est la condensation. Puis la pluie tombe : ce sont les précipitations ! »
- **Prompt Veo 3** :
  `Pixar 3D cartoon style, sunny tropical lagoon in Côte d'Ivoire with rising vapor trails forming white clouds and gentle rain droplets. Merveille explains clearly to baby elephant Zézé. Clear paced French speech, Merveille says: "Chauffée par le soleil, l'eau monte en vapeur : c'est l'évaporation. En haut, elle forme des nuages : c'est la condensation. Puis la pluie tombe : ce sont les précipitations !"`

---

## Priorité 2 — Épisode 4 (`ep04_edhc` · Propreté & sécurité) — *Seulement 2 clips à refaire*
*(Les scènes `s1`, `s2`, `s4`, `s6` sont déjà parfaites !)*

### `ep04_edhc_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep04_edhc.jpg`
- **Dialogue corrigé (calibré pour 8s)** :
  > « Déchets à la poubelle, regarde à gauche puis à droite pour traverser ! Urgences : cent quatre-vingt-cinq le SAMU, cent quatre-vingts les pompiers, cent soixante-dix la police ! »
- **Prompt Veo 3** :
  `3D animated cartoon style, exact same sunny Ivorian school courtyard with green trash bin as the reference image, no text or badges on screen. Merveille explains clearly beside smiling baby elephant Zézé. Clear paced French speech, Merveille says: "Déchets à la poubelle, regarde à gauche puis à droite pour traverser ! Urgences : cent quatre-vingt-cinq le SAMU, cent quatre-vingts les pompiers, cent soixante-dix la police !"`

### `ep04_edhc_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep04_edhc.jpg`
- **Dialogue corrigé** :
  > « Deuxième question ! En Côte d'Ivoire, quel numéro appelle-t-on en cas d'incendie pour prévenir les sapeurs-pompiers ? »
- **Prompt Veo 3** :
  `3D animated cartoon style, exact same sunny Ivorian school courtyard as the reference image. Playful baby elephant Zézé asks the camera enthusiastically beside Merveille. Clear French speech, Zézé says: "Deuxième question ! En Côte d'Ivoire, quel numéro appelle-t-on en cas d'incendie pour prévenir les sapeurs-pompiers ?"`

---

## Priorité 3 — Épisode 1 (`ep01_maths` · Les fractions au marché) — *Terminé ✅*

### `ep01_maths_s1.mp4` — Merveille *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep01_maths_s1.jpg`
- **Dialogue corrigé** :
  > « Bonjour les amis ! Moi c'est Merveille, et voici Zézé ! Au marché, on partage une grosse mangue sucrée en parts égales. Comment appelle-t-on chaque part ? »
- **Prompt Veo 3** :
  `Pixar 3D cartoon style, sunny Ivorian open-air market with colorful mango stalls. Young Ivorian girl Merveille in blue school uniform smiling warmly toward camera beside baby elephant Zézé wearing an orange-white-green scarf. Clear paced French speech, Merveille says: "Bonjour les amis ! Moi c'est Merveille, et voici Zézé ! Au marché, on partage une grosse mangue sucrée en parts égales. Comment appelle-t-on chaque part ?"`

### `ep01_maths_s2.mp4` — Zézé *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep01_maths.jpg`
- **Dialogue corrigé** :
  > « Tantie ! J'ai coupé ma mangue en quatre morceaux égaux et j'en ai mangé trois ! Est-ce quatre tiers ou trois quarts ? Ma trompe s'emmêle ! »
- **Prompt Veo 3** :
  `Pixar 3D cartoon style, sunny Ivorian market table with mango slices. Playful baby elephant Zézé looking comically puzzled beside Merveille. Clear French speech, Zézé says: "Tantie ! J'ai coupé ma mangue en quatre morceaux égaux et j'en ai mangé trois ! Est-ce quatre tiers ou trois quarts ? Ma trompe s'emmêle !"`

### `ep01_maths_s3.mp4` — Merveille *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep01_maths_s3.jpg`
- **Dialogue corrigé (court pour 8s)** :
  > « En bas, le dénominateur quatre, en haut, le numérateur trois : trois quarts ! Pour calculer, on divise par quatre, puis on multiplie par trois ! »
- **Prompt Veo 3** :
  `3D animated cartoon style, sunny Ivorian market wooden table with four mango slices and four coins. Young Ivorian girl Merveille in blue uniform explains cheerfully to baby elephant Zézé wearing an orange-white-green scarf. Clear paced French speech, Merveille says: "En bas, le dénominateur quatre, en haut, le numérateur trois : trois quarts ! Pour calculer, on divise par quatre, puis on multiplie par trois !"`

### `ep01_maths_s4.mp4` — Merveille *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep01_maths_s4.jpg`
- **Dialogue corrigé** :
  > « À toi de jouer ! Dans la fraction trois quarts, comment s'appelle le nombre quatre placé en bas ? »
- **Prompt Veo 3** :
  `Pixar 3D cartoon style, sunny Ivorian market, Merveille cupping her hand behind her ear beside Zézé waiting for the viewer's answer. Clear French speech, Merveille says: "À toi de jouer ! Dans la fraction trois quarts, comment s'appelle le nombre quatre placé en bas ?"`

### `ep01_maths_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s6.jpg`
- **Dialogue corrigé** :
  > « Bravo ! Retiens bien ces trois règles avant de continuer tes exercices sur Cap Sixième. À très bientôt avec Zézé ! »
- **Prompt Veo 3** :
  `Pixar 3D cartoon style, sunny Ivorian market at golden hour, Merveille and baby elephant Zézé waving goodbye cheerfully. Clear French speech, Merveille says: "Bravo ! Retiens bien ces trois règles avant de continuer tes exercices sur Cap Sixième. À très bientôt avec Zézé !"`

---

## Priorité 4 — Épisode 3 (`ep03_francais` · a / à et est / et) — *Terminé ✅*
*(Toutes les scènes `s1` à `s6` sont assemblées dans `videos/cine/ep03_francais.mp4` !)*

### `ep03_francais_s1.mp4` — Merveille *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep03_francais_s1.jpg`
- **Dialogue corrigé (court pour 8s)** :
  > « Coucou les amis ! En dictée, on confond souvent a et à, ou bien E, S, T et E, T. Prêts à découvrir notre secret ? »
- **Prompt Veo 3** :
  `3D animated cartoon style, exact same sunny Ivorian classroom as the reference image with the existing blank green chalkboard in the background and no text written on it. Merveille smiles and waves cheerfully beside baby elephant Zézé. Clear paced French speech, Merveille says: "Coucou les amis ! En dictée, on confond souvent a et à, ou bien E, S, T et E, T. Prêts à découvrir notre secret ?"`

### `ep03_francais_s2.mp4` — Zézé *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep03_francais.jpg`
- **Dialogue corrigé** :
  > « Regarde mon ardoise Merveille ! J'ai écrit : Zézé à faim, il est content d'aller à la cantine. Pourquoi le maître m'a dit de relire le premier mot ? »
- **Prompt Veo 3** :
  `3D animated cartoon style, sunny Ivorian classroom, baby elephant Zézé holding up his single small slate chalkboard with nothing else on the wooden desk, displaying clean printed sans-serif block letters with no cursive handwriting: "Zézé à faim, il est content d'aller à la cantine." Merveille leans kindly over to help. Clear French speech, Zézé says: "Regarde mon ardoise Merveille ! J'ai écrit : Zézé à faim, il est content d'aller à la cantine. Pourquoi le maître m'a dit de relire le premier mot ?"`

### `ep03_francais_s3.mp4` — Merveille *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep03_francais.jpg`
- **Dialogue corrigé (court pour 8s)** :
  > « Teste avec avait ! Zézé avait faim : pas d'accent. Aller avait la cantine, impossible : on met l'accent ! Et pour est, remplace par était ! »
- **Prompt Veo 3** :
  `3D animated cartoon style, exact same sunny Ivorian classroom as the reference image with the existing blank green chalkboard in the background and no text written on it. Merveille explains cheerfully while baby elephant Zézé listens happily at his desk with only his flat slate resting on the table. Clear paced French speech, Merveille says: "Teste avec avait ! Zézé avait faim : pas d'accent. Aller avait la cantine, impossible : on met l'accent ! Et pour le verbe être, remplace par était !"`

### `ep03_francais_s5.mp4` — Zézé *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep03_francais.jpg`
- **Dialogue corrigé** :
  > « Et dans la phrase : Zézé est très fier de sa dictée. On écrit E, S, T ou bien E, T ? »
- **Prompt Veo 3** :
  `3D animated cartoon style, sunny Ivorian classroom, playful baby elephant Zézé raising his trunk with sparkling stars beside Merveille. Clear French speech, Zézé says: "Et dans la phrase : Zézé est très fier de sa dictée. On écrit E, S, T ou bien E, T ?"`

### `ep03_francais_s6.mp4` — Merveille *(déjà fait ✅)*
- **Image de référence** : `images_cine/ep03_francais_s1.jpg`
- **Dialogue corrigé** :
  > « Te voilà champion de dictée ! Retiens bien ces trois astuces et entraîne-toi sur Cap Sixième. À bientôt ! »
- **Prompt Veo 3** :
  `3D animated cartoon style, sunny Ivorian classroom doorway with warm sunlight, Merveille and baby elephant Zézé waving goodbye cheerfully. Clear French speech, Merveille says: "Te voilà champion de dictée ! Retiens bien ces trois astuces et entraîne-toi sur Cap Sixième. À bientôt !"`
