# Come Come, regras para agentes

App pessoal de nutrição para as duas pessoas de uma casa. PWA instalável.
Antes de implementar qualquer coisa, ler [ARCHITECTURE.md](ARCHITECTURE.md) e
[DATA-MODEL.md](DATA-MODEL.md).

Este é o primeiro projeto do autor com backend, auth e RLS. Quando algo aqui
parecer excesso de cuidado, é porque é: o custo de aprender RLS errado é uma base
pública, e o custo de aprender modelagem de histórico errado é um app de nutrição
que muda o passado em silêncio.

> O `next dev` escreve um bloco `nextjs-agent-rules` no topo deste arquivo e o
> recria sozinho quando removido. Ele vale, é só ignorar a formatação dele.

## Nunca fazer sem confirmação explícita

- Criar repositório remoto, projeto Supabase ou projeto Vercel
- Trocar de stack ou alterar a arquitetura
- Adicionar dependência pesada
- Escrever migration destrutiva, ou remover dado
- Mudar o modelo de autorização
- Afrouxar uma policy de RLS

## Antes de implementar uma funcionalidade

1. Verificar a arquitetura e o modelo existentes
2. Reusar o padrão já usado no projeto em vez de criar um paralelo
3. Verificar o impacto em policy de RLS
4. Criar ou atualizar teste
5. Implementar
6. Testar
7. Documentar a decisão quando ela não for óbvia

## Invariantes que não se negociam

**Autorização**

- RLS ligada em toda tabela. Tabela nova sem policy fica inacessível, e isso é o
  comportamento correto
- Autorização no banco, nunca em `if` de frontend
- **Nunca `using (true)` numa tabela com dado de usuário**, nem "temporariamente
  para destravar". É o atalho que se toma quando uma query volta vazia, e é como
  projeto de duas pessoas vira base pública. A única ocorrência legítima no
  projeto é `nutrient_reference_values`, que é tabela de referência publicada
- **`with (security_invoker = true)` em toda view.** Sem isso a view ignora a RLS
  das tabelas de baixo e entrega o dado de um usuário para o outro, sem erro. É o
  furo mais silencioso do stack Supabase
- `SUPABASE_SERVICE_ROLE_KEY` só em código de servidor. Nunca com prefixo
  `NEXT_PUBLIC_`, nunca em componente de cliente. `src/lib/supabase/service.ts`
  começa com `import 'server-only'`, que faz o build falhar se alguém importar de
  um componente cliente
- **Cliente Supabase de servidor é construído por request, nunca no escopo do
  módulo.** `cookies()` é assíncrono no App Router; um singleton no topo do
  arquivo faz a sessão do primeiro request vazar para o segundo, o que aqui
  significa um morador ver a conta do outro

**Modelagem**

- `numeric`, nunca `float`. Arredondamento acontece na renderização, jamais no
  armazenamento
- `text` com `check`, nunca `create type as enum`
- Soft delete: `deleted_at`, e **todo índice único carrega
  `where deleted_at is null`**. Sem isso, apagar e recriar viola a unicidade
  contra uma linha morta
- Com soft delete, "apagar" é um `update`. A permissão que importa é a de update,
  e a ausência de policy de `delete` é a proteção
- `created_at`, `updated_at`, `created_by` em tudo
- **A data da refeição vem do cliente, no fuso local. O banco nunca deriva data de
  `now()`.** Uma ceia às 22h em Brasília é 01h UTC do dia seguinte
- Migration versionada em arquivo, aplicada por `npm run db:push`. Mudança de
  schema pelo painel do Supabase sem migration correspondente é dívida imediata.
  O SQL Editor serve para ler, não para escrever schema

**Camadas**

- Componente não fala com banco direto. Passa por `src/lib/db`
- Regra de negócio fica em `src/lib/nutrition`, como função pura testada com
  Vitest. Nada de plpgsql: não há Docker nem Postgres local nesta máquina, então
  lógica em plpgsql é lógica que ninguém consegue testar

## Qualidade

```bash
npm run lint       # oxlint
npm run typecheck  # tsc --noEmit
npm test           # vitest
npm run build
```

Os quatro passam antes de qualquer commit.

## Escrita

Português do Brasil em copy de interface, documentação, comentário e commit.
**Identificador em inglês**: tabela, coluna, pasta, arquivo, função, tipo, e
valor de enum. A razão é que `supabase gen types typescript` deriva os tipos dos
nomes do banco, e schema em português produz `Tables['refeicoes']['Row']` no
mesmo arquivo que `useEffect` e `NextRequest`. Regra prática: se o compilador lê,
é inglês; se uma pessoa lê, é português.

**Nunca usar travessão** (o caractere em dash) em nenhum texto: código,
comentário, documentação, commit ou copy de interface. Trocar por ponto, vírgula,
dois-pontos, parênteses ou hífen simples. Vale para o repositório inteiro.

## Contas

Projeto pessoal. GitHub, Vercel e Supabase vão na conta **`dustocco`**.

Esta máquina tem uma segunda conta, de trabalho, e ela é a ativa por padrão
tanto no `gh` quanto no `git config --global`. Conferir `gh auth status` e
`git config user.email` antes de qualquer operação remota: o repositório
anterior nasceu na conta errada e teve que ser refeito.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
