# Plan : trailer, visite guidée et checklist de démarrage

**Spec**: `docs/superpowers/specs/2026-12-21-onboarding-tour-design.md`

## Goal

Après une inscription réussie, montrer une vidéo courte (≤20s), puis une visite
guidée automatique de l'interface, et afficher sur le Dashboard une checklist
d'actions de démarrage qui se met à jour toute seule. La visite doit être
relançable à tout moment depuis le menu utilisateur.

## Architecture

- `Register.tsx` passe `state: { justRegistered: true }` au `navigate("/")`
  final au lieu d'un simple replace.
- `Dashboard.tsx` lit ce `location.state` une seule fois au montage : si présent,
  ouvre la modale trailer, nettoie l'état d'historique (`navigate(".", { replace:
true })` sans state), puis enchaîne automatiquement la visite guidée à la
  fermeture du trailer.
- Un nouveau module `src/lib/onboardingTour.ts` encapsule la configuration
  `driver.js` (les steps, les sélecteurs CSS ciblés, la fonction qui construit et
  lance le `driver()` selon le rôle courant). `Dashboard.tsx` et `UserMenu.tsx`
  l'importent tous les deux — c'est le seul point de couplage entre eux.
- La checklist est une nouvelle section dans `Dashboard.tsx`, calculée à chaque
  rendu à partir de `agentSummary` et `scans` déjà chargés par les hooks
  existants (`useAgentStatus`, `useScans`) — aucun nouveau hook de données.
- `UserMenu.tsx` reçoit une nouvelle entrée "Visite guidée" qui appelle
  `startOnboardingTour(role)` du module `onboardingTour.ts`, sans navigation.

## Tech Stack

- React 19.1, TypeScript, React Router 7, Panda CSS (`styled-system/css`,
  `styled-system/recipes`), Zustand (`useAuthStore`), Vitest + Testing Library.
- Nouvelle dépendance : `driver.js` (dernière version `1.x`, zéro dépendance,
  MIT) — ajoutée à `dependencies` dans `package.json`.

## Global Constraints

- Suivre le design system existant : composants de `src/components/ui/kit.tsx`
  (`Card`, `CardHeader`, `CardBody`, `Button`, `Dialog`, `EmptyState`, `Dot`,
  `text`), pas de nouveau style ad hoc en dehors de `css({...})` Panda.
- Pas de nouvel état persisté (ni `localStorage`, ni backend) pour mémoriser
  l'onboarding : tout est recalculé/dérivé à chaque rendu, comme déjà décidé
  dans la spec.
