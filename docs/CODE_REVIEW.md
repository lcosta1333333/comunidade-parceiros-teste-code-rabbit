# Code Review — comunidade-pp

**Data:** 2026-04-28
**Revisor:** Claude (Opus 4.7)
**Escopo:** Revisão geral do projeto Next.js 14 + Supabase entregue por designer (vibe-coded).

> TL;DR — Visualmente o projeto pode estar bom, mas o código tem **três problemas estruturais que devem bloquear deploy em produção**: (1) backdoor de admin hardcoded ativo em prod, (2) auth puramente client-side, (3) build ignora todos os erros de TypeScript e ESLint. Há também um arquivo de middleware morto, cliente Supabase configurado errado para SSR, 43 migrações com numeração conflitante, 1 teste para 160 arquivos, e uma cama de `console.log`/`any`. Recomendação: **não merger antes de varrer pelo menos os itens P0 abaixo.**

---

## P0 — Bloqueadores (segurança / correção)

### 0. O projeto NÃO COMPILAVA (corrigido)
Confirmado em `2026-04-28` rodando `npm run build` em `Next.js 14.2.15`. Dois erros de parse SWC, ambos em código que nunca foi exercitado:

- **`src/components/ui/calendar.tsx:60-61`** — `<DayPicker ...>` aberto e nunca fechado. Trocado `)` por `/>`.
- **`src/features/courses/components/LessonPlayer.tsx:145-147`** — ternário JSX sem branch `else`. Trocado `?` por `&&`.
- **`src/app/(authenticated)/admin/page.tsx:106`** — `useRouter()` chamado depois de um `if (isLoading) return ...` (violação de Rules of Hooks; quebra quando `isLoading` flipa entre renders). Movido para o topo do componente.

Com esses três fixes, `npm run build` passa (21 rotas, 15 estáticas + 6 dinâmicas).

`ignoreBuildErrors:true` **não mascarava o parse**: são erros de webpack/SWC, não TS. Quem entregou o repo nunca rodou `next build`.

**Tirando os flags `ignore*` (config estrita) o build expõe 150 erros de ESLint em 69 arquivos** — não impeditivos hoje, mas é a dívida que o flag esconde:

| Regra | Ocorrências |
|---|---|
| `@typescript-eslint/no-unused-vars` | 72 |
| `@typescript-eslint/no-explicit-any` | 71 |
| `@next/next/no-img-element` (`<img>` em vez de `<Image>`) | 24 |
| `react-hooks/exhaustive-deps` | 3 |
| `@next/next/no-assign-module-variable` | 1 |

### 1. Backdoor de admin hardcoded, ativo em produção
`src/providers/auth-provider.tsx:49-55`

```ts
const adminEmails = ['lorenzodiascosta9@gmail.com', 'lorenzo@amopromo.com'];
const isDev =
  hostname === 'localhost' ||
  hostname.includes('amopromo.com') ||
  hostname.includes('parceirospromo.com.br') ||  // ← PRODUÇÃO
  hostname.includes('vercel.app');
if (isDev && userEmail && adminEmails.includes(userEmail)) return true;
```

A variável é chamada `isDev`, mas o teste casa com o domínio de produção. Qualquer pessoa que conseguir registrar um usuário com `lorenzodiascosta9@gmail.com` (Gmail pessoal!) vira admin no client. Se o RLS no Postgres depender de `is_admin` na tabela `profiles`, a backdoor não escala servidor — mas a UI já libera tudo, e isso vaza superfície de ataque. **Remover a whitelist e tirar o nome pessoal do código fonte.**

### 2. Proteção de rotas autenticadas é client-side (confirmado empiricamente)
`src/app/(authenticated)/layout.tsx`

A guarda em `(authenticated)` roda em `useEffect` no browser. O HTML/JS de `/admin`, `/cursos`, `/configuracoes` é enviado para qualquer requisição. Verificado com Playwright em `2026-04-28` rodando dev server sem cookie de sessão:

| Path | Status | Title retornado |
|---|---|---|
| `/home` | 200 | `Início | Comunidade Parceiros Promo` |
| `/admin` | 200 | `Comunidade Parceiros Promo` |
| `/admin/usuarios` | 200 | `Comunidade Parceiros Promo` |
| `/admin/feature-flags` | 200 | `Comunidade Parceiros Promo` |
| `/configuracoes` | 200 | `Configurações de Perfil | …` |
| `/cursos` | 200 | `Cursos & Trilhas | …` |

Quem desativar JS, ou bisbilhotar bundles, vê a estrutura. O `middleware.ts` na raiz não checa sessão — só faz refresh de JWT e gate de staging. **Adicionar redirect `/login` no middleware quando `getUser()` retorna null em paths protegidos.**

### 3. Build ignora erros de TS e ESLint
`next.config.mjs:13-18`

```js
eslint:    { ignoreDuringBuilds: true },
typescript:{ ignoreBuildErrors: true },
```

