/**
 * Sentry — Server-Side Registration Hook
 *
 * Auto-carregado pelo Next.js. Despacha a config correta baseado em NEXT_RUNTIME.
 * Estável em Next.js >= 14.0.4. Ref:
 * https://docs.sentry.io/platforms/javascript/guides/nextjs/
 */

import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Captura automática de erros não tratados em rotas server-side
// (route handlers, server actions, server components). Requer @sentry/nextjs >= 8.28.0.
// Atualmente em 10.52.0 — supported.
export const onRequestError = Sentry.captureRequestError;
