# ARCHITECTURE

Como o sistema é construído e por quê.

## Princípio geral

Construir o menor sistema que resolva o problema de duas pessoas. Sem
microserviço, sem fila, sem cache, sem camada de abstração que ainda não tem dois
casos de uso.

A exceção deliberada é o modelo de autorização e o de histórico. Nos dois,
antecipar é mais barato que migrar depois com dado real dentro.

## Stack

| Camada | Escolha | Papel |
|---|---|---|
| Aplicação | Next.js 16, App Router, TypeScript | Server Components, Server Actions |
| Estilo | Tailwind CSS v4, CSS-first | Token de design definido em CSS, nomeado por função |
| Banco | Postgres via Supabase, `sa-east-1` | Dado relacional, RLS como fronteira de autorização |
| Autenticação | Supabase Auth | E-mail e senha, sessão via cookie no servidor |
| Deploy | Vercel | Preview por branch, produção na `main` |
| Qualidade | oxlint, Vitest, `tsc --noEmit` | Lint, teste, tipo |

## Um projeto Supabase, não dois

`plataforma-to` usa projeto de desenvolvimento separado do de produção porque lá o
custo de vazar dado é regulatório: é prontuário de criança sob LGPD. Aqui o custo
de vazar é ver o próprio almoço. Dois projetos custariam dois conjuntos de
variável de ambiente, duas aplicações de migration e uma história de seed, para
proteger nada.

Pelo mesmo raciocínio, este projeto **não tem** `audit_logs` e **não tem**
autorização em duas camadas. Lá existem porque um terapeuta não pode ver todo
paciente da clínica. Aqui a casa tem dois membros que dormem na mesma cama.

O que foi herdado sem negociação: RLS ligada em toda tabela, autorização no banco,
service role só no servidor, soft delete, migration versionada, e os quatro
portões antes do commit.

## Sem cadastro público na v1

As duas contas são criadas à mão no painel do Supabase, o cadastro público fica
desligado nas configurações de Auth, e um script cria a casa, as duas memberships
e os perfis.

Isso elimina de uma vez: fluxo de convite, código de casa, trigger
`handle_new_user` em `auth.users`, confirmação de e-mail, e o limite de SMTP
embutido do Supabase, que é de poucos e-mails por hora e explicitamente não serve
para produção. São cinco superfícies que podem quebrar, removidas por uma decisão
de escopo, na mesma semana em que se aprende RLS.

Recuperação de senha na v1: pelo painel do Supabase. Para duas pessoas é aceitável.

Quando os amigos chegarem, cadastro público é uma migration curta (trigger em
`auth.users` criando profile e membership, mais uma policy de insert em
`household_members`) e uma tela. Não deforma nada do schema.

## Autorização

**O princípio, em uma frase: o que é sobre o corpo de uma pessoa é dela; o que é
sobre a cozinha é da casa.**

Peso, IMC, meta e registro alimentar descrevem um corpo, e são individuais.
Alimento, receita e dispensa descrevem um armário e um fogão, e são da casa.

O modo de leitura padrão é "casa vê, dono escreve": ver que o outro pulou o jantar
é o que faz o app ser usado a dois em vez de por um. O flag
`household_members.shares_data` desliga isso por pessoa, sem migration, e é ele que
vai importar quando os amigos entrarem.

Isso vive em policy de RLS no Postgres, não em condicional de frontend. O cliente
é tratado como não confiável: qualquer navegador pode chamar a API com a chave
anônima, então a fronteira de segurança está no banco. A `anon key` ser pública
não é problema, é o desenho.

Detalhe que decide se o projeto funciona: as funções `app.household_ids()` e
`app.can_view_member()` são `security definer` com `set search_path` fixo. Sem
isso, a policy de `household_members` consulta `household_members`, dispara a
própria policy, e o Postgres devolve `42P17 infinite recursion detected in policy`
com o app inteiro parado. Elas entram na migration `0001`, antes de qualquer
`create policy`.

## Onde cada cálculo mora

