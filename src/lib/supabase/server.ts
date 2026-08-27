/**
 * Cliente Supabase para Server Components, Server Actions e Route Handlers.
 *
 * É uma FUNÇÃO, nunca uma constante no escopo do módulo, e isso não é estilo.
 * No App Router `cookies()` é assíncrono e resolve por request. Um cliente
 * construído no topo do arquivo captura o cookie do primeiro request e o reusa
 * nos seguintes, o que num app de duas pessoas significa uma delas abrir o app
 * e ver a conta da outra.
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

import type { Database } from '@/lib/db/types';

export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Component não pode escrever cookie. O refresh de sessão
            // acontece no proxy, então ignorar aqui é seguro.
          }
        },
      },
    },
  );
}
