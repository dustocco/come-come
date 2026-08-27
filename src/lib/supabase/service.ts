/**
 * Cliente com service role. IGNORA RLS POR COMPLETO.
 *
 * O `import 'server-only'` da primeira linha não é decorativo: ele faz o BUILD
 * FALHAR se este módulo for importado de um componente de cliente. É garantia de
 * compilação em vez de garantia de revisão de código, que é o tipo de proteção
 * que continua funcionando às onze da noite.
 *
 * Usar apenas para: seed de migration, script de criação de casa, e teste de RLS
 * (que precisa criar as contas de teste). Nunca para atender request de usuário.
 */

import 'server-only';

import { createClient } from '@supabase/supabase-js';

import type { Database } from '@/lib/db/types';

export function createServiceSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!key) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY ausente. Ela nunca deve ter prefixo NEXT_PUBLIC_.',
    );
  }

  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
