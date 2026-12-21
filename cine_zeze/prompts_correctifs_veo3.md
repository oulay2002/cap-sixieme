# Prompts Correctifs Courts — Veo 3 (Ciné Zézé)

Ces prompts ciblent **uniquement les scènes qui avaient un mot avalé ou une fin coupée** dans les épisodes `ep01` à `ep04`.
Les dialogues sont volontairement **raccourcis (12–18 mots max)** et les chiffres/lettres écrits **en toutes lettres** pour que Veo 3 garde une **synchro labiale parfaite**, la **vraie voix originale de Merveille et Zézé**, et **aucune coupure**.

> **Mode d'emploi après génération dans Veo 3** :
> 1. Remplace le clip correspondant dans `cine_zeze/clips/<epId>_<scId>.mp4`.
> 2. Lance `node scripts/build_cine_mp4.js <epId> --keep-clip-audio` pour réassembler l'épisode avec 100 % de synchro labiale.

> **Mise à jour du 21 décembre 2026 — vidéos ep01 à ep04 remontées**
> - Un clip Veo 3 dure 8 s au plus : les longues explications y étaient coupées (la pluie dans ep02 s3, la poubelle dans ep04 s3, fin brusque de ep04 s6).
> - ep02 s3, ep04 s3 et ep04 s6 utilisent maintenant la voix ElevenLabs complète (`audio/cine/…mp3`, voix clonées) sous les images du clip. Les autres scènes gardent la voix Veo 3.
> - Chaque épisode se termine par une carte « À retenir » de 10 s (`cine_zeze/cartes_retenir/<epId>.jpg`).
> - **Pour remonter ces épisodes sans perdre ces corrections** :
>   `node scripts/build_cine_mp4.js ep02_eveil --keep-clip-audio --voix-hd=s3`
>   `node scripts/build_cine_mp4.js ep04_edhc --keep-clip-audio --voix-hd=s3,s6`
>   `node scripts/build_cine_mp4.js ep01_maths --keep-clip-audio` et `… ep03_francais --keep-clip-audio`
>   (sans `--voix-hd`, la voix Veo coupée revient).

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

## Priorité 2 — Épisode 4 (`ep04_edhc` · Propreté & sécurité) — *Facultatif depuis le 21/12 (voix ElevenLabs complète sur s3 et s6)*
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

---

## Épisode 9 (`ep09_eveil_digestion` · Le voyage des aliments : la digestion) — *Nouveau 🎬*

### `ep09_eveil_digestion_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep09_eveil_digestion_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Salut les amis ! À midi, j'ai mangé de l'attiéké et du poisson braisé. Quel voyage font les aliments dans notre corps ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard lunch table with attiéké, grilled fish and mango as the reference image. Young Ivorian girl Merveille in sky-blue uniform smiles warmly toward camera beside baby elephant Zézé wearing an orange-white-green scarf. Clear paced French speech, Merveille says: "Salut les amis ! À midi, j'ai mangé de l'attiéké et du poisson braisé. Quel voyage font les aliments dans notre corps ?"`

### `ep09_eveil_digestion_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep09_eveil_digestion_s2.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Ouh là là Merveille ! Quand j'avale une mangue, elle tombe dans mes jambes pour courir vite, ou dans mon ventre ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard lunch table as the reference image. Playful baby elephant Zézé holds a ripe mango with his trunk, looking comically puzzled and gesturing toward his belly while Merveille smiles warmly beside him. Clear French speech, Zézé says: "Ouh là là Merveille ! Quand j'avale une mangue, elle tombe dans mes jambes pour courir vite, ou dans mon ventre ?"`

### `ep09_eveil_digestion_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep09_eveil_digestion_s3.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « D'abord la bouche et les dents, puis l'œsophage, l'estomac qui brasse, l'intestin grêle qui nourrit le sang, et le gros intestin ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom with the clean colorful digestive tract chart on the easel (no text) as the reference image. Merveille points cheerfully at the illustration while baby elephant Zézé looks amazed beside her. Clear paced French speech, Merveille says: "D'abord la bouche et les dents, puis l'œsophage, l'estomac qui brasse, l'intestin grêle qui nourrit le sang, et le gros intestin !"`

