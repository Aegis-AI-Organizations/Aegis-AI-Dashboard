# Architecture du Dashboard

Le **Dashboard Aegis AI** est la console web des analystes sécurité et des propriétaires d'organisation. C'est une application monopage construite avec **React 19** et **Vite 7**, qui ne parle à la plateforme que via les endpoints REST et SSE de la Gateway.

## Stack technique

| Composant          | Technologie                                                       |
| ------------------ | ----------------------------------------------------------------- |
| Bibliothèque UI    | React 19, React Router 7                                          |
| Outils de build    | Vite 7, TypeScript, Panda CSS                                     |
| État               | Zustand 5 pour l'authentification ; état local aux hooks ailleurs |
| HTTP               | Axios avec des hooks maison (pas de React Query)                  |
| Temps réel         | Server-Sent Events et polling                                     |
| Graphes et courbes | `@xyflow/react`, Recharts                                         |

## Authentification et session

- La connexion se fait par **e-mail et mot de passe** via `POST /api/auth/login` ; il n'y a pas de flux OIDC ni PKCE.
- Le JWT d'accès est conservé en mémoire uniquement, sans écriture dans localStorage ni sessionStorage. Le refresh token est un cookie HTTP-only.
- Au rechargement, l'application restaure la session via `/auth/refresh`, puis `/auth/me`.
- L'attribut `Secure` du cookie de refresh dépend du mode release de la Gateway. Voir [l'authentification API](../API/authentication.md).

## Scans en temps réel

1. Un scan est créé avec `POST /api/scans`.
2. Le Dashboard ouvre des flux `EventSource` (`/api/scans/stream`, flux par scan) et **interroge aussi toutes les 2,5 secondes** ; SSE et polling coexistent.
3. Les événements SSE mettent à jour un état local aux hooks. Il n'existe pas de store Zustand global des scans, et le Dashboard ne diffuse pas de logs de workers arbitraires.
4. Au rechargement, la liste des scans est rechargée ; ne supposez pas une récupération exacte de chaque scan actif.

Le JWT d'accès est ajouté à l'URL SSE, et cette URL est journalisée sans garde réservée au développement. Considérez les exports de console navigateur et les logs de proxy comme sensibles.

## Routes restreintes par rôle

Les routes sont restreintes par rôle : facturation pour owner, admin, superadmin et rôles de facturation ; audit pour superadmin et owner ; **Paramètres de l'entreprise pour le owner uniquement**.

## Paramètres de l'entreprise

Le owner gère l'organisation depuis `src/pages/CompanySettings.tsx` :

- lecture du profil via `GET /api/companies/me` ;
- enregistrement du nom, de la taille et du type via `PUT /api/companies/me`. L'avatar ne peut pas y être modifié.