Combinado com 61 ocorrências de `: any` / `as any` e 1 `@ts-ignore`, o `strict: true` do `tsconfig` é teatro: nenhum erro real bloqueia o deploy. **Remover ambos os flags e tratar o que aparecer.** Hoje qualquer regressão de tipo passa silenciosamente.

### 4. Cliente Supabase errado para Next.js SSR
`src/lib/supabase/client.ts`

Usa `createClient` de `@supabase/supabase-js` em vez de `createBrowserClient` de `@supabase/ssr` — o middleware seta cookies de sessão pelo `@supabase/ssr` mas o client browser não lê deles. Isso explica o "Lock stolen" / loadings infinitos que motivaram o hack:

```ts
if (typeof window !== 'undefined' && navigator.locks) {
  delete (navigator as any).locks;     // monkey-patch global da plataforma
  console.log("Supabase Client: navigator.locks disabled for stability.");
}
```

Apagar `navigator.locks` quebra qualquer outra biblioteca que dependa dele e mascara o sintoma. **Trocar para `createBrowserClient` (`@supabase/ssr`) e remover o monkey-patch.**

### 5. Dois arquivos de middleware (um é código morto que tem o fix que falta no ativo)
- `src/middleware.ts` — ativo, **sem** bypass de localhost (gera 401 em loop em dev se `STAGING_ACCESS_TOKEN` estiver setado).
- `src/_middleware.ts` — ignorado pelo Next.js (prefixo `_` é privado), tem o bypass de localhost.

Alguém duplicou o arquivo, editou o errado, e nunca percebeu. **Apagar `_middleware.ts` e portar o `isLocalhost` para `middleware.ts`.**

---

## Achados empíricos (smoke test logado em 2026-04-28)

Login com `joao.maia@amopromo.com` (admin no DB) e navegação por `/home`, `/admin`, `/comunidade`. UI carrega e o feed funciona, mas o console expõe bugs:

### B1 (P0) — Race / deadlock no AuthProvider derruba acesso ao /admin após reload
Sequência reproduzível ao acessar `/admin` direto via URL com sessão válida:
```
🚀 AuthProvider: Iniciando initializeAuth...   (×2 por StrictMode)
📡 Consultando banco de dados (tabela profiles)...
⏳ AuthProvider: SAFETY TIMEOUT atingido!       ← 10s sem resposta
Acesso negado: Usuário não é administrador.
→ redirect para /home
```
A query `supabase.from('profiles').select('is_admin')` simplesmente nunca resolve. Causa provável: o monkey-patch `delete navigator.locks` em `client.ts` quebra a coordenação interna do Supabase quando há `getSession` paralelo (StrictMode) + query de tabela ao mesmo tempo. O hack do "Lock stolen" criou um problema funcional pior. **Trocar para `@supabase/ssr` (`createBrowserClient`) e remover o monkey-patch resolve B1, P0#4 e a duplicação de logs.**

### B2 (P1) — Hydration error: `<button>` aninhado em `<button>`
`src/components/ui/sidebar.tsx` SidebarGroup + Collapsible — HTML inválido (a11y break). Sai como warning vermelho no dev console, silencioso em prod mas a tag `<button>` interna não é interativa.

### B3 (P1) — `Button` sem `forwardRef`
`src/components/ui/button.tsx:41`. Usado dentro de `DropdownMenuTrigger` (em `post-card.tsx` e outros lugares). React loga `Function components cannot be given refs`. Em runtime, o posicionamento/foco do dropdown pode falhar.

### B4 (P1) — Tabela `notifications` não existe no schema
`use-notifications.ts:25` recebe 404 do Supabase REST e engole o erro (`return empty state`). Silent failure: a UI nunca mostra notificações e ninguém percebe que o esquema está faltando. Ou criar a tabela (deve existir migration), ou remover o feature.

### B5 (P2) — `AuthProvider.initializeAuth` roda 2× por mount
StrictMode dupla-monta em dev, ok — mas cada execução dispara `supabase.auth.getSession()` + `select` em `profiles`. Em prod só roda 1×, mas o padrão sugere que não há guard contra concorrência (ver B1).

### B6 (P2) — `GlobalSidebar` re-renderiza 8-12× por load
Cada render loga `userEmail/isAdmin/isLoading/pathname` no console (`global-sidebar.tsx:49`). Sintoma de subscriptions a múltiplos hooks que mudam em cascata. Não trava nada, mas é poluição de log e CPU desperdiçada.

### B7 (P2) — `<Image fill>` sem `sizes`
Avatar do usuário em algum componente. Next loga warning de performance.

---

## P1 — Correções importantes antes de iterar

### 6. Migrações SQL com numeração conflitante
43 arquivos em `src/lib/supabase/migrations/`. Prefixos duplicados:

| Prefixo | Arquivos |
|---|---|
| `09_` | `09_course_completion_scoring.sql`, `09_fix_courses_rls.sql` |
| `24_` | `24_add_thumbnail_to_courses.sql`, `24_hotfix_comment_points.sql` |
| `27_` | `27_security_hardening.sql`, `27_security_hardening_storage.sql` |
| `32_` | `32_add_lesson_context_to_posts.sql`, `32_cms_home_journey.sql` |
| `36_` | `36_add_lesson_materials.sql`, `36_update_campaigns_fields.sql` |

