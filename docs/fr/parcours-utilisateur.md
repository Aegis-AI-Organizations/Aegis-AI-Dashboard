# Parcours utilisateur du Dashboard Aegis

Relevé dans le code de `main` le 14/12/2026 : Dashboard `da775b4`, API Gateway
`03509f2`, Brain `7573156`. Issue de suivi : #100.

Les étapes A1, C1 et C2 ont été observées le 14/12/2026 sur la stack locale
(Docker Compose, Dashboard `da775b4`, vraie API Gateway et vrai Brain) pendant le
scan de bout en bout (Infra#114). Le scan s'est arrêté avant l'installation de
l'agent ; les étapes suivantes restent à confirmer sur l'environnement en ligne.

Ce document décrit le parcours que le produit permet aujourd'hui, du premier
accès d'un client jusqu'au rapport PDF, et le parcours de l'équipe Aegis qui
ouvre ce client. Chaque étape renvoie à l'écran et à l'appel d'API réels. Une
étape qui n'a pas encore été jouée sur un vrai scan porte la mention « à
confirmer par le test réel ».

## 1. Méthode

- **Carte du parcours client** du Nielsen Norman Group : une ligne par étape,
  avec l'acteur, l'action, le point de contact, l'attendu, les frictions et les
  opportunités.
- **ISO 9241-210:2019** (conception centrée sur l'utilisateur) : le parcours
  décrit le contexte d'utilisation, puis il est confronté à des tests réels. Le
  relevé du code est une hypothèse ; seule l'observation la valide.
- **Gravité des frictions** : échelle de Nielsen, de 0 (pas un problème) à 4
  (bloquant).
- **Statut de chaque étape** :
  - _Relevé dans le code_ : l'écran et l'appel existent sur `main` ;
  - _Observé_ : l'étape a été jouée sur la stack réelle ;
  - _À confirmer par le test réel_ : dépend d'un composant hors Dashboard (agent,
    e-mail, orchestrateur) qui n'a pas encore été observé.
- **Attendu** : ce que l'utilisateur doit savoir ou pouvoir faire à la fin de
  l'étape. C'est un objectif de conception, pas un ressenti mesuré. Le ressenti
  réel sera relevé pendant les tests utilisateurs de janvier 2027.

Toutes les routes d'API sont préfixées par `/api` et déclarées dans
`Aegis-AI-Api-Gateway/internal/api/server.go`.

## 2. Rôles

Les rôles sont décrits par leur fonction. Les rôles techniques viennent de
`src/types/auth.ts` et `src/constants/navigation.ts`.

| Fonction                       | Rôle dans le produit                                | Ce qu'il fait dans le parcours                                                                     |
| ------------------------------ | --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Opérateur Aegis                | `superadmin`, `admin`                               | Crée l'entreprise cliente, invite ses utilisateurs, gère les jetons d'agent et le solde de crédit  |
| Responsable sécurité du client | `owner` (Propriétaire)                              | Active le compte, récupère le jeton d'agent, invite son équipe, lance les scans, lit les résultats |
| Ingénieur qui installe l'agent | Aucun rôle dédié ; `operateur` s'il a un compte     | Exécute la commande d'installation sur un serveur Linux                                            |
| Membre de l'équipe du client   | `operateur` (lance des scans) ou `viewer` (lecture) | Suit les scans et consulte les failles                                                             |

Les rôles `technicien`, `support` et `billing_aegis` existent côté Aegis avec
des accès partiels. Ils ne font pas partie du parcours principal.

## 3. Vue d'ensemble

1. L'opérateur Aegis crée l'entreprise et son propriétaire.
2. Le responsable sécurité reçoit un e-mail et active son compte.
3. Il récupère le jeton d'agent, affiché une seule fois.
4. L'ingénieur installe l'agent sur un serveur Linux.
5. L'agent remonte la topologie, visible dans le Dashboard.
6. Le responsable sécurité choisit les cibles et lance un scan.
7. Il suit l'avancement du scan.
8. Il consulte les failles, leur niveau de preuve et leurs preuves.
9. Il lit la correction proposée.
10. Il télécharge le rapport PDF.

En parallèle, le responsable sécurité peut inviter son équipe (étape C3).

## 4. Parcours de l'équipe Aegis

| Étape | Action                                     | Écran                                                                        | Appel d'API                                                                                                    | Statut                 |
| ----- | ------------------------------------------ | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------- |
| A1    | Créer l'entreprise et son propriétaire     | Équipes `/users`, fenêtre « Nouvelle entreprise » (`CreateCompanyModal.tsx`) | `POST /companies/onboard`                                                                                      | Observé (14/12, local) |
| A2    | Inviter un utilisateur dans une entreprise | Équipes `/users`, fenêtre « Nouveau collaborateur » (`CreateUserModal.tsx`)  | `POST /admin/users`                                                                                            | Relevé dans le code    |
| A3    | Gérer le jeton d'agent d'un client         | Agents `/agents`, bloc « Agents des entreprises clientes »                   | `GET /admin/companies`, `GET /agents?company_id=`, `POST /admin/companies/:id/agent-token/rotate` et `/revoke` | Relevé dans le code    |
| A4    | Ajuster le solde de crédit d'un client     | Facturation `/billing`, « Ajuster le solde »                                 | `POST /admin/companies/:id/tokens/adjust`                                                                      | Relevé dans le code    |

**A1 · Créer l'entreprise.** L'opérateur saisit le nom de l'entreprise, le nom
et l'e-mail du propriétaire, et choisit une offre. Le Brain crée l'entreprise et
un propriétaire en attente d'activation, puis génère un lien d'activation valable
72 heures (`Aegis-AI-Brain/src/grpc_services/company.py`). L'e-mail contient un
lien vers `/register?token=…` (`src/utils/email_utils.py`). La fenêtre de succès
indique que l'e-mail a été envoyé et que le jeton d'agent sera affiché au client
après son activation (`SuccessModal.tsx`).

- Attendu : l'opérateur sait que le client a reçu son invitation et ce qu'il
  doit faire ensuite.
- Observé (14/12, local) : avec l'offre Starter, `POST /companies/onboard`
  répond 201 et la fenêtre de succès annonce l'envoi de l'e-mail. L'e-mail
  « Activez votre compte Aegis AI » arrive dans Mailpit avec un lien
  `http://localhost:3000/register?token=…`.
- Frictions : F01 (offre choisie non appliquée), F09.

**A2 · Inviter un utilisateur.** L'opérateur choisit l'entreprise, le nom,
l'e-mail et le rôle. L'invité reçoit un lien d'activation.

**A3 · Jeton d'agent d'un client.** L'opérateur cherche l'entreprise, voit ses
agents et peut régénérer ou révoquer son jeton. Le nouveau jeton n'est affiché
qu'après une régénération.

**A4 · Solde de crédit.** Le lancement d'un scan consomme des crédits
(`scans_create.go`). L'opérateur peut créditer ou débiter le solde d'une
entreprise avec un motif. Friction : F10.

## 5. Parcours du client

| Étape | Acteur               | Action                               | Écran                                                         | Appel d'API                                                                                         | Statut                       |
| ----- | -------------------- | ------------------------------------ | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------- |
| C1    | Responsable sécurité | Activer le compte                    | `/register?token=…` (`SetupPassword.tsx`)                     | `POST /auth/setup-password`, `GET /auth/me`                                                         | Observé (14/12, local)       |
| C2    | Responsable sécurité | Conserver le jeton d'agent           | « Compte activé » (`SetupPassword.tsx`)                       | Jeton renvoyé par `POST /auth/setup-password`                                                       | Observé (14/12, local)       |
| C3    | Responsable sécurité | Inviter son équipe                   | Équipes `/users` (`CreateUserModal.tsx`)                      | `POST /users/invitations`                                                                           | Relevé dans le code          |
| C4    | Ingénieur            | Installer l'agent                    | Agents `/agents`, accueil `/`                                 | `GET /install.sh?token=`, puis l'agent appelle `POST /agents/register` et `POST /agents/:id/status` | À confirmer par le test réel |
| C5    | Responsable sécurité | Vérifier l'agent et la topologie     | Accueil `/`, Topologie `/topology`                            | `GET /agents/status`, `GET /agents`, `GET /topology`                                                | À confirmer par le test réel |
| C6    | Responsable sécurité | Lancer un scan                       | Accueil `/`, carte « Nouvelle analyse » (`LaunchpadForm.tsx`) | `POST /scans`                                                                                       | À confirmer par le test réel |
| C7    | Responsable sécurité | Suivre le scan                       | Accueil `/` (`ScanProgressTracker.tsx`)                       | `GET /scans/:id`, flux `GET /scans/:id/stream`, `GET /scans/stream`                                 | À confirmer par le test réel |
| C8    | Responsable sécurité | Consulter les failles et les preuves | Scans `/vulnerabilities` (`VulnerabilityDetailsDrawer.tsx`)   | `GET /scans/:id/vulnerabilities`, `GET /vulnerabilities/:id/evidences`                              | À confirmer par le test réel |
| C9    | Responsable sécurité | Lire la correction proposée          | Détail d'une faille, section « Remédiation »                  | Champ `remediation` de la faille                                                                    | À confirmer par le test réel |
| C10   | Responsable sécurité | Télécharger le rapport PDF           | Scans `/vulnerabilities`, bouton « Rapport »                  | `GET /scans/:id/report`                                                                             | À confirmer par le test réel |

**C1 · Activer le compte.** Le lien de l'e-mail ouvre « Activez votre compte ».
L'utilisateur choisit un mot de passe et le confirme. Un lien expiré ou déjà
utilisé affiche « Le lien d'activation est invalide ou a expiré. ».

- Attendu : le compte est actif et l'utilisateur est connecté.
- Observé (14/12, local) : le lien de l'e-mail ouvre la page ; après le mot de
  passe saisi deux fois, `POST /auth/setup-password` répond 200 et la page
  « Compte activé » s'affiche. L'URL garde le paramètre `?token=` déjà consommé.
- Frictions : F09, F15.

**C2 · Conserver le jeton d'agent.** Pour le propriétaire, l'activation renvoie
le jeton de déploiement de l'agent. L'écran « Compte activé » l'affiche une
seule fois, avec un bouton « Copier le token ».

- Attendu : l'utilisateur sait que ce jeton ne sera plus affiché et le met en
  lieu sûr.
- Observé (14/12, local) : le jeton `ag_…` s'affiche une seule fois, avec les
  boutons « Copier le token » et « Accéder au tableau de bord ».
- Friction : F03.

**C3 · Inviter son équipe.** Le propriétaire invite un collaborateur avec le
rôle Lecteur, Opérateur ou Propriétaire. L'invité suit l'étape C1.

**C4 · Installer l'agent.** Sans agent, l'accueil affiche « Aucun agent
connecté » et un lien « Déployer son premier agent » vers la documentation
(`Dashboard.tsx`). La page Agents, réservée au propriétaire côté client, affiche
la commande `curl -fsSL "https://api.aegis-ai.fr/install.sh?token=…" | sudo
bash` (`Agents.tsx`). Le script crée un utilisateur système, télécharge le
binaire de l'agent, écrit sa configuration et installe un service systemd
(`Aegis-AI-Api-Gateway/internal/api/handlers/install.go`).

- Attendu : l'ingénieur installe l'agent sans aide et le voit apparaître dans
  le Dashboard.
- Observé (14/12, local) : la page Agents du propriétaire affiche « Aucun agent
  actif » et la commande avec `VOTRE_TOKEN_AGENT`, sur l'URL de production.
  L'installation de l'agent n'a pas encore été jouée.
- Frictions : F03, F04, F14.

**C5 · Vérifier l'agent et la topologie.** L'accueil affiche le nombre d'agents
et la dernière remontée. La page Topologie dessine les hôtes, les conteneurs et
leurs connexions ; sans donnée, elle affiche « Aucune topologie détectée pour
cette entreprise. ».

- Attendu : l'utilisateur reconnaît son infrastructure.

**C6 · Lancer un scan.** La carte « Nouvelle analyse » liste les conteneurs de
la topologie. L'utilisateur coche des cibles ou lance sur toute la topologie.
La Gateway vérifie le solde de crédit, le débite, puis démarre l'orchestration ;
si le démarrage échoue, elle rembourse le crédit (`scans_create.go`). Si le
solde est insuffisant, elle répond `402`.

- Attendu : l'utilisateur sait ce qui sera testé et ce que le scan coûte.
- Frictions : F06, F12.

**C7 · Suivre le scan.** Le suivi affiche l'étape en cours : En attente,
Provisionnement, Reconnaissance, Attaque, Analyse, Génération Rapport,
Nettoyage, puis Terminé, Échec ou Annulé (`src/constants/scan.ts`).

- Attendu : l'utilisateur sait où en est le scan et quoi faire en cas d'échec.
- Frictions : F08, F11, F12.

**C8 · Failles et preuves.** La page Scans liste l'historique. Chaque scan
s'ouvre sur ses failles : gravité, type, cible, date et niveau de preuve
(Exploitée, Détectée, Non vérifiée, `ProofBadge.tsx`). Le détail d'une faille
montre sa description et les preuves techniques : charge utilisée et données
extraites. Le rapport de l'agent IA (`crew_report_json`,
`crew_report_markdown`) est renvoyé par l'API mais n'est affiché nulle part.