### `ep09_eveil_digestion_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep09_eveil_digestion_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! Juste après la bouche et l'œsophage, dans quel organe arrivent les aliments pour être brassés ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Merveille cups one hand behind her ear with a warm encouraging smile toward camera beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! Juste après la bouche et l'œsophage, dans quel organe arrivent les aliments pour être brassés ?"`

### `ep09_eveil_digestion_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep09_eveil_digestion_s5.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième question ! Dans quel organe les nutriments passent-ils dans le sang pour nourrir tout le corps ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Playful baby elephant Zézé stands proudly on all four feet asking the camera enthusiastically beside smiling Merveille. Clear French speech, Zézé says: "Deuxième question ! Dans quel organe les nutriments passent-ils dans le sang pour nourrir tout le corps ?"`

### `ep09_eveil_digestion_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep09_eveil_digestion_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Bravo ! Retiens bien ces trois règles sur la digestion, mâche lentement et lave-toi les mains avant de manger. À bientôt ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard near the clean handwashing station and fresh fruits as the reference image. Merveille and baby elephant Zézé wave goodbye cheerfully together toward camera. Clear paced French speech, Merveille says: "Bravo ! Retiens bien ces trois règles sur la digestion, mâche lentement et lave-toi les mains avant de manger. À bientôt !"`

---

## Épisode 10 (`ep10_eveil_respiration` · Le souffle de la vie : la respiration) — *Nouveau 🎬*

### `ep10_eveil_respiration_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Salut les amis ! Après la course, on respire très vite ! Quel chemin suit l'air dans nos poumons ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard sports field with fresh morning breeze as the reference image. Young Ivorian girl Merveille in sky-blue uniform takes a joyful deep breath and smiles warmly toward camera beside baby elephant Zézé wearing an orange-white-green scarf. Clear paced French speech, Merveille says: "Salut les amis ! Après la course, on respire très vite ! Quel chemin suit l'air dans nos poumons ?"`

### `ep10_eveil_respiration_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep10_eveil_respiration_s2.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Ouf ! Ma poitrine se gonfle comme un ballon quand j'inspire ! L'air descend dans mon estomac ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Playful baby elephant Zézé puffs out his cheeks and chest comically like a balloon while Merveille smiles warmly beside him. Clear French speech, Zézé says: "Ouf ! Ma poitrine se gonfle comme un ballon quand j'inspire ! L'air descend dans mon estomac ?"`

### `ep10_eveil_respiration_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s3.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « L'air entre par le nez, passe par la trachée, les bronches, puis les poumons où le sang prend le dioxygène ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom with the clean colorful respiratory tract chart on the easel (no text) as the reference image. Merveille points cheerfully at the lungs illustration while baby elephant Zézé looks amazed beside her. Clear paced French speech, Merveille says: "L'air entre par le nez, passe par la trachée, les bronches, puis les poumons où le sang prend le dioxygène !"`

### `ep10_eveil_respiration_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! Quel gaz précieux le sang prend-il dans les alvéoles des poumons pour nourrir le corps ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Merveille cups one hand behind her ear with a warm encouraging smile toward camera beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! Quel gaz précieux le sang prend-il dans les alvéoles des poumons pour nourrir le corps ?"`

### `ep10_eveil_respiration_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep10_eveil_respiration_s5.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième question ! Quel est le bon trajet de l'air quand on inspire par le nez ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Playful baby elephant Zézé stands proudly on all four feet raising his trunk cheerfully toward camera beside smiling Merveille. Clear French speech, Zézé says: "Deuxième question ! Quel est le bon trajet de l'air quand on inspire par le nez ?"`

### `ep10_eveil_respiration_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Bravo ! Respire par le nez, évite la fumée et fais du sport pour protéger tes poumons. À bientôt ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard with fresh green trees and soccer ball as the reference image. Merveille and baby elephant Zézé wave goodbye cheerfully together toward camera. Clear paced French speech, Merveille says: "Bravo ! Respire par le nez, évite la fumée et fais du sport pour protéger tes poumons. À bientôt !"`

---

## Épisode 11 (`ep11_eveil_circulation` · Le cœur et le grand voyage du sang) — *Nouveau 🎬*

