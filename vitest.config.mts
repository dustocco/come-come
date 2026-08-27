import { existsSync, readFileSync } from 'node:fs';

import { defineConfig } from 'vitest/config';

/**
 * Carrega `.env.local` para dentro de `process.env` dos testes.
 *
 * Não dá para usar o `loadEnv` do Vite aqui: ele pula `.env.local` de propósito
 * quando o mode é `test`, e o mode do Vitest é exatamente esse. O resultado seria
 * a suíte de RLS se pulando sozinha por "falta de configuração", com o arquivo
 * cheio e ninguém entendendo por quê.
 */
function loadEnvLocal(): Record<string, string> {
  if (!existsSync('.env.local')) return {};

  const env: Record<string, string> = {};
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (match) env[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
  return env;
}

export default defineConfig({
  test: {
    env: loadEnvLocal(),
  },
});
