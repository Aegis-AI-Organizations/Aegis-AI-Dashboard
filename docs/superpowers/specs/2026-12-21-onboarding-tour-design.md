# Onboarding : trailer, visite guidée et checklist de démarrage

## Intention

Aujourd'hui, un nouvel utilisateur qui crée son espace Aegis AI (Register) atterrit
directement sur un Dashboard vide, sans aucune explication de ce qu'il peut y faire.
On veut l'accueillir avec un pitch produit très court, puis l'aider concrètement à
accomplir sa première action utile (déployer un agent, lancer un scan), et lui
laisser la possibilité de revoir cette aide plus tard.

## Portée

Trois morceaux, livrés ensemble :

1. **Trailer** : une vidéo courte (≤20s), la même pour tout le monde, jouée une
   fois juste après une inscription réussie (fin de `Register.tsx`), avant que
   l'utilisateur ne commence à utiliser le Dashboard.
2. **Visite guidée** : une série d'overlays/spotlights qui pointent les éléments
   clés de l'interface, enchaînée automatiquement après le trailer, et relançable
   à tout moment depuis le menu utilisateur.
3. **Checklist de démarrage** : une carte sur le Dashboard listant les actions clés
   restant à faire, qui se met à jour toute seule et disparaît une fois terminée.

## Hors périmètre (non-goals)

- Pas de génération vidéo dynamique/personnalisée par utilisateur : une seule vidéo
  statique, fabriquée une fois.
- Le trailer et le lancement automatique de la visite guidée ne concernent que la
  création d'une nouvelle entreprise (Register). Un collègue invité qui active son
  compte via SetupPassword ne les voit pas automatiquement — il garde accès à la
  checklist sur le Dashboard et peut relancer la visite depuis le menu s'il veut.
- Pas de tracking backend d'un statut "onboarding terminé" : tout est géré côté
  client, sans toucher à l'API ni au modèle `User`.
- La production du contenu vidéo (script, storyboard, rendu) n'est pas couverte par
  ce document : c'est un travail séparé (Hyperframes), seule l'intégration du
  lecteur dans l'app est spécifiée ici.

## Anti-goals

- Que la visite guidée ou le trailer bloquent l'utilisateur (pas de modale qu'on ne
  peut pas fermer) : un bouton "Passer"/fermer doit toujours être visible.
- Que la checklist reste affichée indéfiniment une fois toutes les étapes faites,
  ou qu'elle s'affiche à des rôles qui ne peuvent agir sur aucun de ses items.

## Contraintes

- React 19.1, Panda CSS (`styled-system/css`), composants partagés dans
  `src/components/ui/kit.tsx`.
- Aucune dépendance de tour guidé n'est installée actuellement.
- Pas de champ backend disponible pour mémoriser un état d'onboarding par
  utilisateur ; toute persistance reste côté client (ou aucune, voir plus bas).
- La navigation (sidebar) est filtrée par rôle (`navItemsFor`) : la visite guidée et
  la checklist doivent s'adapter à ce que le rôle courant peut réellement voir/faire.

## Approches envisagées (librairie de tour guidé)

- **`react-joyride`** — composant React dédié, compatible React 16.8→19. Pas de
  notion de checklist : il aurait fallu coder la carte à la main de toute façon.
- **`driver.js`** (retenu) — sans dépendance, agnostique du framework, inclut un
  moteur d'overlay/spotlight/popover *et* un module checklist préfabriqué.

**Choix : `driver.js` pour le moteur d'overlay uniquement.** La carte checklist du
Dashboard sera recodée à la main avec nos composants `Card`/`Button` existants
plutôt que d'utiliser le widget checklist fourni par la librairie, pour rester
fidèle au design system plutôt que de retaper son CSS. Les boutons de la checklist
appellent `driverObj.drive()` sur l'étape correspondante.

## Ce qui est décidé

### 1. Trailer

- Vidéo unique, courte (≤20s), stockée comme asset statique (ex.
  `public/onboarding-trailer.mp4`), lue dans une modale plein écran avec bouton
  "Passer" visible à tout moment et lecture automatique (son coupé par défaut,
  comme toute autoplay web).