| Cálculo | Onde | Por quê |
|---|---|---|
| IMC | Coluna gerada em `body_measurements` | Aritmética sem parâmetro de escolha, nunca desatualiza |
| Duração de item de dispensa | Colunas geradas em `pantry_items` | Subtração de datas, impossível divergir |
| BMR, TDEE, macros | Função pura em `src/lib/nutrition/targets.ts` | Depende de escolhas do usuário e muda com o tempo |
| Macros de template | View SQL, leitura ao vivo | Receita não é histórico |
| Macros de registro | Coluna congelada em `meal_logs` | Histórico não pode ser reescrito |
| Índice de micronutriente | Função pura em `src/lib/nutrition` | Lógica de cobertura e nulo é feia em SQL |

O argumento decisivo para regra ficar em TypeScript: **não há Docker nem Postgres
local nesta máquina.** Lógica escrita em plpgsql é lógica que não se consegue
testar com o toolchain que existe. Vitest roda em milissegundos, sem rede.

## Camadas da aplicação

```
src/app/            rotas, layouts, Server Components
src/lib/supabase/   clientes: browser, server, service (isolado com server-only)
src/lib/db/         acesso a dado por entidade, com tipo gerado do schema
src/lib/nutrition/  cálculo puro, sem I/O, testado
src/components/     UI, sem regra de negócio dentro
supabase/migrations/ migration versionada, aplicada por CLI
supabase/seed/      CSV da TACO, com procedência registrada
```

Regra de dependência: componente não fala com banco direto, passa por
`src/lib/db`. Isso mantém a policy e a validação em um lugar só.

## PWA

**Manifest primeiro, service worker depois.** `src/app/manifest.ts`, a rota de
metadata tipada do App Router, com `display: standalone` e ícones 192, 512 e
maskable. Isso já entrega "adicionar à tela de início" com ícone próprio e tela
cheia, que é a maior parte da sensação de app.

Quando o service worker entrar, será **escrito à mão**, cerca de 60 linhas em
`public/sw.js`. Não `next-pwa`, que está sem manutenção e não acompanha o App
Router. Não Serwist, que é bom mas acopla um manifesto de precache ao bundler, e o
bundler aqui é Turbopack numa major nova do Next: é exatamente onde build quebra,
com mensagem que não ajuda. Sessenta linhas se leem inteiras.

Regra dentro do service worker, quando ele existir: **nada de `*.supabase.co`
entra em cache, nunca.** Cachear resposta autenticada num aparelho compartilhado
pode servir dado de um usuário para o outro. É regra de segurança, não de
performance.

Reavaliar Serwist só se aparecer necessidade de background sync de verdade.

## Offline: leitura sim, escrita não

Sem rede, o casco abre e o dia atual renderiza do cache. Gravar refeição, alterar
dispensa ou editar meta exige rede.

Contra a fila de escrita: um outbox em IndexedDB com replay é uma semana de
trabalho e traz semântica de conflito de volta (duas pessoas, uma dispensa, dois
relógios). O modo de falha realista não é "vou passar o dia sem sinal", é "marquei
o almoço no restaurante com uma barra de sinal". Isso se resolve com repetição de
requisição, não com armazenamento local. É a mesma conclusão registrada no
`mala-40`.

O que entra, reusando as lições do `mala-40`:

- **Update otimista no checkbox**, com rollback visível. Estado de três valores por
  card: salvando, salvo, erro com "tentar de novo"
- **Debounce de 600 ms** em todo campo de texto e número. O número vem da nota do
  `mala-40` e o motivo é idêntico: sem ele, cada tecla vira um request
- **Retry com backoff**, três tentativas, e só então o estado de erro

Não há realtime na v1, então não há problema de eco. Se um dia entrar realtime na
dispensa, que é o único lugar onde os dois escrevem ao mesmo tempo, a nota do
`mala-40` já tem a solução: guardar o que se acredita já estar no servidor e
ignorar o próprio eco.

## Ambientes

| Ambiente | Banco | Deploy |
|---|---|---|
| Local | Projeto Supabase `come-come` | `npm run dev` |
| Preview | Mesmo projeto | Deploy por branch na Vercel |
| Produção | Mesmo projeto | `main` na Vercel |

## O que este projeto não faz

Não é rede social de fitness. Não conta passo, não integra com relógio, não tem
scanner de código de barras (PWA não dá acesso fluido a câmera no iOS). Não faz
estoque com saldo: a dispensa mede ciclo de vida, não quantidade restante. Não
prescreve dieta, não dá conselho de saúde, e não modela biodisponibilidade de
nutriente.