- Attendu : l'utilisateur sait quelles failles sont prouvées et lesquelles
  traiter d'abord.
- Frictions : F08, F13, F16.

**C9 · Correction proposée.** Le détail affiche la section « Remédiation »
quand la faille porte une correction. Le Dashboard ne propose aucune action de
correction : aucune route de la Gateway ne déclenche un correctif.

- Attendu : l'utilisateur sait quoi changer pour corriger la faille.
- Friction : F05.

**C10 · Rapport PDF.** Le bouton « Rapport » apparaît quand le scan est terminé.
Il télécharge `Aegis-Report-<id>.pdf`. Si le PDF n'est pas encore généré, la
Gateway répond `404`.

- Attendu : l'utilisateur obtient un document à transmettre.
- Friction : F07.

## 6. Frictions

Seize frictions sont relevées, dont quatre majeures (gravité 3
sur l'échelle de Nielsen, 4 = bloquant). Chacune est reliée à une issue du
dépôt Dashboard.

| ID  | Gravité | Étapes  | Constat                                                                                                                                                                                                                | Preuve                                                                              | Issue     |
| --- | ------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------- |
| F01 | 3       | A1, A4  | Facturation affiche une offre « Premium Pro », un renouvellement « le 24 mai 2026 » et une carte « •••• 4242 » écrits en dur. L'offre choisie à la création de l'entreprise n'est appliquée nulle part.                | `src/pages/Billing.tsx`, `CreateCompanyModal.tsx` ; `x-plan-id` non lu par le Brain | #101      |
| F02 | 3       | C5 à C8 | Le jeton de session passe dans l'URL des flux temps réel, et cette URL est écrite en clair dans la console du navigateur.                                                                                              | `useScans.ts`, `useScanStream.ts`, `useTeamsSSE.ts`                                 | #102      |
| F03 | 3       | C2, C4  | La commande d'installation affiche `VOTRE_TOKEN_AGENT` tant que le jeton n'a pas été régénéré sur la page Agents. Le jeton affiché à l'activation n'est pas repris. Confirmé le 14/12 (local).                         | `Agents.tsx` (`deployCommand`)                                                      | #88       |
| F05 | 3       | C9      | Le bouton « Ouvrir le flux de résolution » n'a pas d'action. La correction se limite au texte « Remédiation », quand il existe.                                                                                        | `VulnerabilityDetailsDrawer.tsx`                                                    | #103, #89 |
| F04 | 2       | C4      | La page Agents est fermée aux rôles `operateur` et `viewer`. Un ingénieur invité ne peut pas obtenir la commande lui-même.                                                                                             | `src/App.tsx`, `navigation.ts`                                                      | #88       |
| F06 | 2       | C6      | Le coût d'un scan n'est pas affiché avant le lancement. Un solde insuffisant affiche le message brut de l'API, en anglais.                                                                                             | `useCreateScan.ts` ; réponse `402` de `scans_create.go`                             | #90       |
| F07 | 2       | C10     | Un échec de téléchargement du rapport n'est pas affiché : le hook garde l'erreur, l'écran ne la lit pas.                                                                                                               | `useDownloadReport.ts`, `PentestAccordion.tsx`                                      | #90       |
| F08 | 2       | C7, C8  | Termes internes visibles par le client : « script python crash », « flag de seeding », « Bundle debug », « Génération Rapport ».                                                                                       | `src/constants/scan.ts`, `ProofBadge.tsx`, `PentestAccordion.tsx`                   | #91, #87  |
| F09 | 2       | A1, C1  | Le lien d'activation expire après 72 heures. Un lien expiré n'offre aucun moyen d'en demander un autre ; aucune route de la Gateway ne déclenche l'e-mail de renouvellement du Brain.                                  | `company.py`, `email_utils.py`, `SetupPassword.tsx`                                 | #88       |
| F10 | 2       | A4      | Rôles incohérents : Paramètres figure dans le menu de `technicien`, `support` et `billing_aegis` mais renvoie à l'accueil ; Facturation est ouverte à `admin` et `billing_aegis` mais l'API la réserve à `superadmin`. | `navigation.ts`, `App.tsx`, `server.go`                                             | #87, #84  |
| F12 | 2       | C6, C7  | Le suivi n'existe que dans la carte de lancement. Les étapes sont internes et sans durée.                                                                                                                              | `LaunchpadForm.tsx`, `ScanProgressTracker.tsx`                                      | #90       |
| F13 | 2       | C8      | Les failles ne se lisent que scan par scan. Aucune vue ne dit quoi corriger en premier.                                                                                                                                | `Vulnerabilities.tsx`, `PentestAccordion.tsx`                                       | #89       |
| F14 | 2       | C4      | La commande d'installation est écrite en dur sur l'URL de production et ne vise que Linux avec systemd. Rien n'indique comment installer l'agent ailleurs (local, Docker, macOS). Observé le 14/12 (local).            | `Agents.tsx` (`deployCommand`), `install.go`                                        | #107      |
| F16 | 2       | C8      | Le rapport de l'agent IA renvoyé par l'API (`crew_report_json`, `crew_report_markdown`) n'est affiché nulle part ; seul un badge « Agent IA » apparaît par faille.                                                     | `Aegis-AI-Api-Gateway/internal/models/models.go`, `ProofBadge.tsx`                  | #89       |
| F11 | 1       | C7      | La route `/monitoring/:scanId` affiche l'accueil sans le scan demandé.                                                                                                                                                 | `App.tsx`, `Dashboard.tsx`                                                          | #103      |
| F15 | 1       | C1      | Après l'activation, l'URL garde le paramètre `?token=` déjà consommé. Observé le 14/12 (local).                                                                                                                        | `SetupPassword.tsx`                                                                 | #88       |

## 7. Opportunités

- Reprendre le jeton de l'activation dans une commande d'installation prête à
  copier, sur l'accueil (#88).
- Afficher le coût estimé avant le lancement ; la Gateway le calcule déjà pour
  sa vérification de solde (#90).
- Ouvrir le rapport depuis la fin du suivi (#90).
- Présenter les failles prouvées en premier, toutes analyses confondues (#89).

## 8. Étapes à confirmer par le test réel

A1, C1 et C2 sont observées. Le scan de bout en bout (Infra#114) se jouera sur
l'environnement en ligne (app.aegis-ai.fr) et doit encore observer :

- l'invitation d'un collaborateur (C3) ;
- l'installation de l'agent par la commande du Dashboard (C4) ;
- l'apparition de l'agent et de la topologie dans le Dashboard (C5) ;
- le lancement d'un scan, le débit du crédit et le démarrage de l'orchestration (C6) ;
- l'enchaînement réel des étapes du suivi et leur durée (C7) ;
- les failles, leur niveau de preuve et leurs preuves sur une cible réelle (C8) ;
- la présence d'une correction sur ces failles (C9) ;
- la génération et le contenu du rapport PDF (C10).

## 9. Confrontation aux tests utilisateurs

Selon l'ISO 9241-210, ce parcours sera validé par des utilisateurs réels.

1. Le scan de bout en bout (Infra#114) remplace chaque « à confirmer » par une
   observation, avec captures.
2. Les sessions de janvier 2027 donnent à chaque participant les tâches C1 à
   C10, dans son rôle.
3. Pour chaque tâche, on relève : réussite, temps, erreurs, aide demandée, et ce
   que le participant dit.
4. La colonne « Attendu » est comparée aux observations. Chaque écart devient une
   friction classée et reliée à une issue.

## Sources

- Nielsen Norman Group, _Journey Mapping 101_ :
  <https://www.nngroup.com/articles/journey-mapping-101/>
- Nielsen Norman Group, _Severity Ratings for Usability Problems_ :
  <https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/>
- ISO 9241-210:2019, _Ergonomics of human-system interaction — Part 210:
  Human-centred design for interactive systems_ :
  <https://www.iso.org/standard/77520.html>
- Code : dépôts `Aegis-AI-Dashboard`, `Aegis-AI-Api-Gateway`, `Aegis-AI-Brain`,
  branche `main`, commits cités en tête.
