import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME } from '@lista-tarefas/contracts';
import { DESTINO_PADRAO, TELAS_DE_CONTA } from '@/lib/retorno';

/**
 * Conveniência, não segurança: olha só se o cookie existe. Quem garante o acesso é a API, que apaga o
 * cookie que já não vale ao responder 401 (sem isso, este redirecionamento andaria em círculo).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const logado = request.cookies.has(SESSION_COOKIE_NAME);

  if (TELAS_DE_CONTA.includes(pathname)) {
    return logado ? NextResponse.redirect(new URL(DESTINO_PADRAO, request.url)) : NextResponse.next();
  }
  if (logado) return NextResponse.next();

  const entrar = new URL('/entrar', request.url);
  entrar.searchParams.set('volta', `${pathname}${search}`);
  return NextResponse.redirect(entrar);
}

/** A API e os arquivos estáticos ficam de fora. */
export const config = {
  matcher: ['/((?!api/|_next/|__nextjs|icon\\.svg|favicon\\.ico).*)'],
};
