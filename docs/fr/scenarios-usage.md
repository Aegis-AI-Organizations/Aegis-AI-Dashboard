# Scénarios d'usage · Aegis

Ce document décrit les situations dans lesquelles chaque rôle utilise Aegis une
fois le produit terminé. Chaque scénario renvoie aux étapes A1 à A3 et C1 à C11
du [Parcours utilisateur](parcours-utilisateur.md).

## Méthode

Scénarios d'usage au sens de l'ISO 9241-210 (contexte d'utilisation, objectif,
tâches), écrits pour le produit cible et destinés à servir de tâches lors des
tests utilisateurs.

## Synthèse

| #   | Scénario                                 | Rôle                 | Étapes         |
| --- | ---------------------------------------- | -------------------- | -------------- |
| S1  | Ouvrir l'accès d'un nouveau client       | Opérateur Aegis      | A1, A2, C1     |
| S2  | Ajuster le crédit d'un client            | Opérateur Aegis      | A2             |
| S3  | Débloquer un client                      | Opérateur Aegis      | A3, C1, C3     |
| S4  | Constituer son équipe                    | Responsable sécurité | C2             |
| S5  | Lancer le premier test                   | Responsable sécurité | C4, C5, C11    |
| S6  | Suivre un test en cours                  | Responsable sécurité | C6             |
| S7  | Décider quoi corriger en premier         | Responsable sécurité | C7, C8         |
| S8  | Transmettre le rapport                   | Responsable sécurité | C10            |
| S9  | Révoquer un jeton d'agent exposé         | Responsable sécurité | C3             |
| S10 | Installer l'agent                        | Ingénieur            | C3, C4         |
| S11 | Corriger une faille et vérifier          | Ingénieur            | C8, C9, C5, C6 |
| S12 | Consulter les résultats en lecture seule | Lecteur              | C7, C8, C10    |

## Équipe Aegis

### S1 · Ouvrir l'accès d'un nouveau client

- **Contexte et déclencheur** : un client vient de signer.
- **Objectif** : le responsable sécurité du client a un compte actif et du crédit.
- **Préconditions** : nom de l'entreprise, nom et e-mail du responsable
  sécurité, crédit prévu au contrat.
- **Déroulé** : A1 (création de l'entreprise et invitation), A2 (crédit
  initial), puis C1 côté client.
- **Résultat attendu** : le compte du client est activé et son crédit est
  disponible.
- **Critère de réussite** : le client se connecte sans contacter Aegis.

### S2 · Ajuster le crédit d'un client

- **Contexte et déclencheur** : le solde d'un client ne couvre pas un test
  prévu, ou un geste commercial est décidé.
- **Objectif** : le client peut lancer les tests prévus.
- **Préconditions** : accès Opérations › Facturation ; montant et motif.
- **Déroulé** : A2.
- **Résultat attendu** : le nouveau solde et le motif apparaissent dans la
  Facturation du client.
- **Critère de réussite** : le client lance son test sans nouvelle demande.

### S3 · Débloquer un client

- **Contexte et déclencheur** : un client signale une invitation expirée ou un
  jeton d'agent perdu.