### `ep11_eveil_circulation_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Salut les amis ! Pose ta main sur ta poitrine : tu sens ton cœur battre boum-boum ? Découvrons le voyage du sang ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Young Ivorian girl Merveille places one hand gently over her heart and smiles warmly toward camera beside baby elephant Zézé. Clear paced French speech, Merveille says: "Salut les amis ! Pose ta main sur ta poitrine : tu sens ton cœur battre boum-boum ? Découvrons le voyage du sang !"`

### `ep11_eveil_circulation_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep10_eveil_respiration_s2.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Boum-boum ! On dirait un petit djembé caché dans ma poitrine ! À quoi sert tout ce sang rouge sous ma peau ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Playful baby elephant Zézé looks comically amazed while listening to his heartbeat beside smiling Merveille. Clear French speech, Zézé says: "Boum-boum ! On dirait un petit djembé caché dans ma poitrine ! À quoi sert tout ce sang rouge sous ma peau ?"`

### `ep11_eveil_circulation_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep03_francais_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Le cœur pompe le sang par les artères et les veines ! Globules rouges pour l'oxygène, blancs contre les microbes, et plaquettes ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Merveille explains cheerfully beside baby elephant Zézé with clear warm hand gestures. Clear paced French speech, Merveille says: "Le cœur pompe le sang par les artères et les veines ! Globules rouges pour l'oxygène, blancs contre les microbes, et plaquettes !"`

### `ep11_eveil_circulation_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! Dans notre sang, quelles cellules servent à transporter le dioxygène vers tous les organes ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille cups one hand behind her ear with a warm encouraging smile toward camera beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! Dans notre sang, quelles cellules servent à transporter le dioxygène vers tous les organes ?"`

### `ep11_eveil_circulation_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep09_eveil_digestion_s5.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième question ! Comment appelle-t-on les vaisseaux sanguins qui ramènent le sang des organes vers le cœur ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Playful baby elephant Zézé stands proudly on all four feet asking the camera enthusiastically beside smiling Merveille. Clear French speech, Zézé says: "Deuxième question ! Comment appelle-t-on les vaisseaux sanguins qui ramènent le sang des organes vers le cœur ?"`

### `ep11_eveil_circulation_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Génial ! Retiens bien ces trois secrets sur le cœur et le sang, et fais du sport pour être en forme. À bientôt ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard with fresh green trees and soccer ball as the reference image. Merveille and baby elephant Zézé wave goodbye cheerfully together toward camera. Clear paced French speech, Merveille says: "Génial ! Retiens bien ces trois secrets sur le cœur et le sang, et fais du sport pour être en forme. À bientôt !"`

---

## Épisode 12 (`ep12_fr_accords` · Les accords magiques : sujet, verbe et participe passé) — *Nouveau 🎬*

### `ep12_fr_accords_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep03_francais_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Coucou les amis ! En dictée, une erreur d'accord coûte vite des points ! Découvrons le secret des accords ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Young Ivorian girl Merveille in sky-blue uniform smiles warmly toward camera beside baby elephant Zézé. Clear paced French speech, Merveille says: "Coucou les amis ! En dictée, une erreur d'accord coûte vite des points ! Découvrons le secret des accords !"`

### `ep12_fr_accords_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep03_francais.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Aïe Merveille ! J'ai écrit : Les filles sont parti, et Les élèves joue ! Comment ne plus oublier le E et le S ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Playful baby elephant Zézé looks comically puzzled at his slate on the wooden desk while Merveille smiles kindly beside him. Clear French speech, Zézé says: "Aïe Merveille ! J'ai écrit : Les filles sont parti, et Les élèves joue ! Comment ne plus oublier le E et le S ?"`

### `ep12_fr_accords_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep09_eveil_digestion_s5.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Le verbe suit le sujet : jouent ! Avec être, on accorde : sont parties ! Avec avoir, jamais avec le sujet ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Merveille explains cheerfully in front of the blank green chalkboard while baby elephant Zézé smiles happily beside her. Clear paced French speech, Merveille says: "Le verbe suit le sujet : jouent ! Avec être, on accorde : sont parties ! Avec avoir, jamais avec le sujet !"`

### `ep12_fr_accords_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! Dans la phrase : Les filles sont allées au stade. Pourquoi écrit-on allées avec E, S à la fin ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille cups one hand behind her ear with a warm encouraging smile toward camera beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! Dans la phrase : Les filles sont allées au stade. Pourquoi écrit-on allées avec E, S à la fin ?"`

