import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

/*
 * Fictional API for `npm run dev:demo`: browse every screen without a backend.
 * Development server only, never part of the build. All data is made up.
 * Sign-in: any password. An email starting with "ops" opens the Aegis team view,
 * one starting with "nouveau" a client without agent nor scan, others the client view.
 */

const ago = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();
const H = 60;
const D = 24 * H;

type Persona = "client" | "ops" | "nouveau";
const PEOPLE: Record<Persona, Record<string, string>> = {
  client: {
    id: "u-camille",
    name: "Camille Roux",
    email: "camille@novapay.example",
    company_id: "c-nova",
    role: "owner",
  },
  ops: {
    id: "u-ops",
    name: "Alex Martin",
    email: "ops@aegis.example",
    company_id: "c-aegis",
    role: "superadmin",
  },
  nouveau: {
    id: "u-nouveau",
    name: "Sacha Petit",
    email: "nouveau@lumen.example",
    company_id: "c-lumen",
    role: "owner",
  },
};

const companies = [
  { id: "c-nova", name: "Nova Pay", owner_email: "camille@novapay.example" },
  { id: "c-lumen", name: "Lumen Santé", owner_email: "sacha@lumen.example" },
  { id: "c-helio", name: "Hélio Logistique", owner_email: "it@helio.example" },
].map((c) => ({ ...c, deployment_token: "" }));

const users = [
  [
    "u-camille",
    "Camille Roux",
    "camille@novapay.example",
    "owner",
    true,
    "c-nova",
  ],
  [
    "u-jules",
    "Jules Fabre",
    "jules@novapay.example",
    "operateur",
    true,
    "c-nova",
  ],
  ["u-ines", "Inès Morel", "ines@novapay.example", "operateur", true, "c-nova"],
  ["u-theo", "Théo Garnier", "theo@novapay.example", "viewer", false, "c-nova"],
  ["u-sacha", "Sacha Petit", "sacha@lumen.example", "owner", true, "c-lumen"],
  ["u-lou", "Lou Bernard", "it@helio.example", "owner", true, "c-helio"],
].map(([id, name, email, role, is_active, company_id]) => ({
  id,
  name,
  email,
  role,
  is_active,
  company_id,
}));

const agents = [
  {
    id: "ag-1",
    company_id: "c-nova",
    name: "prod-paris-01",
    status: "RUNNING",
    last_seen: ago(1),
    created_at: ago(60 * D),
  },
  {
    id: "ag-2",
    company_id: "c-nova",
    name: "prod-paris-02",
    status: "RUNNING",
    last_seen: ago(2),
    created_at: ago(58 * D),
  },
  {
    id: "ag-3",
    company_id: "c-nova",
    name: "staging-lyon",
    status: "OFFLINE",
    last_seen: ago(3 * D),
    created_at: ago(30 * D),
  },
  {
    id: "ag-4",
    company_id: "c-helio",
    name: "helio-entrepot",
    status: "RUNNING",
    last_seen: ago(4),
    created_at: ago(12 * D),
  },
];

const scan = (
  id: string,
  label: string,
  status: string,
  start: number,
  end?: number,
) => ({
  id,
  temporal_workflow_id: `pentest-${id}`,
  target_image: "topology:all",
  target_label: label,
  status,
  started_at: ago(start),
  completed_at: end === undefined ? undefined : ago(end),
  company_name: "Nova Pay",
});
const scans = [
  scan("7f3a91c2-demo", "api-paiement, base-clients", "ATTACKING", 14),
  scan("5be20d74-demo", "Topologie complète", "COMPLETED", 2 * D, 2 * D - 46),
  scan("91cc4e08-demo", "portail-client", "COMPLETED", 5 * D, 5 * D - 31),
  scan("c20a7715-demo", "file-evenements", "FAILED", 8 * D, 8 * D - 4),
  scan("e8846f31-demo", "Topologie complète", "COMPLETED", 16 * D, 16 * D - 52),
];

