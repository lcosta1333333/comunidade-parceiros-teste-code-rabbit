import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

/**
 * Proxy para controle de acesso (Staging) e refresh de sessão (Supabase)
 * Next.js 16: middleware.ts → proxy.ts com função chamada 'proxy'
 */
export async function proxy(request: NextRequest) {
  const stagingToken = process.env.STAGING_ACCESS_TOKEN;
  
  // 0. Ignora proteção de staging no localhost para evitar loops de 401 no dev
  const isLocalhost = request.nextUrl.hostname === 'localhost';

  // 1. Lógica de Proteção de Staging
  if (stagingToken && !isLocalhost) {
    const { searchParams } = new URL(request.url);
    const tokenFromUrl = searchParams.get('staging_access');
    const tokenFromCookie = request.cookies.get('staging_access')?.value;

    // Se o token correto veio pela URL, define o cookie e redireciona (limpa a URL)
    if (tokenFromUrl === stagingToken) {
      const response = NextResponse.redirect(new URL(request.nextUrl.pathname, request.url));
      response.cookies.set('staging_access', stagingToken, {
        maxAge: 60 * 60 * 24 * 7, // 7 dias
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
      });
      return response;
    }

    // Se não tiver o cookie correto, bloqueia o acesso
    if (tokenFromCookie !== stagingToken) {
      return new NextResponse(
        `<html>
          <head><title>Acesso Restrito | Comunidade PP</title></head>
          <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f4f4f5;">
            <div style="background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); max-width: 400px; text-align: center;">
              <h1 style="color: #18181b; margin-bottom: 1rem;">Homologação 🌿</h1>
              <p style="color: #71717a; line-height: 1.5;">Este ambiente é restrito para testes internos. Por favor, utilize o link de acesso autorizado.</p>
              <div style="margin-top: 2rem; font-size: 0.875rem; color: #a1a1aa;">🛡️ Ambiente Protegido</div>
            </div>
          </body>
        </html>`,
        {
          status: 401,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        }
      );
    }
  }

  // 2. Lógica de Sessão Supabase (Refresh JWT)
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets (svg, png, etc)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
