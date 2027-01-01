# 🐘 Cap Sixième — Révision CE1 à CM2 & Préparation CEPE (Côte d’Ivoire)

**Application en ligne :** [https://www.capsixieme.app/](https://www.capsixieme.app/) · **Présentation & FAQ :** [https://www.capsixieme.app/a-propos.html](https://www.capsixieme.app/a-propos.html)

**Cap Sixième** est une application web progressive (**PWA**) gratuite, sans publicité et utilisable **100 % hors-ligne**, conçue pour permettre aux élèves du primaire en Côte d’Ivoire (**CE1, CE2, CM1, CM2** et **passerelle 6e**) de réviser seuls à la maison avec la mascotte **Zézé l’éléphanteau**, selon la progression officielle MENA / PNAPAS.

---

## ✨ Points forts

- **100 % hors-ligne & gratuit** : aucune publicité, aucun achat intégré, compte facultatif (parent seulement, pour la sauvegarde en ligne).
- **Toutes les matières du primaire** : Mathématiques, Français (orthographe, grammaire, conjugaison, vocabulaire, dictées audio, lecture, rédaction guidée), Sciences et Technologie, Histoire-Géographie et EDHC.
- **Préparation au CEPE (CM2)** : 20 sujets de Maths, 20 sujets de Français, examens blancs chronométrés, mini-CEPE par matière notés sur 20 et plan de révision sur 7 jours.
- **Ciné Zézé** : 18 épisodes animés mettant en scène Merveille et Zézé avec quiz intégré.
- **Ateliers & jeux éducatifs** : calcul mental en FCFA, ardoise de brouillon tactile, croquis scientifiques interactifs, Le gbaka, Marché d’Adjamé, Lecture Karaoké, Flashcards 3D et défis entre amis même hors-ligne.
- **Espace Parent (code PIN)** : suivi sur 14 jours, profils multi-enfants sur un même appareil, bilan PDF imprimable, garde-fous temps d’écran et **sauvegarde cloud familiale facultative** via Supabase.
- **Espace Enseignant** : devoirs partageables par lien, fiches imprimables et Mode classe projeté par équipes.

> *Cap Sixième est un outil indépendant d’entraînement scolaire et n’est ni édité ni agréé officiellement par le ministère de l’Éducation nationale.*

---

## 🛠️ Développement, build & déploiement

```powershell
# Vérifier le code, générer dist/ et valider la syntaxe JS/SW + manifest + médias
npm run build

# Lancer les 28 vérifications automatisées anti-régression
npm test

# Notifier Bing / ChatGPT Search / IndexNow après mise en ligne
npm run seo:ping
```

## 📚 Documentation du projet

- [Déploiement Supabase & Vercel](./DEPLOY_SUPABASE_VERCEL.md)
- [Référencement Google, Bing & IA (GEO)](./SEO_IA_GUIDE.md)
- [Publication Google Play Store (TWA)](./PLAY_STORE_GUIDE.md)
- [Politique de confidentialité](https://www.capsixieme.app/privacy.html) · [Guide IA (`llms.txt`)](https://www.capsixieme.app/llms.txt)