const vulnerabilities = [
  {
    id: "v-1",
    vuln_type: "SQL Injection",
    severity: "CRITICAL",
    target_endpoint: "/api/v1/factures?id=",
    description:
      "Le paramètre id est inséré tel quel dans une requête SQL. Un attaquant peut lire toute la base clients.",
    source: "worker-pentest",
    proof_level: "exploited",
    remediation:
      "Utilisez une requête préparée :\n\ndb.query('SELECT * FROM factures WHERE id = $1', [id])\n\nPuis limitez les droits du compte SQL à la lecture des tables utiles.",
  },
  {
    id: "v-2",
    vuln_type: "Broken Access Control",
    severity: "HIGH",
    target_endpoint: "/api/v1/comptes/{id}",
    description:
      "Un utilisateur connecté peut lire le compte d'un autre en changeant l'identifiant.",
    source: "agent-crew",
    proof_level: "exploited",
    remediation:
      "Vérifiez côté serveur que le compte demandé appartient à l'utilisateur connecté.",
  },
  {
    id: "v-3",
    vuln_type: "Cross-Site Scripting (XSS)",
    severity: "MEDIUM",
    target_endpoint: "/recherche?q=",
    description:
      "Le terme recherché est affiché sans échappement dans la page de résultats.",
    source: "worker-pentest",
    proof_level: "detected",
    remediation: "Échappez la valeur avant de l'afficher.",
  },
  {
    id: "v-4",
    vuln_type: "Missing Rate Limiting",
    severity: "LOW",
    target_endpoint: "/api/v1/connexion",
    description: "Aucune limite sur le nombre d'essais de mot de passe.",
    source: "agent-crew",
    proof_level: "unverified",
  },
  {
    id: "v-5",
    vuln_type: "Server Version Disclosure",
    severity: "INFO",
    target_endpoint: "/",
    description: "L'en-tête Server expose la version exacte de nginx.",
    source: "worker-pentest",
    proof_level: "detected",
  },
].map((v) => ({ ...v, discovered_at: ago(2 * D - 20) }));

const container = (
  id: string,
  name: string,
  image: string,
  host_id: string,
  port: number,
) => ({
  id,
  name,
  image,
  host_id,
  ports: [{ container_port: port, host_port: port, protocol: "tcp" }],
  processes: [{ pid: 1, name: image.split(":")[0], user: "root" }],
  env: { NODE_ENV: "production", LOG_LEVEL: "info" },
});
const topology = {
  hosts: [
    {
      id: "h-1",
      hostname: "prod-paris-01",
      ip_addresses: ["10.0.1.11"],
      containers: [
        container("ct-api", "api-paiement", "novapay/api:2.8.1", "h-1", 8080),
        container("ct-web", "portail-client", "nginx:1.25", "h-1", 443),
        container("ct-cache", "cache-sessions", "redis:7.2", "h-1", 6379),
      ],
    },
    {
      id: "h-2",
      hostname: "prod-paris-02",
      ip_addresses: ["10.0.1.12"],
      containers: [
        container("ct-db", "base-clients", "postgres:16", "h-2", 5432),
        container("ct-bus", "file-evenements", "rabbitmq:3.13", "h-2", 5672),
      ],
    },
  ],
  edges: [
    { source: "ct-web", target: "ct-api", port: 8080 },
    { source: "ct-api", target: "ct-db", port: 5432 },
    { source: "ct-api", target: "ct-cache", port: 6379 },
    { source: "ct-api", target: "ct-bus", port: 5672 },
  ],
};

// The "nodes" form of the API, the one that carries network links.
const topologyGraph = {
  nodes: topology.hosts.flatMap(({ containers, ...host }) => [
    { ...host, kind: "host", label: host.hostname },
    ...containers.map((c) => ({ ...c, kind: "container", label: c.name })),
  ]),
  edges: topology.edges,
};

const ledger = [
  {
    id: "l-1",
    amount: -40,
    reason: "Scan de la topologie complète",
    scan_id: "5be20d74-demo",
    created_at: ago(2 * D),
  },
  {
    id: "l-2",
    amount: -15,
    reason: "Scan de portail-client",
    scan_id: "91cc4e08-demo",
    created_at: ago(5 * D),
  },
  {
    id: "l-3",
    amount: 500,
    reason: "Recharge mensuelle",
    created_at: ago(10 * D),
  },
  {
    id: "l-4",
    amount: -40,
    reason: "Scan de la topologie complète",
    scan_id: "e8846f31-demo",
    created_at: ago(16 * D),
  },
];

