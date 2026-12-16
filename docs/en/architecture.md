# Dashboard Architecture

The **Aegis AI Dashboard** is the web console for security analysts and organization owners. It is a single-page application built with **React 19** and **Vite 7**, and it talks to the platform only through the REST and SSE endpoints of the Gateway.

## Technical Stack

| Component         | Technology                                               |
| ----------------- | -------------------------------------------------------- |
| UI library        | React 19, React Router 7                                 |
| Build tooling     | Vite 7, TypeScript, Panda CSS                            |
| State             | Zustand 5 for authentication; hook-local state elsewhere |
| HTTP              | Axios with custom hooks (no React Query)                 |
| Real-time         | Server-Sent Events plus polling                          |
| Graphs and charts | `@xyflow/react`, Recharts                                |

## Authentication and session

- Login is **email and password** through `POST /api/auth/login`; there is no OIDC or PKCE flow.
- The access JWT is kept in memory only and is not written to localStorage or sessionStorage. The refresh token is an HTTP-only cookie.
- On reload, the app restores the session through `/auth/refresh`, then `/auth/me`.
- The `Secure` attribute of the refresh cookie depends on the Gateway's release mode. See [API authentication](../API/authentication.md).

## Real-time scans

1. A scan is created with `POST /api/scans`.
2. The Dashboard opens `EventSource` streams (`/api/scans/stream`, per-scan streams) and **also polls every 2.5 seconds**; SSE and polling coexist.
3. SSE events update hook-local state. There is no global Zustand scan store, and the Dashboard does not stream arbitrary worker logs.
4. On reload the scan list is loaded again; do not assume exact recovery of every active scan.

The access JWT is appended to the SSE URL, and that URL is logged without a development-only guard. Treat browser console exports and proxy logs as sensitive.

## Role-restricted routes

Routes are restricted by role: billing for owner, admin, superadmin and billing roles; audit for superadmin and owner; **Company Settings for the owner only**.

## Company Settings

The owner manages the organization from `src/pages/CompanySettings.tsx`:

- reads the profile through `GET /api/companies/me`;
- saves name, size and type through `PUT /api/companies/me`. The avatar cannot be changed there.
