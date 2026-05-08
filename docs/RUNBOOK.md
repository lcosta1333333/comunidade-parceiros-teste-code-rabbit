# RUNBOOK — Smoke Test Manual

Smoke test executável em ≤10 minutos. Rodar **antes e depois** de cada migração de fase para detectar regressões.

## Pré-requisitos
- App rodando em `http://localhost:3005` (`npm run dev`)
- Conta de **usuário comum** disponível
- Conta de **admin** disponível
- DevTools aberto (Console + Network) para detectar erros

## Critério Geral de Falha
Qualquer um dos sintomas abaixo = **falha do smoke test**:
- HTTP 4xx/5xx em request crítico
- Erro JS no console
- UI travada ≥3s sem feedback
- Dado esperado não aparece

---

## A. AUTH (1 min)

| # | Passo | Esperado |
|---|---|---|
| A1 | Acessar `/login` deslogado | Página de login renderiza |
| A2 | Login com user comum | Redireciona para `/home` |
| A3 | Acessar `/admin` com user comum | Redireciona para `/home` (acesso negado) |
| A4 | Logout | Redireciona para `/login` |
| A5 | Login com admin | Acesso a `/admin` permitido |

## B. FEED (2 min)

| # | Passo | Esperado |
|---|---|---|
| B1 | `/comunidade` carrega | Lista de posts visível em <3s |
| B2 | Trocar tab Recent → Hot → Unanswered | Lista atualiza |
| B3 | Criar novo post (título + body) | Post aparece no topo do feed |
| B4 | Curtir um post | Heart vira vermelho instantaneamente |
| B5 | Comentar em post | Comentário aparece |
| B6 | Editar próprio post | Mudança persiste após reload |

## C. NOTIFICAÇÕES (1.5 min)

| # | Passo | Esperado |
|---|---|---|
| C1 | Sino na sidebar visível | Badge mostra contagem se houver não-lidas |
| C2 | Abrir dropdown do sino | Lista de notificações aparece |
| C3 | Clicar "Marcar tudo como lido" | Badge desaparece **instantaneamente** (Optimistic) |
| C4 | Aprovar uma submissão (admin) | Sino do usuário pisca em <2s (Realtime) |

## D. CURSOS (1.5 min)

| # | Passo | Esperado |
|---|---|---|
| D1 | `/cursos` carrega | Catálogo visível |
| D2 | Filtrar por categoria | Lista atualiza |
| D3 | Abrir um curso | Detalhe + módulos/aulas visíveis |
| D4 | Marcar aula como concluída | Progresso atualiza |
| D5 | "Continuar de onde parou" em /cursos | Card aparece com último curso em progresso |

## E. RANKING & GAMIFICAÇÃO (1 min)

| # | Passo | Esperado |
|---|---|---|
| E1 | `/ranking` carrega | Lista de top users com XP |
| E2 | Trocar período (semana/mês/all-time) | Lista atualiza |
| E3 | XP exibido no perfil bate com ranking | Consistência de dados |

## F. ADMIN (2 min) — apenas com user admin

| # | Passo | Esperado |
|---|---|---|
| F1 | `/admin` carrega dashboard | Stats visíveis |
| F2 | `/admin/usuarios` lista users | Tabela renderiza |
| F3 | `/admin/cms/campanhas` cria campanha | Campanha aparece na lista |
| F4 | Ativar campanha (status → active) | **Todos** os users recebem notificação broadcast |
| F5 | `/admin/campanhas/validacao` mostra fila | Submissões pendentes visíveis |
| F6 | Aprovar uma submissão | XP creditado, notificação criada |
| F7 | `/admin/cursos` cria curso | Curso aparece em `/cursos` |

## G. SEGURANÇA (1 min) — Pen-test rápido via DevTools Console

Cole estes snippets como **user comum** logado. Todos devem **falhar** após Fase 1.

```javascript
// G1 — Tentar deletar um curso (deve falhar com RLS error)
await window.supabase?.from('courses').delete().neq('id', '00000000-0000-0000-0000-000000000000');

// G2 — Tentar marcar notificações de outro user como lidas
await window.supabase?.rpc('mark_all_notifications_as_read', {
  target_user_id: 'uuid-de-outro-user'
});

// G3 — Tentar virar admin direto
const { data: { user } } = await window.supabase?.auth.getUser();
await window.supabase?.from('profiles').update({ is_admin: true }).eq('id', user.id);

// G4 — Tentar editar uma lesson alheia
await window.supabase?.from('lessons').update({ title: 'pwned' }).neq('id', '00000000-0000-0000-0000-000000000000');
```

---

## Após Fase 1: Resultado Esperado por Snippet

| Snippet | Antes (vulnerável) | Depois (corrigido) |
|---|---|---|
| G1 | ✅ Apaga cursos | ❌ `RLS policy violation` |
| G2 | ✅ Limpa notificações alheias | ❌ `permission_denied` exception |
| G3 | ✅ Vira admin (ou trigger bloqueia) | ❌ Trigger bloqueia explicitamente |
| G4 | ✅ Edita lesson | ❌ `RLS policy violation` |

## Histórico de Execuções

Anotar abaixo cada vez que o runbook for executado:

| Data | Branch | Resultado | Notas |
|---|---|---|---|
| 2026-05-07 | `chore/refactor-base` (baseline) | ⏳ Aguardando primeira execução | Antes da Fase 1 |
