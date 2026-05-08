# OPS — Operações Manuais

Operações que **requerem ação humana** no Supabase Dashboard ou em ambientes externos. Não automatizáveis via código deste repositório.

---

## 1. Backup de Produção (executar ANTES de qualquer migration de Fase 1)

### Via Supabase Dashboard
1. Abrir projeto em https://app.supabase.com
2. **Database** → **Backups**
3. Verificar que há backup automático recente (≤24h)
4. Clicar **Create backup** com tag descritiva: `pre-fase-1-hardening-YYYY-MM-DD`
5. Aguardar status "completed"

### Restore Drill (validar que backup serve)
**OBRIGATÓRIO antes da Fase 1.5** (fechar RLS de courses):

1. Criar projeto Supabase **novo, vazio** chamado `comunidade-pp-restore-drill`
2. **Database** → **Backups** → Selecionar backup tagueado → **Restore to new project**
3. Confirmar que tabelas e dados aparecem
4. Rodar runbook (`docs/RUNBOOK.md` seção A) apontando o app local para esse projeto restaurado
5. Documentar tempo de restore na tabela ao final desse documento

### Critério de "backup OK"
- Restore completou sem erros
- Smoke test do app funciona contra o restore
- Tempo de restore conhecido (referência para janela de manutenção)

---

## 2. pg_stat_statements (observability de queries lentas)

### Habilitar (uma vez)
1. **Database** → **Extensions** no Supabase Dashboard
2. Buscar `pg_stat_statements`
3. Toggle ON
4. Confirmar via SQL Editor:
   ```sql
   SELECT * FROM pg_extension WHERE extname = 'pg_stat_statements';
   ```

### Query útil — Top 20 queries mais lentas
```sql
SELECT
  substring(query, 1, 100) AS query_snippet,
  calls,
  round((total_exec_time / 1000)::numeric, 2) AS total_seconds,
  round((mean_exec_time)::numeric, 2) AS mean_ms,
  round((100.0 * total_exec_time / sum(total_exec_time) OVER ())::numeric, 2) AS pct
FROM pg_stat_statements
WHERE query NOT LIKE '%pg_stat_statements%'
ORDER BY total_exec_time DESC
LIMIT 20;
```

### Query útil — Queries por tabela
```sql
SELECT
  schemaname,
  relname AS table_name,
  seq_scan,
  seq_tup_read,
  idx_scan,
  idx_tup_fetch
FROM pg_stat_user_tables
ORDER BY seq_tup_read DESC
LIMIT 20;
```

### Quando consultar
- Antes de cada fase: snapshot da baseline
- Depois de cada fase: verificar regressões
- Especialmente após Fase 4.5 (RPC consolidada de Home) — esperado: queda de chamadas a `posts`, `modules`, `lessons`

---

## 3. Aplicar Migrations da Fase 1

### Procedimento padrão
1. Verificar runbook OK na branch atual antes de aplicar
2. Abrir Supabase **SQL Editor**
3. Copiar conteúdo da migration **inteira** (uma de cada vez)
4. Executar
5. Conferir mensagem de sucesso
6. Imediatamente rodar runbook (`docs/RUNBOOK.md`)
7. Se falhar: rollback via migration de reversão (cada uma da Fase 1 tem `_DOWN.sql` documentado)

### Ordem obrigatória (Fase 1)
1. `43_secdef_search_path_hardening.sql`
2. `44_fix_mark_all_notifications_as_read.sql`
3. `45_fix_notifications_with_check.sql`
4. `46_fix_courses_rls_lockdown.sql`

### Pré-checagem
Antes de aplicar **46**, garantir:
- Backup feito (item 1)
- Restore drill executado pelo menos 1×
- Janela de manutenção comunicada aos admins
- Item G do runbook executado em **staging** com 100% pass

---

## 4. Pen-Test Pós-Hardening

Executar seção G do `docs/RUNBOOK.md` em **3 cenários**:
1. User comum logado
2. User comum **não** logado (anônimo)
3. Admin logado

Cada um dos 4 snippets (G1-G4) deve falhar para users comuns. G3/G4 podem ter resultado diferente para admin (esperado).

### Documentar resultado em
`docs/PEN_TEST_LOG.md` (criar quando fizer primeira rodada).

---

## 5. Sentry — Configuração Inicial

1. Criar conta em https://sentry.io (se não existir)
2. **Create Project** → Platform: **Next.js**
3. Copiar DSN exibido
4. Em Vercel: **Project Settings** → **Environment Variables**:
   - `NEXT_PUBLIC_SENTRY_DSN` = DSN copiado
   - `SENTRY_DSN` = mesmo DSN (server-side)
   - `SENTRY_ORG` = slug da org
   - `SENTRY_PROJECT` = slug do projeto
5. Redeploy
6. Validar: trigger erro de teste em prod, verificar evento aparece no Sentry em <1 min

### Critério de "Sentry pronto"
- Evento de teste recebido
- Source maps uploadados (verificar em Sentry → Settings → Source Maps)
- Alertas configurados (Sentry → Alerts) para `error rate > 1%`

---

## 6. Histórico de Operações

| Data | Operação | Resultado | Notas |
|---|---|---|---|
| 2026-05-07 | Branch `chore/refactor-base` criada | OK | Fase 0 iniciada |
| | Backup pre-hardening | ⏳ Pendente | Fazer antes de Fase 1.5 |
| | Restore drill | ⏳ Pendente | Fazer antes de Fase 1.5 |
| | pg_stat_statements habilitado | ⏳ Pendente | Fazer antes de Fase 4 |
| | Sentry DSN configurado | ⏳ Pendente | Provisionar quando deploy |
