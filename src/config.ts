declare global {
  interface Window {
    __RUNTIME_CONFIG__?: {
      API_GATEWAY_URL?: string;
      DOCS_BASE_URL?: string;
      INSTALL_BASE_URL?: string;
    };
  }
}

export const config = {
  apiGatewayUrl:
    window.__RUNTIME_CONFIG__?.API_GATEWAY_URL ||
    import.meta.env.VITE_API_URL ||
    "/api",
  installBaseUrl: (
    window.__RUNTIME_CONFIG__?.INSTALL_BASE_URL ||
    import.meta.env.VITE_INSTALL_URL ||
    "https://api.aegis-ai.fr"
  ).replace(/\/+$/, ""),
  docsBaseUrl:
    window.__RUNTIME_CONFIG__?.DOCS_BASE_URL ||
    import.meta.env.VITE_DOCS_URL ||
    "https://aegis-ai-organizations.github.io/Aegis-AI-Documentation",
};