### `ep12_fr_accords_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep10_eveil_respiration_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième défi ! Complète cette phrase : Les danseurs préparent la fête. Quelle terminaison met-on au verbe ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Playful baby elephant Zézé stands proudly asking the camera enthusiastically beside smiling Merveille. Clear French speech, Zézé says: "Deuxième défi ! Complète cette phrase : Les danseurs préparent la fête. Quelle terminaison met-on au verbe ?"`

### `ep12_fr_accords_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Bravo ! Avec ces trois réflexes d'accord, tes dictées seront impeccables ! Entraîne-toi sur Cap Sixième. À bientôt ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Merveille and baby elephant Zézé wave goodbye cheerfully together toward camera. Clear paced French speech, Merveille says: "Bravo ! Avec ces trois réflexes d'accord, tes dictées seront impeccables ! Entraîne-toi sur Cap Sixième. À bientôt !"`

---

## Épisode 13 (`ep13_maths_perim_aires` · Périmètres et aires au jardin) — *Nouveau 🎬*

### `ep13_maths_perim_aires_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep04_edhc.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Bonjour les amis ! Notre classe veut clôturer son jardin potager et semer du gombo dedans. Découvrons périmètres et aires ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Merveille smiles warmly toward camera beside baby elephant Zézé. Clear paced French speech, Merveille says: "Bonjour les amis ! Notre classe veut clôturer son jardin potager et semer du gombo dedans. Découvrons périmètres et aires !"`

### `ep13_maths_perim_aires_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep10_eveil_respiration_s2.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Merveille, je mélange toujours périmètre et aire ! Pour 6 mètres sur 4 mètres, la clôture fait 24 ou 20 mètres ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Baby elephant Zézé looks comically puzzled beside smiling Merveille. Clear French speech, Zézé says: "Merveille, je mélange toujours périmètre et aire ! Pour 6 mètres sur 4 mètres, la clôture fait 24 ou 20 mètres ?"`

### `ep13_maths_perim_aires_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep09_eveil_digestion_s5.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Périmètre, c'est le tour : six plus quatre, fois deux, vingt mètres ! L'aire, c'est dedans : six fois quatre, vingt-quatre mètres carrés ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Merveille explains cheerfully beside smiling baby elephant Zézé. Clear paced French speech, Merveille says: "Périmètre, c'est le tour : six plus quatre, fois deux, vingt mètres ! L'aire, c'est dedans : six fois quatre, vingt-quatre mètres carrés !"`

### `ep13_maths_perim_aires_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! Un carré a un côté de 5 mètres. Quel est son périmètre, c'est-à-dire la longueur de son tour ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille cups one hand behind her ear beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! Un carré a un côté de 5 mètres. Quel est son périmètre, c'est-à-dire la longueur de son tour ?"`

### `ep13_maths_perim_aires_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep10_eveil_respiration_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième défi ! Un jardin rectangulaire mesure 8 mètres de long sur 3 mètres de large. Quelle est son aire ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Baby elephant Zézé asks enthusiastically beside smiling Merveille. Clear French speech, Zézé says: "Deuxième défi ! Un jardin rectangulaire mesure 8 mètres de long sur 3 mètres de large. Quelle est son aire ?"`

### `ep13_maths_perim_aires_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Félicitations ! Tu sais distinguer le tour et la surface ! Retiens ces trois formules et entraîne-toi sur Cap Sixième ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Merveille and Zézé wave goodbye cheerfully toward camera. Clear paced French speech, Merveille says: "Félicitations ! Tu sais distinguer le tour et la surface ! Retiens ces trois formules et entraîne-toi sur Cap Sixième !"`

---

## Épisode 14 (`ep14_maths_conversions` · Le tableau magique des conversions) — *Nouveau 🎬*

### `ep14_maths_conversions_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Salut les amis ! Au marché comme au CEPE, on convertit mètres, kilogrammes et litres ! Découvrons le tableau magique ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian market as the reference image. Merveille smiles warmly toward camera beside baby elephant Zézé. Clear paced French speech, Merveille says: "Salut les amis ! Au marché comme au CEPE, on convertit mètres, kilogrammes et litres ! Découvrons le tableau magique !"`

