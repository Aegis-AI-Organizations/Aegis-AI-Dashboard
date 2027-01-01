# Parcours utilisateur · Aegis

Ce document décrit le parcours du produit Aegis une fois terminé, de l'ouverture
du compte d'un client jusqu'à la correction de ses failles et au rapport. Un
agent installé chez le client remonte la topologie de son infrastructure. Une
copie isolée de cette infrastructure est attaquée par des agents IA. La
plateforme livre les failles prouvées, avec leur correction.

Les situations d'usage qui s'appuient sur ce parcours sont décrites dans
[Scénarios d'usage](scenarios-usage.md).

## Méthode

Carte du parcours client du Nielsen Norman Group (phases, actions, points de
contact, attendu), dans une démarche de conception centrée sur l'utilisateur
(ISO 9241-210) : ce parcours cible sera confronté aux tests utilisateurs.

## Rôles

| Fonction                       | Rôle dans Aegis      | Ce qu'il fait                                                                   |
| ------------------------------ | -------------------- | ------------------------------------------------------------------------------- |
| Opérateur Aegis                | Administrateur Aegis | Ouvre le compte d'un client, gère son crédit, l'assiste en cas de blocage       |
| Responsable sécurité du client | Propriétaire         | Invite son équipe, lance les tests, décide des corrections, transmet le rapport |
| Ingénieur du client            | Opérateur            | Installe l'agent, lance des tests, applique les corrections                     |
| Membre en lecture              | Lecteur              | Consulte les résultats et le rapport                                            |

## Vue d'ensemble

Le parcours du client suit cinq phases. Le crédit et l'assistance de l'équipe
Aegis l'accompagnent du début à la fin.

1. **Ouverture du compte** : A1, C1, C2.
2. **Installation** : C3, C4.
3. **Test** : C5, C6.
4. **Résultats et correction** : C7, C8, C9.
5. **Restitution** : C10.

En continu : suivi du crédit (A2, C11) et assistance (A3).

## Parcours de l'équipe Aegis

| Étape | Action                       | Point de contact                             | Attendu                                                                                                                                          |
| ----- | ---------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| A1    | Ouvrir le compte d'un client | Opérations › Entreprises                     | L'entreprise est créée, le responsable sécurité reçoit son invitation, le crédit initial est attribué. L'opérateur voit si le compte est activé. |
| A2    | Gérer le crédit d'un client  | Opérations › Facturation                     | L'opérateur voit le solde et la consommation du client, et l'ajuste avec un motif visible des deux côtés.                                        |
| A3    | Assister un client           | Opérations › Agents clients, Journal d'audit | L'opérateur voit les agents du client et l'historique des actions, renvoie une invitation expirée, remplace ou révoque un jeton d'agent.         |

## Parcours du client

| Phase                   | Étape | Acteur               | Action                    | Point de contact                              | Attendu                                                                                                                                                                                                                                                                   |
| ----------------------- | ----- | -------------------- | ------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ouverture du compte     | C1    | Responsable sécurité | Activer son compte        | E-mail d'invitation, page d'activation        | Il choisit son mot de passe et arrive connecté sur la vue d'ensemble. Un lien expiré se renvoie sans contacter Aegis.                                                                                                                                                     |
| Ouverture du compte     | C2    | Responsable sécurité | Inviter son équipe        | Équipe                                        | Chaque membre est invité par e-mail avec le rôle de sa fonction et ne voit que les pages de ce rôle.                                                                                                                                                                      |
| Installation            | C3    | Ingénieur            | Installer l'agent         | Vue d'ensemble (premiers pas), Infrastructure | La commande d'installation est prête à copier, avec le jeton déjà inclus. Les systèmes pris en charge sont indiqués. L'agent apparaît connecté dès son premier contact.                                                                                                   |
| Installation            | C4    | Responsable sécurité | Vérifier l'infrastructure | Infrastructure (topologie)                    | Les hôtes, conteneurs et connexions remontés par l'agent sont affichés. Il reconnaît son infrastructure et repère ce qu'il veut tester.                                                                                                                                   |
| Test                    | C5    | Responsable sécurité | Lancer un test            | Analyses                                      | Il choisit les cibles dans la topologie, voit le coût estimé et son solde, puis confirme.                                                                                                                                                                                 |
| Test                    | C6    | Responsable sécurité | Suivre le test            | Analyses                                      | Les étapes sont nommées en langage clair, avec le temps passé : copie isolée de l'infrastructure, reconnaissance, attaque par les agents IA, analyse, rapport, suppression de la copie. Un échec est expliqué, avec une action proposée (relancer, contacter le support). |
| Résultats et correction | C7    | Responsable sécurité | Prioriser les failles     | Vulnérabilités                                | Toutes les failles ouvertes, tous tests confondus, sont triées par gravité puis par niveau de preuve (exploitée, détectée, non vérifiée), et filtrables par gravité, statut et ressource.                                                                                 |
| Résultats et correction | C8    | Responsable sécurité | Comprendre l'attaque      | Détail d'une faille                           | Il lit la preuve (charge utilisée, données obtenues) et le compte rendu de l'agent IA qui a mené l'attaque.                                                                                                                                                               |
| Résultats et correction | C9    | Ingénieur            | Corriger                  | Détail d'une faille, Analyses                 | Il applique la correction proposée, passe la faille au statut « corrigée » ou « acceptée », et relance un test sur la cible pour vérifier.                                                                                                                                |
| Restitution             | C10   | Responsable sécurité | Transmettre le rapport    | Rapports, fin du suivi d'un test              | Le rapport PDF est accessible dès la fin du test. Il présente les failles, leurs preuves et leurs corrections, et se lit sans accès à Aegis.                                                                                                                              |
| En continu              | C11   | Responsable sécurité | Suivre son crédit         | Facturation                                   | Il voit son solde, la consommation de chaque test et l'historique des mouvements.                                                                                                                                                                                         |

## Sources

- Nielsen Norman Group, _Journey Mapping 101_ :
  <https://www.nngroup.com/articles/journey-mapping-101/>
- ISO 9241-210:2019, _Human-centred design for interactive systems_ :
  <https://www.iso.org/standard/77520.html>
