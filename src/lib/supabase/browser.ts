/**
 * Cliente Supabase para componente de cliente.
 *
 * Usa a chave anônima, que é pública por desenho: a fronteira de segurança está
 * na policy de RLS do banco, não no segredo da chave.
 *
 * Lembrete da pegadinha herdada do mala-40, agora na versão Next: `NEXT_PUBLIC_*`
 * é embutida em tempo de COMPILAÇÃO, não lida em runtime. Trocar a variável na
 * Vercel sem redeploy não muda nada, e o app fica mudo sem erro nenhum. Cadastrar
 * as variáveis antes do primeiro deploy, e redeployar sempre que trocar.
 */

import { createBrowserClient } from '@supabase/ssr';

import type { Database } from '@/lib/db/types';

export function createBrowserSupabase() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
