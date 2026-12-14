# Scénarios d'usage · Aegis

Version du 14/12/2026. Copie versionnée du Claude Doc « Scénarios d'usage ·
Aegis ». Issue de suivi : #100.

Ce document décrit les situations réelles dans lesquelles chaque rôle ouvre
Aegis, et dit pour chacune si le produit la permet aujourd'hui. Il complète le
[Parcours utilisateur](parcours-utilisateur.md), dont il reprend les étapes A1 à
A4 et C1 à C10.

## Méthode

Scénarios d'usage au sens de l'ISO 9241-210 (contexte d'utilisation, objectif,
tâches), établis uniquement à partir du produit réel : écrans et routes relevés
sur `main` (Dashboard `da775b4`, API Gateway `03509f2`, Brain `7573156`) et
observations du scan réel du 14/12/2026 sur la stack locale (Infra#114).

Statut d'un scénario :

- **Réalisable** : le produit permet tout le scénario ; on précise s'il est
  _observé_ ou seulement _relevé dans le code_.
- **Partiel** : le produit en permet une partie ; ce qui manque est nommé.
- **Pas encore** : la fonction n'existe pas dans le produit.

## Synthèse

Sur dix scénarios, cinq sont réalisables aujourd'hui (un seul observé de bout en
bout), cinq le sont en partie. Corriger une faille depuis Aegis n'existe pas
encore.

| #   | Scénario                                       | Rôle                                       | Étapes du parcours | Statut                             |
| --- | ---------------------------------------------- | ------------------------------------------ | ------------------ | ---------------------------------- |
| S1  | Embarquer un nouveau client                    | Opérateur Aegis, puis responsable sécurité | A1, C1, C2         | Réalisable, observé (14/12, local) |
| S2  | Inviter son équipe                             | Responsable sécurité                       | C3                 | Réalisable, relevé dans le code    |
| S3  | Installer l'agent et vérifier l'infrastructure | Ingénieur, responsable sécurité            | C2, C4, C5         | Partiel                            |
| S4  | Lancer le premier scan                         | Responsable sécurité                       | C6                 | Réalisable, relevé dans le code    |
| S5  | Suivre un scan en cours                        | Responsable sécurité                       | C7                 | Partiel                            |
| S6  | Prioriser et corriger les failles prouvées     | Responsable sécurité                       | C8, C9             | Partiel ; correction : pas encore  |
| S7  | Transmettre le rapport PDF                     | Responsable sécurité                       | C10                | Réalisable, relevé dans le code    |
| S8  | Régénérer ou révoquer le jeton d'agent         | Responsable sécurité, opérateur Aegis      | A3                 | Réalisable, relevé dans le code    |
| S9  | Gérer le crédit d'un client                    | Opérateur Aegis                            | A4                 | Partiel                            |
| S10 | Consulter les résultats en lecture seule       | Lecteur                                    | C8, C10            | Partiel                            |

## Équipe Aegis

### S1 · Embarquer un nouveau client

- **Contexte et déclencheur** : un client a signé ; l'opérateur Aegis doit lui
  ouvrir un accès.
- **Objectif** : le responsable sécurité du client a un compte actif et son
  jeton d'agent.
- **Préconditions** : compte opérateur `superadmin` ou `admin` ; nom de
  l'entreprise, nom et e-mail du propriétaire.