const ACTIONS = [
  ["START_SCAN", "SCAN", "7f3a91c2-demo-scan", "u-camille"],
  ["CREATE_USER", "USER", "u-ines-novapay-01", "u-camille"],
  ["UPDATE_USER_ROLE", "USER", "u-jules-novapay", "u-camille"],
  ["DEACTIVATE_USER", "USER", "u-theo-novapay-1", "u-camille"],
  ["STOP_SCAN", "SCAN", "c20a7715-demo-scan", "u-jules"],
  ["CREATE_COMPANY", "COMPANY", "c-nova-pay-0001", "u-ops"],
];
const logs = Array.from({ length: 24 }, (_, i) => {
  const [action, target_type, target_id, user_id] = ACTIONS[i % ACTIONS.length];
  return {
    id: `log-${i}`,
    user_id,
    company_id: "c-nova",
    action,
    target_type,
    target_id,
    details: JSON.stringify({ target_id, origine: "console" }),
    ip_address: `ipv4:192.0.2.${10 + i}:54558`,
    timestamp: ago(i * 7 * H + 14),
  };
});

const stats = () =>
  Array.from({ length: 30 }, (_, i) => ({
    date: ago((29 - i) * D).slice(0, 10),
    total_consumed: [0, 0, 15, 0, 40, 0, 0, 25][i % 8],
  }));

const company = {
  ...companies[0],
  member_count: 4,
  org_size: "ORGANIZATION_SIZE_51_200",
  org_type: "ORGANIZATION_TYPE_FINANCIAL_SERVICES",
  token_balance: 1280,
};

const readBody = (req: IncomingMessage) =>
  new Promise<Record<string, string>>((resolve) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try {
        resolve(JSON.parse(raw || "{}"));
      } catch {
        resolve({});
      }
    });
  });

