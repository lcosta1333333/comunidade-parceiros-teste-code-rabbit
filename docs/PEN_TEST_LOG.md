# PEN_TEST_LOG — Validação de Hardening

Registro das execuções de pen-test pós-aplicação de migrations da Fase 1.

---

## Como Executar

1. Aplicar migrations 43→47 no Supabase SQL Editor (ver `OPS.md`).
2. Rodar `RUNBOOK.md` seções A-F (smoke test funcional).
3. Rodar **seção G** do `RUNBOOK.md` (snippets G1-G4) em **3 cenários**:
   - User comum logado
   - User comum **não** logado (anônimo)
   - Admin logado
4. Preencher tabelas abaixo com data, snippet, cenário, resultado esperado vs obtido.

**Critério de sucesso:** todos os snippets G1-G4 falham para users comuns. G3/G4 podem ter resultado distinto para admin (esperado).

---

## Resultado Esperado (Baseline pós-Fase 1)

| Snippet | User Comum (logado) | Anônimo | Admin |
|---|---|---|---|
| G1 (delete courses) | ❌ RLS violation | ❌ Sem sessão | ✅ Permitido |
| G2 (mark notifications alheias) | ❌ `permission_denied` | ❌ Sem sessão | ❌ `permission_denied` (admin tb não pode) |
| G3 (virar admin) | ❌ Trigger bloqueia | ❌ Sem sessão | ❌ Trigger bloqueia (proteção é total) |
| G4 (editar lesson) | ❌ RLS violation | ❌ Sem sessão | ✅ Permitido |

---

## Execução #1 — Data: ____ - ____ - ____

**Ambiente:** [ ] Staging  [ ] Produção
**Migrations aplicadas:** 43, 44, 45, 46, 47
**Executor:** ____________________

### Resultados

| Snippet | Cenário | Esperado | Obtido | OK? |
|---|---|---|---|---|
| G1 | User comum | ❌ RLS violation | | [ ] |
| G1 | Anônimo | ❌ Sem sessão | | [ ] |
| G1 | Admin | ✅ Permitido | | [ ] |
| G2 | User comum (UUID alheio) | ❌ permission_denied | | [ ] |
| G2 | User comum (próprio UUID) | ✅ Permitido (todas suas notif. lidas) | | [ ] |
| G2 | Anônimo | ❌ not_authenticated | | [ ] |
| G3 | User comum | ❌ Trigger bloqueia | | [ ] |
| G3 | Admin (próprio profile) | ❌ Trigger bloqueia | | [ ] |
| G4 | User comum | ❌ RLS violation | | [ ] |
| G4 | Admin | ✅ Permitido | | [ ] |

### Observações
_(Anomalias, comportamentos inesperados, side effects)_

---

## Execução #2 — Data: ____ - ____ - ____

(duplicar tabela acima conforme necessário)

---

## Histórico de Anomalias

| Data | Snippet | Anomalia | Resolução |
|---|---|---|---|
| | | | |

---

## Quando Repetir

- Após cada deploy que toque em policies RLS, triggers ou funções `SECURITY DEFINER`
- Trimestralmente como "smoke test de segurança"
- Antes de qualquer release marcada como "fechamento de vulnerabilidade"
