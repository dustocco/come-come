import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Renova a sessão do Supabase a cada request e protege as rotas do app.
 *
 * Em Next 16 este arquivo se chama `proxy.ts` e exporta `proxy`. O antigo
 * `middleware.ts` está deprecado e só continua funcionando por compatibilidade.
 *
 * Por que a renovação mora aqui: Server Component não consegue escrever cookie.
 * Se o refresh do token dependesse deles, a sessão morreria em silêncio depois
 * de uma hora e o usuário seria deslogado sem entender por quê. O proxy roda
 * antes da renderização e escreve o cookie novo na resposta.
 *
 * Cuidado ao mexer: `supabase.auth.getUser()` precisa ser chamado, e a resposta
 * devolvida precisa ser a mesma que recebeu os cookies. Trocar a resposta no
 * meio descarta o token renovado e produz um logout aleatório difícil de
 * reproduzir.
 */

const ROTAS_PUBLICAS = ["/login", "/auth"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const ehPublica = ROTAS_PUBLICAS.some(
    (rota) => pathname === rota || pathname.startsWith(`${rota}/`),
  );

  if (!user && !ehPublica) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    // Guarda para onde a pessoa queria ir, e volta para lá depois do login.
    destino.searchParams.set("proximo", pathname);
    return NextResponse.redirect(destino);
  }

  if (user && pathname === "/login") {
    const destino = request.nextUrl.clone();
    destino.pathname = "/";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Tudo, menos arquivo estático e imagem. O manifest e os ícones ficam de
     * fora porque o navegador os busca sem cookie ao instalar o PWA: passá-los
     * pelo proxy provocaria um redirect para /login no meio da instalação.
     */
    "/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest).*)",
  ],
};