- **Déroulé** : A1 (Équipes, « Nouvelle entreprise »), puis C1 (lien de
  l'e-mail, mot de passe) et C2 (jeton affiché une fois).
- **Résultat attendu** : le client est connecté et a copié son jeton. Critère de
  réussite : il atteint le tableau de bord sans aide de l'opérateur.
- **Statut** : réalisable, observé le 14/12 en local
  (`POST /companies/onboard` 201, e-mail reçu, `POST /auth/setup-password` 200,
  jeton `ag_…` affiché une fois). L'offre choisie à la création n'est appliquée
  nulle part (F01) ; un lien expiré après 72 heures ne peut pas être renvoyé
  depuis l'interface (F09).

### S9 · Gérer le crédit d'un client

- **Contexte et déclencheur** : un client n'a plus assez de crédit pour lancer
  un scan, ou un geste commercial est décidé.
- **Objectif** : le solde du client permet de lancer ses scans.
- **Préconditions** : compte opérateur `superadmin`.
- **Déroulé** : A4 (Facturation, choix de l'entreprise, « Ajuster le solde »
  avec un montant et un motif, `POST /admin/companies/:id/tokens/adjust`).
- **Résultat attendu** : le nouveau solde et le mouvement apparaissent dans la
  Facturation du client. Critère de réussite : le client peut lancer le scan
  refusé auparavant.
- **Statut** : partiel. L'ajustement existe. Les rôles `admin` et
  `billing_aegis` ouvrent la page mais l'API leur refuse la lecture du solde
  (F10). La page affiche aussi une offre, une date de renouvellement et une
  carte de paiement écrites en dur (F01).

## Responsable sécurité et ingénieur

### S2 · Inviter son équipe

- **Contexte et déclencheur** : le compte vient d'être activé ; d'autres
  personnes doivent installer l'agent, lancer des scans ou lire les résultats.
- **Objectif** : chaque membre a un compte avec le bon rôle.
- **Préconditions** : rôle `owner` ; e-mail de chaque membre.
- **Déroulé** : C3 (Équipes, « Nouveau collaborateur », rôle Lecteur, Opérateur
  ou Propriétaire, `POST /users/invitations`), puis C1 pour l'invité. Le rôle et
  l'accès d'un membre se modifient ensuite depuis Équipes.
- **Résultat attendu** : l'invité active son compte et voit les pages de son
  rôle. Critère de réussite : il se connecte sans aide.
- **Statut** : réalisable, relevé dans le code ; invitation d'un collaborateur
  pas encore observée.

### S3 · Installer l'agent et vérifier l'infrastructure

- **Contexte et déclencheur** : le compte est actif mais l'accueil affiche
  « Aucun agent connecté » ; rien ne peut être testé.
- **Objectif** : un agent tourne sur un serveur du client et sa topologie
  apparaît dans Aegis.
- **Préconditions** : jeton d'agent (C2) ; un serveur Linux avec systemd et un
  accès `sudo`.
- **Déroulé** : C2, C4 (commande `install.sh` de la page Agents), C5 (accueil et
  Topologie).
- **Résultat attendu** : l'agent apparaît comme actif et la topologie montre les
  hôtes et conteneurs. Critère de réussite : le responsable reconnaît son
  infrastructure.
- **Statut** : partiel. La commande affiche `VOTRE_TOKEN_AGENT` au lieu du jeton
  (F03, confirmé le 14/12), vise toujours l'URL de production et seulement Linux
  avec systemd (F14). Un ingénieur invité en `operateur` n'a pas accès à la page
  Agents (F04). Installation et remontée de la topologie pas encore observées.

### S4 · Lancer le premier scan

- **Contexte et déclencheur** : l'agent remonte la topologie ; le responsable
  veut savoir ce qu'un attaquant peut prouver.
- **Objectif** : un scan démarre sur les cibles choisies.
- **Préconditions** : rôle `owner` ou `operateur` ; au moins un conteneur dans
  la topologie ; solde de crédit suffisant.
- **Déroulé** : C6 (accueil, « Nouvelle analyse », choix des conteneurs ou toute
  la topologie, `POST /scans`).
- **Résultat attendu** : le scan passe « En attente » puis avance. Critère de
  réussite : le responsable sait ce qui est testé et ce que cela coûte.
- **Statut** : réalisable, relevé dans le code ; pas encore observé. Le coût
  n'est pas affiché avant le lancement et un solde insuffisant renvoie un
  message brut en anglais (F06).

### S5 · Suivre un scan en cours

- **Contexte et déclencheur** : un scan est lancé ; le responsable veut savoir
  où il en est et quand il finit.
- **Objectif** : connaître l'étape en cours et l'issue du scan.
- **Préconditions** : un scan lancé.
- **Déroulé** : C7 (suivi dans la carte de lancement, liste « Derniers
  pentests », page Scans).
- **Résultat attendu** : l'étape en cours est lisible ; en cas d'échec,
  l'utilisateur sait quoi faire. Critère de réussite : il comprend l'état sans
  contacter Aegis.
- **Statut** : partiel. Les étapes sont internes et sans durée (F12) ; un échec
  affiche « script python crash » (F08). Aucune notification de fin de scan et
  aucune action pour arrêter un scan : la Gateway n'a pas de route
  d'annulation. Pas encore observé.

### S6 · Prioriser et corriger les failles prouvées

- **Contexte et déclencheur** : un scan est terminé ; l'équipe doit décider quoi
  corriger d'abord.
- **Objectif** : traiter en premier les failles prouvées et appliquer leur
  correction.
- **Préconditions** : un scan terminé avec des failles.
- **Déroulé** : C8 (page Scans, failles du scan avec gravité et niveau de
  preuve, détail et preuves), C9 (section « Remédiation »).
- **Résultat attendu** : une liste ordonnée des failles à corriger, chacune avec
  sa preuve et sa correction. Critère de réussite : le responsable sait quoi
  corriger en premier et comment.
- **Statut** : partiel. Gravité, niveau de preuve et preuves sont lisibles scan
  par scan ; aucune vue ne regroupe les failles de tous les scans (F13). La
  correction se limite au texte « Remédiation » quand il existe ; le bouton
  « Ouvrir le flux de résolution » ne fait rien (F05). Pas encore : marquer une
  faille comme corrigée ou acceptée (aucune route ne modifie le statut d'une
  faille), déclencher un correctif depuis Aegis. Pas encore observé.

### S7 · Transmettre le rapport PDF

- **Contexte et déclencheur** : la direction, un auditeur ou un client final
  demande la preuve du test.
- **Objectif** : remettre un document qui présente les failles et leurs preuves.
- **Préconditions** : un scan terminé.
- **Déroulé** : C10 (page Scans, bouton « Rapport », `GET /scans/:id/report`).
- **Résultat attendu** : le fichier `Aegis-Report-<id>.pdf` est téléchargé et
  peut être transmis. Critère de réussite : le destinataire comprend le rapport
  sans accès à Aegis.
- **Statut** : réalisable, relevé dans le code ; le contenu du PDF n'est pas
  encore observé. La transmission se fait hors d'Aegis. Un échec de
  téléchargement n'est pas affiché (F07).

### S8 · Régénérer ou révoquer le jeton d'agent

- **Contexte et déclencheur** : le jeton a été perdu, exposé, ou un serveur est
  retiré.
- **Objectif** : l'ancien jeton ne fonctionne plus ; les agents légitimes
  utilisent un nouveau jeton.
- **Préconditions** : rôle `owner` pour son entreprise, ou opérateur Aegis pour
  un client (A3).
- **Déroulé** : page Agents, « Régénérer »
  (`POST /companies/me/agent-token/rotate`) ou « Révoquer »
  (`POST /companies/me/agent-token/revoke`) ; côté Aegis, A3 avec les routes
  `/admin/companies/:id/agent-token/…`.
- **Résultat attendu** : le nouveau jeton s'affiche une seule fois et la
  commande d'installation le reprend. Critère de réussite : les agents
  réinstallés réapparaissent comme actifs.
- **Statut** : réalisable, relevé dans le code ; pas encore observé.

## Lecteur

### S10 · Consulter les résultats en lecture seule

- **Contexte et déclencheur** : un membre de l'équipe, sans droit de lancer un
  scan, doit lire les résultats ou récupérer le rapport.
- **Objectif** : voir les scans, les failles et le rapport sans pouvoir rien
  modifier.
- **Préconditions** : rôle `viewer` ; au moins un scan terminé.
- **Déroulé** : accueil (« Derniers pentests »), puis C8 et C10 sur la page
  Scans.
- **Résultat attendu** : le lecteur lit les failles et télécharge le rapport.
  Critère de réussite : il trouve un scan donné sans aide.
- **Statut** : partiel. L'API lui donne la lecture des scans, des failles et des
  rapports, et la route `/vulnerabilities` lui est ouverte, mais l'entrée
  « Scans » est absente de son menu : il n'y accède que depuis l'accueil
  (`navigation.ts`, `App.tsx`). La topologie lui est fermée. Pas encore observé.

## Sources

- [Parcours utilisateur](parcours-utilisateur.md) : étapes A1 à A4, C1 à C10 et
  frictions F01 à F16
- ISO 9241-210:2019, _Human-centred design for interactive systems_ :
  <https://www.iso.org/standard/77520.html>
- Scan réel de bout en bout du 14/12/2026 : Aegis-AI-Organizations/Aegis-AI-Infra#114
- Code : `Aegis-AI-Dashboard`, `Aegis-AI-Api-Gateway`, `Aegis-AI-Brain`, branche
  `main`
