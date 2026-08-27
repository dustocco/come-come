/**
 * Escopo da sessão: quem é o usuário e a que casa ele pertence.
 *
 * Resolvido uma vez por request e passado adiante, em vez de cada função de db
 * redescobrir a casa.
 *
 * O `SemCasaError` existe por um modo de falha específico e muito provável nesta
 * v1: as contas são criadas à mão no painel do Supabase, então uma conta criada
 * sem rodar o script de seed produz um usuário logado que não vê absolutamente
 * nada, em nenhuma tela, sem erro nenhum, porque RLS nega devolvendo zero linhas.
 * A interface precisa dizer "sua conta não está ligada a nenhuma casa" em vez de
 * mostrar quatro telas vazias.
 */

import { createServerSupabase } from '@/lib/supabase/server';

export interface SessionScope {
  userId: string;
  email: string | undefined;
  householdId: string;
  role: 'owner' | 'member';
  sharesData: boolean;
}

export class NaoAutenticadoError extends Error {
  constructor() {
    super('Sessão ausente ou expirada.');
    this.name = 'NaoAutenticadoError';
  }
}

export class SemCasaError extends Error {
  constructor() {
    super('Sua conta não está ligada a nenhuma casa.');
    this.name = 'SemCasaError';
  }
}

/**
 * Erro para leitura que esperava uma linha e voltou vazia.
 *
 * O nome junta as duas causas de propósito: com RLS ligada não há como o cliente
 * distinguir "não existe" de "existe mas não é seu", porque a policy nega
 * devolvendo zero linhas em vez de erro. Fingir que só a primeira causa existe é
 * o que faz alguém passar a noite depurando o SQL.
 */
export class NaoEncontradoOuSemPermissaoError extends Error {
  constructor(entidade: string) {
    super(`${entidade} não encontrado, ou você não tem acesso a ele.`);
    this.name = 'NaoEncontradoOuSemPermissaoError';
  }
}

export async function getSessionScope(): Promise<SessionScope> {
  const supabase = await createServerSupabase();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new NaoAutenticadoError();
  }

  const { data: membership } = await supabase
    .from('household_members')
    .select('household_id, role, shares_data')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!membership) {
    throw new SemCasaError();
  }

  return {
    userId: user.id,
    email: user.email,
    householdId: membership.household_id as string,
    role: membership.role as 'owner' | 'member',
    sharesData: membership.shares_data as boolean,
  };
}
