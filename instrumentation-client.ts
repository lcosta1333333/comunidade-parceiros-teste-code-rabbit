/**
 * Sentry — Browser / Client Runtime
 *
 * Padrão oficial do Sentry para Next.js 13+ (substitui sentry.client.config.ts).
 * Auto-carregado pelo Next.js do nome `instrumentation-client.ts` na raiz.
 *
 * Ref: https://docs.sentry.io/platforms/javascript/guides/nextjs/
 */

import * as Sentry from "@sentry/nextjs";

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.NODE_ENV,

    // Inclui IP, headers — habilitado por padrão pela Sentry para enriquecer eventos.
    sendDefaultPii: true,

    // Tracing: 100% em dev, 10% em produção.
    tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,

    // Session Replay: 0% sessões normais, 100% sessões com erro.
    // Sobe sample rate de "normais" só se quiser diagnóstico geral de UX.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 1.0,

    // Habilita Sentry Logs — permite Sentry.logger.info/warn/error().
    enableLogs: true,

    integrations: [
      Sentry.replayIntegration({
        maskAllText: true,
        blockAllMedia: true,
      }),
      // Sentry.feedbackIntegration({ colorScheme: "system" }), // habilitar futuro
    ],

    ignoreErrors: [
      "ResizeObserver loop limit exceeded",
      "Non-Error promise rejection captured",
      /^Network request failed/i,
    ],
  });
}

// Captura transições do App Router (navegação client-side).
// Esta export é detectada automaticamente pelo Next.js.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