### `ep14_maths_conversions_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep01_maths.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Au secours Merveille ! Je dois partager cinq kilogrammes de riz en sachets de deux cent cinquante grammes ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian market table as the reference image. Playful baby elephant Zézé looks comically puzzled beside Merveille. Clear French speech, Zézé says: "Au secours Merveille ! Je dois partager cinq kilogrammes de riz en sachets de deux cent cinquante grammes !"`

### `ep14_maths_conversions_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s3.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « On met d'abord la même unité ! Un kilo égale mille grammes, un litre mille millilitres, et deux chiffres par colonne pour les aires ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian market table as the reference image. Merveille explains cheerfully to baby elephant Zézé. Clear paced French speech, Merveille says: "On met d'abord la même unité ! Un kilo égale mille grammes, un litre mille millilitres, et deux chiffres par colonne pour les aires !"`

### `ep14_maths_conversions_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! Tantie pèse trois kilogrammes d'attiéké. Combien cela fait-il en grammes ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille cups one hand behind her ear beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! Tantie pèse trois kilogrammes d'attiéké. Combien cela fait-il en grammes ?"`

### `ep14_maths_conversions_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep01_maths_s5.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième défi ! Une bouteille contient deux litres et demi de bissap. Combien cela fait-il en centilitres ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Baby elephant Zézé smiles proudly beside Merveille. Clear French speech, Zézé says: "Deuxième défi ! Une bouteille contient deux litres et demi de bissap. Combien cela fait-il en centilitres ?"`

### `ep14_maths_conversions_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Bravo champion ! Avec le tableau de conversion, aucun problème ne peut te piéger. Entraîne-toi sur Cap Sixième ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille and Zézé wave goodbye cheerfully together. Clear paced French speech, Merveille says: "Bravo champion ! Avec le tableau de conversion, aucun problème ne peut te piéger. Entraîne-toi sur Cap Sixième !"`

---

## Épisode 15 (`ep15_fr_conjugaison` · Les 4 temps champions de la conjugaison) — *Nouveau 🎬*

### `ep15_fr_conjugaison_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep03_francais_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Coucou les amis ! Maîtrisons les quatre temps champions : présent, imparfait, futur simple et passé composé ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Merveille smiles warmly toward camera beside baby elephant Zézé. Clear paced French speech, Merveille says: "Coucou les amis ! Maîtrisons les quatre temps champions : présent, imparfait, futur simple et passé composé !"`

### `ep15_fr_conjugaison_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep03_francais.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À l'imparfait, je bloque sur la fin, et au futur j'écris nous jourons au lieu de nous jouerons ! Une astuce ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Playful baby elephant Zézé looks comically puzzled at his slate while Merveille smiles kindly beside him. Clear French speech, Zézé says: "À l'imparfait, je bloque sur la fin, et au futur j'écris nous jourons au lieu de nous jouerons ! Une astuce ?"`

### `ep15_fr_conjugaison_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep09_eveil_digestion_s5.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Imparfait : A-I-S, A-I-T, I-O-N-S, A-I-E-N-T ! Futur : toujours la lettre R, comme nous jouerons ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Merveille explains cheerfully beside smiling baby elephant Zézé. Clear paced French speech, Merveille says: "Imparfait : A-I-S, A-I-T, I-O-N-S, A-I-E-N-T ! Futur : toujours la lettre R, comme nous jouerons !"`

### `ep15_fr_conjugaison_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! Conjugue jouer à l'imparfait dans la phrase : Autrefois, nous jouions au village ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille cups one hand behind her ear beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! Conjugue jouer à l'imparfait dans la phrase : Autrefois, nous jouions au village !"`

### `ep15_fr_conjugaison_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep10_eveil_respiration_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième défi ! Conjugue le verbe finir au présent avec nous : Nous finissons nos exercices ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Baby elephant Zézé asks enthusiastically beside smiling Merveille. Clear French speech, Zézé says: "Deuxième défi ! Conjugue le verbe finir au présent avec nous : Nous finissons nos exercices !"`

### `ep15_fr_conjugaison_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Félicitations ! Tu maîtrises les quatre temps champions. Entraîne-toi dans l'atelier conjugaison de Cap Sixième ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Merveille and Zézé wave goodbye cheerfully together. Clear paced French speech, Merveille says: "Félicitations ! Tu maîtrises les quatre temps champions. Entraîne-toi dans l'atelier conjugaison de Cap Sixième !"`