- **Objectif** : le client reprend là où il s'était arrêté.
- **Préconditions** : accès Opérations › Agents clients.
- **Déroulé** : A3 (renvoi de l'invitation, ou remplacement du jeton), puis C1
  ou C3 côté client.
- **Résultat attendu** : le client active son compte ou reconnecte son agent.
- **Critère de réussite** : aucun compte ni agent n'est recréé.

## Responsable sécurité

### S4 · Constituer son équipe

- **Contexte et déclencheur** : le compte vient d'être activé ; l'installation
  et les corrections reviennent à d'autres personnes.
- **Objectif** : chaque membre a un compte avec le rôle de sa fonction.
- **Préconditions** : rôle Propriétaire ; e-mail de chaque membre.
- **Déroulé** : C2, puis C1 pour chaque invité.
- **Résultat attendu** : chaque invité active son compte et voit les pages de
  son rôle.
- **Critère de réussite** : chaque invité se connecte sans aide.

### S5 · Lancer le premier test

- **Contexte et déclencheur** : l'agent est connecté ; le responsable veut savoir
  ce qu'un attaquant peut prouver sur son infrastructure.
- **Objectif** : un test démarre sur les cibles choisies, pour un coût connu.
- **Préconditions** : agent connecté ; crédit suffisant.
- **Déroulé** : C4 (choix des cibles dans la topologie), C5 (coût estimé, solde,
  confirmation), C11 (consommation visible).
- **Résultat attendu** : le test démarre et le crédit consommé apparaît dans la
  Facturation.
- **Critère de réussite** : le responsable sait, avant de confirmer, ce qui sera
  testé et ce que cela coûte.

### S6 · Suivre un test en cours

- **Contexte et déclencheur** : un test est lancé ; le responsable veut savoir où
  il en est.
- **Objectif** : connaître l'étape en cours et l'issue du test.
- **Préconditions** : un test lancé.
- **Déroulé** : C6.
- **Résultat attendu** : l'étape en cours et le temps passé sont lisibles ; en
  cas d'échec, l'explication et l'action à mener sont affichées.
- **Critère de réussite** : le responsable comprend l'état du test sans
  contacter Aegis.

### S7 · Décider quoi corriger en premier

- **Contexte et déclencheur** : un test est terminé ; l'équipe doit choisir par
  où commencer.
- **Objectif** : une liste ordonnée des failles à traiter.
- **Préconditions** : au moins un test terminé avec des failles.
- **Déroulé** : C7 (failles triées par gravité et niveau de preuve), C8 (preuve
  et compte rendu de l'agent IA).
- **Résultat attendu** : les failles exploitées les plus graves sont en tête,
  chacune avec sa preuve.
- **Critère de réussite** : le responsable désigne les failles à corriger en
  premier et explique pourquoi.

### S8 · Transmettre le rapport

- **Contexte et déclencheur** : la direction, un auditeur ou un client final
  demande la preuve du test.
- **Objectif** : remettre un document autonome.
- **Préconditions** : un test terminé.
- **Déroulé** : C10.
- **Résultat attendu** : le rapport PDF présente les failles, leurs preuves et
  leurs corrections.
- **Critère de réussite** : le destinataire comprend le rapport sans accès à
  Aegis.

### S9 · Révoquer un jeton d'agent exposé

- **Contexte et déclencheur** : le jeton d'agent a été exposé, ou un serveur est
  retiré.
- **Objectif** : l'ancien jeton ne fonctionne plus ; les agents légitimes
  utilisent un nouveau jeton.
- **Préconditions** : rôle Propriétaire.
- **Déroulé** : C3 (révocation, nouveau jeton repris dans la commande
  d'installation).
- **Résultat attendu** : l'ancien jeton est refusé ; les agents réinstallés
  apparaissent connectés.
- **Critère de réussite** : aucun agent ne se connecte avec l'ancien jeton.

## Ingénieur

### S10 · Installer l'agent

- **Contexte et déclencheur** : le responsable sécurité lui demande de connecter
  un serveur à Aegis.
- **Objectif** : l'agent tourne et la topologie apparaît dans Aegis.
- **Préconditions** : rôle Opérateur ; accès administrateur au serveur ; système
  pris en charge.
- **Déroulé** : C3 (commande prête à copier, jeton inclus), C4.
- **Résultat attendu** : l'agent apparaît connecté et la topologie est affichée.
- **Critère de réussite** : l'installation aboutit sans aide d'Aegis ni du
  responsable sécurité.

### S11 · Corriger une faille et vérifier

- **Contexte et déclencheur** : une faille lui est confiée.
- **Objectif** : la faille est corrigée et la correction est prouvée.
- **Préconditions** : rôle Opérateur ; accès à la ressource touchée.
- **Déroulé** : C8 (preuve), C9 (correction proposée, statut), puis C5 et C6
  (nouveau test sur la cible).
- **Résultat attendu** : la faille passe au statut « corrigée » et le nouveau
  test ne la reproduit pas.
- **Critère de réussite** : le nouveau test confirme la correction.

## Lecteur

### S12 · Consulter les résultats en lecture seule

- **Contexte et déclencheur** : un membre de l'équipe doit lire les résultats ou
  récupérer le rapport, sans lancer de test.
- **Objectif** : voir les failles et le rapport sans rien modifier.
- **Préconditions** : rôle Lecteur ; au moins un test terminé.
- **Déroulé** : C7, C8, C10.
- **Résultat attendu** : il lit les failles, leurs preuves et télécharge le
  rapport.
- **Critère de réussite** : il trouve un test donné et son rapport sans aide.

## Sources

- ISO 9241-210:2019, _Human-centred design for interactive systems_ :
  <https://www.iso.org/standard/77520.html>
- [Parcours utilisateur](parcours-utilisateur.md)