- Déclenchement : uniquement à la fin de `Register.tsx`, pas à chaque connexion.
  Mécanisme : `navigate("/", { replace: true, state: { justRegistered: true } })` ;
  le Dashboard lit ce `location.state` une seule fois au montage, l'enchaîne avec la
  visite guidée, puis nettoie l'état d'historique (`navigate(".", { replace: true })`
  sans state) pour qu'un rafraîchissement de page ne la rejoue pas.
- Cas d'un utilisateur déjà connecté qui recréerait une entreprise via cette même
  page : aucun traitement spécial. En pratique, créer une entreprise supplémentaire
  pour un compte existant passe par `CreateCompanyModal` (flux admin, dans
  `Users.tsx`), pas par la page publique `/register` — ce cas est donc en dehors
  des parcours réels de l'app, pas la peine de le gérer.
- À la fermeture du trailer (lecture complète ou "Passer"), la visite guidée démarre
  automatiquement.

### 2. Visite guidée

- `driver.js`, steps ciblant (selon ce que le rôle voit) : le sélecteur
  d'espace de travail, la recherche rapide (⌘K), 2-3 entrées de la sidebar propres
  au rôle, la carte "Nouvelle analyse" (si `canScan`), la carte "Derniers pentests",
  le menu utilisateur.
- Chaque step a un titre + une phrase courte (contenu exact laissé au builder, à
  valider en relisant le rendu réel comme pour le reste du parcours d'auth).
- Fermable à tout moment (bouton fermer + touche Échap, géré nativement par
  `driver.js`).
- Relançable à tout moment via une nouvelle entrée **"Visite guidée"** dans le menu
  utilisateur (`UserMenu.tsx`), entre "Documentation" et le séparateur avant
  "Déconnexion". Une relance manuelle ne rejoue jamais le trailer, seulement la
  visite.

### 3. Checklist de démarrage

- Nouvelle `Card` sur `Dashboard.tsx`, positionnée sous la section "État des
  agents" (avant les deux cartes "Nouvelle analyse" / "Derniers pentests").
- Deux items par défaut (mon choix, à confirmer) :
  1. **Déployer un agent** — complété si `agentSummary.total_agents > 0`. Visible
     seulement pour les rôles qui voient déjà l'entrée "Agents" de la sidebar
     (`superadmin`, `admin`, `owner` — cf. `navigation.ts`), seul signal de
     permission équivalent qui existe aujourd'hui.
  2. **Lancer un premier scan** — complété si `scans.length > 0`. Visible pour les
     rôles `canScan` (déjà défini dans `Dashboard.tsx` : `admin`, `superadmin`,
     `owner`, `operateur`).
- Le bouton d'action de l'item "Déployer un agent" réutilise exactement le même
  lien que l'état vide actuel (`agentInstallDocsUrl`, déjà présent dans
  `Dashboard.tsx`) — pas de nouveau flux à créer.
- Pas de statut "complété" persisté nulle part : l'état de chaque item est
  recalculé à chaque rendu depuis les données réelles (`useAgentStatus`,
  `useScans`), donc pas de risque de désynchronisation ni de backend à toucher.
  Ces hooks reflètent déjà l'espace de travail actif (même source que les KPI
  "État des agents" affichés plus haut sur la page), donc la checklist suit
  naturellement un changement d'espace de travail sans code supplémentaire.
- La carte entière ne s'affiche pas si le rôle de l'utilisateur ne peut agir sur
  aucun des deux items, ni si tous les items visibles pour son rôle sont déjà
  complétés.

## Ce qui reste au builder

- Le texte exact de chaque étape de la visite guidée (titres/descriptions).
- Le script/storyboard et la fabrication du trailer vidéo (tâche séparée, via
  Hyperframes) — ce document couvre seulement l'intégration du lecteur. En
  attendant cet asset final, l'intégration peut avancer avec une vidéo
  placeholder, remplacée au moment de la livraison du vrai trailer.
- Le détail visuel exact de la modale trailer et de la carte checklist (à vérifier
  par captures d'écran comme pour le reste du parcours, pas de maquette préalable).
- Le choix de l'icône pour l'entrée "Visite guidée" du menu utilisateur.