---

## Épisode 16 (`ep16_hist_independance` · De la colonie à l'indépendance) — *Nouveau 🎬*

### `ep16_hist_independance_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep02_eveil_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Salut les amis ! Le 7 août, on fête l'indépendance ! Comment notre pays est-il devenu une République libre ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Merveille smiles warmly toward camera beside baby elephant Zézé. Clear paced French speech, Merveille says: "Salut les amis ! Le 7 août, on fête l'indépendance ! Comment notre pays est-il devenu une République libre ?"`

### `ep16_hist_independance_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep03_francais.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Merveille, je mélange 1893, 1946, 1958 et 1960 ! Pourquoi Bassam, Bingerville puis Abidjan ont été capitales ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Baby elephant Zézé looks comically puzzled beside smiling Merveille. Clear French speech, Zézé says: "Merveille, je mélange 1893, 1946, 1958 et 1960 ! Pourquoi Bassam, Bingerville puis Abidjan ont été capitales ?"`

### `ep16_hist_independance_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep09_eveil_digestion_s5.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Colonie en 1893, fin du travail forcé en 1946, République en 1958, et indépendance le 7 août 1960 ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Merveille explains cheerfully beside smiling baby elephant Zézé. Clear paced French speech, Merveille says: "Colonie en 1893, fin du travail forcé en 1946, République en 1958, et indépendance le 7 août 1960 !"`

### `ep16_hist_independance_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! À quelle date historique la Côte d'Ivoire est-elle devenue un pays indépendant ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille cups one hand behind her ear beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! À quelle date historique la Côte d'Ivoire est-elle devenue un pays indépendant ?"`

### `ep16_hist_independance_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep10_eveil_respiration_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième question ! Quelle loi votée le 11 avril 1946 a supprimé le travail forcé dans les colonies ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Baby elephant Zézé asks enthusiastically beside smiling Merveille. Clear French speech, Zézé says: "Deuxième question ! Quelle loi votée le 11 avril 1946 a supprimé le travail forcé dans les colonies ?"`

### `ep16_hist_independance_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Bravo jeune historien ! Retiens ces trois repères clés et entraîne-toi sur la frise de Cap Sixième ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Merveille and Zézé wave goodbye cheerfully together. Clear paced French speech, Merveille says: "Bravo jeune historien ! Retiens ces trois repères clés et entraîne-toi sur la frise de Cap Sixième !"`

---

## Épisode 17 (`ep17_geo_economie_ci` · Les richesses économiques de la Côte d'Ivoire) — *Nouveau 🎬*

### `ep17_geo_economie_ci_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep02_eveil.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Bonjour les amis ! La Côte d'Ivoire est championne mondiale du cacao et du cajou ! Explorons notre économie ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian landscape as the reference image. Merveille smiles warmly toward camera beside baby elephant Zézé. Clear paced French speech, Merveille says: "Bonjour les amis ! La Côte d'Ivoire est championne mondiale du cacao et du cajou ! Explorons notre économie !"`

### `ep17_geo_economie_ci_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep01_maths.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Igname, manioc, cacao et coton, c'est pareil ? Et où partent les bateaux d'Abidjan et de San-Pédro ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian market as the reference image. Baby elephant Zézé looks comically curious beside Merveille. Clear French speech, Zézé says: "Igname, manioc, cacao et coton, c'est pareil ? Et où partent les bateaux d'Abidjan et de San-Pédro ?"`

### `ep17_geo_economie_ci_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep02_eveil_s2.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Vivrières pour manger : igname, manioc, riz ! Exportation : cacao et hévéa au sud, coton et cajou au nord ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille explains cheerfully beside baby elephant Zézé. Clear paced French speech, Merveille says: "Vivrières pour manger : igname, manioc, riz ! Exportation : cacao et hévéa au sud, coton et cajou au nord !"`

### `ep17_geo_economie_ci_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! Laquelle de ces plantes est une culture vivrière qui sert d'abord à nourrir la population ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille cups one hand behind her ear beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! Laquelle de ces plantes est une culture vivrière qui sert d'abord à nourrir la population ?"`