Sem ordem total não há reprodutibilidade ("aplicar tudo em ordem" vira loteria). Vários `_fix_`, `_hotfix_`, `_recreate_`, `_add_thumbnail_to_courses` aparecendo duas vezes (`17_`, `18_`, `24_`) sugerem que ninguém está rebaseando — só empilhando patches. **Adotar Supabase CLI `supabase migration` ou renumerar cronologicamente sem colisão; consolidar duplicatas (`add_thumbnail_to_courses` aparece 3x).**

### 7. Lixo no root e em `scripts/`
Raiz do projeto:
- `fix_feed.js`, `extract_stress_data.js`, `test-supabase.ts` — scripts soltos sem lugar definido.

`scripts/`:
- `test-rls.js`, `test-rpc.js`, `test-vw.js`, `test-fake-column.js`, `test-insert.js`, `test-reload.js`, `test-signup.js`, `test-exec.js`, `check-db.js`, `check-schema.js`, `check-seed.js`, `test-course-insert.js` — 12 scripts ad-hoc misturados com seeds reais.

**Mover seeds para `scripts/seed/` e tudo que é exploratório para `scripts/scratch/` (ou apagar). Adicionar entrada no `.gitignore`/README.**

### 8. ~31 `console.log` em produção (incluindo logs com emoji em hot path de auth)
Auth-provider tem `console.group/log/error` com emojis em cada login (logs sensíveis: `userEmail`, `userId`, hostname). **Remover ou substituir por wrapper que só logue em dev (`if (process.env.NODE_ENV !== 'production')`).** Não logar email de usuário em produção.

### 9. Apenas 1 arquivo de teste para 160 arquivos TS
Há infra de Jest (`jest.config.js`, `@testing-library/react`, etc.) e o setup ignora `node_modules_corrupted_*` (sintoma de "deu ruim, renomeei"). Com a cobertura atual, o setup é decoração. **Definir baseline mínimo: testes para `auth-provider`, APIs de `posts`/`courses` (mockando supabase), e moderação. CI deve falhar se cobertura cair.**

### 10. APIs com assinaturas posicionais grandes
`src/features/posts/api/update-post.ts` recebe 10 argumentos posicionais opcionais. Erro de ordem é silencioso e o retorno **mente** sobre o estado do post:
```ts
return { ...data, likesCount: 0, commentCount: 0, isLiked: false }
```
Hardcoded em 0/false. Quem consumir e re-renderizar perde estado. **Trocar para options-object e devolver os contadores reais (sub-query ou re-fetch) ou mudar o contrato para devolver só o id e deixar o caller invalidar a query.**

---

## P2 — Higiene e dívida técnica

- **`: any` (61 ocorrências) e `as any` espalhados** — anula o ganho do TS strict. Tipos do Supabase podem ser gerados com `supabase gen types typescript`.
- **Componentes monolíticos**: `src/components/ui/sidebar.tsx` (723 linhas), `src/app/(authenticated)/admin/cms/jornada/page.tsx` (516), `comunidade/page.tsx` (489), `post-composer.tsx` (430). Quebrar em sub-componentes; muitos são copy/paste do shadcn que não foi customizado.
- **Padrão inconsistente em `features/`**: alguns têm `api/` (pasta com 1 arquivo por endpoint), outros um `api.ts` único, outros nem `hooks/`. Padronizar.
- **`fetchAdminStatus` faz query mesmo quando o token JWT do Supabase já carrega `is_admin` em claims** (recomendado via Supabase trigger + custom claim) — economiza um round-trip por sessão.
- **Nenhum `loading.tsx` / `error.tsx`** nos route groups do App Router — perde-se streaming/Suspense que é o ponto do Next.js 14.
- **Sem `CLAUDE.md` / `AGENTS.md`** documentando convenções (apesar do README explicar a estrutura).

---

## Sugestão de ordem de ataque (1-2 sprints)

1. **Hoje:** remover backdoor de admin (#1), apagar `_middleware.ts` (#5), tirar `ignoreBuildErrors`/`ignoreDuringBuilds` (#3) e arrumar o que aparecer.
2. **Esta semana:** trocar Supabase client para `@supabase/ssr` (#4) e mover guarda de auth para o middleware server-side (#2).
3. **Próxima semana:** consolidar migrações (#6), limpar scripts soltos (#7), wrapper de logger (#8).
4. **Contínuo:** baseline de testes (#9), refactor de `update-post` e similares (#10), eliminar `any` (P2).

---

## Observações positivas

- Estrutura `features/` por domínio é a escolha certa.
- TanStack Query + Zustand bem separados (server state vs client state).
- Uso de RLS no Postgres em vez de tentar gatekeep no app.
- README em pt-BR é claro e tem stack/setup documentados.
- Shadcn como base de UI — bom para consistência visual.
- Existem migrações de `security_hardening` e `rate_limiting` (27, 28, 29) — alguém pensou em segurança no DB, só não levou para o client.