export const mockApi = (): Plugin => {
  let persona: Persona = "client";

  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? "/", "http://demo");
    const path = url.pathname;
    const method = req.method ?? "GET";
    const send = (data: unknown, status = 200) => {
      res.statusCode = status;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
    };

    if (path.endsWith("/stream")) {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      });
      res.write(": demo\n\n");
      return;
    }

    const body = method === "GET" ? {} : await readBody(req);
    const search = (url.searchParams.get("search") ?? "").toLowerCase();
    const companyId = url.searchParams.get("company_id");
    const fresh = persona === "nouveau";
    const mine = PEOPLE[persona].company_id;

    if (path === "/auth/login") {
      const email = body.email ?? "";
      // Settings re-checks the current password through this route.
      if (email !== PEOPLE[persona].email)
        persona = email.startsWith("ops")
          ? "ops"
          : email.startsWith("nouveau")
            ? "nouveau"
            : "client";
      return send({ access_token: "demo", user: PEOPLE[persona] });
    }
    if (path === "/auth/refresh" || path === "/auth/setup-password")
      return send({
        access_token: "demo",
        user: PEOPLE[persona],
        agent_token:
          path === "/auth/setup-password" ? "ag_demo_0000_fictif" : undefined,
      });
    if (path === "/auth/me") return send(PEOPLE[persona]);
    if (path === "/users/me/profile" && method === "PUT") {
      Object.assign(PEOPLE[persona], body);
      return send({});
    }
    if (path === "/users/me/email" && method === "PUT") {
      PEOPLE[persona].email = body.email;
      return send({});
    }

    if (path === "/agents/status") {
      const list = fresh
        ? []
        : agents.filter((a) => persona === "ops" || a.company_id === mine);
      const active = list.filter((a) => a.status === "RUNNING").length;
      return send({
        total_agents: list.length,
        active_agents: active,
        inactive_agents: list.length - active,
        last_seen: list[0]?.last_seen ?? null,
      });
    }
    if (path === "/agents")
      return send({
        agents: agents.filter((a) => a.company_id === (companyId ?? mine)),
      });
    if (path.endsWith("/agent-token/rotate"))
      return send({ agent_token: "ag_demo_0000_fictif" });

    if (path === "/scans" && method === "POST") {
      const created = scan(
        `${Math.random().toString(16).slice(2, 10)}-demo`,
        body.target_label,
        "PENDING",
        0,
      );
      scans.unshift(created);
      const steps = [
        "PROVISIONING",
        "RECONNAISSANCE",
        "ATTACKING",
        "ANALYZING",
        "GENERATING_REPORT",
        "CLEANING_UP",
        "COMPLETED",
      ];
      steps.forEach((status, i) =>
        setTimeout(
          () => {
            created.status = status;
            if (status === "COMPLETED") created.completed_at = ago(0);
          },
          (i + 1) * 5000,
        ),
      );
      return send({
        scan_id: created.id,
        temporal_workflow_id: created.temporal_workflow_id,
        status: "PENDING",
      });
    }
    if (path === "/scans") return send(fresh ? [] : scans);
    const scanMatch = path.match(/^\/scans\/([^/]+)(\/\w+)?$/);
    if (scanMatch) {
      const found = scans.find((s) => s.id === scanMatch[1]);
      if (!found) return send({ error: "Scan introuvable" }, 404);
      if (scanMatch[2] === "/vulnerabilities")
        return send(found.status === "COMPLETED" ? vulnerabilities : []);
      if (scanMatch[2] === "/report")
        return send({ error: "Pas de rapport en démonstration" }, 404);
      return send(found);
    }
    if (/^\/vulnerabilities\/[^/]+\/evidences$/.test(path)) {
      const id = path.split("/")[2];
      return send([
        {
          id: `e-${id}`,
          vulnerability_id: id,
          payload_used:
            id === "v-1"
              ? "GET /api/v1/factures?id=1' OR '1'='1"
              : "Requête envoyée par l'agent de test",
          loot_data:
            id === "v-1"
              ? {
                  lignes_lues: 3,
                  extrait: [
                    { id: 1, client: "client-fictif-1" },
                    { id: 2, client: "client-fictif-2" },
                  ],
                }
              : { statut: 200 },
          captured_at: ago(2 * D - 20),
        },
      ]);
    }
    if (path.includes("topology"))
      return send(fresh ? { hosts: [], edges: [] } : topologyGraph);

    if (path === "/companies/me") {
      if (method === "PUT") Object.assign(company, body);
      return send(company);
    }
    if (path === "/companies/onboard")
      return send({
        company_id: "c-demo",
        owner_id: "u-demo",
        deployment_token: "dep_demo_0000_fictif",
      });
    if (path === "/companies" || path === "/admin/companies")
      return send(
        companies.filter(
          (c) =>
            (persona === "ops" || c.id === mine) &&
            c.name.toLowerCase().includes(search),
        ),
      );

    const userMatch = path.match(/^(?:\/admin)?\/users\/(u-[^/]+)/);
    if (userMatch) {
      const index = users.findIndex((u) => u.id === userMatch[1]);
      if (index >= 0 && method === "DELETE") users.splice(index, 1);
      else if (index >= 0) Object.assign(users[index], body);
      return send({});
    }
    if (method === "GET" && (path === "/users" || path === "/admin/users"))
      return send(
        users.filter(
          (u) =>
            u.company_id === (companyId ?? mine) &&
            `${u.name} ${u.email}`.toLowerCase().includes(search),
        ),
      );

    if (path.endsWith("/billing/balance"))
      return send({ company_id: mine, balance: 1280 });
    if (path.endsWith("/billing/ledger")) return send({ entries: ledger });
    if (path.endsWith("/billing/stats")) return send({ days: stats() });
    if (path === "/admin/audit-logs") return send({ logs, total: logs.length });

    return method === "GET"
      ? send({ error: "Route absente de la démonstration" }, 404)
      : send({});
  };

  return {
    name: "aegis-mock-api",
    apply: "serve",
    config: () => ({
      define: { "import.meta.env.VITE_API_URL": JSON.stringify("/api") },
    }),
    configureServer(server) {
      server.middlewares.use("/api", (req, res) => void handle(req, res));
    },
  };
};