### `ep17_geo_economie_ci_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep04_edhc.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième question ! Quels sont les deux grands ports maritimes pour notre commerce extérieur ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian courtyard as the reference image. Baby elephant Zézé asks enthusiastically beside smiling Merveille. Clear French speech, Zézé says: "Deuxième question ! Quels sont les deux grands ports maritimes pour notre commerce extérieur ?"`

### `ep17_geo_economie_ci_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Félicitations ! Tu connais l'économie ivoirienne. Protégeons nos forêts par le reboisement. À très bientôt ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille and Zézé wave goodbye cheerfully together. Clear paced French speech, Merveille says: "Félicitations ! Tu connais l'économie ivoirienne. Protégeons nos forêts par le reboisement. À très bientôt !"`

---

## Épisode 18 (`ep18_edhc_impots_instit` · L'impôt et les institutions de Côte d'Ivoire) — *Nouveau 🎬*

### `ep18_edhc_impots_instit_s1.mp4` — Merveille
- **Image de référence** : `images_cine/ep04_edhc.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Bonjour les amis ! Qui paie nos écoles et nos routes, et qui vote les lois en Côte d'Ivoire ? Découvrons-le ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Merveille smiles warmly toward camera beside baby elephant Zézé. Clear paced French speech, Merveille says: "Bonjour les amis ! Qui paie nos écoles et nos routes, et qui vote les lois en Côte d'Ivoire ? Découvrons-le !"`

### `ep18_edhc_impots_instit_s2.mp4` — Zézé
- **Image de référence** : `images_cine/ep01_maths.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Merveille ! Au marché, j'ai vu Tantie payer une taxe ! Pourquoi payer l'impôt, et qui gère cet argent ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian market as the reference image. Baby elephant Zézé looks comically curious beside smiling Merveille. Clear French speech, Zézé says: "Merveille ! Au marché, j'ai vu Tantie payer une taxe ! Pourquoi payer l'impôt, et qui gère cet argent ?"`

### `ep18_edhc_impots_instit_s3.mp4` — Merveille
- **Image de référence** : `images_cine/ep09_eveil_digestion_s5.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « L'impôt paie écoles et hôpitaux ! Le Parlement vote les lois : Union, Discipline, Travail ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian classroom as the reference image. Merveille explains cheerfully beside smiling baby elephant Zézé. Clear paced French speech, Merveille says: "L'impôt paie écoles et hôpitaux ! Le Parlement vote les lois : Union, Discipline, Travail !"`

### `ep18_edhc_impots_instit_s4.mp4` — Merveille
- **Image de référence** : `images_cine/ep01_maths_s4.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « À toi de jouer ! À quoi sert principalement l'impôt payé par les citoyens et les entreprises en Côte d'Ivoire ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same scene as the reference image. Merveille cups one hand behind her ear beside curious baby elephant Zézé. Clear paced French speech, Merveille says: "À toi de jouer ! À quoi sert principalement l'impôt payé par les citoyens et les entreprises en Côte d'Ivoire ?"`

### `ep18_edhc_impots_instit_s5.mp4` — Zézé
- **Image de référence** : `images_cine/ep10_eveil_respiration_s1.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Deuxième question ! Quel est le rôle principal des députés élus pour cinq ans à l'Assemblée nationale ? »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Baby elephant Zézé asks enthusiastically beside smiling Merveille. Clear French speech, Zézé says: "Deuxième question ! Quel est le rôle principal des députés élus pour cinq ans à l'Assemblée nationale ?"`

### `ep18_edhc_impots_instit_s6.mp4` — Merveille
- **Image de référence** : `images_cine/ep10_eveil_respiration_s6.jpg`
- **Dialogue (calibré pour ~8s)** :
  > « Félicitations ! Te voilà citoyen modèle de Côte d'Ivoire ! Entraîne-toi en EDHC sur Cap Sixième. À bientôt ! »
- **Prompt Veo 3 (format 16:9 Paysage)** :
  `Pixar 3D cartoon style, exact same sunny Ivorian school courtyard as the reference image. Merveille and Zézé wave goodbye cheerfully together. Clear paced French speech, Merveille says: "Félicitations ! Te voilà citoyen modèle de Côte d'Ivoire ! Entraîne-toi en EDHC sur Cap Sixième. À bientôt !"`