- Les rôles qui voient chaque item de la checklist et chaque step de la visite
  reprennent exactement les permissions déjà en place (`canScan`, et les rôles
  de l'entrée "Agents" dans `navigation.ts` : `superadmin`/`admin`/`owner`).
- Chaque tâche de code doit garder la suite de tests existante verte
  (`npm run test:run`) et ajouter ses propres tests (TDD : test d'abord, voir
  l'échec, puis le code qui le fait passer).
- Commit à chaque tâche terminée (voir message de commit suggéré par tâche).

## Review Focus

- Le trailer et la visite auto ne doivent se déclencher que juste après un
  `Register` réussi, jamais sur une navigation normale vers `/` ni après un
  refresh de page (vérifier le nettoyage du `location.state`).
- La checklist ne doit jamais s'afficher à un rôle qui ne peut agir sur aucun de
  ses items, ni rester affichée une fois tous les items visibles complétés.
- La visite guidée relancée depuis le menu ne doit jamais rejouer le trailer.
- Pas de régression sur les tests `DashboardPage.test.tsx`, `Register.test.tsx`
  (si existant), `Sidebar.test.tsx` liés à `UserMenu`.

---

## Tasks

### Task 1 — Ajouter la dépendance `driver.js`

**Files:**

- `src/.../package.json` (`Aegis-AI-Dashboard/package.json`)

**Step 1: Install**

- `cd Repository/Aegis-AI-Dashboard && npm install driver.js`
- Vérifier que `driver.js` apparaît dans `dependencies` (pas `devDependencies`)
  et que `package-lock.json` est mis à jour.

**Step 2: Verify**

- `npm run build` doit toujours passer (juste pour vérifier qu'aucun conflit de
  types n'apparaît avant de l'utiliser).

**Commit:** `chore(dashboard): add driver.js dependency`

---

### Task 2 — Module de configuration de la visite guidée

**Files:**

- Create: `src/lib/onboardingTour.ts`
- Create: `src/test/onboardingTour.test.ts`

**Step 1: Write the test first**

Dans `src/test/onboardingTour.test.ts` :

- Mock `driver.js` : `vi.mock("driver.js", () => ({ driver: vi.fn(() => ({ drive: vi.fn() })) }))`.
- Teste `buildTourSteps(role: UserRole)` (fonction exportée, pure, pas de DOM) :
  - pour un rôle `viewer`, le tableau de steps ne contient PAS le step ciblant le
    sélecteur d'agents/scan réservé aux rôles `canScan`/gestion agents (ex. pas
    de step avec `element: "[data-tour='new-scan']"` ni
    `[data-tour='agents-nav']` si ce rôle ne voit pas ces éléments) ;
  - pour un rôle `admin`, le tableau contient au moins les steps communs
    (sélecteur d'espace de travail, recherche rapide, menu utilisateur) plus les
    steps réservés à `canScan`/gestion agents.
  - chaque step a un `element` non vide et un `popover.title` + `popover.description`
    non vides.
- Teste `startOnboardingTour(role)` :
  - appelle `driver()` avec un objet contenant `steps: buildTourSteps(role)`
    (ou équivalent) et `showProgress: true`.
  - appelle `.drive()` sur l'instance retournée par `driver()`.

Lancer `npm run test:run -- onboardingTour` → les tests échouent (le module
n'existe pas encore).

**Step 2: Implement**

Dans `src/lib/onboardingTour.ts` :

```ts
import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import type { UserRole } from "../types/auth";

const AGENT_MANAGEMENT_ROLES: UserRole[] = ["superadmin", "admin", "owner"];
const SCAN_ROLES: UserRole[] = ["admin", "superadmin", "owner", "operateur"];

export const buildTourSteps = (role: UserRole): DriveStep[] => {
  const steps: DriveStep[] = [
    {
      element: "[data-tour='workspace-switcher']",
      popover: {
        title: "Votre espace de travail",
        description: "Changez d'entreprise ou d'espace à tout moment ici.",
      },
    },
    {
      element: "[data-tour='search']",
      popover: {
        title: "Recherche rapide",
        description: "Ouvrez la recherche avec ⌘K pour naviguer en un clic.",
      },
    },
  ];

  if (AGENT_MANAGEMENT_ROLES.includes(role)) {
    steps.push({
      element: "[data-tour='nav-agents']",
      popover: {
        title: "Vos agents",
        description: "Déployez et surveillez vos agents depuis cette page.",
      },
    });
  }

  if (SCAN_ROLES.includes(role)) {
    steps.push({
      element: "[data-tour='new-scan']",
      popover: {
        title: "Lancer une analyse",
        description: "Choisissez une cible et lancez votre premier scan ici.",
      },
    });
  }

  steps.push(
    {
      element: "[data-tour='recent-scans']",
      popover: {
        title: "Vos derniers pentests",
        description:
          "Retrouvez l'historique et les résultats de vos scans ici.",
      },
    },
    {
      element: "[data-tour='user-menu']",
      popover: {
        title: "Votre menu",
        description:
          "Revenez ici à tout moment pour relancer cette visite guidée.",
      },
    },
  );

  return steps;
};

export const startOnboardingTour = (role: UserRole) => {
  const driverObj = driver({
    showProgress: true,
    steps: buildTourSteps(role),
  });
  driverObj.drive();
};
```

(Textes exacts des popovers laissés au builder, cf. spec — ceux-ci sont une
proposition raisonnable.)

**Step 3: Make it pass**

- `npm run test:run -- onboardingTour` → vert.

**Step 4: Wire up the `data-tour` attributes**

Ajouter l'attribut `data-tour="..."` correspondant sur les éléments ciblés,
sans changer leur comportement :

- `src/components/layout/WorkspaceSwitcher.tsx` → conteneur racine :
  `data-tour="workspace-switcher"`.
- `src/components/layout/Sidebar.tsx` → bouton de recherche (⌘K) :
  `data-tour="search"` ; le `NavLink` dont le `path` est `/agents` :
  `data-tour="nav-agents"` (poser l'attribut uniquement sur ce lien précis, pas
  sur tous les `NavLink`).
- `src/pages/Dashboard.tsx` → la `Card` "Nouvelle analyse" :
  `data-tour="new-scan"` ; la `Card` "Derniers pentests" :
  `data-tour="recent-scans"`.
- `src/components/layout/UserMenu.tsx` → le bouton profil (celui qui ouvre le
  menu) : `data-tour="user-menu"`.

Comme `Card` accepte déjà `React.ComponentProps<"section">` (voir
`kit.tsx:175`), `data-tour` passe par les props existantes sans modification du
composant.

**Step 5: Verify no regression**

- `npm run test:run` complet (les tests `Sidebar.test.tsx`, `DashboardPage.test.tsx`
  ne doivent pas casser à cause d'un attribut DOM en plus).

**Commit:** `feat(dashboard): add driver.js-based onboarding tour config`

---

### Task 3 — Entrée "Visite guidée" dans le menu utilisateur

**Files:**

- Modify: `src/components/layout/UserMenu.tsx`
- Modify: `src/test/UserMenu.test.tsx` (créer le fichier s'il n'existe pas déjà
  — vérifier d'abord avec `glob "**/UserMenu*.test.tsx"`)

**Step 1: Write the test first**

- Rendre `<UserMenu />` dans un `MemoryRouter`, avec `useAuthStore` mocké pour
  renvoyer un `user` avec un rôle quelconque (ex. `admin`).
- Mock `../lib/onboardingTour` (chemin relatif à `src/test/`, PAS
  `../../lib/onboardingTour` — ce dernier résoudrait en dehors de `src/`) →
  `startOnboardingTour: vi.fn()`.
- Ouvrir le menu (clic sur le bouton profil), vérifier la présence d'un
  `role="menuitem"` avec le texte "Visite guidée", entre "Documentation" et le
  bloc "Déconnexion" (ordre DOM).
- Cliquer dessus : `startOnboardingTour` est appelé avec `user.role`, et le menu
  se referme (le `role="menu"` n'est plus dans le DOM après le clic).

**Step 2: Implement**

Dans `UserMenu.tsx` :

- Importer `Compass` (ou icône équivalente disponible dans `lucide-react`, à
  choisir par le builder) et `startOnboardingTour` depuis `../../lib/onboardingTour`.
- Ajouter, juste après le bloc "Documentation" (`<a ... Documentation</a>`),
  avant la fermeture du `<div className={css({ py: "1.5" })}>` :

```tsx
<button
  type="button"
  role="menuitem"
  onClick={() => {
    setIsOpen(false);
    startOnboardingTour(user.role);
  }}
  className={itemClass}
>
  <Compass className={iconClass} />
  Visite guidée
</button>
```

- `data-tour="user-menu"` sur le `<button>` racine qui ouvre le menu (celui
  avec `aria-haspopup="menu"`) a déjà été ajouté par la Task 2 (Step 4) —
  vérifier qu'il est bien présent, ne pas le dupliquer s'il l'est déjà.

**Step 3: Make it pass**

- `npm run test:run -- UserMenu`

**Commit:** `feat(user-menu): add relaunchable onboarding tour entry`

---

### Task 4 — Déclenchement du trailer + de la visite depuis `Register`

**Files:**

- Modify: `src/pages/Register.tsx`
- Modify: `src/test/Register.test.tsx` (vérifier le nom exact du fichier existant
  avec `glob "**/Register*.test.tsx"` avant d'écrire)

**Step 1: Write the test first**

- Dans le test de soumission réussie de `Register.tsx` (déjà existant si le
  fichier existe), ajouter une assertion : `navigate` est appelé avec
  `("/", { replace: true, state: { justRegistered: true } })` (au lieu de
  l'ancien `("/", { replace: true })`).

**Step 2: Implement**

Dans `Register.tsx`, ligne 60 :

```tsx
navigate("/", { replace: true, state: { justRegistered: true } });
```

**Step 3: Make it pass**

- `npm run test:run -- Register`

**Commit:** `feat(register): flag just-registered navigation for onboarding`

---

### Task 5 — Modale trailer + enchaînement avec la visite dans `Dashboard`

**Files:**

- Modify: `src/pages/Dashboard.tsx`
- Modify: `src/test/DashboardPage.test.tsx`
- Create: `public/onboarding-trailer.mp4` (placeholder — voir note plus bas)

**Step 1: Write the test first**

Dans `DashboardPage.test.tsx`, s'inspirer du mock `useNavigate` déjà en place
(ligne 11-20) :

- Ajouter un cas où `MemoryRouter` est initialisé avec
  `initialEntries={[{ pathname: "/", state: { justRegistered: true } }]}` (ou
  équivalent — utiliser `useLocation` réel de `react-router-dom`, ne pas le
  mocker, seul `useNavigate` est mocké).
- Mock `../lib/onboardingTour` (chemin relatif à `src/test/`, PAS
  `../../lib/onboardingTour`) → `startOnboardingTour: vi.fn()`.
- Assertions :
  1. Au montage avec ce state, la modale trailer (chercher son titre, ex.
     "Bienvenue sur Aegis AI" ou un rôle `dialog` avec une balise `<video>`
     dedans) est visible.
  2. `navigate` a été appelé avec `(".", { replace: true })` pour nettoyer le
     state (une seule fois).
  3. Fermer la modale (clic sur le bouton "Passer" ou équivalent) appelle
     `startOnboardingTour`.
  4. Sans ce `state` initial (cas normal, déjà couvert par les tests
     existants), la modale ne s'affiche jamais et `startOnboardingTour` n'est
     pas appelé.

**Step 2: Implement**

Dans `Dashboard.tsx` :

- Importer `useLocation` en plus de `useNavigate`.
- Importer `Dialog` depuis `../components/ui/kit`.
- Importer `startOnboardingTour` depuis `../lib/onboardingTour`.
- État local : `const [showTrailer, setShowTrailer] = useState(false)`.
- `useEffect` au montage (dépendances `[]`, lu une seule fois) :

```tsx
useEffect(() => {
  if (location.state && (location.state as any).justRegistered) {
    setShowTrailer(true);
    navigate(".", { replace: true });
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);
```

- Fonction `closeTrailer` : `setShowTrailer(false); startOnboardingTour(user?.role ?? "viewer");`
  (garder le rôle réel — `user` est déjà disponible via `useAuthStore` plus
  haut dans le composant).
- Rendu : comme premier enfant à l'intérieur de `<Page>`, avant `<PageHeader>`
  (le `Dialog` se porte lui-même hors du flux via un portail, donc sa position
  dans le JSX n'affecte pas la mise en page) :

```tsx
<Dialog
  open={showTrailer}
  onClose={closeTrailer}
  title="Bienvenue sur Aegis AI"
  size="lg"
  closeLabel="Passer"
>
  <video
    src="/onboarding-trailer.mp4"
    autoPlay
    muted
    controls
    onEnded={closeTrailer}
    className={css({ w: "full", borderRadius: "md" })}
  />
</Dialog>
```

- Ajouter `data-tour="new-scan"` et `data-tour="recent-scans"` sur les deux
  `Card` concernées (voir Task 2 Step 4 — si pas déjà fait dans cette tâche,
  le faire ici).

**Step 3: Make it pass**

- `npm run test:run -- DashboardPage`

**Step 4: Placeholder video asset**

- Créer `public/onboarding-trailer.mp4` : un petit fichier vidéo placeholder
  (quelques secondes, n'importe quel contenu neutre — pas la version finale
  Hyperframes, qui est une tâche séparée). Si aucun fichier vidéo n'est
  disponible sous la main, un fichier vide ou un court clip de test fait
  l'affaire pour que le `<video src="...">` résolve une URL valide ; documenter
  dans le commit que c'est un placeholder à remplacer.

**Step 5: Verify no regression**

- `npm run test:run` complet.

**Commit:** `feat(dashboard): show trailer modal and auto-start tour after registration`

---

### Task 6 — Checklist "Pour bien démarrer"

**Files:**

- Modify: `src/pages/Dashboard.tsx`
- Modify: `src/test/DashboardPage.test.tsx`

**Step 1: Write the test first**

Dans `DashboardPage.test.tsx`, ajouter des cas (réutiliser les mocks existants
de `useScans`/`useAgentStatus`/`mockAuthState`) :

1. Rôle `admin`, `agentSummary.total_agents === 0`, `scans.length === 0` → la
   carte "Pour bien démarrer" est affichée avec les deux items non cochés
   ("Déployer un agent", "Lancer un premier scan").
2. Rôle `admin`, `total_agents > 0`, `scans.length > 0` → la carte entière
   n'est PAS affichée (tout est fait).
3. Rôle `viewer` (ne voit ni Agents ni le scan) → la carte entière n'est PAS
   affichée, quel que soit l'état des données.
4. Rôle `operateur` (voit seulement l'item scan, pas l'item agent — `canScan`
   mais pas dans `["superadmin","admin","owner"]`), `scans.length === 0` → la
   carte est affichée avec UN SEUL item ("Lancer un premier scan"), pas l'item
   agent.
5. Cliquer sur le bouton de l'item "Déployer un agent" → le lien pointe vers
   `agentInstallDocsUrl` (même assertion de `href` que l'`EmptyState` existant,
   voir ligne 97 du fichier actuel).

**Step 2: Implement**

Dans `Dashboard.tsx`, après la constante `canScan` existante :

```tsx
const canManageAgents = ["superadmin", "admin", "owner"].includes(
  user?.role || "",
);

const checklistItems = [
  canManageAgents && {
    key: "deploy-agent",
    label: "Déployer un agent",
    done: agentSummary.total_agents > 0,
    action: (
      <a
        href={agentInstallDocsUrl}
        target="_blank"
        rel="noreferrer"
        className={button({ variant: "secondary", size: "sm" })}
      >
        Déployer un agent
        <ExternalLink aria-hidden="true" />
      </a>
    ),
  },
  canScan && {
    key: "first-scan",
    label: "Lancer un premier scan",
    done: scans.length > 0,
    action: (
      <Button
        variant="secondary"
        size="sm"
        onClick={() => startOnboardingTour(user?.role ?? "viewer")}
      >
        Voir comment faire
      </Button>
    ),
  },
].filter(Boolean) as Array<{
  key: string;
  label: string;
  done: boolean;
  action: React.ReactNode;
}>;

const visibleChecklistItems = checklistItems.filter((item) => !item.done);
```

- Ne pas attendre `isAgentStatusLoading`/`isLoading` pour calculer `checklistItems`
  (les valeurs par défaut des hooks — `0` et `[]` — donnent un état "non fait"
  cohérent pendant le chargement ; pas besoin d'un état de chargement dédié pour
  une carte secondaire).
- Rendu : juste après la `section aria-label="État des agents"`, avant le `div`
  grid "Nouvelle analyse"/"Derniers pentests" :

```tsx
{
  checklistItems.length > 0 && visibleChecklistItems.length > 0 && (
    <Card>
      <CardHeader
        title="Pour bien démarrer"
        sub="Quelques étapes pour profiter pleinement d'Aegis AI."
      />
      <CardBody>
        <div className={css({ display: "grid", gap: "3" })}>
          {checklistItems.map((item) => (
            <div
              key={item.key}
              className={css({
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "3",
                opacity: item.done ? 0.5 : 1,
              })}
            >
              <span className={withDot}>
                <Dot tone={item.done ? "success" : "off"} />
                <span>{item.label}</span>
              </span>
              {!item.done && item.action}
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
```

(`Dot`'s `tone` prop accepts `"success" | "warn" | "danger" | "off"` — see
`kit.tsx:157-158`.)

**Step 3: Make it pass**

- `npm run test:run -- DashboardPage`

**Step 4: Verify no regression**

- `npm run test:run` complet, `npm run lint`, `npm run build`.

**Commit:** `feat(dashboard): add getting-started checklist card`

---

### Task 7 — Passe de vérification visuelle manuelle

**Files:** aucun changement de code (vérification uniquement)

**Step 1:**

- Démarrer la stack locale (`Aegis-AI-Infra/local-dev/docker-compose.yml`),
  créer un nouveau compte via `/register`.
- Vérifier : le trailer s'affiche en modale, lecture auto, bouton "Passer"
  visible et fonctionnel ; à sa fermeture, la visite guidée démarre
  automatiquement avec les bons steps pour le rôle `owner` (créateur de
  compte).
- Vérifier qu'un rafraîchissement de page sur `/` après coup ne rejoue ni le
  trailer ni la visite.
- Se connecter avec le compte admin seedé existant (`admin@aegis-ai.com`) :
  pas de trailer (connexion normale, pas de `state.justRegistered`), la
  checklist apparaît si agents/scans manquent, relancer la visite depuis le
  menu utilisateur fonctionne sans rejouer le trailer.
- Vérifier avec un rôle `viewer` (ou `billing_client`) que ni la checklist ni
  les steps réservés n'apparaissent.

**Step 2:**

- Capturer une ou deux captures d'écran pour validation avec l'utilisateur (le
  produit final, pas le design, n'a pas été maquetté au préalable — cf. spec).

Pas de commit pour cette tâche (vérification uniquement).

---

## Self-review notes

- Couverture de la spec : trailer (Task 4-5), visite guidée relançable (Task
  2-3), checklist (Task 6), tous les "Ce qui est décidé" de la spec sont
  couverts. Le point "Ce qui reste au builder" (textes des steps, icône du menu,
  placeholder vidéo) est explicitement laissé ouvert dans les tâches concernées.
- Chaque tâche a un test écrit avant le code (TDD) et un commit.
- Pas de nouvelle dépendance backend, pas de nouveau champ `User`/`AuthState` —
  conforme à la contrainte de la spec.
- Risque restant : seul le nom de l'icône Lucide pour "Visite guidée" n'est pas
  fixé (laissé au builder, cf. spec) — le ton `Dot` a été vérifié directement
  dans `kit.tsx` (`"success" | "warn" | "danger" | "off"`).
